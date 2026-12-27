import { text } from "./dom.js";

export const WORKSPACE_LIMIT = 400;

function breadcrumbOf(node) {
    const parts = [node.notebook];
    node.parentPath.split("/").filter(Boolean).forEach((part) => parts.push(part));
    return parts.filter(Boolean).join(" / ");
}

function parentIdFromPath(path) {
    const parts = text(path).split("/").filter(Boolean);
    return parts.length > 1 ? parts[parts.length - 2] : "";
}

function assignDepth(node, depth, parentKey) {
    node.depth = depth;
    node.parentKey = parentKey;
    node.children.forEach((child) => assignDepth(child, depth + 1, node.key));
}

function sortSiblings(nodes) {
    nodes.sort((left, right) => (left.sort - right.sort)
        || left.hpath.localeCompare(right.hpath, "zh-CN")
        || (left.created - right.created)
        || left.id.localeCompare(right.id));
    nodes.forEach((node) => sortSiblings(node.children));
}

function sortOf(row, sortMaps) {
    const map = sortMaps && sortMaps[text(row.box)];
    if (map && Object.prototype.hasOwnProperty.call(map, row.id)) {
        const value = Number(map[row.id]);
        if (Number.isFinite(value)) {
            return value;
        }
    }
    const fallback = Number(row.sort);
    return Number.isFinite(fallback) ? fallback : 0;
}

export function buildWorkspaceForest(rows, notebooks, sortMaps) {
    const notebookNames = new Map();
    const notebookOrder = new Map();
    (Array.isArray(notebooks) ? notebooks : []).forEach((notebook, index) => {
        if (notebook && notebook.id) {
            const id = text(notebook.id);
            notebookNames.set(id, text(notebook.name) || id);
            notebookOrder.set(id, index);
        }
    });

    const boxes = new Map();
    const ensureBox = (boxId) => {
        if (!boxes.has(boxId)) {
            boxes.set(boxId, {
                key: `box:${boxId}`,
                id: boxId,
                title: notebookNames.get(boxId) || boxId,
                hpath: "/",
                box: boxId,
                notebook: notebookNames.get(boxId) || boxId,
                parentPath: "",
                isNotebook: true,
                depth: 0,
                parentKey: "",
                children: [],
                byId: new Map(),
                byHpath: new Map(),
                nodes: [],
            });
        }
        return boxes.get(boxId);
    };

    (Array.isArray(rows) ? rows : []).forEach((row) => {
        if (!row || !row.id) {
            return;
        }
        const boxId = text(row.box) || "unknown";
        const box = ensureBox(boxId);
        if (text(row.id) === boxId) {
            if (!notebookNames.has(boxId) && text(row.content)) {
                box.title = text(row.content);
                box.notebook = box.title;
            }
            return;
        }
        const hpath = text(row.hpath);
        const segments = hpath.split("/").filter(Boolean);
        const node = {
            key: text(row.id),
            id: text(row.id),
            title: text(row.content) || segments[segments.length - 1] || "未命名文档",
            hpath,
            box: box.box,
            notebook: box.title,
            parentPath: segments.length > 1 ? "/" + segments.slice(0, -1).join("/") : "",
            parentId: parentIdFromPath(row.path),
            isNotebook: false,
            depth: 0,
            parentKey: "",
            sort: sortOf(row, sortMaps),
            created: Number(row.created) || 0,
            children: [],
        };
        box.byId.set(node.id, node);
        if (hpath && !box.byHpath.has(hpath)) {
            box.byHpath.set(hpath, node);
        }
        box.nodes.push(node);
    });

    Array.from(boxes.values()).forEach((box) => {
        box.nodes.forEach((node) => {
            const parent = (node.parentId ? box.byId.get(node.parentId) : null)
                || (node.parentPath ? box.byHpath.get(node.parentPath) : null);
            if (parent && parent !== node) {
                parent.children.push(node);
            } else {
                box.children.push(node);
            }
        });
    });

    const forest = Array.from(boxes.values())
        .filter((box) => box.children.length)
        .sort((left, right) => {
            const leftOrder = notebookOrder.has(left.box) ? notebookOrder.get(left.box) : Number.MAX_SAFE_INTEGER;
            const rightOrder = notebookOrder.has(right.box) ? notebookOrder.get(right.box) : Number.MAX_SAFE_INTEGER;
            return (leftOrder - rightOrder) || left.title.localeCompare(right.title, "zh-CN");
        });

    forest.forEach((box) => {
        sortSiblings(box.children);
        box.children.forEach((child) => assignDepth(child, 1, box.key));
        delete box.byId;
        delete box.byHpath;
        delete box.nodes;
    });
    return forest;
}

