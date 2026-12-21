import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";
import actions from "./addListeners/actions.js";

import templatesJson from "../../../json/v1/templates.json" with { type: "json" };

const flattenSnippets = (bundle) => {
    const entries = [];
    for (const target of ["endpoints", "routes"]) {
        const actionsObj = bundle[target] ?? {};
        for (const [actionName, flavorsObj] of Object.entries(actionsObj)) {
            for (const [flavorName, ast] of Object.entries(flavorsObj ?? {})) {
                const key = `${target}/${actionName}/${flavorName}`;
                entries.push([key, JSON.stringify(ast, null, 2)]);
            }
        }
    }
    return entries;
};

const createState = (bundle) => {
    const entries = flattenSnippets(bundle);
    const keys = entries.map(([k]) => k);
    const urlSnippet = new URLSearchParams(window.location.search).get("snippet");
    const activeKey = keys.includes(urlSnippet) ? urlSnippet : (keys[0] ?? "");

    return {
        activeKey,
        groupLabel: bundle.technology ?? "hono",
        working: new Map(entries)
    };
};

const renderSnippetOptions = (state) => {
    const selectEl = document.getElementById("snippetSelectId");
    if (!selectEl) return;

    selectEl.innerHTML = Array.from(state.working.keys())
        .map((key) => `<option value="${key}" ${key === state.activeKey ? "selected" : ""}>${key}</option>`)
        .join("");
};

const start = async () => {
    const state = createState(templatesJson);
    renderSnippetOptions(state);
    const initialText = state.working.get(state.activeKey) ?? "";
    const editorInstances = await editors(initialText);
    addListeners({ editors: editorInstances, state });
    actions.buildJsAction();
};

start().catch(console.error);
