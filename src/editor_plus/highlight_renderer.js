import { TAGS } from "./tags.js";

export function renderHighlights(layer, text, matches) {
    layer.innerHTML = "";

    let cursor = 0;

    for (const match of matches) {
        // 加入關鍵字前面的普通文字
        const normalText = text.slice(cursor, match.start);
        layer.appendChild(document.createTextNode(normalText));

        // 建立高亮元素
        const span = document.createElement("span");
        span.className = `highlight-${match.type}`;
        span.textContent = text.slice(match.start, match.end);
        console.log(match)
        span.style.color = TAGS[match.type]?.color ?? TAGS.character.color;
        layer.appendChild(span);

        cursor = match.end;
    }

    // 加入最後剩餘的普通文字
    layer.appendChild(
        document.createTextNode(text.slice(cursor))
    );
    layer.scrollTop = layer.parentElement?.querySelector("textarea")?.scrollTop ?? layer.scrollTop;
    layer.scrollLeft = layer.parentElement?.querySelector("textarea")?.scrollLeft ?? layer.scrollLeft;
}
