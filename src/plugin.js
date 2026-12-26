import { Plugin, getAllEditor, openTab, showMessage } from "siyuan";
import {
    getDocInfo,
    getDocPath,
    getHPath,
    listDocTree,
    listDocTreeRange,
    listNotebooks,
    readNotebookSortMap,
    queryDocOutline,
    queryDocRows,
    queryHeadingRows,
    queryIncomingReferenceRows,
    queryReferenceRows,
    queryTagRows,
    queryTreeRows,
    queryWorkspaceDocRows,
    queryReadMarkerRows,
} from "./api.js";import { DEFAULT_CONFIG, WS_COMMANDS } from "./constants.js";
import { normalizeConfig } from "./config.js";
import {
    documentIdOf,
    isCurrentDocument,
    isUsableProtyle,
    text,
} from "./dom.js";
import { loadLegacyBlocks } from "./legacy.js";
import { appendNavigationOrigin } from "./navigation.js";
import { DirectoryPanel } from "./panel.js";
import { DirectoryOverlay } from "./overlay.js";
import { startDialogGuard } from "./dialog-guard.js";
import { buildDocOutline, buildOutline, collectDomHeadings, OutlinePanel } from "./outline.js";
import { buildWorkspaceForest } from "./workspace.js";
import {
    addReference,
    applyIncomingReferences,
    applyDocumentTags,
    applyPinnedNodes,
    applyReadMarkers,
    applyTreeOrder,
    buildTree,
    collectParentKeys,
    collectReferencedIdsFromProtyle,
    hasDirectoryContent,
    normalizePath,
} from "./tree.js";

export class AutoDirectoryPlugin extends Plugin {
    constructor(options) {
        super(options);
        this.config = {...DEFAULT_CONFIG};
        this.pins = new Set();
        this.panels = new Map();
        this.outlinePanels = new Map();
        this.timers = new Map();
        this.busy = new Set();
        this.pending = new Set();
        this.outlineBusy = new Set();
        this.outlinePending = new Set();
        this.protyles = new Set();
        this.navigationStacks = new Map();
        this.overlay = null;
        this.stopDialogGuard = null;
        this.workspaceForest = null;
        this.workspaceForestAt = 0;
        this.lastForceRefreshAt = 0;
        // 刚写入还未被 SQL 索引确认的标记状态（nodeId -> Map<name, bool>）。
        // 思源 SQL 的 ial 有写入延迟，刷新重建树时用这份缓存兜底，避免胶囊丢失。
        this.markerPending = new Map();
        this.markerPendingAt = new Map();
        this.onProtyleEvent = this.onProtyleEvent.bind(this);
        this.onWsMain = this.onWsMain.bind(this);
        this.onGlobalKeydown = this.onGlobalKeydown.bind(this);
    }

    async onload() {
        try {
            const stored = await this.loadData("config");
            this.config = normalizeConfig(stored);
        } catch (error) {
            console.warn("[siyuan-auto-directory] 读取配置失败，使用默认值", error);
            this.config = {...DEFAULT_CONFIG};
        }

        try {
            const storedPins = await this.loadData("pins");
            this.pins = new Set(Array.isArray(storedPins)
                ? storedPins.map((id) => text(id)).filter(Boolean)
                : []);
        } catch (error) {
            console.warn("[siyuan-auto-directory] 读取置顶状态失败，使用空列表", error);
            this.pins = new Set();
        }

        this.eventBus.on("loaded-protyle-static", this.onProtyleEvent);
        this.eventBus.on("switch-protyle", this.onProtyleEvent);
        this.eventBus.on("ws-main", this.onWsMain);

        this.addTopBar({
            icon: "iconList",
            title: "自动目录设置",
            position: "right",
            callback: () => this.openSetting(),
        });

        this.overlay = new DirectoryOverlay(this);
        const quickDirectoryLabel = text(this.i18n && this.i18n.quickDirectory) || "快速目录";
        try {
            this.addCommand({
                langKey: "quickDirectory",
                langText: quickDirectoryLabel,
                hotkey: "⌃⌥D",
                callback: () => this.toggleQuickDirectory(),
            });
        } catch (error) {
            console.warn("[siyuan-auto-directory] 注册快速目录命令失败，仅使用键盘监听", error);
        }
        document.addEventListener("keydown", this.onGlobalKeydown, true);
        this.addTopBar({
            icon: "iconSearch",
            title: `${quickDirectoryLabel}（Ctrl+Alt+D）`,
            position: "right",
            callback: () => this.toggleQuickDirectory(),
        });

        try {
            getAllEditor().forEach((editor) => this.schedule(editor.protyle, 160));
        } catch (error) {
            console.warn("[siyuan-auto-directory] 初始化编辑器失败", error);
        }

        // 思源弹窗与大纲重叠时会出现合成层级穿透，弹窗期间直接隐藏右侧大纲。
        if (typeof document !== "undefined") {
            this.stopDialogGuard = startDialogGuard(document);
        }
    }

