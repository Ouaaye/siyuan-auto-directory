import { confirm, Dialog, fetchSyncPost, showMessage } from "siyuan";
import { getDocInfo, getDocPath, getHPath, getRefText, moveDocsByID, removeDocuments, renameDoc, reorderDocs } from "./api.js";
import { text } from "./dom.js";
import { showMoveConfirm } from "./move-dialog.js";
import { applyForestMove, evaluateForestDrop, findForestNode, moveTargetApiId } from "./forest-move.js";
import {
    buildCopySubmenuItems,
    formatCopyContent,
    isOverlayMenuOpen,
    languageText,
    raiseDialogAboveOverlay,
    raisePopupAboveOverlay,
    writeClipboardText,
} from "./overlay-menu.js";
import { countDocuments, findAncestorKeys, searchWorkspaceRows } from "./workspace.js";

export const OVERLAY_LIMIT = 400;

// 进程内缓存上一次快速目录森林，下次 Ctrl+Alt+D 秒开骨架，后台拉新数据再替换。
let lastKnownWorkspaceForest = null;
let lastKnownWorkspaceCurrentId = "";

function renderHighlightedText(value, query) {
    const source = text(value);
    const q = text(query).trim().toLowerCase();
    if (!q) {
        return escapeHtml(source);
    }
    const tokens = Array.from(new Set(q.split(/\s+/).filter((t) => t.length >= 1)))
        .filter((token) => source.toLowerCase().includes(token))
        .sort((a, b) => b.length - a.length);
    if (!tokens.length) {
        return escapeHtml(source);
    }
    const pattern = new RegExp(`(${tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    return source.split(pattern).map((part) => {
        const lower = part.toLowerCase();
        const hit = tokens.some((token) => lower === token);
        return hit ? `<mark class="sad-overlay__mark">${escapeHtml(part)}</mark>` : escapeHtml(part);
    }).join("");
}

function escapeHtml(value) {
    return text(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

export function flattenTree(tree, depth = 0, rows = []) {
    const children = tree && Array.isArray(tree.children) ? tree.children : [];
    children.forEach((node) => {
        if (!node || !node.id || node.external) {
            return;
        }
        rows.push({
            id: text(node.id),
            title: text(node.title) || "未命名文档",
            hpath: text(node.hpath),
            depth,
            hasChildren: Boolean(node.children && node.children.length),
        });
        flattenTree(node, depth + 1, rows);
    });
    return rows;
}

export function filterRows(rows, query) {
    const keyword = text(query).trim().toLowerCase();
    const list = Array.isArray(rows) ? rows : [];
    if (!keyword) {
        return list.slice();
    }
    return list.filter((row) => row.title.toLowerCase().includes(keyword) || row.hpath.toLowerCase().includes(keyword));
}

export function findNodeInForest(forest, id) {
    const target = text(id);
    if (!target) {
        return null;
    }
    const list = Array.isArray(forest) ? forest : [];
    for (const node of list) {
        if (!node) {
            continue;
        }
        if (!node.isNotebook && text(node.id) === target) {
            return node;
        }
        const found = findNodeInForest(node.children, target);
        if (found) {
            return found;
        }
    }
    return null;
}

export function collectSubtreeIds(node, ids = []) {
    if (!node) {
        return ids;
    }
    if (!node.isNotebook && node.id) {
        ids.push(text(node.id));
    }
    (Array.isArray(node.children) ? node.children : []).forEach((child) => collectSubtreeIds(child, ids));
    return ids;
}

// 纯函数：返回剔除目标文档子树后的新森林，不修改原数组/节点（避免污染 plugin.workspaceForest 缓存）。
export function removeNodeFromForest(forest, id) {
    const target = text(id);
    const list = Array.isArray(forest) ? forest : [];
    if (!target) {
        return list.slice();
    }
    let changed = false;
    const next = [];
    for (const node of list) {
        if (!node) {
            continue;
        }
        if (!node.isNotebook && text(node.id) === target) {
            changed = true;
            continue;
        }
        const prevChildren = Array.isArray(node.children) ? node.children : [];
        const children = removeNodeFromForest(prevChildren, target);
        const childChanged = children.length !== prevChildren.length
            || children.some((child, index) => child !== prevChildren[index]);
        if (childChanged) {
            changed = true;
            next.push({...node, children});
        } else {
            next.push(node);
        }
    }
    return changed ? next : list;
}

// 纯函数：返回更新目标文档标题后的新森林，保持子树引用不变。
export function renameNodeInForest(forest, id, title) {
    const target = text(id);
    const nextTitle = text(title);
    const list = Array.isArray(forest) ? forest : [];
    if (!target || !nextTitle) {
        return list.slice();
    }
    let changed = false;
    const next = list.map((node) => {
        if (!node) {
            return node;
        }
        if (!node.isNotebook && text(node.id) === target) {
            changed = true;
            return {...node, title: nextTitle};
        }
        const prevChildren = Array.isArray(node.children) ? node.children : [];
        const children = renameNodeInForest(prevChildren, target, nextTitle);
        const childChanged = children.some((child, index) => child !== prevChildren[index])
            || children.length !== prevChildren.length;
        if (childChanged) {
            changed = true;
            return {...node, children};
        }
        return node;
    });
    return changed ? next : list.slice();
}

export function collectVisibleRows(forest, expanded, currentId) {
    const rows = [];
    const walk = (nodes, depth) => {
        (Array.isArray(nodes) ? nodes : []).forEach((node) => {
            if (!node || !node.key) {
                return;
            }
            const isExpanded = expanded && expanded.has(node.key);
            const hasChildren = Boolean(node.children && node.children.length);
            rows.push({
                key: node.key,
                id: node.id,
                title: node.title,
                depth,
                hasChildren,
                expanded: Boolean(isExpanded && hasChildren),
                isNotebook: Boolean(node.isNotebook),
                current: Boolean(node.id) && node.id === currentId,
                sub: "",
            });
            if (isExpanded && hasChildren) {
                walk(node.children, depth + 1);
            }
        });
    };
    walk(forest, 0);
    return rows;
}

export class DirectoryOverlay {
    constructor(plugin) {
        this.plugin = plugin;
        this.element = null;
        this.input = null;
        this.list = null;
        this.scope = null;
        this.context = null;
        this.forest = [];
        this.expanded = new Set();
        this.currentId = "";
        this.rows = [];
        this.visible = [];
        this.activeIndex = 0;
        this.query = "";
        this.loading = false;
        this.scrollToCurrent = false;
        this.previousFocus = null;
        this.pendingRemovals = new Map();
        this.pendingRenames = new Map();
        this.followupTimer = null;
        this.dragState = {sourceId: "", targetKey: "", position: ""};
        this.onKeydownBound = (event) => this.onKeydown(event);
    }

    get isOpen() {
        return Boolean(this.element);
    }

    open(context) {
        this.context = context || null;
        this.previousFocus = document.activeElement;
        if (!this.element) {
            this.build();
        }
        this.query = "";
        if (this.input) {
            this.input.value = "";
        }
        this.dragState = {sourceId: "", targetKey: "", position: ""};
        this.activeIndex = 0;
        // 保留 pendingRemovals / pendingRenames，防止重开浮层时旧缓存/滞后 SQL 让已删行复活。
        const hadCache = Array.isArray(lastKnownWorkspaceForest) && lastKnownWorkspaceForest.length > 0;
        if (hadCache) {
            // 先用上一次成功加载的目录秒开骨架，后台拉取新数据回来后由 setWorkspace 无感替换。
            const currentId = text(context && context.id) || lastKnownWorkspaceCurrentId;
            this.forest = this.applyPendingToForest(lastKnownWorkspaceForest);
            this.currentId = currentId;
            this.loading = false;
            this.expanded = new Set(findAncestorKeys(this.forest, currentId));
            this.scrollToCurrent = true;
            this.applyFilter();
            this.scope && (this.scope.textContent = this.formatScopeText());
        } else {
            this.forest = [];
            this.expanded = new Set();
            this.currentId = "";
            this.loading = true;
            this.scrollToCurrent = false;
            if (this.scope) {
                this.scope.textContent = "正在加载…";
            }
            this.applyFilter();
        }
        if (this.followupTimer) {
            clearTimeout(this.followupTimer);
            this.followupTimer = null;
        }
        document.addEventListener("keydown", this.onKeydownBound, true);
        window.setTimeout(() => {
            if (this.input) {
                this.input.focus();
            }
        }, 0);
    }

    formatScopeText() {
        const total = countDocuments(this.forest);
        return total ? `${total} 篇文档 · ${this.forest.length} 个笔记本` : "";
    }

    setWorkspace(forest, currentId) {
        const incoming = Array.isArray(forest) ? forest : [];
        if (incoming.length) {
            lastKnownWorkspaceForest = incoming;
        }
        lastKnownWorkspaceCurrentId = text(currentId);

        const prevActiveKey = this.visible && this.visible[this.activeIndex]
            ? this.visible[this.activeIndex].key : "";
        const hadRendered = Boolean(this.forest && this.forest.length && !this.loading);
        const prevExpanded = new Set(this.expanded || []);

        this.forest = this.applyPendingToForest(incoming);
        if (typeof currentId === "string" && currentId) {
            this.currentId = currentId;
        }
        this.loading = false;
        if (hadRendered) {
            // 面板已打开时只保留用户当前的展开/收起状态，绝不强制把当前文档祖先重新展开。
            this.expanded = prevExpanded;
            this.scrollToCurrent = false;
        } else {
            // 首次拿到目录数据时才默认展开到当前文档并定位一次。
            this.expanded = new Set(findAncestorKeys(this.forest, this.currentId));
            this.scrollToCurrent = true;
        }
        if (this.scope) {
            this.scope.textContent = this.formatScopeText();
        }
        this.applyFilter();
        if (hadRendered) {
            const keyIndex = prevActiveKey
                ? this.visible.findIndex((row) => row.key === prevActiveKey) : -1;
            if (keyIndex >= 0) {
                this.activeIndex = keyIndex;
            } else {
                this.activeIndex = Math.min(Math.max(0, this.activeIndex), Math.max(0, this.visible.length - 1));
            }
            this.renderList();
        } else {
            const curIndex = this.visible.findIndex((row) => row.current);
            if (curIndex >= 0) {
                this.activeIndex = curIndex;
            }
            this.renderList();
        }
    }

    showError(message) {
        this.loading = false;
        this.visible = [];
        this.rows = [];
        if (this.scope) {
            this.scope.textContent = "";
        }
        if (this.list) {
            this.list.innerHTML = '<div class="sad-overlay__empty">' + escapeHtml(message || "加载工作空间目录失败") + "</div>";
        }
    }

    applyFilter() {
        if (this.query.trim()) {
            this.visible = searchWorkspaceRows(this.forest, this.query, OVERLAY_LIMIT);
        } else {
            this.visible = collectVisibleRows(this.forest, this.expanded, this.currentId);
        }
        if (this.activeIndex >= this.visible.length) {
            this.activeIndex = Math.max(0, this.visible.length - 1);
        }
        this.renderList();
    }

    build() {
        const wrapper = document.createElement("div");
        wrapper.className = "sad-overlay";
        wrapper.innerHTML = `
  <div class="sad-overlay__backdrop" data-sad-overlay-close></div>
  <div class="sad-overlay__panel" role="dialog" aria-modal="true" aria-label="快速目录">
    <div class="sad-overlay__head">
      <input class="sad-overlay__search b3-text-field" type="text" placeholder="搜索整个工作空间的文档…" aria-label="搜索文档">
      <span class="sad-overlay__scope"></span>
    </div>
    <div class="sad-overlay__list" role="listbox" aria-label="目录文档"></div>
    <div class="sad-overlay__foot">↑↓ 选择 · ←→ 折叠/展开 · Enter 打开 · 拖拽移动 · 右键更多 · Esc 关闭</div>
  </div>`;
        wrapper.addEventListener("mousedown", (event) => {
            if (event.target && event.target.closest && event.target.closest("[data-sad-overlay-close]")) {
                event.preventDefault();
                this.close();
            }
        });
        wrapper.addEventListener("mouseover", (event) => {
            const row = event.target && event.target.closest ? event.target.closest("[data-sad-overlay-row]") : null;
            if (!row) {
                return;
            }
            const index = this.visible.findIndex((entry) => entry.key === row.getAttribute("data-sad-overlay-row"));
            if (index >= 0 && index !== this.activeIndex) {
                this.activeIndex = index;
                this.syncActive();
            }
        });
        wrapper.addEventListener("click", (event) => {
            const target = event.target;
            if (!target || !target.closest) {
                return;
            }
            const row = target.closest("[data-sad-overlay-row]");
            if (!row) {
                return;
            }
            event.preventDefault();
            const key = row.getAttribute("data-sad-overlay-row");
            const index = this.visible.findIndex((entry) => entry.key === key);
            if (index >= 0) {
                this.activeIndex = index;
            }
            const toggle = target.closest("[data-sad-overlay-toggle]");
            if (toggle) {
                this.syncActive();
                this.toggle(key);
                return;
            }
            const item = this.visible.find((entry) => entry.key === key);
            if (!item) {
                return;
            }
            this.pick(item.id);
        });
        wrapper.addEventListener("contextmenu", (event) => {
            this.openContextMenu(event);
        });
        wrapper.addEventListener("dragstart", (event) => this.onDragStart(event));
        wrapper.addEventListener("dragover", (event) => this.onDragOver(event));
        wrapper.addEventListener("dragleave", (event) => this.onDragLeave(event));
        wrapper.addEventListener("drop", (event) => this.onDrop(event));
        wrapper.addEventListener("dragend", () => this.clearDragVisual());
        this.input = wrapper.querySelector(".sad-overlay__search");
        this.list = wrapper.querySelector(".sad-overlay__list");
        this.scope = wrapper.querySelector(".sad-overlay__scope");
        this.input.addEventListener("input", () => {
            this.query = this.input.value;
            this.activeIndex = 0;
            if (this.list) {
                this.list.scrollTop = 0;
            }
            this.applyFilter();
        });
        document.body.appendChild(wrapper);
        this.element = wrapper;
    }

    captureListAnchor() {
        if (!this.list || typeof this.list.getBoundingClientRect !== "function") {
            return null;
        }
        const listRect = this.list.getBoundingClientRect();
        const rows = this.list.querySelectorAll("[data-sad-overlay-row]");
        for (const el of rows) {
            const rect = el.getBoundingClientRect();
            if (rect.bottom > listRect.top) {
                return {key: el.getAttribute("data-sad-overlay-row"), offset: rect.top - listRect.top};
            }
        }
        return {key: "", scrollTop: this.list.scrollTop || 0};
    }

    restoreListAnchor(anchor) {
        if (!this.list || !anchor) {
            return;
        }
        if (anchor.key) {
            const safe = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(anchor.key) : anchor.key;
            const el = typeof this.list.querySelector === "function"
                ? this.list.querySelector(`[data-sad-overlay-row="${safe}"]`) : null;
            if (el && typeof el.getBoundingClientRect === "function") {
                const listRect = this.list.getBoundingClientRect();
                this.list.scrollTop += (el.getBoundingClientRect().top - listRect.top) - anchor.offset;
                return;
            }
        }
        if (typeof anchor.scrollTop === "number") {
            this.list.scrollTop = anchor.scrollTop;
        }
    }

    renderList(options = {}) {
        if (!this.list) {
            return;
        }
        // 除显式要求滚动定位（首次定位当前文档 / 键盘移动）外，重绘一律保持当前视口锚点不跳动。
        const keepAnchor = options.preserveScroll !== false && !this.scrollToCurrent;
        const anchor = keepAnchor ? this.captureListAnchor() : null;
        if (!this.visible.length) {
            const empty = this.loading ? "正在加载…" : (this.forest.length ? "没有匹配的文档" : "没有可显示的文档");
            this.list.innerHTML = '<div class="sad-overlay__empty">' + empty + "</div>";
            if (anchor) this.restoreListAnchor(anchor);
            return;
        }
        this.list.innerHTML = this.visible.map((row, index) => {
            const classes = ["sad-overlay__row"];
            if (index === this.activeIndex) {
                classes.push("is-active");
            }
            if (row.current) {
                classes.push("is-current");
            }
            if (row.isNotebook) {
                classes.push("sad-overlay__row--box");
            }
            const twisty = row.hasChildren ? (row.expanded ? "▾" : "▸") : "";
            const sub = row.sub ? `<span class="sad-overlay__sub">${escapeHtml(row.sub)}</span>` : "";
            const badge = row.current ? '<span class="sad-overlay__badge">当前</span>' : "";
            const draggable = !row.isNotebook && row.id ? ' draggable="true"' : "";
            const titleHtml = row.isNotebook ? escapeHtml(row.title) : renderHighlightedText(row.title, this.query);
            return `
    <button class="${classes.join(" ")}" type="button" role="option"${draggable} aria-selected="${index === this.activeIndex}" data-sad-overlay-row="${escapeHtml(row.key)}" style="padding-left:${8 + row.depth * 16}px">
      <span class="sad-overlay__twisty"${row.hasChildren ? ` data-sad-overlay-toggle="${escapeHtml(row.key)}"` : ""}>${twisty}</span>
      <span class="sad-overlay__body">
        <span class="sad-overlay__title">${titleHtml}</span>
        ${sub}
      </span>
      ${badge}
    </button>`;
        }).join("");
        if (this.scrollToCurrent || options.preserveScroll === false) {
            this.scrollActive();
        } else if (anchor) {
            this.restoreListAnchor(anchor);
        }
    }

    rowDataFromElement(rowEl) {
        if (!rowEl) {
            return null;
        }
        const key = rowEl.getAttribute("data-sad-overlay-row");
        return this.visible.find((row) => row.key === key) || null;
    }

    dropPositionForTarget(row, rowEl, event) {
        if (!row) {
            return "";
        }
        // 搜索模式或笔记本行只允许「移入内部」，避免平铺列表里看不出兄弟插入位置。
        if (row.isNotebook || this.query.trim()) {
            return "inside";
        }
        const rect = rowEl.getBoundingClientRect();
        const ratio = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
        if (ratio < 0.3) {
            return "before";
        }
        if (ratio > 0.7) {
            return "after";
        }
        return "inside";
    }

    clearDragVisual() {
        this.dragState = {sourceId: "", targetKey: "", position: ""};
        if (this.list && typeof this.list.querySelectorAll === "function") {
            this.list.querySelectorAll(".is-dragging, .is-drop-inside, .is-drop-before, .is-drop-after").forEach((el) => {
                el.classList.remove("is-dragging", "is-drop-inside", "is-drop-before", "is-drop-after");
            });
        }
    }

    onDragStart(event) {
        const target = event.target;
        const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
        const row = this.rowDataFromElement(rowEl);
        if (!row || row.isNotebook || !row.id || this.loading) {
            event.preventDefault();
            return;
        }
        if (!this.dragState || !this.dragState.sourceId || this.dragState.sourceId !== row.id) {
            this.clearDragVisual();
        }
        this.dragState = {sourceId: row.id, targetKey: "", position: ""};
        rowEl.classList.add("is-dragging");
        if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", row.id);
        }
    }

    onDragOver(event) {
        const sourceId = (this.dragState && this.dragState.sourceId) || "";
        if (!sourceId) {
            return;
        }
        const target = event.target;
        const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
        const row = this.rowDataFromElement(rowEl);
        if (!rowEl || !row) {
            this.clearDropTargetClasses();
            return;
        }
        const position = this.dropPositionForTarget(row, rowEl, event);
        const check = evaluateForestDrop(this.forest, sourceId, row.id, position);
        if (!check || !check.ok) {
            this.clearDropTargetClasses();
            if (event.dataTransfer) {
                event.dataTransfer.dropEffect = "none";
            }
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = "move";
        }
        this.clearDropTargetClasses();
        this.dragState.targetKey = row.key;
        this.dragState.position = position;
        rowEl.classList.add(`is-drop-${position}`);
    }

    clearDropTargetClasses() {
        if (this.dragState) {
            this.dragState.targetKey = "";
            this.dragState.position = "";
        }
        if (this.list && typeof this.list.querySelectorAll === "function") {
            this.list.querySelectorAll(".is-drop-inside, .is-drop-before, .is-drop-after").forEach((el) => {
                el.classList.remove("is-drop-inside", "is-drop-before", "is-drop-after");
            });
        }
    }

    onDragLeave(event) {
        const target = event.target;
        const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
        if (!rowEl) {
            return;
        }
        if (event.relatedTarget && rowEl.contains(event.relatedTarget)) {
            return;
        }
        if (this.dragState && rowEl.getAttribute("data-sad-overlay-row") === this.dragState.targetKey) {
            this.clearDropTargetClasses();
        }
    }

    onDrop(event) {
        const sourceId = (this.dragState && this.dragState.sourceId) || "";
        if (!sourceId) {
            return;
        }
        const target = event.target;
        const rowEl = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
        const row = this.rowDataFromElement(rowEl);
        const position = (this.dragState && this.dragState.position)
            || this.dropPositionForTarget(row, rowEl, event);
        this.clearDragVisual();
        if (!rowEl || !row) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.requestMoveDocument(sourceId, row.id, position);
    }

    async requestMoveDocument(sourceId, targetId, position) {
        const check = evaluateForestDrop(this.forest, sourceId, targetId, position);
        if (!check || !check.ok) {
            return false;
        }
        const source = findForestNode(this.forest, sourceId);
        const target = findForestNode(this.forest, targetId);
        if (!source || !target) {
            return false;
        }
        const relation = position === "inside"
            ? "内，作为它的子文档"
            : (position === "before" ? "上方（同一层级）" : "下方（同一层级）");
        const confirmConfig = (this.plugin && this.plugin.config) || {};
        if (confirmConfig.confirmMove === false) {
            return this.performMoveDocument(source, target, position, relation);
        }
        return new Promise((resolve) => {
            const dialog = showMoveConfirm({
                sourceTitle: source.title,
                targetTitle: target.title,
                relation,
            }, async ({dontAsk} = {}) => {
                try {
                    if (dontAsk && this.plugin && typeof this.plugin.updateConfig === "function") {
                        await this.plugin.updateConfig({...this.plugin.config, confirmMove: false});
                    }
                    const moved = await this.performMoveDocument(source, target, position, relation);
                    resolve(moved);
                } catch (error) {
                    resolve(false);
                }
            });
            raiseDialogAboveOverlay(dialog);
            // 取消移动弹窗时结束 Promise，保持状态干净
            const cancel = dialog && dialog.element ? dialog.element.querySelector("[data-sad-move-cancel]") : null;
            if (cancel) {
                cancel.addEventListener("click", () => resolve(false));
            }
        });
    }

    async performMoveDocument(source, target, position, relation) {
        try {
            if (position === "inside") {
                const toID = moveTargetApiId(this.forest, target.id, "inside") || target.id;
                await moveDocsByID([source.id], toID);
            } else {
                const result = await reorderDocs([source.id], target.id, position);
                if (result && result.changed === false) {
                    showMessage(result.conflict
                        ? "同级排序存在自定义排序冲突，请先在思源文档树中调整排序"
                        : "目录顺序没有变化");
                    return false;
                }
            }
            // 乐观更新父子结构并立即重绘，后台对齐内核数据。
            this.forest = applyForestMove(this.forest, source.id, target.id, position);
            if (this.plugin && this.plugin.workspaceForest) {
                this.plugin.workspaceForest = null;
                this.plugin.workspaceForestAt = 0;
            }
            if (position === "inside") {
                this.expanded.add(target.isNotebook ? target.key : target.id);
            }
            this.applyFilter();
            showMessage(`已将「${source.title}」移动到「${target.title}」${relation}`);
            // 移动后 SQL 的 hpath 索引也有数百毫秒延迟，延时补刷避免刚乐观排好的位置闪回旧位置。
            this.scheduleFollowupRefresh();
            return true;
        } catch (error) {
            console.error("[siyuan-auto-directory] 移动文档失败", error);
            showMessage("移动文档失败：" + (error && error.message ? error.message : String(error)));
            return false;
        }
    }

    toggle(key) {
        const target = text(key);
        if (!target) {
            return;
        }
        if (this.expanded.has(target)) {
            this.expanded.delete(target);
        } else {
            this.expanded.add(target);
        }
        if (this.query.trim()) {
            this.query = "";
            if (this.input) {
                this.input.value = "";
            }
        }
        this.applyFilter();
    }

    move(delta) {
        if (!this.visible.length) {
            return;
        }
        const next = this.activeIndex + delta;
        this.activeIndex = Math.max(0, Math.min(this.visible.length - 1, next));
        this.syncActive();
        // 键盘移动时临时开启滚动定位，确保选中项可见
        this.renderList({preserveScroll: false});
    }

    syncActive() {
        if (!this.list) {
            return;
        }
        const items = this.list.querySelectorAll(".sad-overlay__row");
        items.forEach((element, index) => {
            const active = index === this.activeIndex;
            element.classList.toggle("is-active", active);
            element.setAttribute("aria-selected", String(active));
        });
    }

    scrollActive() {
        if (!this.list || typeof this.list.getBoundingClientRect !== "function") {
            return;
        }
        const center = this.scrollToCurrent;
        this.scrollToCurrent = false;
        const target = (center && this.list.querySelector(".is-current")) || this.list.querySelector(".is-active");
        if (!target || typeof target.getBoundingClientRect !== "function") {
            return;
        }
        // 直接调整列表自身的 scrollTop，避免 scrollIntoView 连带滚动面板/外层页面造成“拉回”。
        const listRect = this.list.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        if (center) {
            this.list.scrollTop += (rect.top - listRect.top) - (this.list.clientHeight - rect.height) / 2;
            return;
        }
        if (rect.top < listRect.top) {
            this.list.scrollTop += rect.top - listRect.top;
        } else if (rect.bottom > listRect.bottom) {
            this.list.scrollTop += rect.bottom - listRect.bottom;
        }
    }

    expandActive(expand) {
        const row = this.visible[this.activeIndex];
        if (!row) {
            return;
        }
        if (expand && row.hasChildren && !row.expanded) {
            this.toggle(row.key);
            return;
        }
        if (!expand && row.expanded) {
            this.toggle(row.key);
        }
    }

    pick(id) {
        const target = text(id);
        if (!target) {
            return;
        }
        this.close();
        this.plugin.openDocument(target);
    }

    get sharedMenu() {
        if (typeof window === "undefined" || !window.siyuan || !window.siyuan.menus) {
            return null;
        }
        return window.siyuan.menus.menu || null;
    }

    removeContextMenu() {
        const menu = this.sharedMenu;
        if (!menu) {
            return;
        }
        if (menu.removeCB) {
            menu.removeCB();
            menu.removeCB = undefined;
        }
        menu.remove();
    }

    openContextMenu(event) {
        const target = event && event.target;
        const row = target && target.closest ? target.closest("[data-sad-overlay-row]") : null;
        if (!row) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();

        const key = row.getAttribute("data-sad-overlay-row");
        const index = this.visible.findIndex((entry) => entry.key === key);
        const item = index >= 0 ? this.visible[index] : null;
        this.removeContextMenu();
        if (!item || item.isNotebook || !item.id) {
            return;
        }
        this.activeIndex = index;
        this.syncActive();

        const menu = this.sharedMenu;
        if (!menu) {
            return;
        }
        menu.addItem({
            icon: "iconCopy",
            label: languageText("copy", "复制"),
            type: "submenu",
            submenu: buildCopySubmenuItems((kind) => this.copyItem(kind, item)),
        });
        menu.addItem({
            icon: "iconEdit",
            label: languageText("rename", "重命名"),
            click: () => this.openRenameDialog(item),
        });
        menu.addItem({
            icon: "iconTrashcan",
            label: languageText("delete", "删除"),
            click: () => this.confirmRemoveItem(item),
        });
        menu.popup({x: event.clientX, y: event.clientY});
        raisePopupAboveOverlay(menu.element);
    }

    async copyItem(kind, item) {
        const id = item && item.id ? String(item.id) : "";
        if (!id) {
            showMessage("复制失败：缺少文档 ID");
            return false;
        }
        // ID 与块超链接无需请求接口，在 click 回调中直接同步发起写剪贴板以保留用户手势。
        if (kind === "copyID" || kind === "copyProtocol") {
            return this.writeCopyValue(formatCopyContent(kind, id), kind === "copyID" ? "已复制 ID：" : "已复制链接：");
        }
        try {
            const extras = {};
            if (kind === "copyHPath") {
                extras.hPath = await getHPath(id);
            } else if (kind === "copyProtocolInMd" || kind === "copyBlockRef") {
                extras.refText = await getRefText(id);
            } else {
                return false;
            }
            const content = formatCopyContent(kind, id, extras);
            if (!content) {
                showMessage("复制失败：未获取到有效内容");
                return false;
            }
            return await this.writeCopyValue(content, "已复制：");
        } catch (error) {
            showMessage("复制失败：" + (error && error.message ? error.message : String(error)));
            return false;
        }
    }

    async writeCopyValue(content, prefix) {
        if (!content) {
            showMessage("复制失败：内容为空");
            return false;
        }
        const ok = await writeClipboardText(content);
        if (!ok) {
            showMessage("复制失败：无法写入剪贴板");
            return false;
        }
        const display = content.length > 120 ? content.slice(0, 120) + "…" : content;
        showMessage(prefix + display);
        return true;
    }

    openRenameDialog(item) {
        return (async () => {
            let pathInfo;
            try {
                pathInfo = await fetchSyncPost("/api/filetree/getPathByID", {id: item.id});
            } catch (error) {
                showMessage("读取文档路径失败：" + (error && error.message ? error.message : String(error)));
                return null;
            }
            if (!pathInfo || pathInfo.code !== 0 || !pathInfo.data) {
                showMessage("读取文档路径失败：" + ((pathInfo && pathInfo.msg) || ""));
                return null;
            }
            const {path, notebook} = pathInfo.data;
            if (!path || !notebook) {
                showMessage("读取文档路径失败：路径信息不完整");
                return null;
            }
            let oldTitle = item.title || "";
            try {
                const info = await getDocInfo(item.id);
                const title = info && ((info.ial && info.ial.title) || info.name);
                if (title) {
                    oldTitle = title;
                }
            } catch {
                // 读取属性失败时回退到目录行标题。
            }

            const dialog = new Dialog({
                title: "重命名",
                content: `<div class="b3-dialog__content">
  <input class="b3-text-field fn__block" type="text" value="${escapeHtml(oldTitle)}" aria-label="新标题">
</div>
<div class="b3-dialog__action">
  <button class="b3-button b3-button--cancel" type="button" data-sad-rename-cancel>${languageText("cancel", "取消")}</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--text" type="button" data-sad-rename-ok>${languageText("rename", "重命名")}</button>
</div>`,
                width: "420px",
                height: "auto",
            });
            raiseDialogAboveOverlay(dialog);
            const input = dialog.element.querySelector("input");
            const cancelButton = dialog.element.querySelector("[data-sad-rename-cancel]");
            const okButton = dialog.element.querySelector("[data-sad-rename-ok]");
            if (input) {
                input.addEventListener("keydown", (event) => {
                    if (event.key === "Enter" && !event.isComposing) {
                        event.preventDefault();
                        event.stopPropagation();
                        if (okButton) {
                            okButton.click();
                        }
                    } else if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        dialog.destroy();
                    }
                });
            }
            if (cancelButton) {
                cancelButton.addEventListener("click", () => dialog.destroy());
            }
            if (okButton) {
                okButton.addEventListener("click", async () => {
                    const title = input ? input.value.trim() : "";
                    if (!title || title === oldTitle) {
                        dialog.destroy();
                        return;
                    }
                    okButton.disabled = true;
                    try {
                        await this.renameDocument(pathInfo.data, title, item.id);
                        dialog.destroy();
                    } catch (error) {
                        okButton.disabled = false;
                        showMessage("重命名失败：" + (error && error.message ? error.message : String(error)));
                    }
                });
            }
            const focusRenameInput = () => {
                if (!input) {
                    return;
                }
                input.focus();
                if (typeof input.select === "function") {
                    try {
                        input.select();
                    } catch {
                        // 忽略某些只读/合成环境下的 select 异常
                    }
                }
            };
            focusRenameInput();
            // 弹窗动画与焦点接管结束后再确保一次全选，避免打开瞬间选区丢失。
            if (typeof window !== "undefined" && typeof window.setTimeout === "function") {
                window.setTimeout(() => {
                    if (input && input.isConnected) {
                        focusRenameInput();
                    }
                }, 60);
            }
            return dialog;
        })();
    }

    async renameDocument(pathInfo, title, docId) {
        await renameDoc(pathInfo.notebook, pathInfo.path, title);
        // renameDoc 返回后 SQL 索引仍有数百毫秒延迟，先同步做本地乐观更新，让标题立即生效。
        const targetId = text(docId) || text(pathInfo && pathInfo.id);
        this.applyOptimisticRename(targetId, title);
        // 后台并行对齐内核状态，不阻塞本次重绘。
        this.refreshAfterAction().catch((error) => {
            console.warn("[siyuan-auto-directory] 后台刷新快速目录失败", error);
        });
        showMessage("已重命名");
    }

    applyOptimisticRename(id, title) {
        const targetId = text(id);
        const nextTitle = text(title);
        if (!targetId || !nextTitle) {
            return false;
        }
        if (!this.pendingRenames) {
            this.pendingRenames = new Map();
        }
        this.pendingRenames.set(targetId, {title: nextTitle, at: Date.now()});
        if (this.pendingRemovals) {
            this.pendingRemovals.delete(targetId);
        }
        this.forest = renameNodeInForest(this.forest, targetId, nextTitle);
        this.applyFilter();
        this.invalidatePluginForestCache();
        return true;
    }

    invalidatePluginForestCache() {
        // 乐观变更时作废 workspaceForest 缓存引用（不原地改对象），避免 3 秒缓存把刚删的行带回来。
        if (this.plugin && this.plugin.workspaceForest
            && ((this.pendingRemovals && this.pendingRemovals.size) || (this.pendingRenames && this.pendingRenames.size))) {
            this.plugin.workspaceForest = null;
            this.plugin.workspaceForestAt = 0;
        }
    }

    applyPendingToForest(inputForest) {
        let forest = Array.isArray(inputForest) ? inputForest : [];
        if (this.pendingRemovals) {
            for (const id of this.pendingRemovals.keys()) {
                if (findNodeInForest(forest, id)) {
                    forest = removeNodeFromForest(forest, id);
                }
            }
        }
        if (this.pendingRenames) {
            for (const [id, entry] of this.pendingRenames.entries()) {
                if (Date.now() - entry.at > 10000) {
                    this.pendingRenames.delete(id);
                    continue;
                }
                const node = findNodeInForest(forest, id);
                if (node && node.title !== entry.title) {
                    forest = renameNodeInForest(forest, id, entry.title);
                }
            }
        }
        return forest;
    }

    applyOptimisticRemoval(item) {
        const targetId = item && item.id ? text(item.id) : "";
        if (!targetId) {
            return [];
        }
        const node = findNodeInForest(this.forest, targetId) || item;
        const allRemovedIds = Array.from(new Set([targetId, ...collectSubtreeIds(node)]));

        this.forest = removeNodeFromForest(this.forest, targetId);
        if (this.expanded) {
            allRemovedIds.forEach((id) => this.expanded.delete(id));
        }
        if (!this.pendingRemovals) {
            this.pendingRemovals = new Map();
        }
        allRemovedIds.forEach((id) => this.pendingRemovals.set(id, Date.now()));
        if (this.pendingRenames) {
            allRemovedIds.forEach((id) => this.pendingRenames.delete(id));
        }

        // 当前正在查看的文档被删时清掉 currentId，避免“当前”徽章残留到其它行。
        if (this.currentId && allRemovedIds.includes(this.currentId)) {
            this.currentId = "";
        }

        this.applyFilter();
        this.invalidatePluginForestCache();
        return allRemovedIds;
    }

    confirmRemoveItem(item) {
        confirm("删除文档", `将删除「${item.title}」，确认吗？`, async () => {
            try {
                const data = await getDocPath(item.id);
                if (!data || !data.path) {
                    showMessage("没有找到可删除的文档路径");
                    return;
                }
                await removeDocuments([data.path]);
                // 删除接口成功后，在同一轮渲染中立即剔除该行；后台刷新异步对齐。
                this.applyOptimisticRemoval(item);
                this.refreshAfterAction().catch((error) => {
                    console.warn("[siyuan-auto-directory] 后台刷新快速目录失败", error);
                });
                showMessage("已删除");
            } catch (error) {
                console.error("[siyuan-auto-directory] 删除文档失败", error);
                showMessage("删除失败：" + (error && error.message ? error.message : String(error)));
            }
        });
    }

    async reconcileForest(loadedForest) {
        let forest = Array.isArray(loadedForest) ? loadedForest : [];
        const now = Date.now();
        if (!this.pendingRemovals) {
            this.pendingRemovals = new Map();
        }
        if (!this.pendingRenames) {
            this.pendingRenames = new Map();
        }
        const pendingRemovals = this.pendingRemovals;
        const pendingRenames = this.pendingRenames;
        let needFollowup = false;

        // 1. 删除核对：用文件树 getPathByID（静默请求）区分“SQL 滞后/缓存未清”与“删除确未生效”。
        //    只有文件树确认不存在、且连续两次后台森林也都不再包含该 id 后，才彻底清除过滤标记，绝不靠固定超时放行。
        for (const [id, state] of Array.from(pendingRemovals.entries())) {
            const st = (typeof state === "object" && state) ? state : {at: Number(state) || Date.now(), confirmed: 0};
            pendingRemovals.set(id, st);
            try {
                const check = await fetchSyncPost("/api/filetree/getPathByID", {id}, undefined, false);
                if (check && check.code === 0 && check.data && check.data.path) {
                    // 磁盘文件仍存在：删除未真正生效，放回该行并提示。
                    pendingRemovals.delete(id);
                    showMessage("删除未生效，文档仍存在：" + id);
                    continue;
                }
                // 文件树确认不存在：若森林仍包含则剔除，同时累计连续未出现的次数。
                if (findNodeInForest(forest, id)) {
                    forest = removeNodeFromForest(forest, id);
                    st.confirmed = 0;
                    needFollowup = true;
                } else {
                    st.confirmed = (st.confirmed || 0) + 1;
                    if (st.confirmed >= 2) {
                        pendingRemovals.delete(id);
                    }
                }
            } catch {
                if (findNodeInForest(forest, id)) {
                    forest = removeNodeFromForest(forest, id);
                    needFollowup = true;
                }
            }
        }

        // 2. 重命名核对：renameDoc 后 SQL 标题会滞后数百毫秒，filetree 的 hPath 即时准确。
        //    只要 SQL 标题尚未追上，就继续用乐观标题覆盖，避免后台刷新把旧标题闪回来。
        for (const [id, entry] of Array.from(pendingRenames.entries())) {
            const node = findNodeInForest(forest, id);
            if (!node) {
                pendingRenames.delete(id);
                continue;
            }
            if (node.title === entry.title) {
                pendingRenames.delete(id);
                continue;
            }
            if (now - entry.at > 10000) {
                pendingRenames.delete(id);
                continue;
            }
            let fileTreeTitle = "";
            try {
                const hPath = await getHPath(id);
                if (typeof hPath === "string" && hPath) {
                    const segments = hPath.split("/").filter(Boolean);
                    fileTreeTitle = segments.length ? segments[segments.length - 1] : "";
                }
            } catch {
                fileTreeTitle = "";
            }
            if (fileTreeTitle === entry.title || !fileTreeTitle) {
                forest = renameNodeInForest(forest, id, entry.title);
                needFollowup = true;
            } else {
                // 文件树标题都不是新标题，说明重命名未真正生效，放弃乐观覆盖。
                pendingRenames.delete(id);
                showMessage("重命名未生效，已恢复原标题：" + node.title);
            }
        }

        if (needFollowup) {
            this.scheduleFollowupRefresh();
        }
        return forest;
    }

    scheduleFollowupRefresh() {
        if (this.followupTimer || !this.isOpen) {
            return;
        }
        const timer = setTimeout(() => {
            this.followupTimer = null;
            if (!this.isOpen || !this.plugin || typeof this.plugin.loadWorkspaceForest !== "function") {
                return;
            }
            this.plugin.workspaceForest = null;
            this.plugin.workspaceForestAt = 0;
            if (typeof this.plugin.forceRefreshAll === "function" && typeof this.plugin.activeProtyle === "function") {
                const activeProtyle = this.plugin.activeProtyle();
                if (activeProtyle) {
                    Promise.resolve(this.plugin.forceRefreshAll(activeProtyle)).catch(() => {});
                }
            }
            Promise.resolve()
                .then(() => this.plugin.loadWorkspaceForest())
                .then(async (forest) => {
                    if (!this.isOpen || !Array.isArray(forest)) {
                        return;
                    }
                    const reconciled = await this.reconcileForest(forest);
                    if (this.isOpen) {
                        this.applyForestRefresh(reconciled);
                    }
                })
                .catch(() => {});
        }, 850);
        if (timer && typeof timer.unref === "function") {
            timer.unref();
        }
        this.followupTimer = timer;
    }

    applyForestRefresh(forest) {
        if (!this.isOpen) {
            return;
        }
        const query = this.query;
        const expanded = new Set(this.expanded || []);
        const prevActiveKey = this.visible && this.visible[this.activeIndex]
            ? this.visible[this.activeIndex].key : "";

        // 只沿用用户当前的展开/收起状态；后台刷新（含拖拽后的延时补刷）绝不重新展开用户收起的目录。
        this.forest = this.applyPendingToForest(forest);
        if (this.currentId && !findNodeInForest(this.forest, this.currentId)) {
            this.currentId = "";
        }
        this.loading = false;
        this.expanded = expanded;
        this.scrollToCurrent = false;
        if (this.forest.length) {
            lastKnownWorkspaceForest = this.forest;
        }
        if (this.scope) {
            const total = countDocuments(this.forest);
            this.scope.textContent = total ? `${total} 篇文档 · ${this.forest.length} 个笔记本` : "";
        }
        this.query = query;
        this.applyFilter();

        const keyIndex = prevActiveKey
            ? this.visible.findIndex((row) => row.key === prevActiveKey) : -1;
        if (keyIndex >= 0) {
            this.activeIndex = keyIndex;
        } else if (this.visible.length) {
            this.activeIndex = Math.min(Math.max(0, this.activeIndex), this.visible.length - 1);
        } else {
            this.activeIndex = 0;
        }
        this.renderList();
    }

    async refreshAfterAction() {
        if (this.plugin) {
            this.plugin.workspaceForest = null;
            this.plugin.workspaceForestAt = 0;
        }
        const tasks = [];
        if (this.plugin && typeof this.plugin.forceRefreshAll === "function") {
            const activeProtyle = typeof this.plugin.activeProtyle === "function" ? this.plugin.activeProtyle() : null;
            if (activeProtyle) {
                // 编辑器目录刷新独立并行，不进 tasks，避免它的耗时/挂起拖住浮层刷新完成。
                Promise.resolve()
                    .then(() => this.plugin.forceRefreshAll(activeProtyle))
                    .catch((error) => {
                        console.warn("[siyuan-auto-directory] 刷新编辑器目录失败", error);
                    });
            }
        }
        if (this.plugin && typeof this.plugin.loadWorkspaceForest === "function") {
            tasks.push(Promise.resolve()
                .then(() => this.plugin.loadWorkspaceForest())
                .then(async (forest) => {
                    if (!this.isOpen || !Array.isArray(forest)) {
                        return;
                    }
                    const reconciled = await this.reconcileForest(forest);
                    if (this.isOpen) {
                        this.applyForestRefresh(reconciled);
                    }
                })
                .catch((error) => {
                    console.error("[siyuan-auto-directory] 刷新快速目录失败", error);
                }));
        }
        await Promise.all(tasks);
    }

    onKeydown(event) {
        if (!this.isOpen) {
            return;
        }
        // 弹窗打开期间把按键交给思源弹窗处理，避免方向键/Enter/Esc 误操作背后的快速目录。
        // 注意思源 Dialog 外层 class 是 .b3-dialog（关闭后只是隐藏不立即移除），因此按实际可见性判断。
        if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
            const dialogs = document.querySelectorAll(".b3-dialog, .b3-text-field__mask");
            for (let i = 0; i < dialogs.length; i += 1) {
                const d = dialogs[i];
                if (d.classList && (d.classList.contains("fn__none") || d.getAttribute("data-dialog-closing") === "true")) {
                    continue;
                }
                if (this.element && d === this.element) {
                    continue;
                }
                if (typeof d.getClientRects === "function" && d.getClientRects().length > 0) {
                    // 自定义重命名输入框等弹窗内已处理 Enter/Escape，统一交给弹窗自身。
                    return;
                }
            }
        }
        if (event.isComposing) {
            return;
        }
        if (event.key === "Escape") {
            const menu = this.sharedMenu;
            if (isOverlayMenuOpen(menu)) {
                event.preventDefault();
                event.stopPropagation();
                this.removeContextMenu();
                return;
            }
            event.preventDefault();
            event.stopPropagation();
            this.close();
            return;
        }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            event.stopPropagation();
            this.move(event.key === "ArrowDown" ? 1 : -1);
            return;
        }
        if (event.key === "ArrowRight") {
            event.preventDefault();
            event.stopPropagation();
            this.expandActive(true);
            return;
        }
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            event.stopPropagation();
            this.expandActive(false);
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            const row = this.visible[this.activeIndex];
            if (!row) {
                return;
            }
            this.pick(row.id);
        }
    }

    close() {
        document.removeEventListener("keydown", this.onKeydownBound, true);
        this.clearDragVisual();
        if (this.followupTimer) {
            clearTimeout(this.followupTimer);
            this.followupTimer = null;
        }
        // pendingRemovals / pendingRenames 不在 close() 清空，跨重开保留至文件树核对确认，防止 SQL 滞后复活。
        const menu = this.sharedMenu;
        if (isOverlayMenuOpen(menu)) {
            this.removeContextMenu();
        }
        if (this.element) {
            this.element.remove();
        }
        this.element = null;
        this.input = null;
        this.list = null;
        this.scope = null;
        this.visible = [];
        this.rows = [];
        this.forest = [];
        this.expanded = new Set();
        this.context = null;
        if (this.previousFocus && typeof this.previousFocus.focus === "function" && this.previousFocus.isConnected) {
            this.previousFocus.focus();
        }
        this.previousFocus = null;
    }
}