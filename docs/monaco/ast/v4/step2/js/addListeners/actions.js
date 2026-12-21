import printWithLayout from "../printWithLayout.js";

let context = {};

const countLines = (text) => (text === "" ? 0 : text.split(/\r?\n/).length);

const updateLeftFooter = (status = "from Step 1") => {
    const { editors, state } = context;
    const footerEl = document.getElementById("leftEditorFooterId");
    if (!footerEl || !editors?.left) return;
    const text = editors.left.getValue();
    const isOk = Boolean(state.ast);
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>Step 1 app.js (${state.flavor})</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines · ${text.length} chars</span><span class="${statusClass}">${status}</span></span>`;
};

const updateRightFooter = (jsText, statusText) => {
    const { state } = context;
    const footerEl = document.getElementById("rightEditorFooterId");
    if (!footerEl) return;
    const isOk = statusText === "hooked";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    const fileLabel = state.fileName === "endpoints" ? "endPoints.js" : "routes.js";
    footerEl.innerHTML = `<span>Hooked ${state.groupLabel} · ./${state.folderName}/${fileLabel}</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(jsText)} lines · ${jsText.length} chars</span><span class="${statusClass}">${statusText}</span></span>`;
};

const setStatus = (text, tone = "light") => {
    const badge = document.getElementById("statusBadgeId");
    badge.textContent = text;
    badge.className = `badge rounded-pill border match-count-badge text-bg-${tone}`;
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
        actions.buildJsAction();
    },

    changeFileAction: (_event, matchElement) => {
        context.state.fileName = matchElement.value;
        actions.buildJsAction();
    },

    buildJsAction: () => {
        const { editors, state } = context;
        if (!state.ast) {
            setStatus("no AST", "warning");
            editors.right.setValue("// Build app.js in Step 1 first.");
            updateLeftFooter("waiting for Step 1");
            updateRightFooter("", "waiting");
            return;
        }

        try {
            const { hookedAst, hookedLayout } = hookFolderAndFile(state.ast, state.layout, state);
            const jsCode = printWithLayout(hookedAst, hookedLayout);
            editors.right.setLanguage("javascript");
            editors.right.setValue(jsCode);
            const fileLabel = state.fileName === "endpoints" ? "endPoints.js" : "routes.js";
            document.getElementById("selectedKeyId").textContent = `${state.groupLabel} + ./${state.folderName}/${fileLabel}`;
            setStatus(`${countLines(jsCode)} lines`, "success");
            updateLeftFooter("AST + Layout from Step 1");
            updateRightFooter(jsCode, "hooked");
        } catch (err) {
            setStatus("error", "danger");
            const errorText = `// Error hooking snippet:\n// ${err.message}`;
            editors.right.setValue(errorText);
            updateLeftFooter("error");
            updateRightFooter(errorText, "error");
        }
    },

    copyJsAction: (_event, matchElement) => {
        copyWithFeedback(context.editors.right.getValue(), matchElement);
    }
};

export default actions;