    onunload() {
        if (this.stopDialogGuard) {
            this.stopDialogGuard();
            this.stopDialogGuard = null;
        }
        document.removeEventListener("keydown", this.onGlobalKeydown, true);
        if (this.overlay) {
            this.overlay.close();
            this.overlay = null;
        }
        this.eventBus.off("loaded-protyle-static", this.onProtyleEvent);
        this.eventBus.off("switch-protyle", this.onProtyleEvent);
        this.eventBus.off("ws-main", this.onWsMain);

        this.timers.forEach((timer) => clearTimeout(timer));
        this.timers.clear();
        this.panels.forEach((panel) => panel.destroy());
        this.panels.clear();
        this.outlinePanels.forEach((panel) => panel.destroy());
        this.outlinePanels.clear();
        this.busy.clear();
        this.pending.clear();
        this.outlineBusy.clear();
        this.outlinePending.clear();
        this.protyles.clear();
        this.navigationStacks.clear();
    }

    onProtyleEvent(event) {
        const protyle = event && event.detail && event.detail.protyle;
        if (!protyle || !isUsableProtyle(protyle)) {
            return;
        }
        this.protyles.add(protyle);
        const panel = this.panels.get(protyle);
        const currentId = documentIdOf(protyle);
        if (panel && currentId && panel.context.id !== currentId) {
            panel.showLoading(currentId);
        }
        const outline = this.outlinePanels.get(protyle);
        if (outline && currentId && outline.context.id !== currentId) {
            this.removeOutline(protyle);
        }
        this.schedule(protyle, 80);
    }

    onWsMain(event) {
        const detail = event && event.detail;
        if (!detail || !WS_COMMANDS.has(detail.cmd)) {
            return;
        }
        this.workspaceForest = null;
        this.workspaceForestAt = 0;
        // 面板主动 force 刷新（删除/移动/手动刷新）后，内核广播会紧随其后到达，
        // 800ms 内的重复广播不再触发第二轮全量刷新，避免一次操作跑两遍。
        if (Date.now() - this.lastForceRefreshAt < 800) {
            return;
        }
        const delay = detail.cmd === "transactions" ? 650 : 140;
        this.protyles.forEach((protyle) => {
            const element = protyle && protyle.element;
            if (!element || !element.isConnected) {
                this.disposeProtyle(protyle);
                return;
            }
            if (typeof element.getClientRects === "function" && element.getClientRects().length === 0) {
                return;
            }
            this.schedule(protyle, delay);
        });
    }

    disposeProtyle(protyle) {
        const timer = this.timers.get(protyle);
        if (timer) {
            clearTimeout(timer);
            this.timers.delete(protyle);
        }
        this.removePanel(protyle);
        this.removeOutline(protyle);
        this.protyles.delete(protyle);
    }

    schedule(protyle, delay = 120) {
        if (!protyle) {
            return;
        }
        this.protyles.add(protyle);
        const timer = this.timers.get(protyle);
        if (timer) {
            clearTimeout(timer);
        }
        this.timers.set(protyle, setTimeout(() => {
            this.timers.delete(protyle);
            this.refreshAll(protyle).catch((error) => {
                console.warn("[siyuan-auto-directory] 刷新目录失败", error);
            });
        }, delay));
    }

    async refreshAll(protyle, options = {}) {
        const results = await Promise.allSettled([
            this.refresh(protyle, options),
            this.refreshOutline(protyle),
        ]);
        results.forEach((result) => {
            if (result.status === "rejected") {
                console.warn("[siyuan-auto-directory] 刷新面板失败", result.reason);
            }
        });
    }

