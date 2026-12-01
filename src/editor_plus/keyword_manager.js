import { loadKeywords, saveKeywords } from "./keywordStorage.js";

const STORAGE_KEY = "editor_keywords";

export class keywordManager {
    static keywords = [];
    static initialized = false;

    static async init() {
        if (!this.initialized) {
            const keywords = await loadKeywords(STORAGE_KEY);
            this.keywords = Array.isArray(keywords) ? keywords : [];
            this.initialized = true;
        }
        return this.keywords;
    }

    static getKeywords() {
        return this.keywords;
    }

    static async setKeywords(words) {
        this.keywords = (Array.isArray(words) ? words : [])
            .filter(item => item && typeof item.word === "string" && item.word.trim())
            .map(item => ({ word: item.word.trim(), type: item.type || "character" }));
        await saveKeywords(this.keywords);
        return this.keywords;
    }

    static async setKeyword(word) {
        return this.setKeywords([...this.keywords, word]);
    }
}
