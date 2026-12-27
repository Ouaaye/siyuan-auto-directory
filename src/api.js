import { fetchSyncPost } from "siyuan";
import { LEGACY_MARKER } from "./constants.js";
import { buildTreeScope } from "./sql.js";

export function responseData(response) {
    if (!response || response.code !== 0) {
        throw new Error((response && response.msg) || "思源 API 请求失败");
    }
    return response.data;
}

async function readPost(path, payload) {
    return post(path, payload, true);
}

export async function post(path, payload, silent = false) {
    const response = silent
        ? await fetchSyncPost(path, payload || {}, undefined, false)
        : await fetchSyncPost(path, payload || {});
    return responseData(response);
}

export function escapeSql(value) {
    return String(value == null ? "" : value).replace(/'/g, "''");
}

export function escapeLike(value) {
    return String(value == null ? "" : value).replace(/[\\%_]/g, (match) => "\\" + match);
}

export function getHPath(id) {
    return readPost("/api/filetree/getHPathByID", {id});
}

export function getRefText(id) {
    return readPost("/api/block/getRefText", {id});
}

export function renameDoc(notebook, path, title) {
    return readPost("/api/filetree/renameDoc", {notebook, path, title});
}

export function getDocInfo(id) {
    return readPost("/api/block/getDocInfo", {id});
}

export function getDocPath(id) {
    return readPost("/api/filetree/getPathByID", {id});
}

export async function queryDocRows(ids) {
    const unique = Array.from(new Set((ids || []).filter(Boolean)));
    if (!unique.length) {
        return [];
    }
    const quoted = unique.map((id) => `'${escapeSql(id)}'`).join(",");
    const rows = await readPost("/api/query/sql", {
        stmt: `SELECT id, hpath, path, content, created, updated FROM blocks WHERE type = 'd' AND id IN (${quoted})`,
    });
    return Array.isArray(rows) ? rows : [];
}

export async function queryTreeRows(notebook, hpath, path, rootId, includeAll = false) {
    const box = escapeSql(notebook);
    const scope = includeAll ? "" : buildTreeScope({rootId, hpath, path});
    const rows = await readPost("/api/query/sql", {
        stmt: `SELECT id, hpath, path, content, created, updated, sort FROM blocks WHERE type = 'd' AND box = '${box}' ${scope} ORDER BY hpath ASC`,
    });
    if (!Array.isArray(rows)) {
        throw new Error("SQL 返回格式异常");
    }
    return rows;
}

export async function queryWorkspaceDocRows() {
    const rows = await readPost("/api/query/sql", {
        stmt: `SELECT id, box, hpath, path, content, created, updated, sort FROM blocks WHERE type = 'd' ORDER BY box, hpath ASC LIMIT 20000`,
    });
    if (!Array.isArray(rows)) {
        throw new Error("SQL 返回格式异常");
    }
    return rows;
}

export async function readNotebookSortMap(notebook) {
    const box = String(notebook == null ? "" : notebook);
    if (!box) {
        return {};
    }
    try {
        const result = await fetchSyncPost("/api/file/getFile", {path: `/data/${box}/.siyuan/sort.json`}, undefined, false);
        if (result && typeof result === "object" && !Array.isArray(result) && !("code" in result)) {
            return result;
        }
        if (result && typeof result.text === "function") {
            const raw = await result.text();
            const parsed = raw ? JSON.parse(raw) : null;
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                return parsed;
            }
        }
    } catch (error) {
        console.warn("[siyuan-auto-directory] 读取文档树排序失败", error);
    }
    return {};
}

export async function listNotebooks() {
    const data = await readPost("/api/notebook/lsNotebooks", {});
    return data && Array.isArray(data.notebooks) ? data.notebooks : [];
}

export async function queryReferenceRows(sourceIds) {
    const unique = Array.from(new Set((sourceIds || []).filter(Boolean)));
    if (!unique.length) {
        return [];
    }
    const rows = [];
    for (let index = 0; index < unique.length; index += 200) {
        const chunk = unique.slice(index, index + 200);
        const quoted = chunk.map((id) => `'${escapeSql(id)}'`).join(",");
        const result = await readPost("/api/query/sql", {
            stmt: `SELECT
  r.root_id AS source_id,
  CASE
    WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
    ELSE r.def_block_id
  END AS target_id,
  COUNT(*) AS reference_count,
  MAX(COALESCE(b.content, r.content, '')) AS target_title,
  MAX(COALESCE(b.hpath, '')) AS target_hpath,
  MAX(COALESCE(b.path, r.def_block_path, '')) AS target_path
FROM refs r
LEFT JOIN blocks b ON b.id = CASE
  WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
  ELSE r.def_block_id
END
WHERE r.root_id IN (${quoted})
GROUP BY r.root_id, target_id
ORDER BY r.root_id, target_hpath, target_title
LIMIT 5000`,
        });
        if (Array.isArray(result)) {
            rows.push(...result);
        }
    }
    return rows;
}