    async refreshOutline(protyle) {
        if (!this.config.showOutlinePanel) {
            this.removeOutline(protyle);
            return;
        }
        if (!isUsableProtyle(protyle)) {
            this.removeOutline(protyle);
            return;
        }
        if (this.outlineBusy.has(protyle)) {
            this.outlinePending.add(protyle);
            return;
        }
        if (!documentIdOf(protyle)) {
            this.removeOutline(protyle);
            return;
        }
        this.outlineBusy.add(protyle);
        try {
            const context = await this.resolveContext(protyle);
            if (!context) {
                this.removeOutline(protyle);
                return;
            }
            if (!isCurrentDocument(protyle, context.id)) {
                this.schedule(protyle, 30);
                return;
            }
            let headings = [];
            try {
                headings = buildDocOutline(await queryDocOutline(context.id));
            } catch (error) {
                console.warn("[siyuan-auto-directory] 查询标题大纲失败，尝试编辑器 DOM", error);
            }
            if (!headings.length) {
                headings = collectDomHeadings(protyle);
            }
            if (!headings.length) {
                try {
                    headings = buildOutline(await queryHeadingRows(context.id));
                } catch (error) {
                    console.warn("[siyuan-auto-directory] 查询标题失败", error);
                    return;
                }
            }
            if (!isUsableProtyle(protyle) || !isCurrentDocument(protyle, context.id)) {
                return;
            }
            if (!headings.length) {
                this.removeOutline(protyle);
                return;
            }
            const panel = this.outlinePanels.get(protyle);
            if (panel) {
                panel.update(context, headings);
            } else {
                this.outlinePanels.set(protyle, new OutlinePanel(this, protyle, context, headings));
            }
        } finally {
            this.outlineBusy.delete(protyle);
            if (this.outlinePending.delete(protyle)) {
                this.schedule(protyle, 60);
            }
        }
    }

    removeOutline(protyle) {
        const panel = this.outlinePanels.get(protyle);
        if (!panel) {
            return;
        }
        panel.destroy();
        this.outlinePanels.delete(protyle);
    }

    async resolveContext(protyle) {
        const block = (protyle && protyle.block) || {};
        let id = documentIdOf(protyle);
        let notebook = text((protyle && protyle.notebookId) || block.boxID || block.box);
        let path = text(protyle && protyle.path);
        if (!id) {
            return null;
        }
        if (!notebook || !path) {
            try {
                const info = await getDocPath(id);
                notebook = notebook || text(info && info.notebook);
                path = path || text(info && info.path);
            } catch (error) {
                console.warn("[siyuan-auto-directory] 解析文档位置失败", error);
            }
        }
        if (!notebook) {
            return null;
        }
        return {id, notebook, path, protyle};
    }

    async refresh(protyle, options = {}) {
        if (!isUsableProtyle(protyle)) {
            return;
        }
        if (this.busy.has(protyle)) {
            this.pending.add(protyle);
            return;
        }
        const existing = this.panels.get(protyle);
        if (options.force && existing) {
            existing.signature = "";
        }
        const liveId = documentIdOf(protyle);
        if (existing && liveId && existing.context.id !== liveId) {
            existing.showLoading(liveId);
        }
        this.busy.add(protyle);
        try {
            const context = await this.resolveContext(protyle);
            if (!context) {
                this.removePanel(protyle);
                return;
            }
            if (!isCurrentDocument(protyle, context.id)) {
                if (existing) {
                    existing.showLoading(documentIdOf(protyle));
                }
                this.schedule(protyle, 30);
                return;
            }
            if (existing && existing.context.id !== context.id) {
                existing.showLoading(context);
            }
            const loaded = await this.loadTree(context, protyle);
            if (!isUsableProtyle(protyle)) {
                return;
            }
            if (!isCurrentDocument(protyle, context.id)) {
                if (existing) {
                    existing.showLoading(documentIdOf(protyle));
                }
                this.schedule(protyle, 30);
                return;
            }
            if (!hasDirectoryContent(loaded.tree)) {
                this.removePanel(protyle);
                return;
            }
            this.renderPanel(protyle, context, loaded);
        } finally {
            this.busy.delete(protyle);
            if (this.pending.delete(protyle)) {
                this.schedule(protyle, 50);
            }
        }
    }

