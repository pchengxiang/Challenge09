
import { Knot } from "./knot.js";
import { KnotStorage } from "./storage.js";
import { initEditorPlus } from "./editor_plus/editor_plus.js";

// ==========================================
// 1. 初始化專案
// ==========================================

// 先處理舊版資料
await KnotStorage.migrateLegacyProject();

// 取得上次使用的專案
let activeProjectId =
    await KnotStorage.getActiveProjectId();

let loadedData = null;

// 嘗試載入上次使用的專案
if (activeProjectId) {
    loadedData = await KnotStorage.loadProject(
        activeProjectId
    );
}

// 如果沒有有效的目前專案，就尋找其他專案
if (!loadedData) {

    const projects = await KnotStorage.getProjects();

    if (projects.length > 0) {

        activeProjectId = projects[0].projectId;

        loadedData = await KnotStorage.loadProject(
            activeProjectId
        );

        await KnotStorage.setActiveProjectId(
            activeProjectId
        );

    } else {

        // 完全沒有專案，建立預設專案
        loadedData = await KnotStorage.createProject(
            "未命名劇本"
        );

        activeProjectId = loadedData.metadata.projectId;
    }
}

// 正式取得目前專案資料
let root = loadedData.root;
let metadata = loadedData.metadata;

let selectedKnotId = null;
let saveTimeout = null;

// ==========================================
// 2. 統一儲存
// ==========================================

async function saveAll() {

    await KnotStorage.saveProject(
        activeProjectId,
        root,
        metadata
    );
}


const knotNameInput = document.querySelector("#knot-name");
const knotContentInput = document.querySelector("#knot-content");
const layer = document.querySelector("#highlight-layer")


knotNameInput.addEventListener("input", saveEditorToKnot);
knotContentInput.addEventListener("input", saveEditorToKnot);

const knotList = document.querySelector("#knot-list");
renderKnots(root, knotList);


// ==========================================
// 2. 編輯器讀寫功能
// ==========================================

function loadKnotToEditor(knot) {
    if (!knot) return;

    selectedKnotId = knot.id;
    knotNameInput.value = knot.name;
    knotContentInput.value = knot.content;
}

function saveEditorToKnot() {
    if (!selectedKnotId) return;

    const knot = root.findKnot(selectedKnotId);
    if (!knot) {
        alert("請選擇knot，再進行更改");
        return;
    }

    knot.renameKnot(knotNameInput.value);
    knot.content = knotContentInput.value;

    clearTimeout(saveTimeout);
    saveTimeout = setTimeout(async () => {
        await saveAll();
    }, 300);
}


// ==========================================
// 3. 節點樹結構操作
// ==========================================

function moveKnot(knotId, newParentId) {
    const knot = root.findKnot(knotId);
    const newParent = root.findKnot(newParentId);

    if (!knot || !newParent) return false;
    if (!knot.canMove) return false;
    if (!newParent.canMove && newParent !== root) return false;
    if (knot.findKnot(newParentId)) return false;

    function findParent(parent, id) {
        for (const child of parent.children) {
            if (child.id === id) return parent;
            const result = findParent(child, id);
            if (result) return result;
        }
        return null;
    }

    const oldParent = findParent(root, knotId);
    if (!oldParent) return false;

    const removed = oldParent.deleteKnot(knotId);
    if (!removed) return false;

    newParent.AddKnot(knot);
    return true;
}


// ==========================================
// 4. 畫面渲染與拖曳事件綁定
// ==========================================

function renderKnots(parent, container) {
    container.innerHTML = "";

    parent.children.forEach(knot => {
        const item = document.createElement("div");
        item.className = "knot-item";
        item.textContent = knot.name;
        item.dataset.id = knot.id;
        item.draggable = knot.canMove;

        if (selectedKnotId === knot.id) {
            item.classList.add("selected");
        }

        item.addEventListener("click", () => {
            loadKnotToEditor(knot);
            // 不知道是什麼意思
            knotContentInput.dispatchEvent(new Event("input"));
            renderKnots(root, knotList);
        });

        container.appendChild(item);

        if (knot.children.length > 0) {
            const children = document.createElement("div");
            children.className = "knot-children";
            renderKnots(knot, children);
            container.appendChild(children);
        }

        item.addEventListener("dragstart", (e) => {
            e.stopPropagation();
            e.dataTransfer.setData("text/plain", knot.id);
        });

        item.addEventListener("dragover", (e) => {
            e.preventDefault();
            e.stopPropagation();
            item.classList.add("drag-over");
        });

        item.addEventListener("dragleave", () => {
            item.classList.remove("drag-over");
        });

        item.addEventListener("drop", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            item.classList.remove("drag-over");

            const draggedId = e.dataTransfer.getData("text/plain");
            if (draggedId === knot.id) return;

            const success = moveKnot(draggedId, knot.id);

            if (success) {
                selectedKnotId = draggedId;
                await saveAll();
                renderKnots(root, knotList);
            }
        });
    });
}


// ==========================================
// 5. 按鈕操作事件綁定
// ==========================================

document.querySelector("#add-knot")
    .addEventListener("click", async () => {
        const knot = new Knot();
        root.AddKnot(knot);

        await saveAll();
        renderKnots(root, knotList);
    });

document.querySelector("#delete-knot")
    .addEventListener("click", async () => {
        if (!selectedKnotId || selectedKnotId === root.id) return;

        function findParent(parent, id) {
            for (const child of parent.children) {
                if (child.id === id) return parent;
                const result = findParent(child, id);
                if (result) return result;
            }
            return null;
        }

        const parent = findParent(root, selectedKnotId);
        if (!parent) return;

        parent.deleteKnot(selectedKnotId);
        selectedKnotId = null;

        await saveAll();
        renderKnots(root, knotList);
    });

