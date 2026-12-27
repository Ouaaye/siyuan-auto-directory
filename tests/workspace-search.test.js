import test from "node:test";
import assert from "node:assert/strict";
import {
    buildWorkspaceForest,
    scoreWorkspaceMatch,
    searchWorkspaceRows,
} from "../src/workspace.js";

const notebooks = [{id: "box1", name: "测试库"}];

function makeForest(rows) {
    return buildWorkspaceForest(rows, notebooks);
}

test("relevance tiers: exact > title prefix > word boundary > substring > hpath segment > hpath substring", () => {
    const forest = makeForest([
        {id: "hsub", box: "box1", hpath: "/docs/myreadme", content: "memo"},
        {id: "substring", box: "box1", hpath: "/myreadme", content: "myreadme"},
        {id: "exact", box: "box1", hpath: "/readme", content: "readme"},
        {id: "hseg", box: "box1", hpath: "/docs/readme", content: "memo"},
        {id: "prefix", box: "box1", hpath: "/readme guide", content: "readme guide"},
        {id: "boundary", box: "box1", hpath: "/xg-readme", content: "xg-readme"},
    ]);
    const matches = searchWorkspaceRows(forest, "readme");
    assert.deepEqual(
        matches.map((row) => row.id),
        ["exact", "prefix", "boundary", "substring", "hseg", "hsub"],
    );
    assert.equal(scoreWorkspaceMatch("readme", "readme", "/readme"), 1000);
    assert.ok(scoreWorkspaceMatch("readme", "readme guide", "/readme guide") >= 750);
    assert.ok(scoreWorkspaceMatch("readme", "xg-readme", "/xg-readme") >= 620);
    assert.ok(scoreWorkspaceMatch("readme", "myreadme", "/myreadme") >= 420);
    assert.equal(scoreWorkspaceMatch("readme", "memo", "/docs/readme"), 400);
    assert.ok(scoreWorkspaceMatch("readme", "memo", "/docs/myreadme") >= 260);
    assert.equal(matches[0].depth, 0);
    assert.equal(matches[0].hasChildren, false);
    assert.equal(matches[0].expanded, false);
    assert.equal(matches[0].isNotebook, false);
    assert.equal(matches[0].current, false);
    assert.equal(matches[0].sub, "测试库");
});

test("limit keeps the highest-scored matches even when they appear late in DFS order", () => {
    const rows = [];
    for (let index = 1; index <= 12; index++) {
        rows.push({id: `weak${index}`, box: "box1", hpath: `/a/xrmd${index}`, content: `xrmd${index}`});
    }
    rows.push({id: "strong", box: "box1", hpath: "/z/rmd", content: "rmd"});
    const forest = makeForest(rows);
    const all = searchWorkspaceRows(forest, "rmd", 100);
    assert.equal(all.length, 13);
    assert.equal(all[0].id, "strong");
    const top = searchWorkspaceRows(forest, "rmd", 3);
    assert.equal(top.length, 3);
    assert.equal(top[0].id, "strong");
    assert.ok(top.slice(1).every((row) => row.id.startsWith("weak")));
    assert.equal(searchWorkspaceRows(forest, "rmd", 1)[0].id, "strong");
});

test("fuzzy subsequence matching works for titles and hpaths", () => {
    assert.ok(scoreWorkspaceMatch("rmd", "readme", "/readme") > 0);
    assert.ok(scoreWorkspaceMatch("rmd", "rx", "") < 0);
    assert.ok(scoreWorkspaceMatch("xz", "xianzhi", "/xianzhi") > 0);
    const hpathFuzzy = scoreWorkspaceMatch("xz", "笔记", "/docs/xianzhi");
    assert.ok(hpathFuzzy >= 50 && hpathFuzzy <= 90, `hpath fuzzy score ${hpathFuzzy}`);
    const compact = scoreWorkspaceMatch("xgd", "xg-demo", "/xg-demo");
    const sparse = scoreWorkspaceMatch("xgd", "x---g---d", "");
    assert.ok(compact >= 100 && compact <= 250, `compact fuzzy score ${compact}`);
    assert.ok(sparse >= 100 && sparse <= 250, `sparse fuzzy score ${sparse}`);
    assert.ok(compact > sparse);
    assert.ok(scoreWorkspaceMatch("xgd", "MyXgDoc", "/MyXgDoc") > 0);
    const forest = makeForest([
        {id: "r", box: "box1", hpath: "/readme", content: "readme"},
        {id: "x", box: "box1", hpath: "/docs/xianzhi", content: "笔记"},
    ]);
    assert.deepEqual(searchWorkspaceRows(forest, "rmd").map((row) => row.id), ["r"]);
    assert.deepEqual(searchWorkspaceRows(forest, "xz").map((row) => row.id), ["x"]);
});

