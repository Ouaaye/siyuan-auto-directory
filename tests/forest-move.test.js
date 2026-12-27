import test from "node:test";
import assert from "node:assert/strict";
import {
    applyForestMove,
    canDropInForest,
    evaluateForestDrop,
    findForestNode,
    findForestParentList,
    moveTargetApiId,
} from "../src/forest-move.js";

function sampleForest() {
    return [
        {
            key: "box:b1",
            id: "b1",
            title: "笔记本B1",
            isNotebook: true,
            hpath: "/",
            box: "b1",
            parentPath: "",
            children: [
                {
                    key: "p1",
                    id: "p1",
                    title: "父文档",
                    hpath: "/父文档",
                    parentPath: "",
                    box: "b1",
                    children: [
                        {
                            key: "c1",
                            id: "c1",
                            title: "子文档",
                            hpath: "/父文档/子文档",
                            parentPath: "/父文档",
                            box: "b1",
                            children: [
                                {
                                    key: "g1",
                                    id: "g1",
                                    title: "孙文档",
                                    hpath: "/父文档/子文档/孙文档",
                                    parentPath: "/父文档/子文档",
                                    box: "b1",
                                    children: [],
                                },
                            ],
                        },
                        {
                            key: "c2",
                            id: "c2",
                            title: "子文档2",
                            hpath: "/父文档/子文档2",
                            parentPath: "/父文档",
                            box: "b1",
                            children: [],
                        },
                    ],
                },
                {key: "p2", id: "p2", title: "第二篇", hpath: "/第二篇", parentPath: "", box: "b1", children: []},
                {key: "p3", id: "p3", title: "第三篇", hpath: "/第三篇", parentPath: "", box: "b1", children: []},
            ],
        },
        {
            key: "box:b2",
            id: "b2",
            title: "笔记本B2",
            isNotebook: true,
            hpath: "/",
            box: "b2",
            parentPath: "",
            children: [
                {
                    key: "q1",
                    id: "q1",
                    title: "另一本",
                    hpath: "/另一本",
                    parentPath: "",
                    box: "b2",
                    children: [
                        {
                            key: "q2",
                            id: "q2",
                            title: "另一子",
                            hpath: "/另一本/另一子",
                            parentPath: "/另一本",
                            box: "b2",
                            children: [],
                        },
                    ],
                },
                {key: "q3", id: "q3", title: "另一篇", hpath: "/另一篇", parentPath: "", box: "b2", children: []},
            ],
        },
    ];
}

function ids(list) {
    return (Array.isArray(list) ? list : []).map((node) => node.id);
}

test("findForestNode 找到文档节点、笔记本节点，缺失返回 null", () => {
    const forest = sampleForest();
    assert.equal(findForestNode(forest, "g1"), forest[0].children[0].children[0].children[0]);
    assert.equal(findForestNode(forest, "c2"), forest[0].children[0].children[1]);
    assert.equal(findForestNode(forest, "b2"), forest[1]);
    assert.equal(findForestNode(forest, "zzz"), null);
    assert.equal(findForestNode(forest, ""), null);
    assert.equal(findForestNode(null, "p1"), null);
});

test("findForestParentList 返回父列表、下标、父节点与所属笔记本", () => {
    const forest = sampleForest();
    const p1 = forest[0].children[0];
    const loc = findForestParentList(forest, "c1");
    assert.equal(loc.parentList, p1.children);
    assert.equal(loc.index, 0);
    assert.equal(loc.parentNode, p1);
    assert.equal(loc.boxId, "b1");

    const deepLoc = findForestParentList(forest, "g1");
    assert.equal(deepLoc.parentList, p1.children[0].children);
    assert.equal(deepLoc.index, 0);
    assert.equal(deepLoc.parentNode, p1.children[0]);
    assert.equal(deepLoc.boxId, "b1");

    const boxLoc = findForestParentList(forest, "b2");
    assert.equal(boxLoc.parentList, forest);
    assert.equal(boxLoc.index, 1);
    assert.equal(boxLoc.parentNode, null);
    assert.equal(boxLoc.boxId, "");

    assert.deepEqual(findForestParentList(forest, "zzz"), {
        parentList: null,
        index: -1,
        parentNode: null,
        boxId: "",
    });
    assert.deepEqual(findForestParentList(forest, ""), {
        parentList: null,
        index: -1,
        parentNode: null,
        boxId: "",
    });
});