export function countDocuments(forest) {
    let total = 0;
    const walk = (node) => {
        if (!node.isNotebook) {
            total += 1;
        }
        node.children.forEach(walk);
    };
    (Array.isArray(forest) ? forest : []).forEach(walk);
    return total;
}

export function findAncestorKeys(forest, id) {
    const target = text(id);
    if (!target) {
        return [];
    }
    const visit = (node, chain) => {
        if (node.id && node.id === target) {
            return chain.concat(node.key);
        }
        for (const child of node.children) {
            const found = visit(child, chain.concat(node.key));
            if (found) {
                return found;
            }
        }
        return null;
    };
    for (const box of Array.isArray(forest) ? forest : []) {
        const found = visit(box, []);
        if (found) {
            return found;
        }
    }
    return [];
}

// 非连续子序列模糊匹配（用于简拼首字母、英文缩写等场景），返回 0~1 的紧密度评分，未命中返回 -1。
function fuzzySubsequenceScore(query, target) {
    let qi = 0;
    let firstMatch = -1;
    let prevMatch = -2;
    let gaps = 0;
    for (let ti = 0; ti < target.length && qi < query.length; ti++) {
        if (target[ti] === query[qi]) {
            if (firstMatch < 0) {
                firstMatch = ti;
            } else {
                gaps += Math.max(0, ti - prevMatch - 1);
            }
            prevMatch = ti;
            qi++;
        }
    }
    if (qi < query.length) {
        return -1;
    }
    const spanRatio = query.length / Math.max(1, prevMatch - firstMatch + 1);
    return Math.max(0, spanRatio - gaps * 0.02 - firstMatch * 0.01);
}

// 无序字符包含兜底：字符都出现但顺序不一致（如 "rmd" 命中 "readme"），按最小覆盖窗口的紧密度评分，未命中返回 -1。
function fuzzyUnorderedScore(query, target) {
    if (!query || !target || query.length > target.length) {
        return -1;
    }
    const counts = new Map();
    for (const ch of query) {
        counts.set(ch, (counts.get(ch) || 0) + 1);
    }
    let need = query.length;
    let left = 0;
    let best = Infinity;
    for (let right = 0; right < target.length; right++) {
        const ch = target[right];
        if (counts.has(ch)) {
            counts.set(ch, counts.get(ch) - 1);
            if (counts.get(ch) >= 0) {
                need--;
            }
        }
        while (need === 0) {
            best = Math.min(best, right - left + 1);
            const leftChar = target[left];
            if (counts.has(leftChar)) {
                counts.set(leftChar, counts.get(leftChar) + 1);
                if (counts.get(leftChar) > 0) {
                    need++;
                }
            }
            left++;
        }
    }
    if (best === Infinity) {
        return -1;
    }
    return Math.max(0, query.length / best - 0.05);
}

const TITLE_SEPARATORS = new Set(["-", "_", " ", "\t", "/", ".", "·"]);

function isTitleBoundary(rawTitle, index) {
    if (index <= 0) {
        return true;
    }
    const prev = rawTitle[index - 1];
    const current = rawTitle[index];
    if (TITLE_SEPARATORS.has(prev)) {
        return true;
    }
    const prevLower = prev >= "a" && prev <= "z";
    const currentUpper = current >= "A" && current <= "Z";
    return prevLower && currentUpper;
}

// 标题词边界前缀：分隔符后或驼峰边界处开始匹配（如 "demo" 命中 "xg-demo"、"xg" 命中 "MyXgDoc"）。
function titleBoundaryScore(rawTitle, token) {
    for (let index = 1; index <= rawTitle.length - token.length; index++) {
        if (!isTitleBoundary(rawTitle, index)) {
            continue;
        }
        if (rawTitle.slice(index, index + token.length).toLowerCase() === token) {
            const extra = rawTitle.length - index - token.length;
            return 650 - Math.min(30, extra);
        }
    }
    return -1;
}

