import bindings from "./bindings.json" with { type: "json" };
import actions from "./actions.js";

const startFunc = ({ editors, state }, container = document.body) => {
    actions.setContext({ editors, state });
    window.ks.domPrimitive.bindings.bindEvents(container, bindings, actions);
};

export default startFunc;
