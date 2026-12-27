import { confirm, Dialog, fetchSyncPost, showMessage } from "siyuan";
import { getDocInfo, getDocPath, getHPath, getRefText, removeDocuments, renameDoc } from "./api.js";
import { text } from "./dom.js";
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
        this.activeIndex = 0;
        this.forest = [];
        this.expanded = new Set();
        this.currentId = "";
        this.loading = true;
        this.scrollToCurrent = false;
        if (this.scope) {
            this.scope.textContent = "正在加载…";
        }
        this.applyFilter();
        document.addEventListener("keydown", this.onKeydownBound, true);
        window.setTimeout(() => {
            if (this.input) {
                this.input.focus();
            }
        }, 0);
    }

    setWorkspace(forest, currentId) {
        this.forest = Array.isArray(forest) ? forest : [];
        this.currentId = text(currentId);
        this.loading = false;
        this.expanded = new Set();
        findAncestorKeys(this.forest, this.currentId).forEach((key) => this.expanded.add(key));
        this.scrollToCurrent = Boolean(this.currentId);
        if (this.scope) {
            const total = countDocuments(this.forest);
            this.scope.textContent = total ? `${total} 篇文档 · ${this.forest.length} 个笔记本` : "";
        }
        this.applyFilter();
        const index = this.visible.findIndex((row) => row.current);
        if (index >= 0) {
            this.activeIndex = index;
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
    <div class="sad-overlay__foot">↑↓ 选择 · ←→ 折叠/展开 · Enter 打开 · 点三角折叠 · Esc 关闭</div>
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
        this.input = wrapper.querySelector(".sad-overlay__search");
        this.list = wrapper.querySelector(".sad-overlay__list");
        this.scope = wrapper.querySelector(".sad-overlay__scope");
        this.input.addEventListener("input", () => {
            this.query = this.input.value;
            this.activeIndex = 0;
            this.applyFilter();
        });
        document.body.appendChild(wrapper);
        this.element = wrapper;
    }

    renderList() {
        if (!this.list) {
            return;
        }
        if (!this.visible.length) {
            const empty = this.loading ? "正在加载…" : (this.forest.length ? "没有匹配的文档" : "没有可显示的文档");
            this.list.innerHTML = '<div class="sad-overlay__empty">' + empty + "</div>";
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
            return `
    <button class="${classes.join(" ")}" type="button" role="option" aria-selected="${index === this.activeIndex}" data-sad-overlay-row="${escapeHtml(row.key)}" style="padding-left:${8 + row.depth * 16}px">
      <span class="sad-overlay__twisty"${row.hasChildren ? ` data-sad-overlay-toggle="${escapeHtml(row.key)}"` : ""}>${twisty}</span>
      <span class="sad-overlay__body">
        <span class="sad-overlay__title">${escapeHtml(row.title)}</span>
        ${sub}
      </span>
      ${badge}
    </button>`;
        }).join("");
        this.scrollActive();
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
        this.scrollActive();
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
        if (!this.list) {
            return;
        }
        if (this.scrollToCurrent) {
            const current = this.list.querySelector(".is-current");
            this.scrollToCurrent = false;
            if (current && typeof current.scrollIntoView === "function") {
                current.scrollIntoView({block: "center"});
                return;
            }
        }
        const active = this.list.querySelector(".is-active");
        if (active && typeof active.scrollIntoView === "function") {
            active.scrollIntoView({block: "nearest"});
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
                        await this.renameDocument(pathInfo.data, title);
                        dialog.destroy();
                    } catch (error) {
                        okButton.disabled = false;
                        showMessage("重命名失败：" + (error && error.message ? error.message : String(error)));
                    }
                });
            }
            if (input) {
                input.focus();
                if (typeof input.select === "function") {
                    input.select();
                }
            }
            return dialog;
        })();
    }

    async renameDocument(pathInfo, title) {
        await renameDoc(pathInfo.notebook, pathInfo.path, title);
        await this.refreshAfterAction();
        showMessage("已重命名");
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
                await this.refreshAfterAction();
                showMessage("已删除");
            } catch (error) {
                console.error("[siyuan-auto-directory] 删除文档失败", error);
                showMessage("删除失败：" + (error && error.message ? error.message : String(error)));
            }
        });
    }

    async refreshAfterAction() {
        if (this.plugin) {
            this.plugin.workspaceForest = null;
            this.plugin.workspaceForestAt = 0;
        }
        if (typeof this.plugin !== "undefined" && typeof this.plugin.forceRefreshAll === "function") {
            const activeProtyle = typeof this.plugin.activeProtyle === "function" ? this.plugin.activeProtyle() : null;
            if (activeProtyle) {
                try {
                    await this.plugin.forceRefreshAll(activeProtyle);
                } catch (error) {
                    console.warn("[siyuan-auto-directory] 刷新编辑器目录失败", error);
                }
            }
        }
        if (!this.isOpen || typeof this.plugin.loadWorkspaceForest !== "function") {
            return;
        }
        try {
            const forest = await this.plugin.loadWorkspaceForest();
            if (this.isOpen) {
                const query = this.query;
                this.setWorkspace(forest, this.currentId);
                if (query) {
                    this.query = query;
                    this.applyFilter();
                }
            }
        } catch (error) {
            console.error("[siyuan-auto-directory] 刷新快速目录失败", error);
        }
    }

    onKeydown(event) {
        if (!this.isOpen) {
            return;
        }
        // 弹窗打开期间把按键交给思源弹窗处理，避免方向键/Enter 误操作背后的快速目录。
        if (typeof document !== "undefined" && document.querySelector) {
            const visibleDialog = document.querySelector(".b3-dialog--open, [data-key]");
            if (visibleDialog && !(this.element && this.element.contains(visibleDialog))) {
                return;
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