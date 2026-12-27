// 快捷键目录浮层的文档拖拽移动：纯函数，不调用内核 API，不修改入参。
import { text } from "./dom.js";

const DROP_POSITIONS = new Set(["before", "inside", "after"]);

function hasOwn(target, key) {
    return Object.prototype.hasOwnProperty.call(target, key);
}

function keyOf(node) {
    if (!node) {
        return "";
    }
    const key = text(node.key);
    if (key) {
        return key;
    }
    return node.isNotebook ? "box:" + text(node.id) : text(node.id);
}

function matchesNodeId(node, id) {
    if (!node) {
        return false;
    }
    if (text(node.id) === id) {
        return true;
    }
    // 笔记本节点 key 形如 box:<id>，个别节点缺 id 时用 key 兜底。
    return Boolean(node.isNotebook) && text(node.key) === "box:" + id;
}

function normalizeHPath(value) {
    const path = text(value).replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+|\/+$/g, "");
    return path ? "/" + path : "/";
}

function joinHPath(base, title) {
    const prefix = normalizeHPath(base);
    const segment = text(title).replace(/^\/+|\/+$/g, "");
    if (!segment) {
        return prefix;
    }
    return normalizeHPath(prefix + "/" + segment);
}

function countSegments(hpath) {
    const path = normalizeHPath(hpath);
    return path === "/" ? 0 : path.split("/").filter(Boolean).length;
}

// 文档节点自身的 hpath；缺失时退回 parentPath/title 推导。
function nodeHPath(node, parentNode) {
    if (!node) {
        return "/";
    }
    if (node.isNotebook) {
        return "/";
    }
    const raw = normalizeHPath(node.hpath);
    if (raw !== "/") {
        return raw;
    }
    const parentHPath = text(node.parentPath) ||
        (parentNode && !parentNode.isNotebook ? nodeHPath(parentNode) : "");
    return joinHPath(parentHPath || "/", node.title);
}

export function findForestNode(forest, id) {
    const target = text(id);
    if (!target) {
        return null;
    }
    const list = Array.isArray(forest) ? forest : [];
    for (const node of list) {
        if (!node) {
            continue;
        }
        if (matchesNodeId(node, target)) {
            return node;
        }
        const found = findForestNode(node.children, target);
        if (found) {
            return found;
        }
    }
    return null;
}

function findInChildren(parent, target, boxId) {
    const children = Array.isArray(parent.children) ? parent.children : [];
    for (let index = 0; index < children.length; index += 1) {
        const node = children[index];
        if (!node) {
            continue;
        }
        if (matchesNodeId(node, target)) {
            return {parentList: children, index, parentNode: parent, boxId};
        }
        const nextBoxId = node.isNotebook ? text(node.id) : boxId;
        const found = findInChildren(node, target, nextBoxId);
        if (found) {
            return found;
        }
    }
    return null;
}

export function findForestParentList(forest, id) {
    const target = text(id);
    const missing = {parentList: null, index: -1, parentNode: null, boxId: ""};
    if (!target) {
        return missing;
    }
    const list = Array.isArray(forest) ? forest : [];
    for (let index = 0; index < list.length; index += 1) {
        const node = list[index];
        if (!node) {
            continue;
        }
        if (matchesNodeId(node, target)) {
            return {
                parentList: list,
                index,
                parentNode: null,
                boxId: node.isNotebook ? "" : text(node.box),
            };
        }
        const found = findInChildren(node, target, node.isNotebook ? text(node.id) : text(node.box));
        if (found) {
            return found;
        }
    }
    return missing;
}

function isInSubtree(root, candidate) {
    const targetId = text(candidate.id);
    const visit = (node) => {
        const children = Array.isArray(node.children) ? node.children : [];
        for (const child of children) {
            if (!child) {
                continue;
            }
            if (child === candidate) {
                return true;
            }
            if (targetId && text(child.id) === targetId &&
                Boolean(child.isNotebook) === Boolean(candidate.isNotebook)) {
                return true;
            }
            if (visit(child)) {
                return true;
            }
        }
        return false;
    };
    return visit(root);
}

