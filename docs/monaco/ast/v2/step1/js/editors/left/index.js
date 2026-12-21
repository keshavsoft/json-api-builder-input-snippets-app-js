import MonacoEditor from "../../../monaco/MonacoEditor.js";

const startFunc = async (initialValue = "") => {
    const value = typeof initialValue === "string"
        ? initialValue
        : JSON.stringify(initialValue ?? "", null, 2);

    const editor = new MonacoEditor({
        elementId: "leftEditorId",
        language: "json",
        value
    });

    return editor.initialize();
};

export default startFunc;
