export async function loadHighlightDialog() {
    const response = await fetch(
        "./src/editor_plus/keyword_dialog/dialog.html"
    );

    if (!response.ok) {
        throw new Error("Highlight Dialog 載入失敗");
    }

    const html = await response.text();

    document.querySelector("#dialog-container").innerHTML = html;
}
