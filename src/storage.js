
import { Knot } from "./knot.js";

const DB_NAME = "ScriptCreatorDB";
const DB_VERSION = 1;
const STORE_NAME = "knots_store";

const ACTIVE_KEY = "__active_project__";
const LEGACY_KEY = "root_data";

export class KnotStorage {

    // ==========================================
    // 1. 基礎資料庫操作
    // ==========================================

    static async requestPersistentStorage() {
        if (navigator.storage?.persist) {
            const persisted = await navigator.storage.persisted();

            if (!persisted) {
                await navigator.storage.persist();
            }
        }
    }

    static openDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME);
                }
            };

            request.onsuccess = (event) => {
                resolve(event.target.result);
            };

            request.onerror = (event) => {
                reject(event.target.error);
            };
        });
    }

    // ==========================================
    // 2. 儲存專案
    // ==========================================

    static async saveProject(projectId, root, metadata = {}) {

        const db = await this.openDB();

        const payload = {
            projectId,
            projectName: metadata.projectName || "未命名劇本",
            updatedAt: new Date().toISOString(),
            settings: metadata.settings || {},
            tree: JSON.parse(JSON.stringify(root))
        };

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readwrite"
            );

            const store = transaction.objectStore(STORE_NAME);

            store.put(payload, `project:${projectId}`);

            transaction.oncomplete = () => {
                db.close();
                resolve();
            };

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };

            transaction.onabort = () => {
                db.close();
                reject(transaction.error);
            };
        });
    }

    // ==========================================
    // 3. 建立新專案
    // ==========================================

    static async createProject(projectName) {

        const projectId = crypto.randomUUID();

        const root = new Knot("root", false);

        const metadata = {
            projectId,
            projectName,
            settings: {}
        };

        await this.saveProject(
            projectId,
            root,
            metadata
        );

        await this.setActiveProjectId(projectId);

        return {
            root,
            metadata
        };
    }

    // ==========================================
    // 4. 取得所有專案
    // ==========================================

    static async getProjects() {

        const db = await this.openDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readonly"
            );

            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();

            request.onsuccess = () => {

                const projects = request.result
                    .filter(item =>
                        item?.projectId &&
                        item?.tree
                    )
                    .sort((a, b) =>
                        new Date(b.updatedAt) -
                        new Date(a.updatedAt)
                    );

                resolve(projects);
            };

            transaction.oncomplete = () => db.close();

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };
        });
    }

    // ==========================================
    // 5. 讀取指定專案
    // ==========================================

    static async loadProject(projectId) {

        const db = await this.openDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readonly"
            );

            const store = transaction.objectStore(STORE_NAME);

            const request = store.get(`project:${projectId}`);

            request.onsuccess = () => {

                const data = request.result;

                if (!data) {
                    resolve(null);
                    return;
                }

                const { tree, ...metadata } = data;

                resolve({
                    root: Knot.fromJSON(tree),
                    metadata
                });
            };

            transaction.oncomplete = () => db.close();

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };
        });
    }

    // ==========================================
    // 6. 目前使用的專案
    // ==========================================

    static async setActiveProjectId(projectId) {

        const db = await this.openDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readwrite"
            );

            const store = transaction.objectStore(STORE_NAME);

            store.put(
                {
                    type: "system",
                    projectId
                },
                ACTIVE_KEY
            );

            transaction.oncomplete = () => {
                db.close();
                resolve();
            };

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };
        });
    }

    static async getActiveProjectId() {

        const db = await this.openDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readonly"
            );

            const store = transaction.objectStore(STORE_NAME);

            const request = store.get(ACTIVE_KEY);

            request.onsuccess = () => {
                resolve(request.result?.projectId || null);
            };

            transaction.oncomplete = () => db.close();

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };
        });
    }

    // ==========================================
    // 7. 刪除專案
    // ==========================================

    static async deleteProject(projectId) {

        const db = await this.openDB();

        return new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readwrite"
            );

            const store = transaction.objectStore(STORE_NAME);

            store.delete(`project:${projectId}`);

            transaction.oncomplete = () => {
                db.close();
                resolve();
            };

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };
        });
    }

    // ==========================================
    // 8. 舊資料遷移
    // ==========================================

    static async migrateLegacyProject() {

        const projects = await this.getProjects();

        if (projects.length > 0) return;

        const db = await this.openDB();

        const legacy = await new Promise((resolve, reject) => {

            const transaction = db.transaction(
                [STORE_NAME],
                "readonly"
            );

            const request = transaction
                .objectStore(STORE_NAME)
                .get(LEGACY_KEY);

            request.onsuccess = () => resolve(request.result);

            transaction.oncomplete = () => db.close();

            transaction.onerror = () => {
                db.close();
                reject(transaction.error);
            };
        });

        if (!legacy) return;

        // 舊版曾經可能把完整 payload 再包裝一次
        let data = legacy;

        if (data.tree?.tree) {
            data = data.tree;
        }

        const tree = data.tree;

        if (!tree) {
            console.warn("舊專案缺少 tree，無法遷移");
            return;
        }

        const projectId = crypto.randomUUID();

        const metadata = {
            projectId,
            projectName: data.projectName || "未命名劇本",
            settings: data.settings || {}
        };

        await this.saveProject(
            projectId,
            Knot.fromJSON(tree),
            metadata
        );

        await this.setActiveProjectId(projectId);

        // 遷移成功後才清除舊資料
        const cleanupDB = await this.openDB();

        await new Promise((resolve, reject) => {

            const transaction = cleanupDB.transaction(
                [STORE_NAME],
                "readwrite"
            );

            transaction.objectStore(STORE_NAME).delete(LEGACY_KEY);

            transaction.oncomplete = () => {
                cleanupDB.close();
                resolve();
            };

            transaction.onerror = () => {
                cleanupDB.close();
                reject(transaction.error);
            };
        });
    }
}
