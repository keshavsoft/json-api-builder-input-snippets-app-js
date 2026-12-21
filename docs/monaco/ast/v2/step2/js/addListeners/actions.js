import { parse } from "https://cdn.jsdelivr.net/npm/acorn@8.14.1/+esm";
import printWithLayout from "../printWithLayout.js";

let context = {};

const countLines = (text) => (text === "" ? 0 : text.split(/\r?\n/).length);

const updateLeftFooter = (status = "valid JS") => {
    const { editors, state } = context;
    const footerEl = document.getElementById("leftEditorFooterId");
    if (!footerEl || !editors?.left) return;
    const text = editors.left.getValue();
    const isOk = status === "valid JS";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>JavaScript · ${state.activeFlavor}</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines · ${text.length} chars</span><span class="${statusClass}">${status}</span></span>`;
};

const updateRightFooter = (jsText, statusText) => {
    const { state } = context;
    const footerEl = document.getElementById("rightEditorFooterId");
    if (!footerEl) return;
    const isOk = statusText === "hooked";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>Hooked ${state.groupLabel} · ${state.activeSnippet}</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(jsText)} lines · ${jsText.length} chars</span><span class="${statusClass}">${statusText}</span></span>`;
};

const setStatus = (text, tone = "light") => {
    const badge = document.getElementById("statusBadgeId");
    badge.textContent = text;
    badge.className = `badge rounded-pill border match-count-badge text-bg-${tone}`;
};

const hookSnippetIntoAst = (ast, snippetAst, snippetKey) => {
    const body = [...(ast.body ?? [])];
    const snippetStmts = snippetAst?.type === "Program" ? snippetAst.body : [snippetAst];

    if (snippetKey.includes("/import/")) {
        let lastImportIdx = -1;
        for (let i = 0; i < body.length; i++) {
            if (body[i].type === "ImportDeclaration") lastImportIdx = i;
        }
        body.splice(lastImportIdx + 1, 0, ...snippetStmts);
    } else {
        let insertIdx = body.findIndex(
            (n) =>
                (n.type === "VariableDeclaration" && n.declarations?.[0]?.id?.name === "port") ||
                (n.type === "ExpressionStatement" && n.expression?.callee?.name === "serve") ||
                n.type === "ExportDefaultDeclaration"
        );
        if (insertIdx === -1) insertIdx = body.length;
        body.splice(insertIdx, 0, ...snippetStmts);
    }

    return { ...ast, body };
};

const renderButtons = () => {
    const { state } = context;
    document.querySelectorAll(".flavor-btn").forEach((btn) => {
        const isActive = btn.dataset.flavor === state.activeFlavor;
        btn.className = isActive
            ? "btn btn-sm btn-primary flavor-btn"
            : "btn btn-sm btn-outline-primary flavor-btn";
    });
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

    selectFlavorAction: (_event, matchElement) => {
        const nextFlavor = matchElement.dataset.flavor;
        const { editors, state } = context;
        if (!nextFlavor || nextFlavor === state.activeFlavor) return;

        state.working.set(state.activeFlavor, editors.left.getValue());
        state.activeFlavor = nextFlavor;
        editors.left.setValue(state.working.get(state.activeFlavor) ?? "");
        renderButtons();
        actions.buildJsAction();
    },

    selectSnippetAction: (_event, matchElement) => {
        const nextSnippet = matchElement.value;
        const { state } = context;
        if (!nextSnippet || nextSnippet === state.activeSnippet) return;
        state.activeSnippet = nextSnippet;
        actions.buildJsAction();
    },

    buildJsAction: () => {
        const { editors, state } = context;
        const leftJs = editors.left.getValue();
        state.working.set(state.activeFlavor, leftJs);

        try {
            const ast = parse(leftJs, { ecmaVersion: "latest", sourceType: "module" });
            const snippetAst = state.snippets.get(state.activeSnippet);
            const hookedAst = snippetAst ? hookSnippetIntoAst(ast, snippetAst, state.activeSnippet) : ast;
            const jsCode = printWithLayout(hookedAst, {});
            editors.right.setLanguage("javascript");
            editors.right.setValue(jsCode);
            document.getElementById("selectedKeyId").textContent = `${state.groupLabel} + ${state.activeSnippet}`;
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