    async loadTree(context, protyle) {
        let hpath = "";
        try {
            hpath = normalizePath(await getHPath(context.id));
        } catch (error) {
            console.warn("[siyuan-auto-directory] 读取文档路径失败，可能已删除或移动", error);
        }
        const notebookRoot = context.id === context.notebook;
        let rows = [];
        try {
            rows = await queryTreeRows(context.notebook, hpath, context.path, context.id, notebookRoot);
        } catch (error) {
            console.warn("[siyuan-auto-directory] SQL 文档树查询失败，使用 filetree 兜底", error);
        }
        if (!Array.isArray(rows) || !rows.some((row) => row && row.id === context.id)) {
            rows = await this.fallbackRows(context, hpath);
        }
        const tree = buildTree(rows, context.id, hpath, context.path, notebookRoot);
        await this.applyFileTreeOrder(context, tree);
        applyPinnedNodes(tree, this.pins);
        this.applyReadMarkers(tree);
        const showRefs = this.config.showReferencedDocs !== false;
        const showTags = this.config.showDocumentTags !== false;
        const refsTask = showRefs
            ? Promise.all([
                this.mergeReferencedDocs(tree, protyle),
                this.mergeIncomingReferences(tree),
            ])
            : Promise.resolve();
        const tagsTask = showTags ? this.mergeDocumentTags(tree) : Promise.resolve();
        const legacyTask = loadLegacyBlocks(context.id);
        const [, , legacyIds] = await Promise.all([refsTask, tagsTask, legacyTask]);
        return {tree, legacyIds};
    }

    async applyFileTreeOrder(context, tree) {
        const orderMap = new Map();
        const parentKeys = Array.from(collectParentKeys(tree, context.notebook));
        await Promise.all(parentKeys.map(async (parentID) => {
            try {
                let offset = 0;
                let total = Infinity;
                while (offset < total) {
                    const data = await listDocTreeRange(context.notebook, parentID, offset, 500);
                    const files = data && Array.isArray(data.files) ? data.files : [];
                    files.forEach((file, index) => {
                        if (file && file.id) {
                            orderMap.set(file.id, offset + index);
                        }
                    });
                    offset += files.length;
                    total = data && Number.isFinite(Number(data.total))
                        ? Number(data.total)
                        : offset;
                    if (!files.length) {
                        break;
                    }
                }
            } catch (error) {
                console.warn("[siyuan-auto-directory] 读取目录顺序失败", parentID, error);
            }
        }));
        if (orderMap.size) {
            applyTreeOrder(tree, orderMap);
        }
    }

    // 读取文档 ial 里的 custom-<name> 标记状态；关闭功能或未配置标记时跳过。
    async applyReadMarkers(tree) {
        const markers = Array.isArray(this.config.readMarkers) ? this.config.readMarkers : [];
        if (!markers.length || !tree || !tree.index) {
            return;
        }
        const names = markers.map((marker) => marker.name);
        const rows = await queryReadMarkerRows(Array.from(tree.index.keys()), names).catch(() => []);
        applyReadMarkers(tree, rows, names);
        this.confirmMarkerPending(tree);
        // SQL 索引滞后：用最近一次点击的乐观状态覆盖（含清除），直到索引确认。
        if (this.markerPending.size) {
            tree.index.forEach((node, id) => {
                const pending = this.markerPending.get(id);
                if (!pending) {
                    return;
                }
                if (!node.readMarkers) {
                    node.readMarkers = {};
                }
                Object.entries(pending).forEach(([name, state]) => {
                    if (state === undefined) {
                        delete node.readMarkers[name];
                    } else {
                        node.readMarkers[name] = state;
                    }
                });
            });
        }
    }

