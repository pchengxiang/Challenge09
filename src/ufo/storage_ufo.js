import { Knot } from "./knot.js";

const API_BASE_URL = "/api/knots"; // 你的後端 API 路徑

export class KnotStorage {
    /**
     * 儲存整棵節點樹到後端 NoSQL 資料庫
     * @param {Knot} root 
     */
    static async save(root) {
        const response = await fetch(API_BASE_URL, {
            method: "POST", // 或 PUT
            headers: {
                "Content-Type": "application/json"
            },
            // JSON.stringify 會自動處理好整棵樹的嵌套結構
            body: JSON.stringify({ tree: root })
        });

        if (!response.ok) {
            throw new Error("儲存至後端失敗");
        }
    }

    /**
     * 從後端載入節點樹
     * @returns {Promise<Knot>}
     */
    static async load() {
        const response = await fetch(API_BASE_URL);

        // 若後端尚未有資料（例如回傳 404 或空物件），建立預設根節點
        if (response.status === 404) {
            return new Knot("root", false);
        }

        if (!response.ok) {
            throw new Error("從後端載入失敗");
        }

        const data = await response.json();
        return data.tree ? Knot.fromJSON(data.tree) : new Knot("root", false);
    }

    /**
     * 清除資料庫內容
     */
    static async clear() {
        await fetch(API_BASE_URL, { method: "DELETE" });
    }
}