document.querySelector("#save_knot")
    .addEventListener("click", async (e) => {
        e.preventDefault();
        clearTimeout(saveTimeout);
        saveEditorToKnot();
        await saveAll();
    });


// ==========================================
// 6. 專案管理 Dialog
// ==========================================

const projectDialog = document.querySelector("#project-dialog");
const projectList = document.querySelector("#project-list");

const projectManageButton = document.querySelector("#project-manage");
const projectCloseButton = document.querySelector("#project-dialog-close");

const createProjectForm = document.querySelector("#create-project-form");
const newProjectNameInput = document.querySelector("#new-project-name");


// ==========================================
// 7. 更新專案列表
// ==========================================

async function renderProjectList() {

    const projects = await KnotStorage.getProjects();

    projectList.innerHTML = "";

    if (projects.length === 0) {

        const empty = document.createElement("p");
        empty.textContent = "目前沒有其他專案";

        projectList.appendChild(empty);
        return;
    }

    projects.forEach(project => {

        const row = document.createElement("div");
        row.className = "project-row";

        // 專案開啟按鈕
        const openButton = document.createElement("button");
        openButton.className = "project-open";

        openButton.textContent = project.projectName;

        // 目前專案標記
        if (project.projectId === activeProjectId) {

            const current = document.createElement("span");
            current.className = "project-current";
            current.textContent = "目前使用";

            row.appendChild(current);
        }

        // 刪除按鈕
        const deleteButton = document.createElement("button");
        deleteButton.className = "project-delete";
        deleteButton.textContent = "刪除";

        openButton.addEventListener("click", async () => {

            if (project.projectId === activeProjectId) {
                projectDialog.close();
                return;
            }

            await switchProject(project.projectId);

            projectDialog.close();
        });

        deleteButton.addEventListener("click", async () => {

            const confirmed = window.confirm(
                `確定刪除「${project.projectName}」嗎？`
            );

            if (!confirmed) return;

            await deleteProjectAndRecover(project.projectId);

            await renderProjectList();
        });

        row.appendChild(openButton);
        row.appendChild(deleteButton);

        projectList.appendChild(row);
    });
}


// ==========================================
// 8. 切換專案
// ==========================================

async function switchProject(projectId) {

    if (projectId === activeProjectId) return;

    // 先將目前編輯器的內容同步回 Knot
    saveEditorToKnot();

    // 取消延遲儲存，改為立即儲存
    clearTimeout(saveTimeout);

    await saveAll();

    // 載入新專案
    const data = await KnotStorage.loadProject(projectId);

    if (!data) {
        alert("找不到指定專案");
        return;
    }

    // 更新目前專案
    root = data.root;
    metadata = data.metadata;
    activeProjectId = projectId;

    await KnotStorage.setActiveProjectId(projectId);

    // 清空編輯器選取狀態
    selectedKnotId = null;

    knotNameInput.value = "";
    knotContentInput.value = "";

    // 更新畫面
    renderKnots(root, knotList);
}


// ==========================================
// 9. 建立新專案
// ==========================================

createProjectForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const name = newProjectNameInput.value.trim();

    if (!name) return;

    // 儲存舊專案
    saveEditorToKnot();

    clearTimeout(saveTimeout);

    await saveAll();

    // 建立新專案
    const data = await KnotStorage.createProject(name);

    root = data.root;
    metadata = data.metadata;
    activeProjectId = metadata.projectId;

    // 重置編輯器
    selectedKnotId = null;

    knotNameInput.value = "";
    knotContentInput.value = "";

    // 更新介面
    renderKnots(root, knotList);

    newProjectNameInput.value = "";

    await renderProjectList();
});


// ==========================================
// 10. 刪除專案與目前專案恢復
// ==========================================

async function deleteProjectAndRecover(projectId) {

    const deletingCurrent = projectId === activeProjectId;

    // 若刪除目前專案，不再執行延遲儲存
    if (deletingCurrent) {
        clearTimeout(saveTimeout);
    }

    await KnotStorage.deleteProject(projectId);

    if (!deletingCurrent) return;

    // 找出剩餘專案
    const projects = await KnotStorage.getProjects();

    if (projects.length > 0) {

        const nextProject = await KnotStorage.loadProject(
            projects[0].projectId
        );

        root = nextProject.root;
        metadata = nextProject.metadata;
        activeProjectId = nextProject.metadata.projectId;

        await KnotStorage.setActiveProjectId(activeProjectId);

    } else {

        // 如果全部刪除，就建立預設專案
        const data = await KnotStorage.createProject("未命名劇本");

        root = data.root;
        metadata = data.metadata;
        activeProjectId = metadata.projectId;
    }

    selectedKnotId = null;

    knotNameInput.value = "";
    knotContentInput.value = "";

    renderKnots(root, knotList);
}


// ==========================================
// 11. 開啟與關閉 Dialog
// ==========================================

projectManageButton.addEventListener("click", async () => {

    await renderProjectList();

    projectDialog.showModal();
});

projectCloseButton.addEventListener("click", () => {
    projectDialog.close();
});

// ==========================================
// 12. keywords and highlight interface
// ==========================================

const editorPlus = await initEditorPlus(knotContentInput, layer);

document.querySelector("#open-highlight-dialog")
    .addEventListener("click", () => {
        editorPlus.openDialog();
    });


// ==========================================
// 13. AI 功能
// ==========================================
import { initAI } from "./ai.js"; // 放到檔案最上方的 import 區

initAI({
    getRoot: () => root,
    getSelectedId: () => selectedKnotId,
    textarea: knotContentInput
});