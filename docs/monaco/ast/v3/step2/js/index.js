import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";
import actions from "./addListeners/actions.js";

import snippetsJson from "https://keshavsoft.github.io/json-api-builder-input-snippets-app-js/json/v1/snippets.json" with { type: "json" };

const createState = () => ({
    folderName: "api",
    fileName: "routes",
    groupLabel: "app.js",
    ast: null,
    layout: {},
    flavor: "simple",
    snippets: snippetsJson
});

const start = async () => {
    const state = createState();
    let initialText = "// Build app.js in Step 1 first";

    try {
        const saved = JSON.parse(localStorage.getItem("ks-app-js-v2") || "null");
        if (saved?.ast) {
            state.ast = saved.ast;
            state.layout = saved.layout ?? {};
            state.flavor = saved.flavor ?? "simple";
            initialText = saved.js ?? initialText;
        }
    } catch {
        // ignore storage errors
    }

    const editorInstances = await editors(initialText);
    addListeners({ editors: editorInstances, state });
    actions.buildJsAction();

    const channel = new BroadcastChannel("ks-app-js-v2");
    channel.onmessage = (event) => {
        const { type, ast, layout, js, flavor } = event.data ?? {};
        if (type !== "app-js" || !ast) return;
        state.ast = ast;
        state.layout = layout ?? {};
        state.flavor = flavor ?? "simple";
        if (js) editorInstances.left.setValue(js);
        actions.buildJsAction();
    };
};

start().catch(console.error);