    // 记录乐观状态（true=已读 / false=未读 / undefined=清除）。
    // 清除也必须记录：SQL ial 索引有延迟，若不记，刷新会用滞后的旧值
    // （如"已读"）覆盖 node.readMarkers，胶囊自己弹回、三态环绑定错乱。
    noteMarkerPending(nodeId, name, state) {
        const current = this.markerPending.get(nodeId) || {};
        if (state === undefined) {
            delete current[name];
        } else {
            current[name] = state;
        }
        if (Object.keys(current).length) {
            this.markerPending.set(nodeId, current);
            // 每次点击都刷新时间戳：确认窗口从最后一次写入起算，
            // 避免连续点击时用第一次的时间戳提前放行旧状态。
            this.markerPendingAt.set(nodeId, Date.now());
        } else {
            this.markerPending.delete(nodeId);
            this.markerPendingAt.delete(nodeId);
        }
    }

    confirmMarkerPending(tree) {
        if (!this.markerPending.size || !tree || !tree.index) {
            return;
        }
        // 写入后至少等这么久才允许确认：SQL ial 索引更新有延迟，
        // 提前确认会让"未读(false)"被旧数据（缺失）覆盖，胶囊闪没。
        const MIN_PENDING_MS = 2000;
        const now = Date.now();
        tree.index.forEach((node, id) => {
            const pending = this.markerPending.get(id);
            if (!pending) {
                return;
            }
            const writtenAt = this.markerPendingAt.get(id) || 0;
            if (now - writtenAt < MIN_PENDING_MS) {
                return;
            }
            const confirmed = Object.entries(pending).every(([name, on]) => {
                const actual = node.readMarkers ? node.readMarkers[name] : undefined;
                // 严格相等（undefined=清除态也要等索引真的消失才确认）：
                // 不能因为"actual 不是 true"就提前放行。
                return actual === on;
            });
            if (confirmed) {
                this.markerPending.delete(id);
                this.markerPendingAt.delete(id);
            }
        });
    }

    async mergeDocumentTags(tree) {
        let rows = [];
        try {
            rows = await queryTagRows(Array.from(tree.index.keys()));
        } catch (error) {
            console.warn("[siyuan-auto-directory] 查询文档标签失败", error);
        }
        applyDocumentTags(tree, rows);
    }

    async mergeReferencedDocs(tree, protyle) {
        const sourceIds = Array.from(tree.index.keys());
        let rows = [];
        try {
            rows = await queryReferenceRows(sourceIds);
        } catch (error) {
            console.warn("[siyuan-auto-directory] 查询引用来源失败", error);
        }
        rows.forEach((row) => {
            addReference(tree, row.source_id, {
                id: row.target_id,
                title: row.target_title,
                hpath: row.target_hpath,
                path: row.target_path,
                count: row.reference_count,
            });
        });
        const root = tree.index.get(tree.id);
        if (root && !root.references.length) {
            await this.mergeDomReferences(tree, protyle);
        }
    }

    async mergeDomReferences(tree, protyle) {
        const root = tree.index.get(tree.id);
        if (!root) {
            return;
        }
        const referenced = collectReferencedIdsFromProtyle(protyle)
            .filter((id) => id && id !== tree.id);
        if (!referenced.length) {
            return;
        }
        let rows = [];
        try {
            rows = await queryDocRows(referenced);
        } catch (error) {
            console.warn("[siyuan-auto-directory] 查询 DOM 引用文档失败", error);
        }
        const byId = new Map(rows.map((row) => [row.id, row]));
        await Promise.all(referenced.map(async (id) => {
            const row = byId.get(id);
            if (row) {
                addReference(tree, tree.id, {
                    id: row.id,
                    title: row.content,
                    hpath: row.hpath,
                    path: row.path,
                });
                return;
            }
            try {
                const [info, path] = await Promise.all([
                    getDocInfo(id).catch(() => ({})),
                    getDocPath(id).catch(() => ({})),
                ]);
                const title = (info && (info.name || info.title)) || "";
                const targetPath = path && path.path;
                const targetHPath = path && path.hpath;
                if (!title && !targetPath && !targetHPath) {
                    return;
                }
                addReference(tree, tree.id, {
                    id,
                    title: title || "引用文档",
                    hpath: targetHPath,
                    path: targetPath,
                });
            } catch (error) {
                console.warn("[siyuan-auto-directory] 解析引用文档失败", id, error);
            }
        }));
    }