test("evaluateForestDrop 拒绝非法位置", () => {
    const forest = sampleForest();
    for (const position of ["over", "", null, undefined, "INSIDE"]) {
        assert.deepEqual(evaluateForestDrop(forest, "p1", "p2", position), {
            ok: false,
            reason: "invalid-position",
        });
    }
});

test("evaluateForestDrop 拒绝自身与缺失源", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "p1", "inside"), {ok: false, reason: "self-or-missing"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "p1", "before"), {ok: false, reason: "self-or-missing"});
    assert.deepEqual(evaluateForestDrop(forest, "b1", "b1", "inside"), {ok: false, reason: "self-or-missing"});
    assert.deepEqual(evaluateForestDrop(forest, "zzz", "p2", "inside"), {ok: false, reason: "self-or-missing"});
    assert.deepEqual(evaluateForestDrop(forest, "", "p2", "inside"), {ok: false, reason: "self-or-missing"});
});

test("evaluateForestDrop 目标缺失", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "zzz", "inside"), {ok: false, reason: "target-missing"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "", "before"), {ok: false, reason: "target-missing"});
});

test("evaluateForestDrop 拒绝拖动笔记本", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "b1", "p2", "inside"), {
        ok: false,
        reason: "source-is-notebook",
    });
    assert.deepEqual(evaluateForestDrop(forest, "b1", "b2", "inside"), {
        ok: false,
        reason: "source-is-notebook",
    });
    assert.deepEqual(evaluateForestDrop(forest, "b1", "p1", "before"), {
        ok: false,
        reason: "source-is-notebook",
    });
});

test("evaluateForestDrop 拒绝把文档排在笔记本前后", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "b2", "before"), {
        ok: false,
        reason: "notebook-position",
    });
    assert.deepEqual(evaluateForestDrop(forest, "p1", "b1", "after"), {
        ok: false,
        reason: "notebook-position",
    });
    assert.deepEqual(evaluateForestDrop(forest, "p1", "b1", "inside"), {ok: true, reason: "ok"});
});

test("evaluateForestDrop 拒绝移入自身子树（cycle）", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "c1", "inside"), {ok: false, reason: "cycle"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "g1", "inside"), {ok: false, reason: "cycle"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "g1", "before"), {ok: false, reason: "cycle"});
    assert.deepEqual(evaluateForestDrop(forest, "c1", "g1", "after"), {ok: false, reason: "cycle"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "p1", "inside"), {ok: false, reason: "self-or-missing"});
});

test("evaluateForestDrop 拒绝跨笔记本的 before/after", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "q1", "before"), {
        ok: false,
        reason: "cross-notebook",
    });
    assert.deepEqual(evaluateForestDrop(forest, "c1", "q2", "after"), {
        ok: false,
        reason: "cross-notebook",
    });
    assert.deepEqual(evaluateForestDrop(forest, "q3", "p3", "before"), {
        ok: false,
        reason: "cross-notebook",
    });
});

test("evaluateForestDrop 允许跨笔记本 inside", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "q1", "inside"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "c1", "b2", "inside"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "q1", "p2", "inside"), {ok: true, reason: "ok"});
});

test("evaluateForestDrop 允许同列表 before/after 与 inside", () => {
    const forest = sampleForest();
    assert.deepEqual(evaluateForestDrop(forest, "p1", "p3", "before"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "c1", "c2", "after"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "p2", "after"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "c2", "c1", "before"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "p2", "inside"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "g1", "p1", "inside"), {ok: true, reason: "ok"});
    assert.deepEqual(evaluateForestDrop(forest, "p1", "b1", "inside"), {ok: true, reason: "ok"});
});

