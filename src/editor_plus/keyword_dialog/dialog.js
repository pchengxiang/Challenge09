import { keywordManager } from "../keyword_manager.js";

export function initHighlightDialog() {
    const keywordList = document.querySelector("#keyword-list");
    const closeBtn = document.querySelector("#close-highlight-dialog");
    const dialog = document.querySelector("#highlight-dialog");
    function initRow() {
    const keywords = keywordManager.getKeywords() ?? [];

    // 如果沒有資料，建立第一列
    if (keywordList.querySelectorAll(".keyword-row").length === 0) {
        keywordList.innerHTML = `<div class="keyword-row">
            <input
                type="text"
                id="keyword-input"
                placeholder="輸入關鍵字"
            >

            <select id="keyword-type">
                <option value="character">人物</option>
                <option value="location">地點</option>
                <option value="event">事件</option>
                <option value="organization">組織</option>
                <option value="item">物品</option>
                <option value="plot">劇情</option>
            </select>

            <button class="delete-keyword" hidden>刪除</button>
        </div>`;
    }

    const rows = [...keywordList.querySelectorAll(".keyword-row")];

    // 保留第一列，移除其他舊列
    rows.slice(1).forEach(row => row.remove());

    // 第一列還原第一筆資料
    const firstRow = rows[0];

    firstRow.querySelector("input").value = keywords[0]?.word ?? "";
    firstRow.querySelector("select").value = keywords[0]?.type ?? "character";
    firstRow.querySelector(".delete-keyword").hidden = true;

    // 還原剩餘資料
    keywords.slice(1).forEach(keyword => {
        createRow(keyword);
    });

    // 最後補一列空白
    if (keywords.length > 0) {
        createRow();
    }
}
    function createRow(data= null) {
        const firstRow = keywordList.querySelector(".keyword-row");
        const newRow = firstRow.cloneNode(true);
        
     newRow.querySelector("input").value = data?.word ?? "";
    newRow.querySelector("select").value = data?.type ?? "character";
        
        newRow.querySelector(".delete-keyword").hidden = false;
        
        keywordList.appendChild(newRow);

         return newRow;
    }

    function updateRows() {
        const rows = [...keywordList.querySelectorAll(".keyword-row")];

        const filledRows = rows.filter(row => {
            return row.querySelector("input").value.trim() !== "";
        });

        const emptyRows = rows.filter(row => {
            return row.querySelector("input").value.trim() === "";
        });

        
        keywordManager.setKeywords(rows.map((row)=>{
            return {word:row.querySelector("input").value.trim(), type:row.querySelector("select").value}
        }))

        // 只保留一列空白輸入欄
        emptyRows.slice(1).forEach(row => row.remove());

        // 如果全部填滿，就新增一列
        if (emptyRows.length === 0) {
            createRow();
        }
    }

    keywordList.addEventListener("input", updateRows);

    keywordList.addEventListener("click", event => {
        if (!event.target.matches(".delete-keyword")) return;

        event.target.closest(".keyword-row").remove();
        updateRows();
    });

    closeBtn.addEventListener("click", () => {
        dialog.close();
    });

    return {
        open() {
            initRow();
            dialog.showModal();
        },

        close() {
            dialog.close();
        },

        getKeywords() {
    return keywordManager.getKeywords();
}
    };
}