    async mergeIncomingReferences(tree) {
        let rows = [];
        try {
            rows = await queryIncomingReferenceRows(Array.from(tree.index.keys()));
        } catch (error) {
            console.warn("[siyuan-auto-directory] 查询被引用来源失败", error);
        }
        applyIncomingReferences(tree, rows, tree.id);
    }
    async fallbackRows(context, hpath) {
        const data = await listDocTree(context.notebook, context.path, true).catch(() => []);
        const ids = [];
        const walk = (nodes) => {
            (nodes || []).forEach((node) => {
                if (node && node.id) {
                    ids.push(node.id);
                    walk(node.children);
                }
            });
        };
        walk(data);
        const unique = Array.from(new Set(ids));
        const lookupIds = Array.from(new Set([...unique, context.id]));
        let metaRows = [];
        try {
            metaRows = await queryDocRows(lookupIds);
        } catch {}
        const metaById = new Map(metaRows.map((row) => [row.id, row]));
        const rows = await Promise.all(unique.map(async (id) => {
            const [info, path] = await Promise.all([
                getDocInfo(id).catch(() => ({})),
                getHPath(id).catch(() => ""),
            ]);
            const meta = metaById.get(id) || {};
            return {
                id,
                content: (info && (info.name || info.title)) || "",
                hpath: normalizePath(path || ""),
                path: text(info && info.path),
                created: text(meta.created || (info && info.created)),
                updated: text(meta.updated || (info && info.updated)),
            };
        }));
        try {
            const info = await getDocInfo(context.id);
            const meta = metaById.get(context.id) || {};
            rows.push({
                id: context.id,
                content: text(info && info.name) || "当前文档",
                hpath,
                path: context.path,
                created: text(meta.created || (info && info.created)),
                updated: text(meta.updated || (info && info.updated)),
            });
        } catch (error) {
            const meta = metaById.get(context.id) || {};
            rows.push({
                id: context.id,
                content: "当前文档",
                hpath,
                path: context.path,
                created: text(meta.created),
                updated: text(meta.updated),
            });
        }
        return rows;
    }

    renderPanel(protyle, context, loaded) {
        const panel = this.panels.get(protyle);
        if (panel) {
            panel.update(context, loaded.tree, this.config, loaded.legacyIds);
            return;
        }
        const next = new DirectoryPanel(
            this,
            protyle,
            context,
            loaded.tree,
            this.config,
            loaded.legacyIds
        );
        next.signature = next.currentSignature();
        this.panels.set(protyle, next);
    }

    reloadPanels() {
        this.panels.forEach((panel) => panel.ensurePlacement());
        this.protyles.forEach((protyle) => this.schedule(protyle, 0));
    }

    forceRefreshAll(protyle) {
        this.lastForceRefreshAt = Date.now();
        return this.refreshAll(protyle, {force: true});
    }

    rememberNavigation(context, title, targetId) {
        const target = text(targetId);
        if (!target) {
            return;
        }
        const stack = appendNavigationOrigin(
            this.navigationStacks.get(text(context && context.id)),
            {id: context && context.id, title},
            target
        );
        if (stack.length) {
            this.navigationStacks.set(target, stack);
        } else {
            this.navigationStacks.delete(target);
        }
    }

    navigationFor(documentId) {
        const stack = this.navigationStacks.get(text(documentId)) || [];
        return {trail: stack.slice(-4)};
    }

    removePanel(protyle) {
        const panel = this.panels.get(protyle);
        if (!panel) {
            return;
        }
        panel.destroy();
        this.panels.delete(protyle);
    }

    onGlobalKeydown(event) {
        if (!event || event.repeat || event.isComposing) {
            return;
        }
        const key = text(event.key).toLowerCase();
        if (key === "d" && event.ctrlKey && event.altKey && !event.shiftKey && !event.metaKey) {
            event.preventDefault();
            event.stopPropagation();
            this.toggleQuickDirectory();
        }
    }

    toggleQuickDirectory() {
        const now = Date.now();
        if (now - (this.lastQuickToggle || 0) < 200) {
            return;
        }
        this.lastQuickToggle = now;
        if (this.overlay && this.overlay.isOpen) {
            this.overlay.close();
            return;
        }
        this.openQuickDirectory();
    }