export function evaluateForestDrop(forest, sourceId, targetId, position) {
    if (!DROP_POSITIONS.has(position)) {
        return {ok: false, reason: "invalid-position"};
    }
    const sourceKey = text(sourceId);
    const targetKey = text(targetId);
    const source = findForestNode(forest, sourceKey);
    if (!sourceKey || !source || sourceKey === targetKey) {
        return {ok: false, reason: "self-or-missing"};
    }
    const target = findForestNode(forest, targetKey);
    if (!target) {
        return {ok: false, reason: "target-missing"};
    }
    if (source.isNotebook) {
        return {ok: false, reason: "source-is-notebook"};
    }
    if (target.isNotebook && position !== "inside") {
        return {ok: false, reason: "notebook-position"};
    }
    if (isInSubtree(source, target)) {
        return {ok: false, reason: "cycle"};
    }
    if (position !== "inside") {
        const sourceLoc = findForestParentList(forest, sourceKey);
        const targetLoc = findForestParentList(forest, targetKey);
        if (!sourceLoc.parentList || !targetLoc.parentList || sourceLoc.boxId !== targetLoc.boxId) {
            return {ok: false, reason: "cross-notebook"};
        }
    }
    return {ok: true, reason: "ok"};
}

export function canDropInForest(forest, sourceId, targetId, position) {
    return evaluateForestDrop(forest, sourceId, targetId, position).ok;
}

// 返回调用 moveDocsByID / reorderDocs 时应传入的 toID/targetID；无效组合返回空串。
export function moveTargetApiId(forest, targetId, position) {
    if (!DROP_POSITIONS.has(position)) {
        return "";
    }
    const target = findForestNode(forest, text(targetId));
    if (!target) {
        return "";
    }
    if (target.isNotebook && position !== "inside") {
        return "";
    }
    const id = text(target.id);
    if (id) {
        return id;
    }
    const key = text(target.key);
    return target.isNotebook && key.startsWith("box:") ? key.slice(4) : key;
}

function removeDocFromList(list, id) {
    let changed = false;
    const next = [];
    for (const node of list) {
        if (!node) {
            next.push(node);
            continue;
        }
        if (!node.isNotebook && text(node.id) === id) {
            changed = true;
            continue;
        }
        if (Array.isArray(node.children) && node.children.length) {
            const children = removeDocFromList(node.children, id);
            if (children !== node.children) {
                changed = true;
                next.push({...node, children});
                continue;
            }
        }
        next.push(node);
    }
    return changed ? next : list;
}

// 按容器数组引用定位目标列表，只克隆从目标列表到根的路径，其余分支保持引用不变。
function insertIntoList(list, destList, index, item) {
    if (list === destList) {
        const next = list.slice();
        next.splice(index, 0, item);
        return next;
    }
    let changed = false;
    const next = list.map((node) => {
        if (!node || !Array.isArray(node.children)) {
            return node;
        }
        const children = insertIntoList(node.children, destList, index, item);
        if (children !== node.children) {
            changed = true;
            return {...node, children};
        }
        return node;
    });
    return changed ? next : list;
}

// 重写被移动节点及其后代的 box / parentPath / hpath；字段未变化时复用原对象引用。
function rewriteSubtree(node, parentHPath, parentPath, boxId, parentKey) {
    const hpath = joinHPath(parentHPath, node.title);
    const depth = countSegments(hpath);
    const ownKey = keyOf(node);
    const childParentPath = hpath === "/" ? "" : hpath;
    const prevChildren = Array.isArray(node.children) ? node.children : [];
    let childrenChanged = false;
    const nextChildren = prevChildren.map((child) => {
        if (!child || child.isNotebook) {
            return child;
        }
        const next = rewriteSubtree(child, hpath, childParentPath, boxId, ownKey);
        if (next !== child) {
            childrenChanged = true;
        }
        return next;
    });
    const patch = {};
    if (text(node.box) !== boxId) {
        patch.box = boxId;
    }
    if (node.parentPath !== parentPath) {
        patch.parentPath = parentPath;
    }
    if (node.hpath !== hpath) {
        patch.hpath = hpath;
    }
    if (hasOwn(node, "depth") && node.depth !== depth) {
        patch.depth = depth;
    }
    if (hasOwn(node, "parentKey") && node.parentKey !== parentKey) {
        patch.parentKey = parentKey;
    }
    if (childrenChanged) {
        patch.children = nextChildren;
    }
    return Object.keys(patch).length ? {...node, ...patch} : node;
}