export async function queryIncomingReferenceRows(targetIds) {
    const unique = Array.from(new Set((targetIds || []).filter(Boolean)));
    if (!unique.length) {
        return [];
    }
    const rows = [];
    for (let index = 0; index < unique.length; index += 200) {
        const chunk = unique.slice(index, index + 200);
        const quoted = chunk.map((id) => `'${escapeSql(id)}'`).join(",");
        const result = await readPost("/api/query/sql", {
            stmt: `SELECT
  r.root_id AS source_id,
  CASE
    WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
    ELSE r.def_block_id
  END AS target_id,
  COUNT(*) AS reference_count,
  MAX(COALESCE(b.content, r.content, '')) AS source_title,
  MAX(COALESCE(b.hpath, '')) AS source_hpath,
  MAX(COALESCE(b.path, r.def_block_path, '')) AS source_path
FROM refs r
LEFT JOIN blocks b ON b.id = r.root_id
WHERE CASE
    WHEN r.def_block_root_id IS NOT NULL AND r.def_block_root_id <> '' THEN r.def_block_root_id
    ELSE r.def_block_id
  END IN (${quoted})
GROUP BY r.root_id, target_id
ORDER BY target_id, source_hpath, source_title
LIMIT 5000`,
        });
        if (Array.isArray(result)) {
            rows.push(...result);
        }
    }
    return rows;
}
export async function queryTagRows(ids) {
    const unique = Array.from(new Set((ids || []).filter(Boolean)));
    if (!unique.length) {
        return [];
    }
    const rows = [];
    for (let index = 0; index < unique.length; index += 200) {
        const chunk = unique.slice(index, index + 200);
        const quoted = chunk.map((id) => `'${escapeSql(id)}'`).join(",");
        const result = await readPost("/api/query/sql", {
            stmt: `SELECT root_id, tag FROM blocks
WHERE root_id IN (${quoted}) AND tag IS NOT NULL AND tag <> ''
GROUP BY root_id, tag
ORDER BY root_id, MIN(id)
LIMIT 5000`,
        });
        if (Array.isArray(result)) {
            rows.push(...result);
        }
    }
    return rows;
}

export async function queryDocOutline(docId) {
    const id = String(docId == null ? "" : docId);
    if (!id) {
        return [];
    }
    const data = await readPost("/api/outline/getDocOutline", {id});
    if (Array.isArray(data)) {
        return data;
    }
    if (data && Array.isArray(data.blocks)) {
        return data.blocks;
    }
    return [];
}

export async function queryHeadingRows(docId) {
    const id = escapeSql(docId);
    if (!id) {
        return [];
    }
    const rows = await readPost("/api/query/sql", {
        stmt: `SELECT id, content, subtype, sort FROM blocks WHERE type = 'h' AND root_id = '${id}' ORDER BY sort ASC`,
    });
    return Array.isArray(rows) ? rows : [];
}

export async function listDocTree(notebook, path, silent = false) {
    const data = await post("/api/filetree/listDocTree", {notebook, path}, silent);
    return Array.isArray(data) ? data : (data && Array.isArray(data.tree) ? data.tree : []);
}

export function listDocTreeRange(notebook, parentID, offset = 0, limit = 500) {
    return readPost("/api/filetree/listDocTreeRange", {notebook, parentID, offset, limit});
}

export async function findLegacyBlocks(docId) {
    const rows = await readPost("/api/query/sql", {
        stmt: `SELECT id FROM blocks WHERE root_id = '${escapeSql(docId)}' AND markdown LIKE '%${LEGACY_MARKER}%'`,
    });
    return Array.isArray(rows) ? rows.map((row) => row.id).filter(Boolean) : [];
}

export function removeDocuments(paths) {
    return post("/api/filetree/removeDocs", {paths});
}

// 阅读标记写入文档自定义属性（IAL），不产生正文事务。
export function setBlockAttrs(id, attrs) {
    return post("/api/attr/setBlockAttrs", {id, attrs});
}

// 批量读取文档的 ial 中指定 custom- 属性。
// ial 是形如 {custom-read: "1", ...} 的 JSON 串；缺失或解析失败按未标记处理。
export async function queryReadMarkerRows(ids, attrNames) {
    const unique = Array.from(new Set((ids || []).filter(Boolean)));
    if (!unique.length || !attrNames.length) {
        return [];
    }
    const rows = [];
    for (let index = 0; index < unique.length; index += 200) {
        const chunk = unique.slice(index, index + 200);
        const quoted = chunk.map((id) => `'${escapeSql(id)}'`).join(",");
        try {
            const result = await readPost("/api/query/sql", {
                stmt: `SELECT id, ial FROM blocks WHERE id IN (${quoted})`,
            });
            if (Array.isArray(result)) {
                rows.push(...result);
            }
        } catch (error) {
            console.warn("[siyuan-auto-directory] 读取阅读标记失败", error);
        }
    }
    return rows;
}

export function moveDocsByID(fromIDs, toID) {
    return post("/api/filetree/moveDocsByID", {fromIDs, toID});
}

export function reorderDocs(sourceIDs, targetID, position) {
    return post("/api/filetree/reorderDocs", {
        sourceIDs,
        targetID,
        position,
        respectSort: true,
    });
}

export function deleteBlock(id) {
    return post("/api/block/deleteBlock", {id});
}

export function reloadUi() {
    return post("/api/ui/reloadUI", {});
}
