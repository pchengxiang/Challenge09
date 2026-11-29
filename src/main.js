import {Knot} from "./knot.js"
import { KnotStorage } from "./storage.js";

let root = KnotStorage.load();

let selectedKnotId = null;

const knotNameInput = document.querySelector("#knot-name");
const knotContentInput = document.querySelector("#knot-content");

knotNameInput.addEventListener("input", saveEditorToKnot);
knotContentInput.addEventListener("input", saveEditorToKnot);

const knotList = document.querySelector("#knot-list");
renderKnots(root, knotList);

function loadKnotToEditor(knot) {
    if (!knot) return;

    selectedKnotId = knot.id;

    knotNameInput.value = knot.name;
    knotContentInput.value = knot.content;
}

function saveEditorToKnot() {
    if (!selectedKnotId) return;

    const knot = root.findKnot(selectedKnotId);
    if (!knot){
        alert("請選擇knot，再進行更改")
        return;
    }

    knot.renameKnot(knotNameInput.value);
    knot.content = knotContentInput.value;

    KnotStorage.save(root);
}

function moveKnot(knotId, newParentId) {
    const knot = root.findKnot(knotId);
    const newParent = root.findKnot(newParentId);

    if (!knot || !newParent) return false;

    // 不允許移動不可移動節點
    if (!knot.canMove) return false;

    // 不允許移入不可移動節點
    if (!newParent.canMove && newParent !== root) {
        return false;
    }

    // 不允許移入自己的子孫
    if (knot.findKnot(newParentId)) {
        return false;
    }

    // 尋找原本的父節點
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

    // 先從原位置移除
    const removed = oldParent.deleteKnot(knotId);

    if (!removed) return false;

    // 再加入新位置
    newParent.AddKnot(knot);
    

    return true;
}





function renderKnots(parent, container) {
    container.innerHTML = "";

    parent.children.forEach(knot => {
        const item = document.createElement("div");

        item.className = "knot-item";
        item.textContent = knot.name;
        item.dataset.id = knot.id;
        item.draggable = knot.canMove;

        // 恢復選取狀態
        if (selectedKnotId === knot.id) {
            item.classList.add("selected");
        }

        item.addEventListener("click", () => {
            loadKnotToEditor(knot);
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

        item.addEventListener("drop", (e) => {
            e.preventDefault();
            e.stopPropagation();

            item.classList.remove("drag-over");

            const draggedId = e.dataTransfer.getData("text/plain");

            if (draggedId === knot.id) return;

            const success = moveKnot(draggedId, knot.id);

            if (success) {
                selectedKnotId = draggedId;
                KnotStorage.save(root);
                renderKnots(root, knotList);
            }
        });
    });
}

document.querySelector("#add-knot")
    .addEventListener("click", () => {

        const knot = new Knot();
        root.AddKnot(knot);

        // 儲存資料
        KnotStorage.save(root);

        // 更新畫面
        renderKnots(root, knotList);
    });

document.querySelector("#delete-knot")
    .addEventListener("click", () => {

        if (!selectedKnotId) return;

        if (selectedKnotId === root.id) return;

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

        KnotStorage.save(root);
        renderKnots(root, knotList);
    });

document.querySelector("#save_knot").addEventListener("click",(e)=>{
    e.preventDefault();
    saveEditorToKnot();
})

///測試區

// const a = new Knot("第一章");
// const b = new Knot("第二章");
// const c = new Knot("第一節");

// root.AddKnot(a);
// root.AddKnot(b);
// a.AddKnot(c);

// renderKnots(root, knotList);