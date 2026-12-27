import test from "node:test";
import assert from "node:assert/strict";
import {
    DirectoryOverlay,
    findNodeInForest,
    removeNodeFromForest,
    renameNodeInForest,
} from "../src/overlay.js";

function sampleForest() {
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
                    title: "父文档",
                    hpath: "/父文档",
                    parentPath: "",
                    children: [
                        {key: "c1", id: "c1", title: "子文档", hpath: "/父文档/子文档", parentPath: "/父文档", children: []},
                        {key: "c2", id: "c2", title: "子文档2", hpath: "/父文档/子文档2", parentPath: "/父文档", children: []},
                    ],
                },
                {key: "c3", id: "c3", title: "Cpt", hpath: "/Cpt", parentPath: "", children: []},
            ],
        },
    ];
}

function createOverlayHarness(options = {}) {
    const messages = [];
    const calls = [];
    const previousWindow = globalThis.window;
    const previousFetch = globalThis.__siyuanFetchSyncPost;
    const previousConfirm = globalThis.__siyuanConfirm;
    const previousShowMessage = globalThis.__siyuanShowMessage;

    globalThis.window = {
        siyuan: {
            languages: {delete: "删除"},
            menus: {menu: null},
        },
    };
    globalThis.__siyuanShowMessage = (msg) => messages.push(msg);
    globalThis.__siyuanConfirm = (title, text, confirmCb) => {
        if (options.cancelDelete) {
            return false;
        }
        return Promise.resolve(confirmCb());
    };
    globalThis.__siyuanFetchSyncPost = async (url, payload) => {
        calls.push({url, payload});
        if (url === "/api/filetree/getPathByID") {
            if (options.keepExistingFor && options.keepExistingFor.includes(payload.id)) {
                return {code: 0, data: {path: `/${payload.id}.sy`, notebook: "b1"}};
            }
            if (options.missingPathFor && options.missingPathFor.includes(payload.id)) {
                return {code: -1, msg: "not found"};
            }
            return {code: 0, data: {path: `/${payload.id}.sy`, notebook: "b1"}};
        }
        if (url === "/api/filetree/removeDocs") {
            if (options.failRemove) {
                return {code: -1, msg: "remove failed"};
            }
            return {code: 0, data: null};
        }
        if (url === "/api/filetree/renameDoc") {
            if (options.failRename) {
                return {code: -1, msg: "rename failed"};
            }
            return {code: 0, data: null};
        }
        if (url === "/api/filetree/getHPathByID") {
            return {code: 0, data: `/${options.fileTreeTitle || "Cpt"}`};
        }
        return {code: 0, data: {}};
    };

    const plugin = {
        workspaceForest: null,
        workspaceForestAt: 0,
        forceRefreshAll: options.forceRefreshAll || (async () => {}),
        loadWorkspaceForest: options.loadWorkspaceForest || (async () => sampleForest()),
        activeProtyle: () => ({element: {isConnected: true}}),
    };

    const overlay = Object.create(DirectoryOverlay.prototype);
    overlay.plugin = plugin;
    overlay.element = {remove() {}};
    overlay.list = null;
    overlay.scope = null;
    overlay.input = null;
    overlay.forest = sampleForest();
    overlay.expanded = new Set(["box:b1", "p1"]);
    overlay.currentId = "";
    overlay.visible = [];
    overlay.activeIndex = 0;
    overlay.query = "";
    overlay.loading = false;
    overlay.pendingRemovals = new Map();
    overlay.pendingRenames = new Map();
    overlay.followupTimer = null;
    overlay.applyFilter();

    return {
        overlay,
        plugin,
        messages,
        calls,
        cleanup() {
            globalThis.window = previousWindow;
            globalThis.__siyuanFetchSyncPost = previousFetch;
            globalThis.__siyuanConfirm = previousConfirm;
            globalThis.__siyuanShowMessage = previousShowMessage;
        },
    };
}

function allIds(forest) {
    return (forest || []).flatMap((node) => [
        node.id,
        ...allIds(node.children || []),
    ]);
}

