class MonacoEditor {
    static monacoPromise = null;

    constructor({
        elementId,
        language = "json",
        value = "",
        theme = "vs",
        options = {}
    }) {
        if (!elementId) {
            throw new Error("MonacoEditor requires an elementId.");
        }

        this.elementId = elementId;
        this.container = document.getElementById(elementId);

        if (!this.container) {
            throw new Error(`Monaco container not found: ${elementId}`);
        }

        this.language = language;
        this.value = value;
        this.theme = theme;
        this.options = options;
        this.editor = null;
        this.model = null;
        this.monaco = null;
    }

    static loadMonaco() {
        if (!this.monacoPromise) {
            this.monacoPromise = new Promise((resolve, reject) => {
                if (!window.require) {
                    reject(new Error("Monaco AMD loader is missing. Check loader.js in index.html."));
                    return;
                }

                window.require(["vs/editor/editor.main"], () => {
                    resolve(window.monaco);
                }, reject);
            });
        }

        return this.monacoPromise;
    }

    async initialize() {
        if (this.editor) {
            return this;
        }

        this.monaco = await MonacoEditor.loadMonaco();

        this.monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
            validate: true,
            allowComments: false,
            enableSchemaRequest: false
        });

        this.model = this.monaco.editor.createModel(this.value, this.language);

        this.editor = this.monaco.editor.create(this.container, {
            model: this.model,
            theme: this.theme,
            automaticLayout: true,
            minimap: { enabled: false },
            formatOnPaste: true,
            formatOnType: true,
            scrollBeyondLastLine: false,
            tabSize: 2,
            ...this.options
        });

        return this;
    }

    getValue() {
        this.#ensureInitialized();
        return this.editor.getValue();
    }

    setValue(value) {
        this.#ensureInitialized();
        this.editor.setValue(value ?? "");
    }

    setLanguage(language) {
        this.#ensureInitialized();
        this.monaco.editor.setModelLanguage(this.model, language);
    }

    focus() {
        this.#ensureInitialized();
        this.editor.focus();
    }

    dispose() {
        if (this.editor) {
            this.editor.dispose();
            this.editor = null;
        }

        if (this.model) {
            this.model.dispose();
            this.model = null;
        }
    }

    #ensureInitialized() {
        if (!this.editor) {
            throw new Error(`Monaco editor "${this.elementId}" has not been initialized.`);
        }
    }
}

export default MonacoEditor;
