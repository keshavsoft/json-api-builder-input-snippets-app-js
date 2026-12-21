import leftEditor from "./left/index.js";
import rightEditor from "./right/index.js";

const startFunc = async (initialValue = "") => {
    const [left, right] = await Promise.all([
        leftEditor(initialValue),
        rightEditor("")
    ]);

    return { left, right };
};

export default startFunc;
