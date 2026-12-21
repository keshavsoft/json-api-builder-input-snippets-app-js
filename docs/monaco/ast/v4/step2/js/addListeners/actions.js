import printWithLayout from "../printWithLayout.js";

let context = {};

const countLines = (text) => (text === "" ? 0 : text.split(/\r?\n/).length);

const setStatus = (text, tone = "light") => {
    const badge = document.getElementById("statusBadgeId");
    if (!badge) return;
    badge.textContent = text;
    badge.className = `badge rounded-pill border match-count-badge text-bg-${tone}`;
};

const updateRightAstFooter = (text, statusText) => {
    const footerEl = document.getElementById("rightAstFooterId");
    if (!footerEl) return;
    const isOk = statusText === "hooked" || statusText === "ready";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>Working AST (single source of truth)</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines</span><span class="${statusClass}">${statusText}</span></span>`;
};

const updateRightJsFooter = (text, statusText) => {
    const footerEl = document.getElementById("rightJsFooterId");
    if (!footerEl) return;
    const isOk = statusText === "built";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>Rendered JS</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines</span><span class="${statusClass}">${statusText}</span></span>`;
};

const replacePlaceholders = (node, replacements) => {
    const raw = JSON.stringify(node);
    let updated = raw;
    for (const [token, value] of Object.entries(replacements)) {
        updated = updated.split(token).join(value);
    }
    return JSON.parse(updated);
};

const resolveInsertIndex = (knowledge, rule = {}) => {
    if (rule.insertAfter === "imports.endIndex") {
        return knowledge.imports.endIndex >= 0
            ? knowledge.imports.endIndex + 1
            : (rule.fallbackIndex ?? 0);
    }

    if (rule.insertAfter === "routeCalls[scope=program].last.index") {
        const programCalls = (knowledge.routeCalls ?? []).filter((call) => call.scope === "program");
        if (programCalls.length > 0) {
            return programCalls[programCalls.length - 1].index + 1;
        }
    }

    if (rule.fallbackBefore === "exports.defaultExport.index" && knowledge.exports.defaultExport) {
        return knowledge.exports.defaultExport.index;
    }

    return knowledge.summary.totalStatements;
};

const hookFolderAndFile = (baseAst, baseLayout, state) => {
    const target = state.fileName; // "routes" or "endpoints"
    const folder = (state.folderName || "api").trim() || "api";
    const fileExtName = target === "endpoints" ? "endPoints.js" : "routes.js";
    const suffix = target === "endpoints" ? "EndPoints" : "Routes";
    const localName = `${folder.replace(/[^a-zA-Z0-9_$]/g, "")}${suffix}`;
    const importPath = `./${folder}/${fileExtName}`;
    const routePath = `/${folder}`;

    const flavor = state.flavor === "sendInput" ? "sendInput" : "simple";
    const targetGroup = state.snippets?.[target] ?? {};
    const guidelines = state.snippets?.guidelines ?? {};
    const importAst = targetGroup.import?.[flavor] ?? targetGroup.import?.sendInput ?? targetGroup.import?.simple;
    const consumeAst = targetGroup.consume?.[flavor] ?? targetGroup.consume?.sendInput ?? targetGroup.consume?.simple;

    const replacements = {
        __LOCAL_NAME__: localName,
        __IMPORT_PATH__: importPath,
        __ROUTE_PATH__: routePath
    };

    const body = [...(baseAst.body ?? [])];
    const blankLinesBefore = [...(baseLayout?.blankLinesBefore ?? body.map(() => 0))];
    const knowledge = window.ks.ast.knowledge.analyzeAst(baseAst);

    // Insert consume first (higher index), then import (lower index), so indices never shift.
    if (consumeAst) {
        const consumeRule = guidelines.consume ?? {};
        const consumeIdx = resolveInsertIndex(knowledge, consumeRule);
        const resolvedConsume = replacePlaceholders(consumeAst, replacements);
        const consumeStmts = resolvedConsume.type === "Program" ? resolvedConsume.body : [resolvedConsume];
        const gap = consumeRule.blankLinesBefore ?? 1;
        body.splice(consumeIdx, 0, ...consumeStmts);
        blankLinesBefore.splice(consumeIdx, 0, ...consumeStmts.map((_, idx) => (idx === 0 ? gap : 0)));
    }

    if (importAst) {
        const importRule = guidelines.import ?? {};
        const importIdx = resolveInsertIndex(knowledge, importRule);
        const resolvedImport = replacePlaceholders(importAst, replacements);
        const importStmts = resolvedImport.type === "Program" ? resolvedImport.body : [resolvedImport];
        const gap = importRule.blankLinesBefore ?? 0;
        body.splice(importIdx, 0, ...importStmts);
        blankLinesBefore.splice(importIdx, 0, ...importStmts.map(() => gap));
    }

    return {
        hookedAst: { ...baseAst, body },
        hookedLayout: { ...baseLayout, blankLinesBefore }
    };
};

const copyWithFeedback = async (text, targetEl) => {
    await navigator.clipboard.writeText(text);
    const originalText = targetEl.textContent;
    targetEl.textContent = "Copied!";
    window.setTimeout(() => { targetEl.textContent = originalText; }, 1200);
};

export const actions = {
    setContext: (nextContext) => {
        context = nextContext;
    },

    changeFolderAction: (_event, matchElement) => {
        context.state.folderName = matchElement.value;
    },

    changeFileAction: (_event, matchElement) => {
        context.state.fileName = matchElement.value;
    },

    hookJsAction: () => {
        const { editors, state } = context;
        try {
            const currentAst = JSON.parse(editors.rightAst.getValue());
            const { hookedAst, hookedLayout } = hookFolderAndFile(currentAst, state.rightLayout, state);
            state.rightAst = hookedAst;
            state.rightLayout = hookedLayout;
            const astText = JSON.stringify(hookedAst, null, 2);
            editors.rightAst.setValue(astText);
            const fileLabel = state.fileName === "endpoints" ? "endPoints.js" : "routes.js";
            updateRightAstFooter(astText, "hooked");
            document.getElementById("selectedKeyId").textContent = `Renderer · JS (pending: ./${state.folderName}/${fileLabel})`;
        } catch (err) {
            updateRightAstFooter(editors.rightAst.getValue(), `error: ${err.message}`);
        }
    },

    generateRightJsAction: () => {
        const { editors, state } = context;
        try {
            const currentAst = JSON.parse(editors.rightAst.getValue());
            const jsCode = printWithLayout(currentAst, state.rightLayout ?? {});
            editors.rightJs.setValue(jsCode);
            setStatus(`${countLines(jsCode)} lines`, "success");
            updateRightJsFooter(jsCode, "built");
        } catch (err) {
            setStatus("error", "danger");
            editors.rightJs.setValue(`// Error generating JS:\n// ${err.message}`);
            updateRightJsFooter("", "error");
        }
    },

    copyJsAction: (_event, matchElement) => {
        copyWithFeedback(context.editors.rightJs.getValue(), matchElement);
    }
};

export default actions;
