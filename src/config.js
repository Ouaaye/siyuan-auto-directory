import { DEFAULT_CONFIG } from "./constants.js";

export function clampInt(value, min, max, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) {
        return fallback;
    }
    return Math.max(min, Math.min(max, Math.round(number)));
}

// 阅读标记：每项 = 属性名(custom- 前缀) + 未读/已读文案 + 颜色。
// 已读文案留空 = 单标记模式（只有「打了/没打」两种状态，如「重点」）。
// 颜色可以是预设名（blue/purple/red/green/orange），也可以是任意 #rrggbb。
const MARKER_COLORS = ["blue", "purple", "red", "green", "orange"];
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

export function normalizeMarkerColor(value, fallback) {
    const raw = String(value == null ? "" : value).trim().toLowerCase();
    if (MARKER_COLORS.includes(raw) || HEX_COLOR.test(raw)) {
        return raw;
    }
    return fallback;
}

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
        const color = normalizeMarkerColor(raw.color, MARKER_COLORS[markers.length % MARKER_COLORS.length]);
        const unread = String(raw.unread == null ? "" : raw.unread).trim().slice(0, 12);
        const read = String(raw.read == null ? "" : raw.read).trim().slice(0, 12);
        if (unread && read) {
            // 双状态：两个文案都填了（如 未读/已读）。
            markers.push({name, unread, read, color});
        } else {
            // 单标记：只显示是否已标记，标签取已读文案（缺省用未读文案，再缺省「已标记」）。
            markers.push({
                name,
                unread: "",
                read: read || unread || "已标记",
                color,
            });
        }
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