export function applyForestMove(forest, sourceId, targetId, position) {
    const list = Array.isArray(forest) ? forest : [];
    if (!evaluateForestDrop(list, sourceId, targetId, position).ok) {
        return forest;
    }
    const sourceKey = text(sourceId);
    const targetKey = text(targetId);
    const sourceLoc = findForestParentList(list, sourceKey);
    const targetLoc = findForestParentList(list, targetKey);
    if (!sourceLoc.parentList || !targetLoc.parentList) {
        return forest;
    }
    const sourceNode = sourceLoc.parentList[sourceLoc.index];
    const targetNode = targetLoc.parentList[targetLoc.index];
    if (!sourceNode || !targetNode) {
        return forest;
    }

    // 原地不动（no-op）直接返回原森林，避免无意义的引用变化。
    if (position === "inside") {
        const targetChildren = Array.isArray(targetNode.children) ? targetNode.children : [];
        if (sourceLoc.parentList === targetChildren && sourceLoc.index === targetChildren.length - 1) {
            return forest;
        }
    } else if (sourceLoc.parentList === targetLoc.parentList) {
        if (position === "before" && sourceLoc.index === targetLoc.index - 1) {
            return forest;
        }
        if (position === "after" && sourceLoc.index === targetLoc.index + 1) {
            return forest;
        }
    }

    // 1. 先从原父列表移除源节点（只克隆路径上的祖先）。
    const removedForest = removeDocFromList(list, sourceKey);
    if (removedForest === list) {
        return forest;
    }

    // 2. 在移除后的森林中重新定位目标，确定新父节点、目标容器与插入下标。
    let newParent;
    let newParentHPath;
    let newBoxId;
    let destList;
    let destIndex;
    if (position === "inside") {
        const targetAfter = findForestNode(removedForest, targetKey);
        const targetLocAfter = findForestParentList(removedForest, targetKey);
        if (!targetAfter || !targetLocAfter.parentList) {
            return forest;
        }
        newParent = targetAfter;
        destList = Array.isArray(targetAfter.children) ? targetAfter.children : [];
        destIndex = destList.length;
        if (targetAfter.isNotebook) {
            newBoxId = text(targetAfter.id);
            newParentHPath = "/";
        } else {
            newBoxId = targetLocAfter.boxId;
            newParentHPath = nodeHPath(targetAfter, targetLocAfter.parentNode);
        }
    } else {
        const targetLocAfter = findForestParentList(removedForest, targetKey);
        if (!targetLocAfter.parentList || targetLocAfter.index < 0) {
            return forest;
        }
        newParent = targetLocAfter.parentNode;
        destList = targetLocAfter.parentList;
        destIndex = position === "before" ? targetLocAfter.index : targetLocAfter.index + 1;
        newBoxId = targetLocAfter.boxId;
        newParentHPath = newParent ? nodeHPath(newParent) : "/";
    }

    // 3. 重写被移动子树及其后代的路径字段，再插回目标容器。
    const parentPath = newParentHPath === "/" ? "" : newParentHPath;
    const moved = rewriteSubtree(sourceNode, newParentHPath, parentPath, newBoxId, keyOf(newParent));
    const nextForest = insertIntoList(removedForest, destList, destIndex, moved);
    return nextForest === removedForest ? forest : nextForest;
}