test("multi-token queries require every token to match title or hpath", () => {
    const forest = makeForest([
        {id: "both-title", box: "box1", hpath: "/this is demo5", content: "this is demo5"},
        {id: "both-exact", box: "box1", hpath: "/demo this", content: "demo this"},
        {id: "title-hpath", box: "box1", hpath: "/demo/this", content: "笔记"},
        {id: "only-demo", box: "box1", hpath: "/demo only", content: "demo only"},
        {id: "only-this", box: "box1", hpath: "/this only", content: "this only"},
    ]);
    const ids = searchWorkspaceRows(forest, "demo this").map((row) => row.id);
    assert.deepEqual(new Set(ids), new Set(["both-title", "both-exact", "title-hpath"]));
    assert.equal(ids[0], "both-exact");
    assert.ok(scoreWorkspaceMatch("demo this", "demo only", "/demo only") < 0);
    assert.ok(scoreWorkspaceMatch("demo this", "this only", "/this only") < 0);
    assert.ok(scoreWorkspaceMatch("demo this", "this is demo5", "/this is demo5") > 0);
    assert.ok(scoreWorkspaceMatch("this demo", "demo this", "/demo this") > 0);
});

test("notebook rows are excluded while their children remain searchable", () => {
    const forest = buildWorkspaceForest([
        {id: "child", box: "box1", hpath: "/demo 子文档", content: "demo 子文档"},
    ], [{id: "box1", name: "demo 笔记本"}]);
    const matches = searchWorkspaceRows(forest, "demo");
    assert.deepEqual(matches.map((row) => row.id), ["child"]);
    assert.ok(matches.every((row) => row.isNotebook === false));
    assert.deepEqual(searchWorkspaceRows(forest, "笔记本"), []);
});

test("search is case-insensitive for titles and camelCase boundaries", () => {
    assert.equal(scoreWorkspaceMatch("README", "readme", "/readme"), 1000);
    assert.ok(scoreWorkspaceMatch("README", "README.md", "/README.md") > 0);
    assert.ok(scoreWorkspaceMatch("XG", "MyXgDoc", "/MyXgDoc") >= 600);
    const forest = makeForest([
        {id: "upper", box: "box1", hpath: "/DEMO THIS", content: "DEMO THIS"},
        {id: "lower", box: "box1", hpath: "/demo this", content: "demo this"},
    ]);
    assert.deepEqual(
        new Set(searchWorkspaceRows(forest, "DEMO THIS").map((row) => row.id)),
        new Set(["upper", "lower"]),
    );
    assert.deepEqual(searchWorkspaceRows(forest, "demo5"), []);
});

test("empty or whitespace-only queries and missing fields are handled defensively", () => {
    assert.ok(scoreWorkspaceMatch("", "readme", "/readme") < 0);
    assert.ok(scoreWorkspaceMatch("   ", "readme", "/readme") < 0);
    assert.doesNotThrow(() => scoreWorkspaceMatch("x", undefined, undefined));
    assert.ok(scoreWorkspaceMatch("x", undefined, undefined) < 0);
    const forest = makeForest([{id: "a", box: "box1", hpath: "/a", content: "a"}]);
    assert.deepEqual(searchWorkspaceRows(forest, "   "), []);
});
