import { contentElement, cssEscape, editorElement, escapeHtml, text } from "./dom.js";

const ACTIVE_CLASS = "sad-outline-active";
const SCROLL_HIDE_CLASS = "sad-outline-hide-scrollbar";
const READING_OFFSET = 64;
const SELECTION_DELAY = 160;
// 编辑时以光标为准：光标更新高亮后短暂压制滚动重算，
// 避免思源为保持光标可见而触发的自动滚动把高亮拉回“阅读线”位置。
const SELECTION_HOLD = 800;

const ICON_UP = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 21 16 11l6 10"/></svg>';
const ICON_DOWN = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 11 16 21l6-10"/></svg>';
const ICON_LEFT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 10 12 16l8 6"/></svg>';
const ICON_RIGHT = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 10l8 6-8 6"/></svg>';
const ICON_UNFOLD = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 9 16 16l6-7"/><path d="M10 17 16 24l6-7"/></svg>';
const ICON_FOLD = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M10 23 16 16l6 7"/><path d="M10 15 16 8l6 7"/></svg>';
const OVERFLOW_SLACK = 2;
// 与 index.css 里 .sad-outline__rows 的 max-height 保持一致：
// min(210px, calc(100vh - 250px))。收起瞬间列表还在过渡，量 clientHeight 不可靠。
const COMPACT_ROWS_MAX = 210;
const COMPACT_ROWS_RESERVE = 250;
// 展开态的总高度 = 列表 + 102px（收起行 34 + 工具行 34 + 底部 34）。
// 面板垂直居中，所以上下各留 56px 安全边距，避免顶到思源右上角的文档操作按钮。
const EXPAND_CHROME_HEIGHT = 102;
const EXPAND_SAFE_INSET = 56;

export function headingLevel(subtype) {
    const match = text(subtype).match(/h?([1-6])/i);
    if (!match) {
        return 1;
    }
    return Math.max(1, Math.min(6, Number(match[1])));
}

