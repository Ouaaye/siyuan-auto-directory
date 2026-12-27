import test from "node:test";
import assert from "node:assert/strict";
import {DirectoryOverlay} from "../src/overlay.js";
import {
    buildCopySubmenuItems,
    formatCopyContent,
    isOverlayMenuOpen,
    writeClipboardText,
} from "../src/overlay-menu.js";

function setupSiyuan(overrides = {}) {
    const added = [];
    const removed = [];
    const popped = [];
    const itemRoot = {classList: {contains: () => false}};
    const menuEl = {style: {}, classList: {contains: () => true}};
    const messages = [];
    const calls = [];
    const previousWindow = globalThis.window;
    const previousFetch = globalThis.__siyuanFetchSyncPost;
    const previousShowMessage = globalThis.__siyuanShowMessage;

    globalThis.window = {
        siyuan: {
            zIndex: 20,
            languages: {
                copy: "复制",
                rename: "重命名",
                delete: "删除",
                copyBlockRef: "复制为块引用",
                copyProtocol: "复制块超链接",
                copyProtocolInMd: "复制块 Markdown 链接",
                copyHPath: "复制可读路径",
                copyID: "复制 ID",
            },
            config: {
                keymap: {
                    editor: {
                        general: {
                            copyBlockRef: {custom: "Ctrl+Shift+C"},
                            copyProtocol: {custom: "Ctrl+Alt+L"},
                            copyProtocolInMd: {custom: ""},
                            copyHPath: {custom: "Ctrl+Shift+P"},
                            copyID: {custom: "Ctrl+Shift+I"},
                        },
                    },
                },
            },
            menus: {
                menu: {
                    element: menuEl,
                    addItem: (item) => added.push(item),
                    remove: () => {
                        removed.push(true);
                        itemRoot.items = [];
                        added.length = 0;
                    },
                    popup: (pos) => popped.push(pos),
                },
            },
        },
    };
    globalThis.__siyuanShowMessage = (message) => messages.push(message);

    return {
        added,
        removed,
        popped,
        messages,
        menuEl,
        cleanup() {
            globalThis.window = previousWindow;
            globalThis.__siyuanFetchSyncPost = previousFetch;
            globalThis.__siyuanShowMessage = previousShowMessage;
        },
    };
}

test("formatCopyContent builds exact native copy strings", () => {
    const id = "20261227013421-2q5hfdv";
    assert.equal(formatCopyContent("copyID", id), id);
    assert.equal(formatCopyContent("copyProtocol", id), `siyuan://blocks/${id}`);
    assert.equal(formatCopyContent("copyProtocolInMd", id, {refText: "Cpt"}), `[Cpt](siyuan://blocks/${id})`);
    assert.equal(formatCopyContent("copyBlockRef", id, {refText: "Cpt"}), `((${id} 'Cpt'))`);
    assert.equal(formatCopyContent("copyHPath", id, {hPath: "/Account/Cpt"}), "/Account/Cpt");

    assert.equal(formatCopyContent("copyProtocolInMd", id, {}), "");
    assert.equal(formatCopyContent("copyBlockRef", id, {refText: "  "}), "");
    assert.equal(formatCopyContent("copyHPath", id, {hPath: undefined}), "");
});

test("buildCopySubmenuItems returns exactly five native items with labels and accelerators", () => {
    const env = setupSiyuan();
    try {
        const kinds = [];
        const items = buildCopySubmenuItems((kind) => kinds.push(kind));
        assert.deepEqual(items.map((item) => item.label), [
            "复制为块引用",
            "复制块超链接",
            "复制块 Markdown 链接",
            "复制可读路径",
            "复制 ID",
        ]);
        assert.deepEqual(items.map((item) => item.accelerator), [
            "Ctrl+Shift+C",
            "Ctrl+Alt+L",
            undefined,
            "Ctrl+Shift+P",
            "Ctrl+Shift+I",
        ]);
        items[1].click();
        assert.deepEqual(kinds, ["copyProtocol"]);
    } finally {
        env.cleanup();
    }
});

test("writeClipboardText uses navigator.clipboard first and falls back on rejection", async () => {
    const written = [];
    const ok = await writeClipboardText("hello", {
        clipboard: {writeText: async (value) => written.push(value)},
    }, null);
    assert.equal(ok, true);
    assert.deepEqual(written, ["hello"]);

    let execCommandArg = "";
    let appendedValue = "";
    const fakeDoc = {
        body: {
            appendChild(node) {
                appendedValue = node.value;
                return node;
            },
        },
        createElement: () => ({
            style: {},
            focus() {},
            select() {},
            remove() {},
        }),
        execCommand: (cmd) => {
            execCommandArg = cmd;
            return true;
        },
    };
    const fallbackOk = await writeClipboardText("fallback-text", {
        clipboard: {writeText: async () => {
            throw new Error("denied");
        }},
    }, fakeDoc);
    assert.equal(fallbackOk, true);
    assert.equal(appendedValue, "fallback-text");
    assert.equal(execCommandArg, "copy");
});

