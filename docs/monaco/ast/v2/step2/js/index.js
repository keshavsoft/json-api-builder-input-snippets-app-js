import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";
import actions from "./addListeners/actions.js";

import snippetsJson from "https://keshavsoft.github.io/json-api-builder-input-snippets-app-js/json/v1/snippets.json" with { type: "json" };

const DEFAULT_APP_JS = `import { Hono } from "hono";

const app = new Hono();

export default app;
`;

const createState = () => ({
    folderName: "api",
    fileName: "routes",
    groupLabel: "app.js",
    snippets: snippetsJson
});

const start = async () => {
    const state = createState();
    let initialText = DEFAULT_APP_JS;

    try {
        const saved = JSON.parse(localStorage.getItem("ks-app-js-v2") || "null");
        if (saved?.js) {
            initialText = saved.js;
        }
    } catch {
        // ignore storage errors
    }

    const editorInstances = await editors(initialText);
    addListeners({ editors: editorInstances, state });
    actions.buildJsAction();

    const channel = new BroadcastChannel("ks-app-js-v2");
    channel.onmessage = (event) => {
        const { type, js } = event.data ?? {};
        if (type !== "app-js" || !js) return;
        editorInstances.left.setValue(js);
        actions.buildJsAction();
    };
};

start().catch(console.error);