export function decodeOutlineName(value) {
    const raw = text(value);
    if (!raw) {
        return "";
    }
    if (typeof DOMParser === "function") {
        const parsed = new DOMParser().parseFromString(raw, "text/html");
        return text(parsed.body && parsed.body.textContent)
            .replace(/\u00a0/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }
    return raw
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
}

function outlineLevel(node, depth) {
    const subtype = text(node && (node.subType || node.subtype));
    if (/^h?[1-6]$/i.test(subtype)) {
        return headingLevel(subtype);
    }
    const numeric = Number(node && (node.level || node.headingLevel || node.HeadingLevel));
    if (Number.isFinite(numeric) && numeric >= 1 && numeric <= 6) {
        return Math.round(numeric);
    }
    return Math.max(1, Math.min(6, depth + 1));
}

export function buildDocOutline(nodes) {
    const list = [];
    const seen = new Set();
    const walk = (items, depth) => {
        (Array.isArray(items) ? items : []).forEach((node) => {
            if (!node) {
                return;
            }
            const id = text(node.id);
            if (id && !seen.has(id)) {
                seen.add(id);
                list.push({
                    id,
                    title: decodeOutlineName(node.name || node.content || node.title) || "未命名标题",
                    level: outlineLevel(node, depth),
                    order: list.length,
                });
            }
            walk(node.blocks || node.children, depth + 1);
        });
    };
    walk(nodes, 0);
    return list;
}

export function collectDomHeadings(protyle) {
    const editor = editorElement(protyle);
    if (!editor) {
        return [];
    }
    const list = [];
    const seen = new Set();
    editor.querySelectorAll('[data-type="NodeHeading"][data-node-id]').forEach((element) => {
        const id = text(element.getAttribute("data-node-id"));
        if (!id || seen.has(id)) {
            return;
        }
        seen.add(id);
        list.push({
            id,
            title: text(element.textContent).replace(/\u200b/g, "").replace(/\s+/g, " ").trim() || "未命名标题",
            level: headingLevel(element.getAttribute("data-subtype")),
            order: list.length,
        });
    });
    return list;
}

export function buildOutline(rows) {
    const list = [];
    const seen = new Set();
    (Array.isArray(rows) ? rows : []).forEach((row) => {
        const id = text(row && row.id);
        if (!id || seen.has(id)) {
            return;
        }
        seen.add(id);
        list.push({
            id,
            title: text(row && row.content).trim() || "未命名标题",
            level: headingLevel(row && row.subtype),
            order: list.length,
        });
    });
    return list;
}

export function outlineSignature(headings) {
    return (Array.isArray(headings) ? headings : [])
        .map((heading) => `${heading.id}:${heading.level}:${heading.title}`)
        .join("|");
}

export function outlineOverflows(contentHeight, visibleHeight) {
    const content = Number(contentHeight);
    const visible = Number(visibleHeight);
    if (!Number.isFinite(content) || !Number.isFinite(visible) || visible <= 0) {
        return false;
    }
    return content > visible + OVERFLOW_SLACK;
}

export function outlineExpandCap(hostHeight, viewportHeight) {
    const host = Number(hostHeight);
    const viewport = Number(viewportHeight);
    const base = Number.isFinite(host) && host > 0
        ? host
        : (Number.isFinite(viewport) && viewport > 0 ? viewport : 0);
    const room = base - EXPAND_CHROME_HEIGHT - EXPAND_SAFE_INSET * 2;
    return Math.max(120, Math.round(room));
}

export function outlineCompactCap(viewportHeight) {
    const viewport = Number(viewportHeight);
    if (!Number.isFinite(viewport) || viewport <= 0) {
        return COMPACT_ROWS_MAX;
    }
    return Math.min(COMPACT_ROWS_MAX, Math.max(0, Math.round(viewport - COMPACT_ROWS_RESERVE)));
}

export function pickCurrentHeading(headings, boxes, line) {
    const list = Array.isArray(headings) ? headings : [];
    if (!list.length) {
        return "";
    }
    let current = "";
    for (const heading of list) {
        const box = boxes && typeof boxes.get === "function" ? boxes.get(heading.id) : null;
        if (!box) {
            continue;
        }
        if (box.top <= line) {
            current = heading.id;
        } else {
            break;
        }
    }
    if (!current) {
        const first = list.find((heading) => (
            boxes && typeof boxes.has === "function" && boxes.has(heading.id)
        ));
        current = first ? first.id : "";
    }
    return current;
}

export class OutlinePanel {
    constructor(plugin, protyle, context, headings) {
        this.plugin = plugin;
        this.protyle = protyle;
        this.context = context;
        this.headings = headings;
        this.signature = outlineSignature(headings);
        this.currentId = "";
        this.collapsed = false;
        this.expanded = false;
        this.lockUntil = 0;
        this.followingSelection = false;
        this.selectionHoldUntil = 0;
        this.edgeTimer = 0;
        this.frame = 0;
        this.resizeTimer = 0;
        this.resizeObserver = null;
        this.selectionTimer = 0;
        this.destroyed = false;
        this.element = null;
        this.list = null;
        this.scrollElement = null;
        this.onScroll = this.onScroll.bind(this);
        this.onClick = this.onClick.bind(this);
        this.onRowHover = this.onRowHover.bind(this);
        this.onRowLeave = this.onRowLeave.bind(this);
        this.onResize = this.onResize.bind(this);
        this.onSelectionChange = this.onSelectionChange.bind(this);
        try {
            this.build();
            this.bind();
            this.applyConfig();
            this.followingSelection = Boolean(editorElement(protyle)?.contains(document.activeElement));
            this.updateCurrent();
            this.updateExpandAvailability();
        } catch (error) {
            this.destroy();
            throw error;
        }
    }

    build() {
        const host = this.protyle && this.protyle.element;
        if (!host) {
            throw new Error("找不到思源编辑器容器");
        }
        if (typeof window !== "undefined" && window.getComputedStyle) {
            const style = window.getComputedStyle(host);
            if (style && style.position === "static") {
                host.style.position = "relative";
            }
        }
        host.classList.add(ACTIVE_CLASS);
        this.element = document.createElement("div");
        this.element.className = "sad-outline";
        this.element.setAttribute("data-sad-outline", text(this.context && this.context.id));
        this.element.innerHTML = `
  <div class="sad-outline__card">
    <div class="sad-outline__collapse">
      <button class="sad-outline__tool" type="button" data-sad-outline-action="collapse" data-tip="收起大纲" aria-label="收起大纲" aria-expanded="true">${ICON_RIGHT}</button>
    </div>
    <div class="sad-outline__tools">
      <button class="sad-outline__tool" type="button" data-sad-outline-action="expand" data-tip="全部展开" aria-label="全部展开" aria-expanded="false" hidden>${ICON_UNFOLD}</button>
      <button class="sad-outline__tool" type="button" data-sad-outline-action="top" data-tip="回到顶部" aria-label="回到顶部">${ICON_UP}</button>
    </div>
    <div class="sad-outline__rows" aria-label="标题大纲">${this.renderRows()}</div>
    <div class="sad-outline__foot">
      <button class="sad-outline__tool" type="button" data-sad-outline-action="bottom" data-tip="去到底部" aria-label="去到底部">${ICON_DOWN}</button>
    </div>
    <div class="sad-outline__hover" aria-hidden="true"></div>
  </div>`;
        host.appendChild(this.element);
        this.list = this.element.querySelector(".sad-outline__rows");
        this.hoverBubble = this.element.querySelector(".sad-outline__hover");
        this.toggleButton = this.element.querySelector('[data-sad-outline-action="collapse"]');
        this.expandButton = this.element.querySelector('[data-sad-outline-action="expand"]');
    }

    renderRows() {
        return this.headings.map((heading) => `
      <button class="sad-outline__row lv${heading.level}" type="button" data-sad-outline-id="${escapeHtml(heading.id)}" data-level="${heading.level}" data-tip="H${heading.level} · ${escapeHtml(heading.title)}" aria-label="H${heading.level} ${escapeHtml(heading.title)}">
        <span class="sad-outline__text">${escapeHtml(heading.title)}</span>
        <span class="sad-outline__bar" aria-hidden="true"></span>
      </button>`).join("");
    }

    bind() {
        this.element.addEventListener("click", this.onClick);
        this.element.addEventListener("mouseover", this.onRowHover);
        this.element.addEventListener("mouseout", this.onRowLeave);
        document.addEventListener("selectionchange", this.onSelectionChange);
        if (typeof window !== "undefined") {
            window.addEventListener("resize", this.onResize, {passive: true});
        }
        if (typeof ResizeObserver === "function" && this.protyle && this.protyle.element) {
            this.resizeObserver = new ResizeObserver(this.onResize);
            this.resizeObserver.observe(this.protyle.element);
        }
        this.attachScroll();
    }

    scrollContainer() {
        const protyle = this.protyle;
        const content = contentElement(protyle);
        const fallback = protyle && protyle.element && protyle.element.querySelector(".protyle-content");
        const host = protyle && protyle.element;
        const editor = editorElement(protyle);
        for (let element = editor; element && host && host.contains(element); element = element.parentElement) {
            const overflow = window.getComputedStyle(element).overflowY;
            if (element.scrollHeight > element.clientHeight + 4 && /^(auto|scroll|overlay)$/.test(overflow)) {
                return element;
            }
            if (element === host) {
                break;
            }
        }
        return content || fallback || null;
    }

    attachScroll() {
        const content = this.scrollContainer();
        if (this.scrollElement === content) {
            return;
        }
        if (this.scrollElement) {
            this.scrollElement.removeEventListener("scroll", this.onScroll);
            this.scrollElement.classList.remove(SCROLL_HIDE_CLASS);
        }
        this.scrollElement = content;
        if (content) {
            content.addEventListener("scroll", this.onScroll, {passive: true});
            content.classList.add(SCROLL_HIDE_CLASS);
        }
    }

    update(context, headings) {
        const documentChanged = context && text(context.id) && text(context.id) !== text(this.context && this.context.id);
        if (documentChanged) {
            this.cancelEdgeScroll();
            this.clearSelectionFollow();
            this.lockUntil = 0;
            this.context = context;
            this.element.setAttribute("data-sad-outline", text(context.id));
            this.currentId = "";
            if (this.expanded) {
                this.setExpanded(false);
            }
        }
        const next = outlineSignature(headings);
        const headingsChanged = next !== this.signature;
        if (headingsChanged) {
            const previousId = this.currentId;
            this.signature = next;
            this.headings = headings;
            this.currentId = "";
            if (this.list) {
                this.list.innerHTML = this.renderRows();
            }
            if (headings.some((heading) => heading.id === previousId)) {
                this.setCurrent(previousId);
            }
        }
        this.attachScroll();
        this.applyConfig();
        this.updateExpandAvailability();
        if (documentChanged || headingsChanged || this.followingSelection) {
            this.updateCurrent();
        }
    }

    applyConfig() {
        const config = (this.plugin && this.plugin.config) || {};
        if (!this.element) {
            return;
        }
        this.element.classList.toggle("is-text-hidden", config.showOutlineText === false);
        const width = Number(config.outlineWidth);
        const safeWidth = Number.isFinite(width) && width >= 200 ? Math.min(340, Math.round(width)) : 240;
        this.element.style.setProperty("--sad-outline-width", `${safeWidth}px`);
        this.updateReserve();
    }

    updateReserve() {
        const host = this.protyle && this.protyle.element;
        if (!host) {
            return;
        }
        const config = (this.plugin && this.plugin.config) || {};
        const width = Number(config.outlineWidth);
        const safeWidth = Number.isFinite(width) && width >= 200 ? Math.min(340, Math.round(width)) : 240;
        const reserve = this.collapsed
            ? 40
            : (config.showOutlineText === false ? 116 : safeWidth + 20);
        host.style.setProperty("--sad-outline-reserve", `${reserve}px`);
    }

    followEnabled() {
        return !this.plugin || !this.plugin.config || this.plugin.config.outlineFollow !== false;
    }

    headingElement(id) {
        const editor = editorElement(this.protyle);
        if (!editor) {
            return null;
        }
        return editor.querySelector(`[data-node-id="${cssEscape(id)}"]`);
    }

    updateCurrent() {
        if (this.destroyed || this.collapsed || !this.followEnabled()) {
            return;
        }
        if (Date.now() < this.lockUntil || this.edgeTimer) {
            return;
        }
        // 刷新标题列表时沿用当前跟随方式，新标题入列后也能重新定位光标。
        if (this.followingSelection) {
            const block = this.selectionBlock();
            const id = block && this.headingAtBlock(block);
            if (id) {
                this.setCurrent(id);
                return;
            }
        }
        const container = this.scrollContainer();
        if (!container || typeof container.getBoundingClientRect !== "function") {
            return;
        }
        const rect = container.getBoundingClientRect();
        if (!rect.height) {
            return;
        }
        if (this.highlightAtBottom(container)) {
            return;
        }
        const line = rect.top + READING_OFFSET;
        const boxes = new Map();
        this.headings.forEach((heading) => {
            const element = this.headingElement(heading.id);
            if (!element) {
                return;
            }
            const headingRect = element.getBoundingClientRect();
            boxes.set(heading.id, {top: headingRect.top, bottom: headingRect.bottom});
        });
        const id = pickCurrentHeading(this.headings, boxes, line);
        if (id) {
            this.setCurrent(id);
        }
    }

    setCurrent(id) {
        const target = text(id);
        if (!target) {
            return;
        }
        if (target === this.currentId) {
            this.ensureRowVisible(target);
            return;
        }
        this.currentId = target;
        if (!this.list) {
            return;
        }
        this.list.querySelectorAll(".sad-outline__row.is-current").forEach((row) => {
            row.classList.remove("is-current");
            row.removeAttribute("aria-current");
        });
        const row = this.list.querySelector(`[data-sad-outline-id="${cssEscape(target)}"]`);
        if (row) {
            row.classList.add("is-current");
            row.setAttribute("aria-current", "true");
            this.ensureRowVisible(target);
        }
    }

    ensureRowVisible(id) {
        if (!this.list) {
            return;
        }
        const row = this.list.querySelector(`[data-sad-outline-id="${cssEscape(id)}"]`);
        if (!row) {
            return;
        }
        const top = row.offsetTop;
        const bottom = top + row.offsetHeight;
        if (top < this.list.scrollTop) {
            this.list.scrollTop = top;
        } else if (bottom > this.list.scrollTop + this.list.clientHeight) {
            this.list.scrollTop = bottom - this.list.clientHeight;
        }
    }

    jumpTo(id) {
        const target = text(id);
        if (!target) {
            return;
        }
        this.cancelEdgeScroll();
        this.clearSelectionFollow();
        this.lockUntil = Date.now() + 600;
        this.setCurrent(target);
        const protyle = this.protyle;
        if (protyle && typeof protyle.scrollToBlock === "function") {
            try {
                protyle.scrollToBlock(target);
                return;
            } catch (error) {
                console.warn("[siyuan-auto-directory] 滚动到标题失败", error);
            }
        }
        const element = this.headingElement(target);
        if (element && typeof element.scrollIntoView === "function") {
            element.scrollIntoView({
                behavior: this.reduceMotion() ? "auto" : "smooth",
                block: "start",
            });
        }
    }

    highlightAtBottom(container, allowShort = false) {
        if (!container || !container.clientHeight) {
            return false;
        }
        const maxTop = container.scrollHeight - container.clientHeight;
        if ((!allowShort && maxTop <= 4) || container.scrollTop < maxTop - 2) {
            return false;
        }
        const last = this.headings[this.headings.length - 1];
        if (last) {
            this.setCurrent(last.id);
        }
        return true;
    }

    cancelEdgeScroll() {
        clearTimeout(this.edgeTimer);
        this.edgeTimer = 0;
    }

    onRowHover(event) {
        const row = event.target && typeof event.target.closest === "function"
            ? event.target.closest("[data-sad-outline-id]")
            : null;
        if (!row || !this.hoverBubble) {
            return;
        }
        const tip = row.getAttribute("data-tip");
        if (!tip) {
            return;
        }
        const rowRect = row.getBoundingClientRect();
        const cardRect = this.element.getBoundingClientRect();
        this.hoverBubble.textContent = tip;
        this.element.style.setProperty("--sad-hover-y", `${Math.round(rowRect.top - cardRect.top + rowRect.height / 2)}px`);
        this.element.classList.add("is-hovering");
    }

    onRowLeave(event) {
        const next = event.relatedTarget;
        if (next && this.element.contains(next)) {
            return;
        }
        this.element.classList.remove("is-hovering");
    }

    scrollToEdge(edge) {
        this.cancelEdgeScroll();
        this.clearSelectionFollow();
        this.lockUntil = 0;
        this.attachScroll();
        const container = this.scrollElement;
        if (!container) {
            return;
        }
        const behavior = this.reduceMotion() ? "auto" : "smooth";
        if (edge === "top") {
            this.scrollContainerTo(container, 0, behavior);
            return;
        }
        if (this.highlightAtBottom(container, true)) {
            return;
        }
        this.scrollContainerTo(container, container.scrollHeight - container.clientHeight, behavior);
        let attempts = 0;
        const settle = () => {
            this.edgeTimer = 0;
            if (this.destroyed || this.scrollElement !== container || this.highlightAtBottom(container, true)) {
                return;
            }
            this.scrollContainerTo(container, container.scrollHeight - container.clientHeight, "instant");
            if (++attempts < 12) {
                this.edgeTimer = setTimeout(settle, 120);
            } else {
                this.highlightAtBottom(container, true);
            }
        };
        this.edgeTimer = setTimeout(settle, behavior === "smooth" ? 420 : 80);
    }

    scrollContainerTo(container, top, behavior) {
        if (typeof container.scrollTo === "function") {
            try {
                container.scrollTo({top, behavior});
                return;
            } catch (error) {
                // 某些主题/浏览器实现不支持 options，退回直接赋值。
            }
        }
        container.scrollTop = top;
    }

    setCollapsed(collapsed) {
        this.collapsed = Boolean(collapsed);
        if (this.collapsed && this.expanded) {
            this.setExpanded(false);
        }
        if (this.element) {
            this.element.classList.toggle("is-collapsed", this.collapsed);
        }
        if (this.toggleButton) {
            this.toggleButton.innerHTML = this.collapsed ? ICON_LEFT : ICON_RIGHT;
            const label = this.collapsed ? "展开大纲" : "收起大纲";
            this.toggleButton.setAttribute("data-tip", label);
            this.toggleButton.setAttribute("aria-label", label);
            this.toggleButton.setAttribute("aria-expanded", String(!this.collapsed));
        }
        this.updateReserve();
        this.updateExpandAvailability();
        if (!this.collapsed) {
            this.updateCurrent();
        }
    }

    setExpanded(expanded) {
        const next = Boolean(expanded);
        if (this.expanded === next) {
            this.updateExpandAvailability();
            return;
        }
        this.expanded = next;
        if (this.element) {
            this.applyExpandedCap();
            this.element.classList.toggle("is-expanded", next);
        }
        if (this.expandButton) {
            const label = next ? "收起为滚动" : "全部展开";
            this.expandButton.innerHTML = next ? ICON_FOLD : ICON_UNFOLD;
            this.expandButton.setAttribute("data-tip", label);
            this.expandButton.setAttribute("aria-label", label);
            this.expandButton.setAttribute("aria-expanded", String(next));
        }
        this.updateExpandAvailability();
        if (next && this.currentId) {
            this.ensureRowVisible(this.currentId);
        }
    }

    updateExpandAvailability() {
        const button = this.expandButton;
        if (!button) {
            return;
        }
        if (this.collapsed || !this.list) {
            button.hidden = true;
            return;
        }
        const viewport = typeof window !== "undefined" ? window.innerHeight : 0;
        const overflow = outlineOverflows(this.list.scrollHeight, outlineCompactCap(viewport));
        if (this.expanded && !overflow) {
            this.setExpanded(false);
            return;
        }
        button.hidden = !(overflow || this.expanded);
    }

    applyExpandedCap() {
        if (!this.element) {
            return;
        }
        const host = this.protyle && this.protyle.element;
        const hostHeight = host && typeof host.getBoundingClientRect === "function"
            ? host.getBoundingClientRect().height
            : 0;
        const viewport = typeof window !== "undefined" ? window.innerHeight : 0;
        this.element.style.setProperty("--sad-outline-expanded-max", `${outlineExpandCap(hostHeight, viewport)}px`);
    }

    onResize() {
        if (this.destroyed) {
            return;
        }
        if (this.resizeTimer) {
            clearTimeout(this.resizeTimer);
        }
        this.resizeTimer = setTimeout(() => {
            this.resizeTimer = 0;
            if (this.destroyed) {
                return;
            }
            if (this.expanded) {
                this.applyExpandedCap();
            }
            this.updateExpandAvailability();
        }, 120);
    }

    reduceMotion() {
        return typeof window !== "undefined"
            && typeof window.matchMedia === "function"
            && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    onScroll() {
        if (this.destroyed || this.collapsed || this.frame || !this.followEnabled()) {
            return;
        }
        this.frame = requestAnimationFrame(() => {
            this.frame = 0;
            if (Date.now() < Math.max(this.lockUntil, this.selectionHoldUntil) || this.edgeTimer) {
                return;
            }
            this.followingSelection = false;
            this.updateCurrent();
        });
    }

    onSelectionChange() {
        if (this.destroyed || this.collapsed || this.selectionTimer || !this.followEnabled()) {
            return;
        }
        this.selectionTimer = setTimeout(() => {
            this.selectionTimer = 0;
            this.updateFromSelection();
        }, SELECTION_DELAY);
    }

    updateFromSelection() {
        if (this.destroyed || this.collapsed || !this.followEnabled()) {
            return;
        }
        if (Date.now() < this.lockUntil || this.edgeTimer) {
            return;
        }
        const block = this.selectionBlock();
        if (!block) {
            return;
        }
        this.followingSelection = true;
        this.selectionHoldUntil = Date.now() + SELECTION_HOLD;
        const id = this.headingAtBlock(block);
        if (id) {
            this.setCurrent(id);
        }
    }

    selectionBlock() {
        const selection = window.getSelection && window.getSelection();
        const editor = editorElement(this.protyle);
        return selection?.anchorNode && editor?.contains(selection.anchorNode)
            ? this.blockElement(selection.anchorNode)
            : null;
    }

    headingAtBlock(block) {
        const selfId = text(block.getAttribute("data-node-id"));
        return this.headings.some((heading) => heading.id === selfId) ? selfId : this.headingBefore(block);
    }

    clearSelectionFollow() {
        clearTimeout(this.selectionTimer);
        this.selectionTimer = 0;
        this.followingSelection = false;
        this.selectionHoldUntil = 0;
    }

    blockElement(node) {
        const element = node && node.nodeType === 1 ? node : (node && node.parentElement);
        if (!element || typeof element.closest !== "function") {
            return null;
        }
        return element.closest("[data-node-id]");
    }

    headingBefore(block) {
        let current = "";
        this.headings.forEach((heading) => {
            const element = this.headingElement(heading.id);
            if (!element) {
                return;
            }
            const position = element.compareDocumentPosition(block);
            const inside = position & Node.DOCUMENT_POSITION_CONTAINED_BY;
            const before = position & Node.DOCUMENT_POSITION_FOLLOWING;
            if (before || inside) {
                current = heading.id;
            }
        });
        return current;
    }

    onClick(event) {
        const target = event.target;
        if (!target || typeof target.closest !== "function") {
            return;
        }
        const action = target.closest("[data-sad-outline-action]");
        if (action) {
            event.preventDefault();
            event.stopPropagation();
            const name = action.getAttribute("data-sad-outline-action");
            if (name === "collapse") {
                this.setCollapsed(!this.collapsed);
            } else if (name === "expand") {
                this.setExpanded(!this.expanded);
            } else if (name === "top") {
                this.scrollToEdge("top");
            } else if (name === "bottom") {
                this.scrollToEdge("bottom");
            }
            return;
        }
        const row = target.closest("[data-sad-outline-id]");
        if (row) {
            event.preventDefault();
            event.stopPropagation();
            this.jumpTo(row.getAttribute("data-sad-outline-id"));
        }
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        this.destroyed = true;
        this.cancelEdgeScroll();
        if (this.frame) {
            cancelAnimationFrame(this.frame);
            this.frame = 0;
        }
        if (this.selectionTimer) {
            clearTimeout(this.selectionTimer);
            this.selectionTimer = 0;
        }
        if (this.resizeTimer) {
            clearTimeout(this.resizeTimer);
            this.resizeTimer = 0;
        }
        if (typeof window !== "undefined") {
            window.removeEventListener("resize", this.onResize);
        }
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
            this.resizeObserver = null;
        }
        document.removeEventListener("selectionchange", this.onSelectionChange);
        if (this.scrollElement) {
            this.scrollElement.removeEventListener("scroll", this.onScroll);
            this.scrollElement.classList.remove(SCROLL_HIDE_CLASS);
        }
        this.scrollElement = null;
        const host = this.protyle && this.protyle.element;
        if (host) {
            host.classList.remove(ACTIVE_CLASS);
            host.style.removeProperty("--sad-outline-reserve");
        }
        if (this.element) {
            this.element.removeEventListener("click", this.onClick);
            this.element.removeEventListener("mouseover", this.onRowHover);
            this.element.removeEventListener("mouseout", this.onRowLeave);
            this.element.remove();
        }
        if (this.toggleButton) {
            this.toggleButton.removeEventListener("click", this.onClick);
            this.toggleButton.remove();
        }
        this.element = null;
        this.toggleButton = null;
        this.list = null;
    }
}
