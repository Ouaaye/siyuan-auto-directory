export const OVERLAY_COPY_KEYS = [
    "copyBlockRef",
    "copyProtocol",
    "copyProtocolInMd",
    "copyHPath",
    "copyID",
];

// 快速目录（z-index: 3200）内的菜单与弹窗层级需高于浮层本身。
const OVERLAY_POPUP_Z_INDEX = 3300;

export function languageText(key, fallback = key) {
    const languages = typeof window !== "undefined" && window.siyuan ? window.siyuan.languages : null;
    return (languages && languages[key]) || fallback;
}

export function copyAccelerator(key) {
    const siyuan = typeof window !== "undefined" ? window.siyuan : null;
    const general = siyuan && siyuan.config && siyuan.config.keymap && siyuan.config.keymap.editor
        ? siyuan.config.keymap.editor.general : null;
    const entry = general ? general[key] : null;
    return entry && entry.custom ? entry.custom : undefined;
}

export function buildCopySubmenuItems(copyItem) {
    return OVERLAY_COPY_KEYS.map((key) => ({
        label: languageText(key),
        accelerator: copyAccelerator(key),
        click: () => copyItem(key),
    }));
}

export function formatCopyContent(kind, id, extras = {}) {
    const docId = String(id || "").trim();
    if (!docId) {
        return "";
    }
    switch (kind) {
    case "copyID":
        return docId;
    case "copyProtocol":
        return `siyuan://blocks/${docId}`;
    case "copyProtocolInMd": {
        const refText = extras.refText;
        return typeof refText === "string" && refText.trim() ? `[${refText}](siyuan://blocks/${docId})` : "";
    }
    case "copyBlockRef": {
        const refText = extras.refText;
        return typeof refText === "string" && refText.trim() ? `((${docId} '${refText}'))` : "";
    }
    case "copyHPath": {
        const hPath = extras.hPath;
        return typeof hPath === "string" && hPath.trim() ? hPath : "";
    }
    default:
        return "";
    }
}

export function legacyCopyText(doc, value) {
    if (!doc || !doc.body || typeof doc.execCommand !== "function") {
        return false;
    }
    const textarea = doc.createElement("textarea");
    textarea.value = value;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    doc.body.appendChild(textarea);
    try {
        textarea.focus();
        textarea.select();
        return Boolean(doc.execCommand("copy"));
    } catch {
        return false;
    } finally {
        textarea.remove();
    }
}

export async function writeClipboardText(value, nav = typeof navigator !== "undefined" ? navigator : null, doc = typeof document !== "undefined" ? document : null) {
    if (!value) {
        return false;
    }
    if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
        try {
            await nav.clipboard.writeText(value);
            return true;
        } catch {
            // 权限拒绝或异步后丢失用户手势时，退回 execCommand 兜底。
        }
    }
    return legacyCopyText(doc, value);
}

export function raisePopupAboveOverlay(popupElement) {
    if (!popupElement) {
        return;
    }
    const win = typeof window !== "undefined" ? window : null;
    const current = Number(popupElement.style && popupElement.style.zIndex) || 0;
    const siyuanZ = win && win.siyuan ? Number(win.siyuan.zIndex) || 0 : 0;
    const target = Math.max(current, OVERLAY_POPUP_Z_INDEX, siyuanZ);
    popupElement.style.zIndex = String(target);
    if (win && win.siyuan && target > siyuanZ) {
        win.siyuan.zIndex = target;
    }
}

export function raiseDialogAboveOverlay(dialog) {
    if (!dialog || !dialog.element) {
        return;
    }
    raisePopupAboveOverlay(dialog.element);
    const box = typeof dialog.element.querySelector === "function"
        ? dialog.element.querySelector(".b3-dialog") : null;
    raisePopupAboveOverlay(box || dialog.element);
}

export function isOverlayMenuOpen(menu) {
    return Boolean(menu && menu.element && menu.element.classList && !menu.element.classList.contains("fn__none"));
}
