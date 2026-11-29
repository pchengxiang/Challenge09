

import { renderText } from "./highlight_renderer.js";

var editor = document.querySelector("#knot-content")
var layer = document.querySelector("#highlight-layer")

export function initEditorPlus(textarea, layer) {

    function update() {
        renderText(layer, textarea.value);
    }

    textarea.addEventListener("input", update);

    textarea.addEventListener("scroll", () => {
        layer.scrollTop = textarea.scrollTop;
        layer.scrollLeft = textarea.scrollLeft;
    });

    update();
}

initEditorPlus(editor, layer)