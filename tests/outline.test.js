import test from "node:test";
import assert from "node:assert/strict";
import {
    buildDocOutline,
    buildOutline,
    decodeOutlineName,
    headingLevel,
    outlineCompactCap,
    outlineExpandCap,
    outlineOverflows,
    outlineSignature,
    pickCurrentHeading,
    OutlinePanel,
} from "../src/outline.js";

test("refreshing the outline keeps the heading at the caret even near the document end", (t) => {
    const anchor = {nodeType: 1};
    const caretHeading = {
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({top: 700}),
    };
    const firstHeading = {
        compareDocumentPosition: () => 4,
        getBoundingClientRect: () => ({top: -20}),
    };
    const editor = {
        contains: (node) => node === anchor,
        querySelector(selector) {
            return {
                '[data-node-id="first"]': firstHeading,
                '[data-node-id="caret"]': caretHeading,
            }[selector] || null;
        },
    };
    anchor.closest = () => ({getAttribute: () => "body"});
    t.mock.method(Date, "now", () => 3000);
    const previousWindow = globalThis.window;
    const previousNode = globalThis.Node;
    const previousFrame = globalThis.requestAnimationFrame;
    globalThis.window = {getSelection: () => ({anchorNode: anchor})};
    globalThis.Node = {DOCUMENT_POSITION_FOLLOWING: 4, DOCUMENT_POSITION_CONTAINED_BY: 16};
    let scrollFrame;
    globalThis.requestAnimationFrame = (callback) => {
        scrollFrame = callback;
        return 1;
    };
    t.after(() => {
        globalThis.window = previousWindow;
        globalThis.Node = previousNode;
        globalThis.requestAnimationFrame = previousFrame;
    });

    const container = {
        scrollTop: 300,
        scrollHeight: 2000,
        clientHeight: 800,
        getBoundingClientRect: () => ({top: 0, height: 800}),
    };
    const context = {id: "doc"};
    const headings = buildOutline([{id: "first", content: "开头"}, {id: "caret", content: "新增标题"}]);
    const panel = Object.assign(Object.create(OutlinePanel.prototype), {
        context,
        protyle: {wysiwyg: {element: editor}},
        headings: headings.slice(0, 1),
        signature: outlineSignature(headings.slice(0, 1)),
        lockUntil: 0,
        list: {},
        scrollContainer: () => container,
        attachScroll() {},
        applyConfig() {},
        updateExpandAvailability() {},
        setCurrent(id) { this.currentId = id; },
    });

    panel.updateFromSelection();
    panel.update(context, headings);
    assert.equal(panel.currentId, "caret", "the outline refresh can now resolve the caret's heading");

    container.scrollTop = 1200;
    panel.update(context, [...headings, {id: "last", title: "末尾", level: 1}]);
    assert.equal(panel.currentId, "caret", "a refresh at the scroll limit still follows the caret");

    panel.selectionHoldUntil = 0;
    panel.onScroll();
    scrollFrame();
    assert.equal(panel.currentId, "last", "scrolling to the bottom follows the last heading");

    panel.updateFromSelection();
    assert.equal(panel.currentId, "caret", "moving the caret at the scroll limit follows its heading");
});

test("repeat bottom clicks keep the document at its end and select the last heading", () => {
    const container = {scrollTop: 0, scrollHeight: 900, clientHeight: 500};
    const panel = Object.create(OutlinePanel.prototype);
    let writes = 0;
    Object.assign(panel, {
        headings: [{id: "first"}, {id: "last"}],
        scrollElement: container,
        attachScroll() {},
        reduceMotion: () => true,
        setCurrent(id) { this.currentId = id; },
        scrollContainerTo(element, top) {
            writes += 1;
            element.scrollTop = top;
        },
    });
    try {
        panel.scrollToEdge("bottom");
        panel.scrollToEdge("bottom");
        panel.scrollToEdge("bottom");
        assert.equal(container.scrollTop, 400);
        assert.equal(panel.currentId, "last");
        assert.equal(writes, 1);
        assert.equal(panel.edgeTimer, 0);
    } finally {
        panel.cancelEdgeScroll();
    }
});

test("headingLevel reads SiYuan heading subtypes", () => {
    assert.equal(headingLevel("h1"), 1);
    assert.equal(headingLevel("h3"), 3);
    assert.equal(headingLevel("H6"), 6);
    assert.equal(headingLevel("h"), 1);
    assert.equal(headingLevel(""), 1);
    assert.equal(headingLevel("h9"), 1);
});

test("buildOutline keeps document order and trims titles", () => {
    const outline = buildOutline([
        {id: "a", content: "  第一章  ", subtype: "h1"},
        {id: "b", content: "1.1 小节", subtype: "h2"},
        {id: "c", content: "", subtype: "h3"},
    ]);
    assert.deepEqual(outline, [
        {id: "a", title: "第一章", level: 1, order: 0},
        {id: "b", title: "1.1 小节", level: 2, order: 1},
        {id: "c", title: "未命名标题", level: 3, order: 2},
    ]);
});