test("canDropInForest 返回布尔值", () => {
    const forest = sampleForest();
    assert.equal(canDropInForest(forest, "p1", "p2", "inside"), true);
    assert.equal(canDropInForest(forest, "p1", "g1", "inside"), false);
    assert.equal(canDropInForest(forest, "p1", "q1", "before"), false);
    assert.equal(canDropInForest(forest, "p1", "q1", "inside"), true);
    assert.equal(canDropInForest(forest, "b1", "p2", "inside"), false);
});

test("moveTargetApiId 返回 moveDocsByID / reorderDocs 所需的目标 id", () => {
    const forest = sampleForest();
    assert.equal(moveTargetApiId(forest, "b1", "inside"), "b1");
    assert.equal(moveTargetApiId(forest, "p2", "inside"), "p2");
    assert.equal(moveTargetApiId(forest, "p2", "before"), "p2");
    assert.equal(moveTargetApiId(forest, "q2", "after"), "q2");
    assert.equal(moveTargetApiId(forest, "b2", "before"), "");
    assert.equal(moveTargetApiId(forest, "b2", "after"), "");
    assert.equal(moveTargetApiId(forest, "zzz", "inside"), "");
    assert.equal(moveTargetApiId(forest, "p2", "over"), "");
    assert.equal(moveTargetApiId(forest, "p2", ""), "");
});