test("removeNodeFromForest and renameNodeInForest are pure and do not mutate original tree", () => {
    const forest = sampleForest();
    const snapshot = JSON.stringify(forest);

    const nextRemove = removeNodeFromForest(forest, "c1");
    assert.equal(JSON.stringify(forest), snapshot, "original forest must not be mutated");
    assert.equal(findNodeInForest(nextRemove, "c1"), null);
    assert.ok(findNodeInForest(nextRemove, "c2"), "sibling must stay");
    assert.ok(nextRemove.some((node) => node.id === "b1" && node.isNotebook), "notebook row must stay");

    const nextRename = renameNodeInForest(forest, "c3", "新标题");
    assert.equal(JSON.stringify(forest), snapshot);
    assert.equal(findNodeInForest(nextRename, "c3").title, "新标题");
});

test("confirmRemoveItem removes row synchronously in the same microtask after removeDocs resolves", async () => {
    // loadWorkspaceForest never resolves here so we prove local removal does not wait for background refresh.
    const h = createOverlayHarness({
        loadWorkspaceForest: () => new Promise(() => {}),
        forceRefreshAll: () => new Promise(() => {}),
    });
    try {
        const target = h.overlay.visible.find((row) => row.id === "c3");
        h.overlay.confirmRemoveItem(target);
        await new Promise((resolve) => setTimeout(resolve, 0));

        assert.equal(findNodeInForest(h.overlay.forest, "c3"), null);
        assert.equal(h.overlay.visible.some((row) => row.id === "c3"), false);
        assert.equal(h.overlay.expanded.has("c3"), false);
        assert.ok(h.messages.some((msg) => msg.includes("已删除")));
        assert.ok(h.calls.some((call) => call.url === "/api/filetree/removeDocs"));
    } finally {
        h.cleanup();
    }
});

test("cancelled delete leaves forest unchanged", async () => {
    const h = createOverlayHarness({cancelDelete: true});
    try {
        const before = JSON.stringify(h.overlay.forest);
        h.overlay.confirmRemoveItem(h.overlay.visible.find((row) => row.id === "c3"));
        await new Promise((resolve) => setTimeout(resolve, 0));
        assert.equal(JSON.stringify(h.overlay.forest), before);
        assert.equal(h.calls.some((call) => call.url === "/api/filetree/removeDocs"), false);
    } finally {
        h.cleanup();
    }
});

test("failed removeDocuments leaves local tree unchanged and shows error", async () => {
    const h = createOverlayHarness({failRemove: true});
    try {
        const before = JSON.stringify(h.overlay.forest);
        h.overlay.confirmRemoveItem(h.overlay.visible.find((row) => row.id === "c3"));
        await new Promise((resolve) => setTimeout(resolve, 10));
        assert.equal(JSON.stringify(h.overlay.forest), before);
        assert.ok(h.messages.some((msg) => msg.includes("删除失败")));
    } finally {
        h.cleanup();
    }
});

test("deleting current document clears currentId and leaves no stale 当前 badge", async () => {
    const h = createOverlayHarness({
        loadWorkspaceForest: async () => {
            const next = sampleForest();
            return removeNodeFromForest(next, "c3");
        },
    });
    try {
        h.overlay.currentId = "c3";
        h.overlay.applyFilter();
        h.overlay.confirmRemoveItem(h.overlay.visible.find((row) => row.id === "c3"));
        await new Promise((resolve) => setTimeout(resolve, 20));
        assert.equal(h.overlay.currentId, "");
        assert.equal(h.overlay.visible.some((row) => row.current), false);
    } finally {
        h.cleanup();
    }
});

test("search mode removal is immediate and keeps query text", async () => {
    const h = createOverlayHarness({
        loadWorkspaceForest: async () => removeNodeFromForest(sampleForest(), "c3"),
    });
    try {
        h.overlay.query = "Cpt";
        h.overlay.input = {value: "Cpt"};
        h.overlay.applyFilter();
        assert.equal(h.overlay.visible.length, 1);
        h.overlay.confirmRemoveItem(h.overlay.visible[0]);
        await new Promise((resolve) => setTimeout(resolve, 20));
        assert.equal(h.overlay.query, "Cpt");
        assert.equal(h.overlay.input.value, "Cpt");
        assert.equal(h.overlay.visible.some((row) => row.id === "c3"), false);
    } finally {
        h.cleanup();
    }
});

