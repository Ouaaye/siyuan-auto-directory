import test from "node:test";
import assert from "node:assert/strict";
import { DirectoryOverlay, findNodeInForest } from "../src/overlay.js";

function fixtureForest() {
    return [
        {
            key: "box:b1",
            id: "b1",
            title: "笔记本B1",
            isNotebook: true,
            children: [
                {
                    key: "p1",
                    id: "p1",
                    title: "父文档API",
                    hpath: "/父文档API",
                    parentPath: "",
                    box: "b1",
                    children: [
                        {key: "c1", id: "c1", title: "子文档", hpath: "/父文档API/子文档", parentPath: "/父文档API", box: "b1", children: []},
                    ],
                },
                {key: "c3", id: "c3", title: "ReadmeGuide", hpath: "/ReadmeGuide", parentPath: "", box: "b1", children: []},
                {key: "c4", id: "c4", title: "普通文档", hpath: "/普通文档", parentPath: "", box: "b1", children: []},
            ],
        },
    ];
}

function createOverlay(options = {}) {
    const messages = [];
    const calls = [];
    const dialogs = [];
    const prevWindow = globalThis.window;
    const prevFetch = globalThis.__siyuanFetchSyncPost;
    const prevMessage = globalThis.__siyuanShowMessage;
    const prevDialog = globalThis.__siyuanDialog;

    globalThis.window = {setTimeout: (fn) => setTimeout(fn, 0), siyuan: {languages: {}, menus: {menu: null}}};
    globalThis.__siyuanShowMessage = (msg) => messages.push(msg);
    globalThis.__siyuanFetchSyncPost = async (url, payload) => {
        calls.push({url, payload});
        if (url === "/api/filetree/moveDocsByID") {
            if (options.failMove) return {code: -1, msg: "move failed"};
            return {code: 0, data: {}};
        }
        if (url === "/api/filetree/reorderDocs") {
            if (options.conflictReorder) return {code: 0, data: {changed: false, conflict: true}};
            return {code: 0, data: {changed: true}};
        }
        if (url === "/api/filetree/getPathByID") {
            if (options.docExistsFor && options.docExistsFor.includes(payload.id)) {
                return {code: 0, data: {path: `/${payload.id}.sy`}};
            }
            return {code: -1, msg: "not found"};
        }
        if (url === "/api/filetree/getHPathByID") {
            return {code: 0, data: "/ReadmeGuide"};
        }
        return {code: 0, data: {}};
    };
    globalThis.__siyuanDialog = (dialog) => dialogs.push(dialog);

    const plugin = {
        config: {confirmMove: options.confirmMove !== undefined ? options.confirmMove : false},
        workspaceForest: null,
        workspaceForestAt: 0,
        updateConfig: async (next) => { plugin.config = next; },
        forceRefreshAll: async () => {},
        loadWorkspaceForest: async () => fixtureForest(),
        activeProtyle: () => null,
    };

    const o = Object.create(DirectoryOverlay.prototype);
    o.plugin = plugin;
    o.element = {isOpen: true};
    o.list = {innerHTML: "", scrollTop: 0, querySelector: () => null, querySelectorAll: () => []};
    o.scope = {textContent: ""};
    o.input = {value: ""};
    o.forest = fixtureForest();
    o.expanded = new Set(["box:b1", "p1"]);
    o.currentId = "c3";
    o.visible = [];
    o.activeIndex = 0;
    o.query = "";
    o.loading = false;
    o.pendingRemovals = new Map();
    o.pendingRenames = new Map();
    o.followupTimer = null;
    o.dragState = {sourceId: "", targetKey: "", position: ""};
    o.applyFilter();

    return {
        overlay: o,
        messages,
        calls,
        dialogs,
        cleanup() {
            globalThis.window = prevWindow;
            globalThis.__siyuanFetchSyncPost = prevFetch;
            globalThis.__siyuanShowMessage = prevMessage;
            globalThis.__siyuanDialog = prevDialog;
        },
    };
}

