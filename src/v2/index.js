import guidelines from "./guidelines.json" with { type: "json" };
import endpointsConsumeSendInput from "./hono/endpoints/consume/sendInput.estree.json" with { type: "json" };
import endpointsImportSendInput from "./hono/endpoints/import/sendInput.estree.json" with { type: "json" };
import routesConsumeSendInput from "./hono/routes/consume/sendInput.estree.json" with { type: "json" };
import routesConsumeSimple from "./hono/routes/consume/simple.estree.json" with { type: "json" };
import routesImportSendInput from "./hono/routes/import/sendInput.estree.json" with { type: "json" };
import routesImportSimple from "./hono/routes/import/simple.estree.json" with { type: "json" };

export default Object.freeze({
    technology: "hono",
    guidelines: Object.freeze(guidelines),
    endpoints: Object.freeze({
        consume: Object.freeze({
            sendInput: endpointsConsumeSendInput
        }),
        import: Object.freeze({
            sendInput: endpointsImportSendInput
        })
    }),
    routes: Object.freeze({
        consume: Object.freeze({
            simple: routesConsumeSimple,
            sendInput: routesConsumeSendInput
        }),
        import: Object.freeze({
            simple: routesImportSimple,
            sendInput: routesImportSendInput
        })
    })
});
