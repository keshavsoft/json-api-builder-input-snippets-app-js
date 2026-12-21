import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";
import actions from "./addListeners/actions.js";
import printWithLayout from "./printWithLayout.js";

import appTemplatesJson from "https://keshavsoft.github.io/json-api-builder-input-templates-app-js/json/v1/templates.json" with { type: "json" };
import snippetsJson from "https://keshavsoft.github.io/json-api-builder-input-snippets-app-js/json/v1/templates.json" with { type: "json" };

const flattenSnippets = (bundle) => {
    const map = new Map();
    for (const target of ["endpoints", "routes"]) {
        const actionsObj = bundle[target] ?? {};
        for (const [actionName, flavorsObj] of Object.entries(actionsObj)) {
            for (const [flavorName, ast] of Object.entries(flavorsObj ?? {})) {
                map.set(`${target}/${actionName}/${flavorName}`, ast);
            }
        }
    }
    return map;
};

const createState = () => {
    const flavors = Object.keys(appTemplatesJson.estrees ?? {});
    const activeFlavor = flavors[0] ?? "simple";
    const working = new Map(
        flavors.map((flavor) => [
            flavor,
            printWithLayout(appTemplatesJson.estrees[flavor], appTemplatesJson.layouts?.[flavor] ?? {})
        ])
    );

    const snippets = flattenSnippets(snippetsJson);
    const snippetKeys = Array.from(snippets.keys());
    const activeSnippet = snippetKeys[0] ?? "";

    return {
        activeFlavor,
        activeSnippet,
        groupLabel: "app.js",
        working,
        snippets
    };
};

const renderFlavorButtons = (state) => {
    const navEl = document.getElementById("flavorNavId");
    if (!navEl) return;
    navEl.innerHTML = Array.from(state.working.keys())
        .map((flavor) => {
            const cls = flavor === state.activeFlavor
                ? "btn btn-sm btn-primary flavor-btn"
                : "btn btn-sm btn-outline-primary flavor-btn";
            return `<button type="button" class="${cls}" data-flavor="${flavor}">${flavor}</button>`;
        })
        .join("");
};

const renderSnippetOptions = (state) => {
    const selectEl = document.getElementById("snippetSelectId");
    if (!selectEl) return;
    selectEl.innerHTML = Array.from(state.snippets.keys())
        .map((key) => `<option value="${key}" ${key === state.activeSnippet ? "selected" : ""}>${key}</option>`)
        .join("");
};

const start = async () => {
    const state = createState();
    try {
        const saved = JSON.parse(localStorage.getItem("ks-app-js-v2") || "null");
        if (saved?.js) {
            if (saved.flavor && state.working.has(saved.flavor)) {
                state.activeFlavor = saved.flavor;
            }
            state.working.set(state.activeFlavor, saved.js);
        }
    } catch {
        // ignore storage errors
    }

    renderFlavorButtons(state);
    renderSnippetOptions(state);
    const initialText = state.working.get(state.activeFlavor) ?? "";
    const editorInstances = await editors(initialText);
    addListeners({ editors: editorInstances, state });
    actions.buildJsAction();

    const channel = new BroadcastChannel("ks-app-js-v2");
    channel.onmessage = (event) => {
        const { type, js, flavor } = event.data ?? {};
        if (type !== "app-js" || !js) return;
        if (flavor && state.working.has(flavor)) {
            state.activeFlavor = flavor;
        }
        state.working.set(state.activeFlavor, js);
        editorInstances.left.setValue(js);
        actions.buildJsAction();
    };
};

start().catch(console.error);
