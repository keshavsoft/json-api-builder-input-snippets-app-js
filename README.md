# templates-app-js

> Complete Hono app.js ASTs for KeshavSoft JSON API Builder.

**Hono · ESTree · JSON · ESM**

## Why this package exists

The JSON API Builder generates JavaScript from structured AST data. This package owns the complete **app templates** file structure. App, Routes and Endpoints are maintained independently so changes to one file type do not require unrelated template changes.

## Included variations

The application entry point. The `simple` variant exports the Hono app directly; `sendInput` provides a wrapper that accepts input.

| Variation | AST | Layout |
|---|---|---|
| `simple` | `simple/simple.estree.json` | `simple/simple.layout.json` |
| `sendInput` | `sendInput/sendInput.estree.json` | `sendInput/sendInput.layout.json` |

## Install

```bash
npm install @keshavsoft/templates-app-js
```

## Usage

```js
import templates from "@keshavsoft/templates-app-js";

console.log(templates.technology);
console.log(templates.templates);
console.log(templates.layouts);
```

The default export exposes the ASTs under `templates` and their formatting metadata under `layouts`.

## File formats

- `.estree.json` is the machine-readable ESTree structure.
- `.layout.json` stores formatting metadata used when generating readable JavaScript.
- This package provides AST and layout data; it does not run a Hono server.

## Explore

- [Documentation home](https://keshavsoft.github.io/templates-app-js/)
- [Monaco Studio](https://keshavsoft.github.io/templates-app-js/monaco/)
- [JSON bundle](https://keshavsoft.github.io/templates-app-js/json/v4/index.json)

## Related template packages

- [templates-route-js](https://github.com/keshavsoft/templates-route-js)
- [templates-endpoints-js](https://github.com/keshavsoft/templates-endpoints-js)

## Related snippet packages

- [snippets-app-js](https://github.com/keshavsoft/snippets-app-js)
- [snippets-route-js](https://github.com/keshavsoft/snippets-route-js)
- [snippets-endpoints-js](https://github.com/keshavsoft/snippets-endpoints-js)

## Source provenance

Both App AST/layout pairs are carried forward from V4 of the original templates repository.

## Development

```bash
npm test
npm run check:json
```

Requires Node.js 20.10 or later. ESM package.

## Links

- [GitHub](https://github.com/keshavsoft/templates-app-js)
- [npm](https://www.npmjs.com/package/@keshavsoft/templates-app-js)
- [Issues](https://github.com/keshavsoft/templates-app-js/issues)

## License

MIT.
# json-api-builder-input-templates-app-js
# json-api-builder-input-templates-endpoints-js
# json-api-builder-input-snippets-app-js
