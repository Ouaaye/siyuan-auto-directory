import test from "node:test";
import assert from "node:assert/strict";
import {DIALOG_OPEN_CLASS, startDialogGuard} from "../src/dialog-guard.js";

function createFakeDom() {
    const bodyClasses = new Set();
    const nodes = [];
    const observers = [];
    let intervalFn = null;
    let clearedInterval = null;

    class FakeNode {
        constructor(cls, parent = null) {
            this.classes = new Set(cls.split(/\s+/).filter(Boolean));
            this.parent = parent;
            this.children = [];
            this.displayed = true;
            this.dataset = {};
            if (parent) {
                parent.children.push(this);
            }
        }
        matches(selector) {
            return selector.split(",").some((part) => {
                const token = part.trim();
                if (token.startsWith("[")) {
                    return false;
                }
                return token.startsWith(".") && this.classes.has(token.slice(1));
            });
        }
        closest(selector) {
            if (selector.includes("[data-dialog-closing")) {
                let cur = this;
                while (cur) {
                    if (cur.dataset.dialogClosing === "true") {
                        return cur;
                    }
                    cur = cur.parent;
                }
            }
            return null;
        }
        getClientRects() {
            return this.displayed ? [{width: 100, height: 40}] : [];
        }
    }

    const body = {
        classList: {
            add: (c) => bodyClasses.add(c),
            remove: (c) => bodyClasses.delete(c),
            toggle: (c, force) => {
                if (force) {
                    bodyClasses.add(c);
                } else {
                    bodyClasses.delete(c);
                }
            },
            contains: (c) => bodyClasses.has(c),
        },
    };

    function walk(children, out) {
        children.forEach((node) => {
            out.push(node);
            walk(node.children, out);
        });
    }

    const doc = {
        body,
        querySelectorAll() {
            const all = [];
            walk(nodes, all);
            return all.filter((node) => (
                node.classes.has("b3-dialog") || node.classes.has("b3-text-field__mask")
            ));
        },
    };

    // 只有顶层 append/remove 会触发观察器（childList: true, subtree: false）
    const rootList = {
        push(node) {
            nodes.push(node);
            observers.forEach((cb) => cb());
        },
        remove(node) {
            const idx = nodes.indexOf(node);
            if (idx !== -1) {
                nodes.splice(idx, 1);
                observers.forEach((cb) => cb());
            }
        },
    };

    const view = {
        MutationObserver: class {
            constructor(cb) {
                this.cb = cb;
                this.disconnected = false;
                observers.push(cb);
            }
            observe(target, options) {
                assert.equal(target, body);
                assert.deepEqual(options, {childList: true});
            }
            disconnect() {
                this.disconnected = true;
                const idx = observers.indexOf(this.cb);
                if (idx !== -1) {
                    observers.splice(idx, 1);
                }
            }
        },
        setInterval(fn) {
            intervalFn = fn;
            return 42;
        },
        clearInterval(id) {
            clearedInterval = id;
            intervalFn = null;
        },
    };

    return {
        doc,
        view,
        rootList,
        FakeNode,
        hasClass: (c) => bodyClasses.has(c),
        triggerFallback: () => intervalFn && intervalFn(),
        getClearedInterval: () => clearedInterval,
        activeObservers: () => observers.length,
    };
}

test("dialog guard hides outline while any dialog exists and restores afterwards", () => {
    const env = createFakeDom();
    const stop = startDialogGuard(env.doc, env.view);
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), false);

    const first = new env.FakeNode("wrapper");
    new env.FakeNode("b3-dialog", first);
    env.rootList.push(first);
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), true);

    // 嵌套第二个弹窗：关闭其中一个后仍保留隐藏
    const second = new env.FakeNode("b3-text-field__mask");
    env.rootList.push(second);
    env.rootList.remove(first);
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), true);

    // 最后一个关闭后恢复
    env.rootList.remove(second);
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), false);

    stop();
    assert.equal(env.activeObservers(), 0);
    assert.equal(env.getClearedInterval(), 42);
});

test("dialog guard ignores closing dialogs, hidden dialogs, and cleans up on unload", () => {
    const env = createFakeDom();
    const closing = new env.FakeNode("b3-dialog");
    closing.dataset.dialogClosing = "true";
    env.rootList.push(closing);

    const hidden = new env.FakeNode("b3-dialog");
    hidden.displayed = false;
    env.rootList.push(hidden);

    const stop = startDialogGuard(env.doc, env.view);
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), false);

    // 关闭动画期间再开一个正常弹窗
    const live = new env.FakeNode("b3-dialog");
    env.rootList.push(live);
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), true);

    // 弹窗仍在 DOM 中但被隐藏（例如 fn__none）：靠兜底定时器恢复
    live.displayed = false;
    env.triggerFallback();
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), false);
    live.displayed = true;
    env.triggerFallback();
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), true);

    // 卸载时即使弹窗还开着也要移除类并清理观察器
    stop();
    assert.equal(env.hasClass(DIALOG_OPEN_CLASS), false);
    assert.equal(env.activeObservers(), 0);
});
