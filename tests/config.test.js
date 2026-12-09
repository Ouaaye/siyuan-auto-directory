import test from "node:test";
import assert from "node:assert/strict";
import {normalizeConfig} from "../src/config.js";

test("normalizeConfig keeps supported settings", () => {
    assert.deepEqual(normalizeConfig({
        maxDepth: "3",
        defaultExpandedDepth: 7,
        autoExpand: false,
        showChildCount: false,
        showReferencedDocs: false,
        showDocumentTags: false,
        showCreatedTime: true,
        showUpdatedTime: false,
        confirmMove: false,
        onlyWhenEmpty: false,
    }), {
        maxDepth: 3,
        defaultExpandedDepth: 7,
        autoExpand: false,
        showChildCount: false,
        showReferencedDocs: false,
        showDocumentTags: false,
        showCreatedTime: true,
        showUpdatedTime: false,
        confirmMove: false,
        showOutlinePanel: false,
        showOutlineText: true,
        outlineFollow: true,
        outlineWidth: 240,
        readMarkers: [],
    });
});

test("normalizeConfig clamps bad values", () => {
    assert.deepEqual(normalizeConfig({
        maxDepth: -9,
        defaultExpandedDepth: 999,
        autoExpand: 0,
        showChildCount: 0,
        showReferencedDocs: 0,
        showDocumentTags: 0,
        showCreatedTime: 0,
        showUpdatedTime: 0,
        confirmMove: 0,
    }), {
        maxDepth: 0,
        defaultExpandedDepth: 50,
        autoExpand: true,
        showChildCount: true,
        showReferencedDocs: true,
        showDocumentTags: true,
        showCreatedTime: false,
        showUpdatedTime: true,
        confirmMove: true,
        showOutlinePanel: false,
        showOutlineText: true,
        outlineFollow: true,
        outlineWidth: 240,
        readMarkers: [],
    });
});

test("normalizeReadMarkers sanitizes names, dedupes, and caps at five", () => {
    const config = normalizeConfig({
        readMarkers: [
            {name: "read", unread: "未读", read: "已读"},
            {name: "read", unread: "重复", read: "重复"},
            {name: "", unread: "空"},
            {name: "review", unread: "要复习", read: "已复习", color: "purple"},
            {name: "a"}, {name: "b"}, {name: "c"},
        ],
    });
    assert.deepEqual(config.readMarkers, [
        {name: "read", unread: "未读", read: "已读", color: "blue"},
        {name: "review", unread: "要复习", read: "已复习", color: "purple"},
        {name: "a", unread: "", read: "已标记", color: "red"},
        {name: "b", unread: "", read: "已标记", color: "green"},
        {name: "c", unread: "", read: "已标记", color: "orange"},
    ]);
    assert.deepEqual(normalizeConfig({readMarkers: "not-array"}).readMarkers, []);
});

test("normalizeReadMarkers supports single-tag markers via empty read label", () => {
    const config = normalizeConfig({
        readMarkers: [
            {name: "important", unread: "重点", read: ""},
            {name: "star", read: "starred"},
        ],
    });
    // 两个文案只填一个 = 单标记：显示是否已标记，标签取已填的那个（都空则「已标记」）
    assert.deepEqual(config.readMarkers, [
        {name: "important", unread: "", read: "重点", color: "blue"},
        {name: "star", unread: "", read: "starred", color: "purple"},
    ]);
});

test("normalizeReadMarkers accepts preset names and hex colors, rejects others", () => {
    const config = normalizeConfig({
        readMarkers: [
            {name: "a", color: "#FF5733"},
            {name: "b", color: "green"},
            {name: "c", color: "not-a-color"},
            {name: "d", color: "#12345"}, // 5 位 hex 无效
            {name: "e"}, // 缺省 = 按顺序轮换预设
        ],
    });
    assert.equal(config.readMarkers[0].color, "#ff5733");
    assert.equal(config.readMarkers[1].color, "green");
    // 无效颜色回退到按顺序的预设轮换（c/d/e 依次是 red/green/orange）
    assert.equal(config.readMarkers[2].color, "red");
    assert.equal(config.readMarkers[3].color, "green");
    assert.equal(config.readMarkers[4].color, "orange");
});

test("normalizeConfig enables move confirmation when the value is missing", () => {
    assert.equal(normalizeConfig({}).confirmMove, true);
    assert.equal(normalizeConfig({confirmMove: null}).confirmMove, true);
});

test("normalizeConfig shows only the updated time by default", () => {
    const config = normalizeConfig({});
    assert.equal(config.showUpdatedTime, true);
    assert.equal(config.showCreatedTime, false);
});

test("normalizeConfig shows document tags by default", () => {
    assert.equal(normalizeConfig({}).showDocumentTags, true);
    assert.equal(normalizeConfig({showDocumentTags: false}).showDocumentTags, false);
});

test("normalizeConfig keeps the outline panel off unless explicitly enabled", () => {
    assert.equal(normalizeConfig({}).showOutlinePanel, false);
    assert.equal(normalizeConfig({showOutlinePanel: "true"}).showOutlinePanel, false);
    assert.equal(normalizeConfig({showOutlinePanel: true}).showOutlinePanel, true);
});

test("normalizeConfig keeps outline sub-settings and clamps the width", () => {
    const config = normalizeConfig({
        showOutlineText: false,
        outlineFollow: false,
        outlineWidth: 999,
    });
    assert.equal(config.showOutlineText, false);
    assert.equal(config.outlineFollow, false);
    assert.equal(config.outlineWidth, 340);
    assert.equal(normalizeConfig({outlineWidth: 100}).outlineWidth, 200);
    assert.equal(normalizeConfig({}).outlineWidth, 240);
});
