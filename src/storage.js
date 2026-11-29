
import { Knot } from "./knot.js";

const STORAGE_KEY = "script_creator_data";

export class KnotStorage {

    // 儲存
    static save(root) {
        const json = JSON.stringify(root);

        localStorage.setItem(STORAGE_KEY, json);
    }

    // 載入
    static load() {
        const json = localStorage.getItem(STORAGE_KEY);

        if (!json) {
            return new Knot("root", false);
        }

        const data = JSON.parse(json);

        return Knot.fromJSON(data);
    }

    // 清除
    static clear() {
        localStorage.removeItem(STORAGE_KEY);
    }
}
