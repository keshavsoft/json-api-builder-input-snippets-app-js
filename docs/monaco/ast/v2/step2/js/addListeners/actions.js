import { parse } from "https://cdn.jsdelivr.net/npm/acorn@8.14.1/+esm";
import printWithLayout from "../printWithLayout.js";

let context = {};

const countLines = (text) => (text === "" ? 0 : text.split(/\r?\n/).length);

const updateLeftFooter = (status = "valid JS") => {
    const { editors } = context;
    const footerEl = document.getElementById("leftEditorFooterId");
    if (!footerEl || !editors?.left) return;
    const text = editors.left.getValue();
    const isOk = status === "valid JS";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>Input app.js</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines · ${text.length} chars</span><span class="${statusClass}">${status}</span></span>`;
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

const hookFolderAndFile = (ast, leftJs, state) => {
    const target = state.fileName; // "routes" or "endpoints"
    const folder = (state.folderName || "api").trim() || "api";
    const fileExtName = target === "endpoints" ? "endPoints.js" : "routes.js";
    const suffix = target === "endpoints" ? "EndPoints" : "Routes";
    const localName = `${folder.replace(/[^a-zA-Z0-9_$]/g, "")}${suffix}`;
    const importPath = `./${folder}/${fileExtName}`;
    const routePath = `/${folder}`;

    const hasInput = /\bconst\s+input\b/.test(leftJs);
    const flavor = hasInput ? "sendInput" : "simple";

    const targetGroup = state.snippets?.[target] ?? {};
    const importAst = targetGroup.import?.[flavor] ?? targetGroup.import?.sendInput ?? targetGroup.import?.simple;
    const consumeAst = targetGroup.consume?.[flavor] ?? targetGroup.consume?.sendInput ?? targetGroup.consume?.simple;

    const replacements = {
        __LOCAL_NAME__: localName,
        __IMPORT_PATH__: importPath,
        __ROUTE_PATH__: routePath
    };

    const body = [...(ast.body ?? [])];

    if (importAst) {
        const resolvedImport = replacePlaceholders(importAst, replacements);
        const importStmts = resolvedImport.type === "Program" ? resolvedImport.body : [resolvedImport];
        let lastImportIdx = -1;
        for (let i = 0; i < body.length; i++) {
            if (body[i].type === "ImportDeclaration") lastImportIdx = i;
        }
        body.splice(lastImportIdx + 1, 0, ...importStmts);
    }

    if (consumeAst) {
        const resolvedConsume = replacePlaceholders(consumeAst, replacements);
        const consumeStmts = resolvedConsume.type === "Program" ? resolvedConsume.body : [resolvedConsume];
        let insertIdx = body.findIndex(
            (n) =>
                (n.type === "VariableDeclaration" && n.declarations?.[0]?.id?.name === "port") ||
                (n.type === "ExpressionStatement" && n.expression?.callee?.name === "serve") ||
                n.type === "ExportDefaultDeclaration"
        );
        if (insertIdx === -1) insertIdx = body.length;
        body.splice(insertIdx, 0, ...consumeStmts);
    }

    return { ...ast, body };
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
        const leftJs = editors.left.getValue();

        try {
            const ast = parse(leftJs, { ecmaVersion: "latest", sourceType: "module" });
            const hookedAst = hookFolderAndFile(ast, leftJs, state);
            const jsCode = printWithLayout(hookedAst, {});
            editors.right.setLanguage("javascript");
            editors.right.setValue(jsCode);
            const fileLabel = state.fileName === "endpoints" ? "endPoints.js" : "routes.js";
            document.getElementById("selectedKeyId").textContent = `${state.groupLabel} + ./${state.folderName}/${fileLabel}`;
            setStatus(`${countLines(jsCode)} lines`, "success");
            updateLeftFooter("valid JS");
            updateRightFooter(jsCode, "hooked");
        } catch (err) {
            setStatus("parse error", "danger");
            const errorText = `// Error hooking snippet:\n// ${err.message}`;
            editors.right.setValue(errorText);
            updateLeftFooter("invalid JS");
            updateRightFooter(errorText, "error");
        }
    },

    copyJsAction: (_event, matchElement) => {
        copyWithFeedback(context.editors.right.getValue(), matchElement);
    }
};

export default actions;
