import { generate, baseGenerator } from "https://cdn.jsdelivr.net/npm/astring@1.9.0/+esm";

const customGenerator = {
    ...baseGenerator,
    ObjectPattern(node, state) {
        state.write("{ ");
        const { properties } = node;
        for (let i = 0; i < properties.length; i++) {
            if (i > 0) state.write(", ");
            this[properties[i].type](properties[i], state);
        }
        state.write(" }");
    },
    ImportDeclaration(node, state) {
        state.write("import ");
        const { specifiers, attributes } = node;
        const { length } = specifiers;
        let i = 0;

        if (length > 0) {
            for (; i < length;) {
                if (i > 0) {
                    state.write(", ");
                }
                const specifier = specifiers[i];
                const type = specifier.type[6];
                if (type === "D") {
                    state.write(specifier.local.name, specifier);
                    i++;
                } else if (type === "N") {
                    state.write("* as " + specifier.local.name, specifier);
                    i++;
                } else {
                    break;
                }
            }

            if (i < length) {
                state.write("{ ");
                for (;;) {
                    const specifier = specifiers[i];
                    const { name } = specifier.imported;
                    state.write(name, specifier);
                    if (name !== specifier.local.name) {
                        state.write(" as " + specifier.local.name);
                    }
                    if (++i < length) {
                        state.write(", ");
                    } else {
                        break;
                    }
                }
                state.write(" }");
            }

            state.write(" from ");
        }

        this.Literal(node.source, state);

        if (attributes && attributes.length > 0) {
            state.write(" with { ");
            for (let j = 0; j < attributes.length; j++) {
                this.ImportAttribute(attributes[j], state);
                if (j < attributes.length - 1) state.write(", ");
            }
            state.write(" }");
        }

        state.write(";");
    }
};

const printWithLayout = (ast, layout = {}) => {
    const {
        indent = "  ",
        lineEnd = "\n",
        leadingBlankLines = 0,
        trailingNewline = false,
        blankLinesBefore = []
    } = layout;

    const options = { indent, lineEnd, generator: customGenerator };

    if (ast?.type !== "Program" || !Array.isArray(ast.body)) {
        return generate(ast, options);
    }

    const parts = ast.body.map((statement, index) => {
        const code = generate(statement, options).trimEnd();
        const gap = index === 0 ? leadingBlankLines : (blankLinesBefore[index] ?? 0);
        const prefix = index === 0 ? lineEnd.repeat(gap) : lineEnd.repeat(1 + gap);
        return prefix + code;
    });

    return parts.join("") + (trailingNewline ? lineEnd : "");
};

export default printWithLayout;
