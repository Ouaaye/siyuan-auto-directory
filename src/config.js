import { DEFAULT_CONFIG } from "./constants.js";

export function clampInt(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
        return fallback;
    }
    return Math.max(min, Math.min(max, Math.round(number)));
}

// 阅读标记：每项 = 属性名(custom- 前缀) + 未读/已读文案 + 颜色。
const MARKER_COLORS = ["blue", "purple", "red", "green", "orange"];

export function normalizeReadMarkers(input) {
    const list = Array.isArray(input) ? input : [];
    const seen = new Set();
    const markers = [];
    list.forEach((item) => {
        const raw = item && typeof item === "object" ? item : {};
        const name = String(raw.name || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
        if (!name || seen.has(name)) {
            return;
        }
        seen.add(name);
        const color = MARKER_COLORS.includes(raw.color) ? raw.color : MARKER_COLORS[markers.length % MARKER_COLORS.length];
        markers.push({
            name,
            unread: String(raw.unread || "未读").slice(0, 12) || "未读",
            read: String(raw.read || "已读").slice(0, 12) || "已读",
            color,
        });
    });
    return markers.slice(0, 5);
}

export function normalizeConfig(input) {
    const source = input && typeof input === "object" ? input : {};
    return {
        maxDepth: clampInt(source.maxDepth, 0, 50, DEFAULT_CONFIG.maxDepth),
        defaultExpandedDepth: clampInt(source.defaultExpandedDepth, 0, 50, DEFAULT_CONFIG.defaultExpandedDepth),
        autoExpand: source.autoExpand !== false,
        showChildCount: source.showChildCount !== false,
        showReferencedDocs: source.showReferencedDocs !== false,
        showDocumentTags: source.showDocumentTags !== false,
        showCreatedTime: source.showCreatedTime === true,
        showUpdatedTime: source.showUpdatedTime !== false,
        confirmMove: source.confirmMove !== false,
        showOutlinePanel: source.showOutlinePanel === true,
        showOutlineText: source.showOutlineText !== false,
        outlineFollow: source.outlineFollow !== false,
        outlineWidth: clampInt(source.outlineWidth, 200, 340, DEFAULT_CONFIG.outlineWidth),
        readMarkers: normalizeReadMarkers(source.readMarkers),
    };
}