// hpath 任一路径段以查询开头；带前导 "/" 的查询（如 "/收集箱"）按路径前缀处理。
function hpathSegmentPrefixMatch(hpath, token) {
    if (!hpath) {
        return false;
    }
    if (token.startsWith("/")) {
        return hpath.startsWith(token);
    }
    return hpath.split("/").some((segment) => segment && segment.startsWith(token));
}

// 单词评分梯度：标题精确 1000 > 标题前缀 750~799 > 标题词边界 620~650 > 标题子串 420~498
// > hpath 段前缀 400 > hpath 子串 260~300 > 标题模糊 100~250 > hpath 模糊 50~90，未命中返回 -1。
function scoreWorkspaceToken(token, rawTitle, lowerTitle, hpath) {
    if (lowerTitle === token) {
        return 1000;
    }
    if (lowerTitle.startsWith(token)) {
        return 800 - Math.min(50, lowerTitle.length - token.length);
    }
    const boundaryScore = titleBoundaryScore(rawTitle, token);
    if (boundaryScore >= 0) {
        return boundaryScore;
    }
    const titleIndex = lowerTitle.indexOf(token);
    if (titleIndex >= 0) {
        return 500 - Math.min(80, titleIndex * 2);
    }
    if (hpathSegmentPrefixMatch(hpath, token)) {
        return 400;
    }
    const hpathIndex = hpath.indexOf(token);
    if (hpathIndex >= 0) {
        return 300 - Math.min(40, hpathIndex);
    }
    const titleFuzzy = fuzzySubsequenceScore(token, lowerTitle);
    if (titleFuzzy >= 0) {
        return 100 + Math.round(titleFuzzy * 150);
    }
    const titleUnordered = fuzzyUnorderedScore(token, lowerTitle);
    if (titleUnordered >= 0) {
        return 100 + Math.round(titleUnordered * 100);
    }
    // 路径模糊匹配：按单个路径段做有序子序列匹配，避免跨多级目录无序凑字符产生噪音。
    for (const segment of hpath.split("/")) {
        if (!segment) {
            continue;
        }
        const segScore = fuzzySubsequenceScore(token, segment);
        if (segScore >= 0) {
            return 50 + Math.round(segScore * 40);
        }
    }
    return -1;
}

export function scoreWorkspaceMatch(query, title, hpath) {
    const q = text(query).trim().toLowerCase();
    if (!q) {
        return -1;
    }
    const rawTitle = text(title).trim();
    const lowerTitle = rawTitle.toLowerCase();
    const lowerHpath = text(hpath).trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (!tokens.length) {
        return -1;
    }
    if (tokens.length === 1) {
        return scoreWorkspaceToken(tokens[0], rawTitle, lowerTitle, lowerHpath);
    }
    // 多词查询：每个词都必须命中标题或 hpath，得分取各词平均值；任一失配则整体不命中。
    let total = 0;
    for (const token of tokens) {
        const score = scoreWorkspaceToken(token, rawTitle, lowerTitle, lowerHpath);
        if (score < 0) {
            return -1;
        }
        total += score;
    }
    if (lowerTitle === tokens.join(" ")) {
        return 1000;
    }
    return Math.round(total / tokens.length);
}

export function searchWorkspaceRows(forest, query, limit = WORKSPACE_LIMIT) {
    const keyword = text(query).trim();
    if (!keyword) {
        return [];
    }
    const scored = [];
    const walk = (node) => {
        if (!node) {
            return;
        }
        if (!node.isNotebook) {
            const score = scoreWorkspaceMatch(keyword, node.title, node.hpath);
            if (score >= 0) {
                scored.push({
                    row: {
                        key: node.key,
                        id: node.id,
                        title: node.title,
                        depth: 0,
                        hasChildren: false,
                        expanded: false,
                        isNotebook: false,
                        current: false,
                        sub: breadcrumbOf(node),
                    },
                    score,
                    order: scored.length,
                });
            }
        }
        (Array.isArray(node.children) ? node.children : []).forEach(walk);
    };
    (Array.isArray(forest) ? forest : []).forEach(walk);
    scored.sort((a, b) => b.score - a.score || a.order - b.order);
    return scored.slice(0, limit).map((entry) => entry.row);
}