import printWithLayout from "../printWithLayout.js";

const channel = new BroadcastChannel("ks-app-js-v2");
let context = {};

const countLines = (text) => (text === "" ? 0 : text.split(/\r?\n/).length);

const updateLeftFooter = (validityText = null) => {
    const { editors, state } = context;
    const footerEl = document.getElementById("leftEditorFooterId");
    if (!footerEl || !editors?.left) return;
    const text = editors.left.getValue();
    const modeLabel = state.activeTab === "ast" ? "AST (ESTree JSON)" : "Layout JSON";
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
    footerEl.innerHTML = `<span>${modeLabel} · ${state.activeFlavor}</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(text)} lines · ${text.length} chars</span><span class="${statusClass}">${status}</span></span>`;
};

const updateRightFooter = (jsText, statusText) => {
    const { state } = context;
    const footerEl = document.getElementById("rightEditorFooterId");
    if (!footerEl) return;
    const isOk = statusText === "built";
    const statusClass = isOk ? "editor-footer-status is-ok" : "editor-footer-status is-err";
    footerEl.innerHTML = `<span>JavaScript · ${state.groupLabel} (${state.activeFlavor})</span><span class="d-inline-flex align-items-center gap-2"><span>${countLines(jsText)} lines · ${jsText.length} chars</span><span class="${statusClass}">${statusText}</span></span>`;
};

const setStatus = (text, tone = "light") => {
    const badge = document.getElementById("statusBadgeId");
    badge.textContent = text;
    badge.className = `badge rounded-pill border match-count-badge text-bg-${tone}`;
};

const saveCurrentBuffer = () => {
    const { editors, state } = context;
    const entry = state.working.get(state.activeFlavor);
    if (!entry) return;
    if (state.activeTab === "ast") entry.astText = editors.left.getValue();
    else entry.layoutText = editors.left.getValue();
};

const renderButtons = () => {
    const { state } = context;
    document.querySelectorAll(".flavor-btn").forEach((btn) => {
        const isActive = btn.dataset.flavor === state.activeFlavor;
        btn.className = isActive
            ? "btn btn-sm btn-primary flavor-btn"
            : "btn btn-sm btn-outline-primary flavor-btn";
    });
    document.getElementById("astTabButtonId").className =
        state.activeTab === "ast" ? "btn btn-primary" : "btn btn-outline-primary";
    document.getElementById("layoutTabButtonId").className =
        state.activeTab === "layout" ? "btn btn-primary" : "btn btn-outline-primary";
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

        saveCurrentBuffer();
        state.activeFlavor = nextFlavor;
        const entry = state.working.get(state.activeFlavor);
        editors.left.setValue(state.activeTab === "ast" ? entry.astText : entry.layoutText);

        const url = new URL(window.location.href);
        url.searchParams.set("flavor", state.activeFlavor);
        window.history.replaceState({}, "", url);

        renderButtons();
        actions.buildJsAction();
    },

    showAstTabAction: () => {
        const { editors, state } = context;
        if (state.activeTab === "ast") return;
        saveCurrentBuffer();
        state.activeTab = "ast";
        editors.left.setValue(state.working.get(state.activeFlavor).astText);
        renderButtons();
        updateLeftFooter();
    },

    showLayoutTabAction: () => {
        const { editors, state } = context;
        if (state.activeTab === "layout") return;
        saveCurrentBuffer();
        state.activeTab = "layout";
        editors.left.setValue(state.working.get(state.activeFlavor).layoutText);
        renderButtons();
        updateLeftFooter();
    },

    buildJsAction: () => {
        const { editors, state } = context;
        saveCurrentBuffer();
        const entry = state.working.get(state.activeFlavor);

        try {
            const ast = JSON.parse(entry.astText);
            const layout = JSON.parse(entry.layoutText);
            const jsCode = printWithLayout(ast, layout);
            editors.right.setLanguage("javascript");
            editors.right.setValue(jsCode);
            const payload = { type: "app-js", ast, layout, js: jsCode, flavor: state.activeFlavor };
            localStorage.setItem("ks-app-js-v2", JSON.stringify(payload));
            channel.postMessage(payload);
            document.getElementById("selectedKeyId").textContent = `${state.groupLabel} · ${state.activeFlavor} → js`;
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
