import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";
import actions from "./addListeners/actions.js";

import templatesJson from 'https://keshavsoft.github.io/json-api-builder-input-templates-app-js/json/v1/templates.json' with { type: 'json' };

const createState = (bundle) => {
    const flavors = Object.keys(bundle.estrees ?? {});
    const urlFlavor = new URLSearchParams(window.location.search).get("flavor");
    const activeFlavor = flavors.includes(urlFlavor) ? urlFlavor : (flavors[0] ?? "simple");

    const working = new Map(
        flavors.map((flavor) => [
            flavor,
            {
                astText: JSON.stringify(bundle.estrees[flavor], null, 2),
                layoutText: JSON.stringify(bundle.layouts?.[flavor] ?? {}, null, 2)
            }
        ])
    );

    return {
        activeFlavor,
        activeTab: "ast",
        groupLabel: bundle.technology ?? "app.js",
        working
    };
};

const renderFlavorButtons = (state) => {
    const navEl = document.getElementById("flavorNavId");
    if (!navEl) return;

    navEl.innerHTML = Array.from(state.working.keys())
        .map((flavor) => {
            const isActive = flavor === state.activeFlavor;
            const cls = isActive ? "btn btn-sm btn-primary flavor-btn" : "btn btn-sm btn-outline-primary flavor-btn";
            return `<button type="button" class="${cls}" data-flavor="${flavor}">${flavor}</button>`;
        })
        .join("");
};

const start = async () => {
    const state = createState(templatesJson);
    renderFlavorButtons(state);
    const initialText = state.working.get(state.activeFlavor)?.astText ?? "";
    const editorInstances = await editors(initialText);
    addListeners({ editors: editorInstances, state });
    actions.buildJsAction();
};

start().catch(console.error);