test("buildOutline skips rows without ids and duplicates", () => {
    const outline = buildOutline([
        {id: "", content: "无 ID", subtype: "h1"},
        {id: "a", content: "一", subtype: "h1"},
        {id: "a", content: "重复", subtype: "h2"},
        null,
    ]);
    assert.deepEqual(outline.map((item) => item.id), ["a"]);
});

test("buildDocOutline flattens the kernel outline tree and decodes names", () => {
    const outline = buildDocOutline([
        {
            id: "a",
            name: "Agent&nbsp;五层栈",
            subType: "h1",
            blocks: [
                {
                    id: "b",
                    name: "01.&nbsp;TL;DR",
                    subType: "h2",
                    blocks: [{id: "c", name: "Stage&nbsp;3", subType: "h3"}],
                },
            ],
        },
        {id: "d", name: "TL;DR", subType: "h1"},
        {id: "e", name: "", subType: "h2"},
    ]);
    assert.deepEqual(outline.map((item) => [item.id, item.level, item.title]), [
        ["a", 1, "Agent 五层栈"],
        ["b", 2, "01. TL;DR"],
        ["c", 3, "Stage 3"],
        ["d", 1, "TL;DR"],
        ["e", 2, "未命名标题"],
    ]);
});

test("buildDocOutline falls back to depth when subtype is missing", () => {
    const outline = buildDocOutline([
        {id: "a", name: "一", blocks: [{id: "b", name: "二"}]},
    ]);
    assert.deepEqual(outline.map((item) => item.level), [1, 2]);
});

test("decodeOutlineName strips markup and decodes entities", () => {
    assert.equal(decodeOutlineName("<span>Hello</span>&nbsp;<b>world</b>"), "Hello world");
    assert.equal(decodeOutlineName("A &amp; B"), "A & B");
    assert.equal(decodeOutlineName(""), "");
});

test("pickCurrentHeading selects the last heading above the reading line", () => {
    const headings = [
        {id: "h1", level: 1},
        {id: "h2", level: 2},
        {id: "h3", level: 3},
    ];
    const boxes = new Map([
        ["h1", {top: 100, bottom: 140}],
        ["h2", {top: 300, bottom: 340}],
        ["h3", {top: 500, bottom: 540}],
    ]);
    assert.equal(pickCurrentHeading(headings, boxes, 350), "h2");
    assert.equal(pickCurrentHeading(headings, boxes, 600), "h3");
});

test("pickCurrentHeading falls back to the first rendered heading", () => {
    const headings = [
        {id: "h1", level: 1},
        {id: "h2", level: 2},
    ];
    const boxes = new Map([
        ["h1", {top: 100, bottom: 140}],
        ["h2", {top: 300, bottom: 340}],
    ]);
    assert.equal(pickCurrentHeading(headings, boxes, 40), "h1");
    assert.equal(pickCurrentHeading([], boxes, 40), "");
    assert.equal(pickCurrentHeading(headings, new Map(), 40), "");
});

test("pickCurrentHeading skips headings that are not rendered", () => {
    const headings = [
        {id: "h1", level: 1},
        {id: "h2", level: 2},
        {id: "h3", level: 3},
    ];
    const boxes = new Map([
        ["h1", {top: 100, bottom: 140}],
        ["h3", {top: 500, bottom: 540}],
    ]);
    assert.equal(pickCurrentHeading(headings, boxes, 350), "h1");
    assert.equal(pickCurrentHeading(headings, boxes, 520), "h3");
});

test("outlineSignature changes when a heading or level changes", () => {
    const first = outlineSignature(buildOutline([
        {id: "a", content: "一", subtype: "h1"},
    ]));
    const renamed = outlineSignature(buildOutline([
        {id: "a", content: "二", subtype: "h1"},
    ]));
    const releveled = outlineSignature(buildOutline([
        {id: "a", content: "一", subtype: "h2"},
    ]));
    assert.notEqual(first, renamed);
    assert.notEqual(first, releveled);
    assert.equal(first, outlineSignature(buildOutline([
        {id: "a", content: "一", subtype: "h1"},
    ])));
});

test("outlineOverflows only reports real overflow past the slack", () => {
    assert.equal(outlineOverflows(312, 210), true);
    assert.equal(outlineOverflows(210, 210), false);
    assert.equal(outlineOverflows(211, 210), false);
    assert.equal(outlineOverflows(213, 210), true);
    assert.equal(outlineOverflows(500, 0), false);
    assert.equal(outlineOverflows(0, 0), false);
});

test("outlineExpandCap keeps a floor and falls back to the viewport", () => {
    assert.equal(outlineExpandCap(640, 900), 426);
    assert.equal(outlineExpandCap(300, 900), 120);
    assert.equal(outlineExpandCap(0, 800), 586);
    assert.equal(outlineExpandCap(0, 0), 120);
});

test("outlineCompactCap mirrors the CSS max-height clamp", () => {
    assert.equal(outlineCompactCap(900), 210);
    assert.equal(outlineCompactCap(600), 210);
    assert.equal(outlineCompactCap(400), 150);
    assert.equal(outlineCompactCap(0), 210);
});