    activeProtyle() {
        let protyles = [];
        try {
            protyles = getAllEditor()
                .map((editor) => editor && editor.protyle)
                .filter((protyle) => protyle && protyle.element && protyle.element.isConnected);
        } catch (error) {
            console.warn("[siyuan-auto-directory] 获取编辑器失败", error);
        }
        if (!protyles.length) {
            return null;
        }
        const focused = protyles.find((protyle) => protyle.element.contains(document.activeElement));
        if (focused) {
            return focused;
        }
        const visible = protyles.filter((protyle) => (
            typeof protyle.element.getClientRects !== "function" || protyle.element.getClientRects().length > 0
        ));
        return visible[0] || protyles[0];
    }

    async loadWorkspaceForest() {
        const now = Date.now();
        if (this.workspaceForest && now - this.workspaceForestAt < 3000) {
            return this.workspaceForest;
        }
        const [rows, notebooks] = await Promise.all([
            queryWorkspaceDocRows(),
            listNotebooks().catch((error) => {
                console.warn("[siyuan-auto-directory] 读取笔记本列表失败", error);
                return [];
            }),
        ]);
        const sortMaps = {};
        await Promise.all(notebooks.map(async (notebook) => {
            if (notebook && notebook.id) {
                sortMaps[notebook.id] = await readNotebookSortMap(notebook.id);
            }
        }));
        const forest = buildWorkspaceForest(rows, notebooks, sortMaps);
        this.workspaceForest = forest;
        this.workspaceForestAt = now;
        return forest;
    }

    async openQuickDirectory() {
        const protyle = this.activeProtyle();
        if (!protyle) {
            showMessage("没有找到可用的编辑器");
            return;
        }
        const context = await this.resolveContext(protyle);
        if (!context) {
            showMessage("无法确定当前文档");
            return;
        }
        if (!this.overlay) {
            return;
        }
        this.overlay.open(context);
        try {
            const forest = await this.loadWorkspaceForest();
            if (this.overlay && this.overlay.isOpen) {
                this.overlay.setWorkspace(forest, context.id);
            }
        } catch (error) {
            console.warn("[siyuan-auto-directory] 加载快速目录失败", error);
            if (this.overlay && this.overlay.isOpen) {
                this.overlay.showError("加载工作空间目录失败，请稍后重试");
            }
        }
    }
    openDocument(id, options = {}) {
        const targetId = text(id);
        if (!targetId) {
            return;
        }
        if (!options.back && options.fromPanel && options.context) {
            this.rememberNavigation(options.context, options.title, targetId);
        }
        try {
            openTab({app: this.app, doc: {id: targetId, action: ["cb-get-all"]}});
        } catch (error) {
            console.error("[siyuan-auto-directory] 打开文档失败", error);
            showMessage("打开文档失败：" + error.message);
        }
    }

    openSetting() {
        import("./settings.js").then(({openSettingsDialog}) => {
            openSettingsDialog(this.config, async (next) => {
                await this.updateConfig(next);
                this.panels.forEach((panel) => {
                    panel.signature = "";
                });
                showMessage("自动目录设置已保存");
                this.protyles.forEach((protyle) => this.schedule(protyle, 60));
            }, async () => {
                this.reloadPanels();
            });
        }).catch((error) => {
            console.error("[siyuan-auto-directory] 打开设置失败", error);
            showMessage("打开设置失败：" + error.message);
        });
    }

    async updateConfig(next) {
        const normalized = normalizeConfig(next);
        await this.saveData("config", normalized);
        this.config = normalized;
        this.panels.forEach((panel) => {
            panel.config = normalized;
        });
        return normalized;
    }

    applyPinState() {
        this.panels.forEach((panel) => {
            if (panel.element && panel.element.classList.contains("is-loading")) {
                return;
            }
            applyPinnedNodes(panel.tree, this.pins);
            panel.signature = "";
            panel.render();
        });
    }

    async togglePin(id) {
        const key = text(id);
        if (!key) {
            return false;
        }
        const next = new Set(this.pins);
        if (next.has(key)) {
            next.delete(key);
        } else {
            next.add(key);
        }
        try {
            await this.saveData("pins", Array.from(next));
        } catch (error) {
            console.error("[siyuan-auto-directory] 保存置顶状态失败", error);
            showMessage("保存置顶状态失败：" + error.message);
            return this.pins.has(key);
        }
        this.pins = next;
        this.applyPinState();
        return this.pins.has(key);
    }
}