test("openContextMenu builds 3 items with copy submenu and does not stack on repeated right click", () => {
    const env = setupSiyuan();
    try {
        const overlay = Object.create(DirectoryOverlay.prototype);
        overlay.visible = [
            {key: "box:b1", id: "b1", title: "Notebook", isNotebook: true},
            {key: "doc1", id: "20261227013421-2q5hfdv", title: "Doc One", isNotebook: false},
        ];
        overlay.activeIndex = 0;
        overlay.list = null;
        overlay.plugin = {};

        let prevented = 0;
        overlay.openContextMenu({
            target: {closest: (sel) => sel === "[data-sad-overlay-row]" ? {getAttribute: () => "doc1"} : null},
            clientX: 120,
            clientY: 240,
            preventDefault: () => { prevented += 1; },
            stopPropagation() {},
        });
        assert.equal(prevented, 1);
        assert.equal(overlay.activeIndex, 1);
        assert.deepEqual(env.popped, [{x: 120, y: 240}]);
        assert.equal(env.removed.length, 1);
        assert.equal(env.added.length, 3);
        assert.equal(env.added[0].type, "submenu");
        assert.equal(env.added[0].icon, "iconCopy");
        assert.equal(env.added[0].label, "复制");
        assert.equal(env.added[0].submenu.length, 5);
        assert.equal(env.added[1].label, "重命名");
        assert.equal(env.added[2].label, "删除");
        assert.ok(Number(env.menuEl.style.zIndex) >= 3300);

        overlay.openContextMenu({
            target: {closest: () => ({getAttribute: () => "doc1"})},
            clientX: 130,
            clientY: 250,
            preventDefault() {},
            stopPropagation() {},
        });
        assert.equal(env.removed.length, 2);
        assert.equal(env.added.length, 3);

        overlay.openContextMenu({
            target: {closest: () => ({getAttribute: () => "box:b1"})},
            clientX: 10,
            clientY: 10,
            preventDefault() {},
            stopPropagation() {},
        });
        assert.equal(env.popped.length, 2, "notebook row must not open a new menu");

        let blankPrevented = 0;
        overlay.openContextMenu({
            target: {closest: () => null},
            preventDefault: () => { blankPrevented += 1; },
            stopPropagation() {},
        });
        assert.equal(blankPrevented, 0, "blank area keeps default behavior without showing menu");
    } finally {
        env.cleanup();
    }
});

test("copyItem formats all 5 kinds including search-mode rows without hpath", async () => {
    const env = setupSiyuan();
    const id = "20261227013421-2q5hfdv";
    const copied = [];
    const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, "navigator");
    Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: {clipboard: {writeText: async (value) => copied.push(value)}},
    });
    globalThis.__siyuanFetchSyncPost = async (url, payload) => {
        assert.deepEqual(payload, {id});
        if (url === "/api/block/getRefText") {
            return {code: 0, data: "Cpt"};
        }
        if (url === "/api/filetree/getHPathByID") {
            return {code: 0, data: "/Account/Cpt"};
        }
        return {code: 1, msg: "unexpected"};
    };

    try {
        const overlay = Object.create(DirectoryOverlay.prototype);
        const searchRow = {id, title: "Cpt"};
        assert.equal(await overlay.copyItem("copyID", searchRow), true);
        assert.equal(await overlay.copyItem("copyProtocol", searchRow), true);
        assert.equal(await overlay.copyItem("copyProtocolInMd", searchRow), true);
        assert.equal(await overlay.copyItem("copyBlockRef", searchRow), true);
        assert.equal(await overlay.copyItem("copyHPath", searchRow), true);

        assert.deepEqual(copied, [
            id,
            `siyuan://blocks/${id}`,
            `[Cpt](siyuan://blocks/${id})`,
            `((${id} 'Cpt'))`,
            "/Account/Cpt",
        ]);

        globalThis.__siyuanFetchSyncPost = async () => ({code: -1, msg: "not found"});
        assert.equal(await overlay.copyItem("copyHPath", searchRow), false);
        assert.equal(copied.length, 5, "failed request must not write to clipboard");
        assert.ok(env.messages.some((msg) => msg.includes("not found")));
    } finally {
        if (originalDescriptor) {
            Object.defineProperty(globalThis, "navigator", originalDescriptor);
        }
        env.cleanup();
    }
});

test("Esc closes menu first without closing overlay, and close removes overlay menu", () => {
    const env = setupSiyuan();
    try {
        const overlay = Object.create(DirectoryOverlay.prototype);
        overlay.element = {remove() {}};
        overlay.visible = [];
        overlay.list = null;
        let closed = 0;
        overlay.close = () => { closed += 1; };

        env.menuEl.classList.contains = () => false;
        assert.equal(isOverlayMenuOpen(env.menu), false);

        const menuEl = globalThis.window.siyuan.menus.menu.element;
        menuEl.classList.contains = (cls) => cls !== "fn__none";
        assert.equal(isOverlayMenuOpen(globalThis.window.siyuan.menus.menu), true);
        overlay.onKeydown({key: "Escape", preventDefault() {}, stopPropagation() {}});
        assert.equal(closed, 0);

        menuEl.classList.contains = () => true;
        overlay.onKeydown({key: "Escape", preventDefault() {}, stopPropagation() {}});
        assert.equal(closed, 1);
    } finally {
        env.cleanup();
    }
});