test("renderList highlights matched query tokens safely and escapes HTML in titles", () => {
    const h = createOverlay();
    try {
        h.overlay.query = "readme";
        h.overlay.applyFilter();
        assert.ok(h.overlay.list.innerHTML.includes('<mark class="sad-overlay__mark">Readme</mark>'));
        assert.equal(h.overlay.visible[0].id, "c3");

        // XSS 注入标题必须转义
        h.overlay.forest[0].children.push({key: "xss", id: "xss", title: "<img src=x onerror=alert(1)>readme", hpath: "/xss", parentPath: "", box: "b1", children: []});
        h.overlay.query = "readme";
        h.overlay.applyFilter();
        assert.equal(h.overlay.list.innerHTML.includes("<img"), false);
        assert.ok(h.overlay.list.innerHTML.includes("&lt;img"));
    } finally {
        h.cleanup();
    }
});

test("setWorkspace preserves user expanded branches and active row key on background replace", () => {
    const h = createOverlay();
    try {
        h.overlay.setWorkspace(fixtureForest(), "c3");
        // 用户额外展开别的节点、移动选中项
        h.overlay.expanded.add("extra-branch");
        h.overlay.query = "文档";
        h.overlay.applyFilter();
        const targetIdx = h.overlay.visible.findIndex((r) => r.id === "p1");
        h.overlay.activeIndex = targetIdx;
        h.overlay.setWorkspace(fixtureForest(), "c3");
        assert.equal(h.overlay.expanded.has("extra-branch"), true);
        assert.equal(h.overlay.visible[h.overlay.activeIndex].id, "p1");
    } finally {
        h.cleanup();
    }
});

test("drag move inside calls moveDocsByID and updates local tree immediately", async () => {
    const h = createOverlay();
    try {
        const ok = await h.overlay.performMoveDocument(
            findNodeInForest(h.overlay.forest, "c3"),
            findNodeInForest(h.overlay.forest, "p1"),
            "inside",
            "内",
        );
        assert.equal(ok, true);
        assert.ok(h.calls.some((c) => c.url === "/api/filetree/moveDocsByID" && c.payload.fromIDs[0] === "c3" && c.payload.toID === "p1"));
        assert.equal(h.overlay.expanded.has("p1"), true);
        assert.ok(h.messages.some((m) => m.includes("已将")));
    } finally {
        h.cleanup();
    }
});

test("failed drag move leaves local tree unchanged and toasts error", async () => {
    const h = createOverlay({failMove: true});
    try {
        const before = JSON.stringify(h.overlay.forest);
        const ok = await h.overlay.performMoveDocument(
            findNodeInForest(h.overlay.forest, "c3"),
            findNodeInForest(h.overlay.forest, "p1"),
            "inside",
            "内",
        );
        assert.equal(ok, false);
        assert.equal(JSON.stringify(h.overlay.forest), before);
        assert.ok(h.messages.some((m) => m.includes("移动文档失败")));
    } finally {
        h.cleanup();
    }
});

test("reorder conflict keeps tree unchanged with conflict toast", async () => {
    const h = createOverlay({conflictReorder: true});
    try {
        const before = JSON.stringify(h.overlay.forest);
        const ok = await h.overlay.performMoveDocument(
            findNodeInForest(h.overlay.forest, "c3"),
            findNodeInForest(h.overlay.forest, "c4"),
            "before",
            "上方",
        );
        assert.equal(ok, false);
        assert.equal(JSON.stringify(h.overlay.forest), before);
        assert.ok(h.messages.some((m) => m.includes("冲突")));
    } finally {
        h.cleanup();
    }
});

