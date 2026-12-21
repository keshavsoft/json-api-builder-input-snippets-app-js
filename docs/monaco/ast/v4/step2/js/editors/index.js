import MonacoEditor from "../../monaco/MonacoEditor.js";

const createEditor = (elementId, value, language, readOnly = false) =>
    new MonacoEditor({
        elementId,
        language,
        value,
        options: { readOnly }
    }).initialize();

const startFunc = async ({ leftAstText, leftLayoutText, rightAstText }) => {
    const [leftAst, leftLayout, rightAst, rightJs] = await Promise.all([
        createEditor("leftAstEditorId", leftAstText, "json", true),
        createEditor("leftLayoutEditorId", leftLayoutText, "json", true),
        createEditor("rightAstEditorId", rightAstText, "json", false),
        createEditor("rightJsEditorId", "", "javascript", true)
    ]);

    return { leftAst, leftLayout, rightAst, rightJs };
};

export default startFunc;
