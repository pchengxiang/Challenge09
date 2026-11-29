
export function initHighlightDialog() {
    const dialog = document.querySelector("#highlight-dialog");

    const closeButton = document.querySelector("#close-highlight-dialog");

    closeButton.addEventListener("click", () => {
        dialog.close();
    });

    return {
        open() {
            dialog.showModal();
        },

        close() {
            dialog.close();
        }
    };
}
