import printWithLayout from "../printWithLayout.js";

let context = {};

const countLines = (text) => (text === "" ? 0 : text.split(/\r?\n/).length);

const updateLeftFooter = (validityText = null) => {
    const { editors, state } = context;
    const footerEl = document.getElementById("leftEditorFooterId");
    if (!footerEl || !editors?.left) return;
    const text = editors.left.getValue();
    let status = validityText;
    if (!status) {
        try {
            JSON.parse(text);
            status = "valid JSON";
        } catch {
            status = "invalid JSON";
        }
    }
    const isOk = status === "valid JSON";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>AST (ESTree JSON) · ${state.activeKey}</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines · ${text.length} chars</span><span class="${statusClass}">${status}</span></span>`;
};

const updateRightFooter = (jsText, statusText) => {
    const { state } = context;
    const footerEl = document.getElementById("rightEditorFooterId");
    if (!footerEl) return;
    const isOk = statusText === "built";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>JavaScript · ${state.groupLabel} (${state.activeKey})</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(jsText)} lines · ${jsText.length} chars</span><span class="${statusClass}">${statusText}</span></span>`;
};

const setStatus = (text, tone = "light") => {
    const badge = document.getElementById("statusBadgeId");
    badge.textContent = text;
    badge.className = `badge rounded-pill border match-count-badge text-bg-${tone}`;
};

const saveCurrentBuffer = () => {
    const { editors, state } = context;
    if (!state.activeKey) return;
    state.working.set(state.activeKey, editors.left.getValue());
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

    selectSnippetAction: (_event, matchElement) => {
        const nextKey = matchElement.value;
        const { editors, state } = context;
        if (!nextKey || nextKey === state.activeKey) return;

        saveCurrentBuffer();
        state.activeKey = nextKey;
        editors.left.setValue(state.working.get(state.activeKey) ?? "");

        const url = new URL(window.location.href);
        url.searchParams.set("snippet", state.activeKey);
        window.history.replaceState({}, "", url);

        actions.buildJsAction();
    },

    buildJsAction: () => {
        const { editors, state } = context;
        saveCurrentBuffer();
        const astText = state.working.get(state.activeKey) ?? "";

        try {
            const ast = JSON.parse(astText);
            const jsCode = printWithLayout(ast, {});
            editors.right.setLanguage("javascript");
            editors.right.setValue(jsCode);
            document.getElementById("selectedKeyId").textContent = `${state.groupLabel} · ${state.activeKey} → js`;
            const lineCount = countLines(jsCode);
            setStatus(`${lineCount} lines`, "success");
            updateLeftFooter("valid JSON");
            updateRightFooter(jsCode, "built");
        } catch (err) {
            setStatus("invalid json", "danger");
            const errorText = `// Error building JS:\n// ${err.message}`;
            editors.right.setValue(errorText);
            updateLeftFooter("invalid JSON");
            updateRightFooter(errorText, "build error");
        }
    },

    copyJsAction: (_event, matchElement) => {
        copyWithFeedback(context.editors.right.getValue(), matchElement);
    }
};

export default actions;
