import { Dialog, showMessage } from "siyuan";
import { clampInt, normalizeConfig } from "./config.js";

export function openSettingsDialog(config, saveConfig, reloadPanels) {
    const content = `<div class="b3-dialog__content sad-settings">
  <label class="sad-settings__field">
    <span class="sad-settings__label">最大目录层级</span>
    <span class="sad-settings__hint">0 = 不限制</span>
    <input class="b3-text-field fn__block" id="sad-max-depth" type="number" min="0" max="50" value="${config.maxDepth}">
  </label>
  <label class="sad-settings__field">
    <span class="sad-settings__label">默认展开层级</span>
    <span class="sad-settings__hint">仅在开启“默认展开目录”时生效</span>
    <input class="b3-text-field fn__block" id="sad-expanded-depth" type="number" min="0" max="50" value="${config.defaultExpandedDepth}">
  </label>
  <div class="sad-settings__divider"></div>
  <div class="sad-settings__field">
    <span class="sad-settings__label">快速目录快捷键</span>
    <span class="sad-settings__hint">默认 Ctrl+Alt+D。可在「思源设置 → 快捷键」搜索“快速目录”自定义；快捷键由思源统一管理，避免与其它命令冲突。</span>
  </div>
  <div class="sad-settings__divider"></div>
  <div class="sad-settings__field">
    <span class="sad-settings__label">阅读标记</span>
    <span class="sad-settings__hint">在目录行显示标记状态并可一键切换。写入文档的自定义属性（custom-属性名），不改正文，多设备同步不丢失。最多 5 个，各标记独立。<br>填「未读 + 已读」两个文案 = 双状态（如 未读/已读）；「已读」留空 = 单标记（如 重点，只显示是否已标记）。</span>
  </div>
  <div class="sad-settings__group" data-sad-markers-group>
    <div data-sad-marker-rows></div>
    <button type="button" class="b3-button b3-button--outline sad-settings__marker-add" data-sad-marker-add>+ 添加标记</button>
  </div>
  <div class="sad-settings__divider"></div>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">默认展开目录</span>
      <span class="sad-settings__hint">关闭后首次显示全部收起，适合文档很多或层级很深的情况。</span>
    </span>
    <input id="sad-auto-expand" type="checkbox" class="b3-switch" ${config.autoExpand !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">显示子文档数量</span>
      <span class="sad-settings__hint">在每个可展开目录项右侧显示直接子文档数。</span>
    </span>
    <input id="sad-show-count" type="checkbox" class="b3-switch" ${config.showChildCount ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">显示最后修改时间</span>
      <span class="sad-settings__hint">在目录行右侧显示文档最后修改时间。</span>
    </span>
    <input id="sad-show-updated-time" type="checkbox" class="b3-switch" ${config.showUpdatedTime !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">显示创建时间</span>
      <span class="sad-settings__hint">关闭时仍可在标题悬停提示中查看；开启后显示在标题下方。</span>
    </span>
    <input id="sad-show-created-time" type="checkbox" class="b3-switch" ${config.showCreatedTime === true ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">显示正文引用的文档</span>
      <span class="sad-settings__hint">关闭后只显示真实子文档；开启时引用按来源笔记行内展示，默认仅显示两条，并显示其他笔记（可跨笔记本）对本目录文档的引用。</span>
    </span>
    <input id="sad-show-references" type="checkbox" class="b3-switch" ${config.showReferencedDocs !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">显示文档标签</span>
      <span class="sad-settings__hint">在目录行展示文档内使用的 #标签#；单标签靠右显示，多个标签在标题下方左侧换行展示。</span>
    </span>
    <input id="sad-show-tags" type="checkbox" class="b3-switch" ${config.showDocumentTags !== false ? "checked" : ""}>
  </label>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">显示标题大纲</span>
      <span class="sad-settings__hint">在正文右侧预留栏位显示 H1–H6 标题大纲，不遮挡正文；阅读时自动高亮当前标题。开启后会隐藏思源原生的阅读滚动条，关闭后自动还原。</span>
    </span>
    <input id="sad-show-outline" type="checkbox" class="b3-switch" ${config.showOutlinePanel === true ? "checked" : ""}>
  </label>
  <div class="sad-settings__group" data-sad-outline-group>
    <label class="sad-settings__toggle sad-settings__toggle--sub">
      <span class="sad-settings__toggle-text">
        <span class="sad-settings__label">显示标题文字</span>
        <span class="sad-settings__hint">关闭后只保留层级横线，面板收成右侧窄条，标题文字仍可在悬停提示中查看。</span>
      </span>
      <input id="sad-outline-text" type="checkbox" class="b3-switch" ${config.showOutlineText !== false ? "checked" : ""}>
    </label>
    <label class="sad-settings__toggle sad-settings__toggle--sub">
      <span class="sad-settings__toggle-text">
        <span class="sad-settings__label">自动跟随当前标题</span>
        <span class="sad-settings__hint">关闭后滚动不再改变高亮，只有点击标题时才更新。</span>
      </span>
      <input id="sad-outline-follow" type="checkbox" class="b3-switch" ${config.outlineFollow !== false ? "checked" : ""}>
    </label>
    <label class="sad-settings__field sad-settings__field--sub">
      <span class="sad-settings__label">面板宽度</span>
      <span class="sad-settings__hint">200–340px，默认 240px。</span>
      <input class="b3-text-field fn__block" id="sad-outline-width" type="number" min="200" max="340" step="10" value="${config.outlineWidth}">
    </label>
  </div>
  <label class="sad-settings__toggle">
    <span class="sad-settings__toggle-text">
      <span class="sad-settings__label">移动前确认</span>
      <span class="sad-settings__hint">拖拽移动时先确认；可在确认框中勾选“不再提示”，再从这里重新开启。</span>
    </span>
    <input id="sad-confirm-move" type="checkbox" class="b3-switch" ${config.confirmMove !== false ? "checked" : ""}>
  </label>
  <div class="sad-settings__note">
    有子文档或正文引用文档时自动显示，不再区分空白文档。<br>
    点击标题右侧的图钉可置顶当前层级，置顶状态会自动保存。<br>
    标题栏的排序下拉只影响当前目录显示，切回“文档树顺序”或切换文档即恢复。<br>
    快速目录显示整个工作空间，并自动展开、定位当前文档；搜索时用面包屑区分同名文档。<br>
    标题大纲显示在文档右侧，按 H1–H6 分级；开启时隐藏原生阅读滚动条，收起后只保留右侧把手。<br>
    目录是阅读辅助浮层，不会写入正文；旧版目录块可在面板顶部清理。
  </div>
</div>
<div class="b3-dialog__action">
  <button class="b3-button b3-button--outline" data-sad-reload>重载目录</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--cancel" data-sad-cancel>取消</button>
  <div class="fn__space"></div>
  <button class="b3-button b3-button--text" data-sad-save>保存</button>
</div>`;
    const dialog = new Dialog({
        title: "自动目录设置",
        content,
        width: "500px",
        height: "auto",
    });
    const close = dialog.element.querySelector("[data-sad-cancel]");
    const save = dialog.element.querySelector("[data-sad-save]");
    const reload = dialog.element.querySelector("[data-sad-reload]");
    if (close) {
        close.addEventListener("click", () => dialog.destroy());
    }
    if (reload && reloadPanels) {
        reload.addEventListener("click", async () => {
            reload.disabled = true;
            try {
                await reloadPanels();
                showMessage("目录已重新加载");
            } catch (error) {
                console.error("[siyuan-auto-directory] 重载目录失败", error);
                showMessage("重载目录失败：" + error.message);
            } finally {
                reload.disabled = false;
            }
        });
    }
    if (!save) {
        return dialog;
    }
    const autoExpand = dialog.element.querySelector("#sad-auto-expand");
    const expandedDepth = dialog.element.querySelector("#sad-expanded-depth");
    const syncDepthState = () => {
        if (autoExpand && expandedDepth) {
            expandedDepth.disabled = !autoExpand.checked;
        }
    };
    if (autoExpand) {
        autoExpand.addEventListener("change", syncDepthState);
        syncDepthState();
    }
    const outline = dialog.element.querySelector("#sad-show-outline");
    const outlineText = dialog.element.querySelector("#sad-outline-text");
    const outlineFollow = dialog.element.querySelector("#sad-outline-follow");
    const outlineWidth = dialog.element.querySelector("#sad-outline-width");
    const outlineGroup = dialog.element.querySelector("[data-sad-outline-group]");
    // 阅读标记编辑：行内改属性名/文案，可增删；颜色按顺序自动轮换。
    const markerRows = dialog.element.querySelector("[data-sad-marker-rows]");
    const markerColors = ["blue", "purple", "red", "green", "orange"];
    const PRESET_HEX = {blue: "#5b9cf6", purple: "#b07de8", red: "#e8635a", green: "#4caf7d", orange: "#e8a13c"};
    // 颜色值 → 取色器显示值（预设名转 hex，其余原样返回）。
    const colorToHex = (value) => PRESET_HEX[value] || (/^#[0-9a-fA-F]{6}$/.test(value || "") ? value : PRESET_HEX.blue);
    const hexToValue = (value) => (/^#[0-9a-fA-F]{6}$/.test(value || "") ? value.toLowerCase() : "blue");
    const sanitizeMarkerName = (value) => String(value || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
    let markers = Array.isArray(config.readMarkers) ? config.readMarkers.map((marker) => ({...marker})) : [];
    const markerRowHtml = (marker, index) => `<div class="sad-settings__marker-row" data-sad-marker-row>
    <input class="b3-text-field" data-sad-marker-name placeholder="属性名如 read" value="${marker.name || ""}" spellcheck="false" style="width:110px">
    <input class="b3-text-field" data-sad-marker-unread placeholder="未读(可空)" value="${marker.unread || ""}" style="width:70px">
    <input class="b3-text-field" data-sad-marker-read placeholder="已读" value="${marker.read || ""}" style="width:70px">
    <input type="color" class="sad-settings__marker-color" data-sad-marker-color value="${colorToHex(marker.color)}" title="胶囊颜色">
    <button type="button" class="b3-button b3-button--cancel sad-settings__marker-reset" data-sad-marker-reset title="恢复默认颜色（按行序轮换）" style="height:24px;padding:0 8px">↺</button>
    <button type="button" class="b3-button b3-button--cancel" data-sad-marker-remove title="删除此标记" style="height:24px;padding:0 8px">✕</button>
  </div>`;
    const renderMarkerRows = () => {
        if (!markerRows) {
            return;
        }
        markerRows.innerHTML = markers.map((marker, index) => markerRowHtml(marker, index)).join("");
    };
    const collectMarkers = () => {
        if (!markerRows) {
            return markers;
        }
        const rows = Array.from(markerRows.querySelectorAll("[data-sad-marker-row]"));
        return rows.map((row, index) => ({
            name: sanitizeMarkerName(row.querySelector("[data-sad-marker-name]") && row.querySelector("[data-sad-marker-name]").value),
            unread: String((row.querySelector("[data-sad-marker-unread]") || {}).value || "").trim().slice(0, 12),
            read: String((row.querySelector("[data-sad-marker-read]") || {}).value || "").trim().slice(0, 12),
            color: hexToValue((row.querySelector("[data-sad-marker-color]") || {}).value),
        }));
    };
    if (markerRows) {
        renderMarkerRows();
        markerRows.addEventListener("click", (event) => {
            const reset = event.target && event.target.closest && event.target.closest("[data-sad-marker-reset]");
            if (reset) {
                const row = reset.closest("[data-sad-marker-row]");
                const rows = Array.from(markerRows.querySelectorAll("[data-sad-marker-row]"));
                const index = rows.indexOf(row);
                if (row && index >= 0) {
                    // 恢复默认：清除为按行序轮换的预设色（保存时空缺即取轮换色）。
                    const colorInput = row.querySelector("[data-sad-marker-color]");
                    if (colorInput) {
                        colorInput.value = PRESET_HEX[markerColors[index % markerColors.length]];
                    }
                }
                return;
            }
            const remove = event.target && event.target.closest && event.target.closest("[data-sad-marker-remove]");
            if (!remove) {
                return;
            }
            const row = remove.closest("[data-sad-marker-row]");
            if (row) {
                row.remove();
            }
        });
        const addButton = dialog.element.querySelector("[data-sad-marker-add]");
        if (addButton) {
            addButton.addEventListener("click", () => {
                if (markerRows.querySelectorAll("[data-sad-marker-row]").length >= 5) {
                    showMessage("最多 5 个阅读标记");
                    return;
                }
                markers = collectMarkers();
                markers.push({name: "", unread: "", read: "", color: markerColors[markers.length % markerColors.length]});
                renderMarkerRows();
            });
        }
    }
    const syncOutlineState = () => {
        const enabled = Boolean(outline && outline.checked);
        [outlineText, outlineFollow, outlineWidth].forEach((input) => {
            if (input) {
                input.disabled = !enabled;
            }
        });
        if (outlineGroup) {
            outlineGroup.classList.toggle("is-disabled", !enabled);
        }
    };
    if (outline) {
        outline.addEventListener("change", syncOutlineState);
        syncOutlineState();
    }
    save.addEventListener("click", async () => {
        const number = (selector, fallback) => {
            const input = dialog.element.querySelector(selector);
            return input ? clampInt(input.value, 0, 50, fallback) : fallback;
        };
        const count = dialog.element.querySelector("#sad-show-count");
        const updatedTime = dialog.element.querySelector("#sad-show-updated-time");
        const createdTime = dialog.element.querySelector("#sad-show-created-time");
        const references = dialog.element.querySelector("#sad-show-references");
        const tags = dialog.element.querySelector("#sad-show-tags");
        const outline = dialog.element.querySelector("#sad-show-outline");
        const moveConfirm = dialog.element.querySelector("#sad-confirm-move");
        const next = normalizeConfig({
            maxDepth: number("#sad-max-depth", config.maxDepth),
            defaultExpandedDepth: number("#sad-expanded-depth", config.defaultExpandedDepth),
            autoExpand: autoExpand ? autoExpand.checked : config.autoExpand,
            showChildCount: count ? count.checked : config.showChildCount,
            showUpdatedTime: updatedTime ? updatedTime.checked : config.showUpdatedTime,
            showCreatedTime: createdTime ? createdTime.checked : config.showCreatedTime,
            showReferencedDocs: references ? references.checked : config.showReferencedDocs,
            showDocumentTags: tags ? tags.checked : config.showDocumentTags,
            showOutlinePanel: outline ? outline.checked : config.showOutlinePanel,
            showOutlineText: outlineText ? outlineText.checked : config.showOutlineText,
            outlineFollow: outlineFollow ? outlineFollow.checked : config.outlineFollow,
            outlineWidth: clampInt(
                outlineWidth ? outlineWidth.value : config.outlineWidth,
                200,
                340,
                config.outlineWidth
            ),
            readMarkers: collectMarkers(),
            confirmMove: moveConfirm ? moveConfirm.checked : config.confirmMove,
        });
        try {
            await saveConfig(next);
            dialog.destroy();
        } catch (error) {
            console.error("[siyuan-auto-directory] 保存设置失败", error);
            showMessage("保存设置失败：" + error.message);
        }
    });
    return dialog;
}