test("renameDocument updates title immediately before background refresh and SQL lag never flashes old title back", async () => {
    const id = "c3";
    const staleForest = sampleForest(); // SQL 索引延迟，仍是旧标题 Cpt
    let resolveForest;
    const forestPromise = new Promise((resolve) => {
        resolveForest = resolve;
    });
    const h = createOverlayHarness({
        fileTreeTitle: "新Cpt",
        loadWorkspaceForest: () => forestPromise,
    });
    try {
        const promise = h.overlay.renameDocument({notebook: "b1", path: "/c3.sy"}, "新Cpt", id);
        await promise;
        // 同步确认本地已改标题（无需等 loadWorkspaceForest）
        assert.equal(findNodeInForest(h.overlay.forest, id).title, "新Cpt");
        assert.equal(h.overlay.visible.find((row) => row.id === id).title, "新Cpt");

        // 模拟 SQL 索引尚未刷新，后台森林仍带旧标题 Cpt
        resolveForest(staleForest);
        await new Promise((resolve) => setTimeout(resolve, 30));
        assert.equal(findNodeInForest(h.overlay.forest, id).title, "新Cpt", "stale SQL title must not overwrite optimistic title");
        if (h.overlay.followupTimer) {
            clearTimeout(h.overlay.followupTimer);
            h.overlay.followupTimer = null;
        }
    } finally {
        h.cleanup();
    }
});

test("renameDocument failure leaves local title unchanged and rejects", async () => {
    const h = createOverlayHarness({failRename: true});
    try {
        await assert.rejects(
            h.overlay.renameDocument({notebook: "b1", path: "/c3.sy"}, "失败名", "c3"),
            /rename failed/,
        );
        assert.equal(findNodeInForest(h.overlay.forest, "c3").title, "Cpt");
    } finally {
        h.cleanup();
    }
});

test("refreshAfterAction runs forceRefreshAll and loadWorkspaceForest in parallel and survives forceRefreshAll rejection", async () => {
    let forceStarted = false;
    let loadStarted = false;
    let releaseLoad;
    const h = createOverlayHarness({
        forceRefreshAll: async () => {
            forceStarted = true;
            await new Promise((resolve) => setTimeout(resolve, 50));
            throw new Error("force refresh exploded");
        },
        loadWorkspaceForest: () => {
            loadStarted = true;
            return new Promise((resolve) => {
                releaseLoad = () => resolve(removeNodeFromForest(sampleForest(), "c3"));
            });
        },
    });
    try {
        const p = h.overlay.refreshAfterAction();
        await new Promise((resolve) => setTimeout(resolve, 10));
        assert.equal(forceStarted, true);
        assert.equal(loadStarted, true, "loadWorkspaceForest must start while forceRefreshAll is still running");
        assert.equal(typeof releaseLoad, "function");

        // Resolve background load without waiting for slow forceRefreshAll timer.
        releaseLoad();
        await p; // 不因 forceRefreshAll reject 而 reject 或卡住
        assert.equal(findNodeInForest(h.overlay.forest, "c3"), null);
    } finally {
        h.cleanup();
    }
});

test("refreshAfterAction warns and restores a doc if backend says it still exists on disk", async () => {
    const h = createOverlayHarness({
        // 后台森林仍包含 c3，且文件树接口显示它仍存在 -> 删除未生效
        keepExistingFor: ["c3"],
        loadWorkspaceForest: async () => sampleForest(),
    });
    try {
        h.overlay.applyOptimisticRemoval({id: "c3", title: "Cpt"});
        assert.equal(findNodeInForest(h.overlay.forest, "c3"), null);
        await h.overlay.refreshAfterAction();
        assert.ok(findNodeInForest(h.overlay.forest, "c3"), "row that was not really deleted must reappear");
        assert.ok(h.messages.some((msg) => msg.includes("删除未生效")));
    } finally {
        h.cleanup();
    }
});

test("stale cached forest cannot resurrect removed row within guard window (setWorkspace)", async () => {
    const staleCached = sampleForest(); // 模拟 3 秒缓存/滞后 SQL 仍包含 c3
    const h = createOverlayHarness({
        missingPathFor: ["c3"],
        loadWorkspaceForest: async () => staleCached,
    });
    try {
        h.overlay.applyOptimisticRemoval({id: "c3", title: "Cpt"});
        await h.overlay.refreshAfterAction();
        assert.equal(findNodeInForest(h.overlay.forest, "c3"), null);
        // 模拟重开浮层时 setWorkspace 拿到滞后缓存
        h.overlay.setWorkspace(staleCached, "");
        assert.equal(findNodeInForest(h.overlay.forest, "c3"), null, "stale cached forest must not bring back removed row");
    } finally {
        h.cleanup();
    }
});
