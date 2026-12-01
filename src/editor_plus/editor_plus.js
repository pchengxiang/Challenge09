

import { renderHighlights } from "./highlight_renderer.js";
import { loadHighlightDialog } from "./dialog_loader.js";
import { initHighlightDialog } from "./keyword_dialog/dialog.js";
import { keywordManager } from "./keyword_manager.js";
import { scanText } from "./text_scanner.js";

var editor = document.querySelector("#knot-content")
var layer = document.querySelector("#highlight-layer")

export async function initEditorPlus(textarea, layer) {

    await keywordManager.init();

    await loadHighlightDialog();

    const dialog = initHighlightDialog();

    function update() {
        const text = textarea.value;
        const keywords = keywordManager.getKeywords();

        const matches = scanText(text, keywords);

        renderHighlights(layer, text, matches);
    }

    textarea.addEventListener("input", update);

    document.querySelector("#keyword-list").addEventListener("input", update);

    textarea.addEventListener("scroll", () => {
        layer.scrollTop = textarea.scrollTop;
        layer.scrollLeft = textarea.scrollLeft;
    });

    update();

    return {
        openDialog() {
            dialog.open();
        }
    };
}
