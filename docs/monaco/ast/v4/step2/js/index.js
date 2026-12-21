import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";

import snippetsJson from "https://keshavsoft.github.io/json-api-builder-input-snippets-app-js/json/v2/snippets.json" with { type: "json" };

const createState = () => ({
    folderName: "api",
    fileName: "routes",
    flavor: "simple",
    leftAst: null,
    leftLayout: {},
    rightAst: null,
    rightLayout: {},
    snippets: snippetsJson
});

const start = async () => {
    const state = createState();

    try {
        const saved = JSON.parse(localStorage.getItem("ks-app-js-v2") || "null");
        if (saved?.ast) {
            state.leftAst = saved.ast;
            state.leftLayout = saved.layout ?? {};
            state.rightAst = structuredClone(saved.ast);
            state.rightLayout = structuredClone(saved.layout ?? {});
            state.flavor = saved.flavor ?? "simple";
        }
    } catch {
        // ignore storage errors
    }

    const leftAstText = state.leftAst ? JSON.stringify(state.leftAst, null, 2) : "// Build app.js in Step 1 first";
    const leftLayoutText = JSON.stringify(state.leftLayout, null, 2);
    const rightAstText = state.rightAst ? JSON.stringify(state.rightAst, null, 2) : "";

    const editorInstances = await editors({ leftAstText, leftLayoutText, rightAstText });
    addListeners({ editors: editorInstances, state });

    const channel = new BroadcastChannel("ks-app-js-v2");
    channel.onmessage = (event) => {
        const { type, ast, layout, flavor } = event.data ?? {};
        if (type !== "app-js" || !ast) return;
        state.leftAst = ast;
        state.leftLayout = layout ?? {};
        state.rightAst = structuredClone(ast);
        state.rightLayout = structuredClone(layout ?? {});
        state.flavor = flavor ?? "simple";

        editorInstances.leftAst.setValue(JSON.stringify(ast, null, 2));
        editorInstances.leftLayout.setValue(JSON.stringify(layout ?? {}, null, 2));
        editorInstances.rightAst.setValue(JSON.stringify(ast, null, 2));
        editorInstances.rightJs.setValue("");
    };
};

start().catch(console.error);