test("pendingRemovals never expires by clock time and clears only after two clean reconciliations", async () => {
    const h = createOverlay();
    try {
        h.overlay.applyOptimisticRemoval({id: "c4", title: "普通文档"});
        // 伪造时间过去 10 分钟，条目也不能仅因超时被丢弃
        h.overlay.pendingRemovals.set("c4", {at: Date.now() - 600000, confirmed: 0});
        await h.overlay.reconcileForest(fixtureForest());
        assert.equal(h.overlay.pendingRemovals.has("c4"), true);
        const cleanForest = fixtureForest().map((n) => ({...n, children: n.children.filter((c) => c.id !== "c4")}));
        // 第一次干净森林
        await h.overlay.reconcileForest(cleanForest);
        assert.equal(h.overlay.pendingRemovals.has("c4"), true);
        // 第二次干净森林后释放
        await h.overlay.reconcileForest(cleanForest);
        assert.equal(h.overlay.pendingRemovals.has("c4"), false);
        // 释放后再来滞后缓存，只有文件树确认不存在才不会把刚重建的树弄乱（此时条目已确认无问题）
    } finally {
        h.cleanup();
    }
});

test("renderList keeps scroll anchor during drag/move refreshes and does not jump back to current doc", () => {
    const h = createOverlay();
    try {
        // Build fake DOM list elements with row positions simulating scrollTop = 500
        let scrollTop = 500;
        let domRows = [];
        const listRectTop = 200;
        const rebuildDom = () => {
            // row height = 32, simulate position relative to scrolled content
            domRows = h.overlay.visible.map((r, i) => ({
                key: r.key,
                getAttribute: () => r.key,
                getBoundingClientRect: () => ({ top: listRectTop + i * 32 - scrollTop, bottom: listRectTop + (i + 1) * 32 - scrollTop, height: 32 }),
            }));
        };
        h.overlay.list = {
            get scrollTop() { return scrollTop; },
            set scrollTop(v) { scrollTop = v; rebuildDom(); },
            getBoundingClientRect: () => ({ top: listRectTop }),
            querySelectorAll: () => domRows,
            querySelector: (sel) => {
                if (sel.includes("is-active")) return domRows[h.overlay.activeIndex] || null;
                const m = sel.match(/data-sad-overlay-row="([^"]+)"/);
                return m ? domRows.find((r) => r.key === m[1]) || null : null;
            },
            innerHTML: "",
        };
        rebuildDom();
        // activeIndex 还停留在顶部 0 号（currentId=c3），用户滚到了下面 scrollTop=500
        assert.equal(scrollTop, 500);
        h.overlay.applyForestRefresh(fixtureForest());
        assert.equal(scrollTop, 500, "background refresh must preserve scroll position");
        h.overlay.applyFilter();
        assert.equal(scrollTop, 500, "applyFilter after move must preserve scroll position");
        // 首次打开 scrollToCurrent=true 时才允许跳转定位当前文档
    } finally {
        h.cleanup();
    }
});

test("background refresh and setWorkspace never re-expand user-collapsed branches or pull viewport to current doc", async () => {
    const h = createOverlay();
    try {
        // 模拟用户把当前笔记 (c1) 所在的父目录 p1 收起，只保留笔记本根展开
        h.overlay.expanded = new Set(["box:b1"]);
        h.overlay.currentId = "c1";
        h.overlay.query = "";
        h.overlay.applyFilter();
        assert.equal(h.overlay.visible.some((r) => r.id === "c1"), false, "current doc is hidden under collapsed branch");

        const collapsedSnapshot = Array.from(h.overlay.expanded).sort();
        h.overlay.activeIndex = 0;
        h.overlay.scrollToCurrent = false;
        h.overlay.scrollActive = () => { throw new Error("refresh must not call scrollActive"); };

        await h.overlay.applyForestRefresh(fixtureForest());
        assert.deepEqual(Array.from(h.overlay.expanded).sort(), collapsedSnapshot, "applyForestRefresh must keep branch collapsed");
        assert.equal(h.overlay.visible.some((r) => r.id === "c1"), false);

        h.overlay.setWorkspace(fixtureForest(), "c1");
        assert.deepEqual(Array.from(h.overlay.expanded).sort(), collapsedSnapshot, "setWorkspace on open panel must keep branch collapsed");
        assert.equal(h.overlay.visible.some((r) => r.id === "c1"), false);
    } finally {
        h.cleanup();
    }
});