test("applyForestMove 不修改原森林且保持无关分支引用", () => {
    const forest = sampleForest();
    const before = JSON.stringify(forest);
    const next = applyForestMove(forest, "c1", "p2", "inside");

    assert.equal(JSON.stringify(forest), before);
    assert.notEqual(next, forest);
    // 无关分支保持引用不变
    assert.equal(next[1], forest[1]);
    assert.equal(next[0].children[2], forest[0].children[2]);
    // 源路径上的祖先被克隆，但其未受影响的兄弟节点保持引用
    assert.notEqual(next[0].children[0], forest[0].children[0]);
    assert.equal(next[0].children[0].children[0], forest[0].children[0].children[1]);
    // 目标父节点被克隆
    assert.notEqual(next[0].children[1], forest[0].children[1]);

    assert.deepEqual(ids(next[0].children), ["p1", "p2", "p3"]);
    assert.deepEqual(ids(next[0].children[0].children), ["c2"]);
    assert.deepEqual(ids(next[0].children[1].children), ["c1"]);
    const moved = next[0].children[1].children[0];
    assert.equal(moved.hpath, "/第二篇/子文档");
    assert.equal(moved.parentPath, "/第二篇");
    assert.equal(moved.box, "b1");
    assert.deepEqual(ids(moved.children), ["g1"]);
    assert.equal(moved.children[0].hpath, "/第二篇/子文档/孙文档");
    assert.equal(moved.children[0].parentPath, "/第二篇/子文档");
    assert.equal(moved.children[0].box, "b1");
    // 不凭空添加 depth / parentKey
    assert.equal(Object.prototype.hasOwnProperty.call(moved, "depth"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(moved, "parentKey"), false);
    // 原节点未被改写
    assert.equal(forest[0].children[0].children[0].hpath, "/父文档/子文档");
    assert.equal(forest[0].children[0].children[0].parentPath, "/父文档");
});

test("applyForestMove 移动带子树文档到另一文档时更新路径与 box", () => {
    const forest = sampleForest();
    const before = JSON.stringify(forest);
    const next = applyForestMove(forest, "p1", "q1", "inside");

    assert.equal(JSON.stringify(forest), before);
    assert.notEqual(next, forest);
    assert.deepEqual(ids(next[0].children), ["p2", "p3"]);
    // b1 内未受影响的分支保持引用
    assert.equal(next[0].children[0], forest[0].children[1]);
    assert.equal(next[0].children[1], forest[0].children[2]);

    const q1Node = next[1].children[0];
    assert.deepEqual(ids(q1Node.children), ["q2", "p1"]);
    // q1 的原有子节点保持引用
    assert.equal(q1Node.children[0], forest[1].children[0].children[0]);
    assert.equal(next[1].children[1], forest[1].children[1]);

    const moved = q1Node.children[1];
    assert.equal(moved.id, "p1");
    assert.equal(moved.hpath, "/另一本/父文档");
    assert.equal(moved.parentPath, "/另一本");
    assert.equal(moved.box, "b2");
    assert.deepEqual(ids(moved.children), ["c1", "c2"]);

    const movedC1 = moved.children[0];
    assert.equal(movedC1.hpath, "/另一本/父文档/子文档");
    assert.equal(movedC1.parentPath, "/另一本/父文档");
    assert.equal(movedC1.box, "b2");
    assert.deepEqual(ids(movedC1.children), ["g1"]);

    const movedG1 = movedC1.children[0];
    assert.equal(movedG1.hpath, "/另一本/父文档/子文档/孙文档");
    assert.equal(movedG1.parentPath, "/另一本/父文档/子文档");
    assert.equal(movedG1.box, "b2");

    const movedC2 = moved.children[1];
    assert.equal(movedC2.hpath, "/另一本/父文档/子文档2");
    assert.equal(movedC2.parentPath, "/另一本/父文档");
    assert.equal(movedC2.box, "b2");

    // 原节点保持不变
    assert.equal(forest[0].children[0].hpath, "/父文档");
    assert.equal(forest[0].children[0].box, "b1");
    assert.equal(forest[0].children[0].children[0].box, "b1");
});

test("applyForestMove 同列表向下移动（after）保持全部兄弟", () => {
    const forest = sampleForest();
    const before = JSON.stringify(forest);
    const next = applyForestMove(forest, "p1", "p3", "after");

    assert.equal(JSON.stringify(forest), before);
    assert.deepEqual(ids(next[0].children), ["p2", "p3", "p1"]);
    // 路径未变，节点对象引用可以原样保留
    assert.equal(next[0].children[0], forest[0].children[1]);
    assert.equal(next[0].children[1], forest[0].children[2]);
    assert.equal(next[0].children[2], forest[0].children[0]);
    assert.equal(next[1], forest[1]);

    // 嵌套列表内向下移动
    const nested = applyForestMove(forest, "c1", "c2", "after");
    assert.deepEqual(ids(nested[0].children[0].children), ["c2", "c1"]);
    assert.equal(nested[0].children[0].children[0], forest[0].children[0].children[1]);
    assert.equal(nested[0].children[0].children[1], forest[0].children[0].children[0]);
    // 被移动节点的子树保持引用
    assert.equal(
        nested[0].children[0].children[1].children[0],
        forest[0].children[0].children[0].children[0],
    );
    assert.equal(nested[1], forest[1]);
});

test("applyForestMove 同列表向上移动（before）保持全部兄弟", () => {
    const forest = sampleForest();
    const next = applyForestMove(forest, "p3", "p1", "before");
    assert.deepEqual(ids(next[0].children), ["p3", "p1", "p2"]);
    assert.equal(next[0].children[0], forest[0].children[2]);
    assert.equal(next[0].children[1], forest[0].children[0]);
    assert.equal(next[0].children[2], forest[0].children[1]);

    const after = applyForestMove(forest, "p3", "p1", "after");
    assert.deepEqual(ids(after[0].children), ["p1", "p3", "p2"]);

    const middle = applyForestMove(forest, "p1", "p3", "before");
    assert.deepEqual(ids(middle[0].children), ["p2", "p1", "p3"]);

    const nested = applyForestMove(forest, "c2", "c1", "before");
    assert.deepEqual(ids(nested[0].children[0].children), ["c2", "c1"]);
});

test("applyForestMove 同列表相邻移动与原地 inside 为 no-op", () => {
    const forest = sampleForest();
    assert.equal(applyForestMove(forest, "p1", "p2", "before"), forest);
    assert.equal(applyForestMove(forest, "p2", "p1", "after"), forest);
    assert.equal(applyForestMove(forest, "c1", "c2", "before"), forest);
    assert.equal(applyForestMove(forest, "c2", "p1", "inside"), forest);
    // p3 已是笔记本根列表的最后一个子节点
    assert.equal(applyForestMove(forest, "p3", "b1", "inside"), forest);
    // p1 不是最后一个：inside 笔记本根会把 p1 移到末尾
    assert.deepEqual(ids(applyForestMove(forest, "p1", "b1", "inside")[0].children), ["p2", "p3", "p1"]);
});

test("applyForestMove 移入笔记本根节点清空 parentPath 并重置 hpath", () => {
    const forest = sampleForest();
    const before = JSON.stringify(forest);

    // 从更深层移入当前笔记本根
    const next = applyForestMove(forest, "c1", "b1", "inside");
    assert.equal(JSON.stringify(forest), before);
    assert.deepEqual(ids(next[0].children), ["p1", "p2", "p3", "c1"]);
    assert.deepEqual(ids(next[0].children[0].children), ["c2"]);
    const moved = next[0].children[3];
    assert.equal(moved.id, "c1");
    assert.equal(moved.parentPath, "");
    assert.equal(moved.hpath, "/子文档");
    assert.equal(moved.box, "b1");
    assert.deepEqual(ids(moved.children), ["g1"]);
    assert.equal(moved.children[0].parentPath, "/子文档");
    assert.equal(moved.children[0].hpath, "/子文档/孙文档");
    assert.equal(moved.children[0].box, "b1");

    // 根级文档移入根末尾：路径不变，直接复用原节点引用
    const toEnd = applyForestMove(forest, "p1", "b1", "inside");
    assert.deepEqual(ids(toEnd[0].children), ["p2", "p3", "p1"]);
    const movedRoot = toEnd[0].children[2];
    assert.equal(movedRoot, forest[0].children[0]);
    assert.equal(movedRoot.parentPath, "");
    assert.equal(movedRoot.hpath, "/父文档");

    // 跨笔记本移入另一笔记本根
    const cross = applyForestMove(forest, "p1", "b2", "inside");
    assert.deepEqual(ids(cross[0].children), ["p2", "p3"]);
    assert.deepEqual(ids(cross[1].children), ["q1", "q3", "p1"]);
    const crossMoved = cross[1].children[2];
    assert.equal(crossMoved.parentPath, "");
    assert.equal(crossMoved.hpath, "/父文档");
    assert.equal(crossMoved.box, "b2");
    assert.equal(crossMoved.children[0].box, "b2");
    assert.equal(crossMoved.children[0].hpath, "/父文档/子文档");
    assert.equal(crossMoved.children[0].parentPath, "/父文档");
    assert.equal(crossMoved.children[0].children[0].box, "b2");
});

test("applyForestMove 移入当前父文档末尾不重复", () => {
    const forest = sampleForest();
    const next = applyForestMove(forest, "c1", "p1", "inside");
    assert.deepEqual(ids(next[0].children[0].children), ["c2", "c1"]);
    assert.equal(next[0].children[0].children.length, 2);
    // 孙文档仍在 c1 下
    assert.deepEqual(ids(next[0].children[0].children[1].children), ["g1"]);
    assert.equal(next[0].children[0].children[1].children[0].hpath, "/父文档/子文档/孙文档");

    // 已在末尾 -> no-op
    assert.equal(applyForestMove(forest, "c2", "p1", "inside"), forest);
});

test("applyForestMove 非法移动返回原森林", () => {
    const forest = sampleForest();
    assert.equal(applyForestMove(forest, "p1", "g1", "inside"), forest);
    assert.equal(applyForestMove(forest, "b1", "p2", "inside"), forest);
    assert.equal(applyForestMove(forest, "p1", "b2", "before"), forest);
    assert.equal(applyForestMove(forest, "p1", "zzz", "inside"), forest);
    assert.equal(applyForestMove(forest, "zzz", "p1", "inside"), forest);
    assert.equal(applyForestMove(forest, "p1", "p1", "inside"), forest);
    assert.equal(applyForestMove(forest, "p1", "p2", "over"), forest);
});

test("applyForestMove 跨笔记本 before/after 返回原森林", () => {
    const forest = sampleForest();
    assert.equal(applyForestMove(forest, "p1", "q1", "before"), forest);
    assert.equal(applyForestMove(forest, "p1", "q3", "after"), forest);
    assert.equal(applyForestMove(forest, "q2", "p3", "before"), forest);
});

test("applyForestMove 在节点缺少 hpath / parentPath 时仍能推导目标路径", () => {
    const forest = [
        {
            key: "box:n1",
            id: "n1",
            title: "笔记本",
            isNotebook: true,
            children: [
                // 缺少 hpath / parentPath 的源节点
                {key: "s", id: "s", title: "源", children: []},
                {
                    key: "p",
                    id: "p",
                    title: "父",
                    hpath: "/父",
                    children: [
                        // 缺少 hpath 的目标节点，只能由 parentPath + title 推导
                        {key: "t", id: "t", title: "目标", parentPath: "/父", children: []},
                    ],
                },
            ],
        },
    ];
    const next = applyForestMove(forest, "s", "t", "inside");
    const moved = next[0].children[0].children[0].children[0];
    assert.equal(moved.id, "s");
    assert.equal(moved.hpath, "/父/目标/源");
    assert.equal(moved.parentPath, "/父/目标");
    assert.equal(moved.box, "n1");

    const toRoot = applyForestMove(forest, "s", "n1", "inside");
    const rootMoved = toRoot[0].children[1];
    assert.equal(rootMoved.id, "s");
    assert.equal(rootMoved.hpath, "/源");
    assert.equal(rootMoved.parentPath, "");
    assert.equal(rootMoved.box, "n1");

    // 目标自身缺少 hpath 与 parentPath 时按标题作为根路径
    const bare = [
        {
            key: "box:n2",
            id: "n2",
            title: "笔记本",
            isNotebook: true,
            children: [
                {key: "target", id: "target", title: "裸目标", children: []},
                {key: "src", id: "src", title: "源", children: []},
            ],
        },
    ];
    const bareNext = applyForestMove(bare, "src", "target", "inside");
    const bareMoved = bareNext[0].children[0].children[0];
    assert.equal(bareMoved.hpath, "/裸目标/源");
    assert.equal(bareMoved.parentPath, "/裸目标");
});

test("applyForestMove 仅对自带 depth / parentKey 的节点做条件更新", () => {
    const forest = [
        {
            key: "box:n1",
            id: "n1",
            title: "笔记本",
            isNotebook: true,
            depth: 0,
            parentKey: "",
            children: [
                {
                    key: "p",
                    id: "p",
                    title: "父",
                    hpath: "/父",
                    parentPath: "",
                    box: "n1",
                    depth: 1,
                    parentKey: "box:n1",
                    children: [
                        {
                            key: "c",
                            id: "c",
                            title: "子",
                            hpath: "/父/子",
                            parentPath: "/父",
                            box: "n1",
                            depth: 2,
                            parentKey: "p",
                            children: [],
                        },
                    ],
                },
                {
                    key: "t",
                    id: "t",
                    title: "目标",
                    hpath: "/目标",
                    parentPath: "",
                    box: "n1",
                    depth: 1,
                    parentKey: "box:n1",
                    children: [],
                },
            ],
        },
    ];
    const next = applyForestMove(forest, "p", "t", "inside");
    // p 从根列表移除后，t 成为笔记本根列表的唯一子节点
    assert.deepEqual(ids(next[0].children), ["t"]);
    const moved = next[0].children[0].children[0];
    assert.equal(moved.id, "p");
    assert.equal(moved.depth, 2);
    assert.equal(moved.parentKey, "t");
    assert.equal(moved.children[0].id, "c");
    assert.equal(moved.children[0].depth, 3);
    assert.equal(moved.children[0].parentKey, "p");
    assert.equal(moved.children[0].hpath, "/目标/父/子");
});
