import editors from "./editors/index.js";
import addListeners from "./addListeners/index.js";
import actions from "./addListeners/actions.js";

import templatesJson from 'https://keshavsoft.github.io/json-api-builder-input-templates-app-js/json/v1/templates.json' with { type: 'json' };

const start = async () => {
    const editorInstances = await editors(templatesJson);
    // addListeners({ editors: editorInstances, state });
    // actions.buildJsAction();
};

start().catch(console.error);
