export const DIALOG_OPEN_CLASS = "sad-dialog-open";

const DIALOG_SELECTOR = ".b3-dialog, .b3-text-field__mask";
const EXCLUDED_SELECTOR = '.fn__none, [data-dialog-closing="true"]';
// MutationObserver 之外加一个低频兜底，避免个别通过 display/class 隐藏但未移除的弹窗留下隐藏态。
const FALLBACK_INTERVAL = 1000;

export function hasVisibleDialog(doc) {
    if (!doc || typeof doc.querySelectorAll !== "function") {
        return false;
    }
    const nodes = doc.querySelectorAll(DIALOG_SELECTOR);
    for (let i = 0; i < nodes.length; i += 1) {
        const node = nodes[i];
        if (typeof node.closest === "function" && node.closest(EXCLUDED_SELECTOR)) {
            continue;
        }
        if (typeof node.getClientRects === "function" && node.getClientRects().length === 0) {
            continue;
        }
        return true;
    }
    return false;
}

/**
 * 弹窗显示期间给 body 挂上 sad-dialog-open，配合 CSS 隐藏右侧标题大纲。
 * 返回清理函数：断开观察器、停止兜底定时器并移除 body 上的类。
 */
export function startDialogGuard(
    doc = typeof document !== "undefined" ? document : null,
    view = typeof window !== "undefined" ? window : null,
) {
    const body = doc && doc.body;
    if (!body || !body.classList) {
        return null;
    }

    const sync = () => {
        body.classList.toggle(DIALOG_OPEN_CLASS, hasVisibleDialog(doc));
    };

    let observer = null;
    const ObserverCtor = (view && view.MutationObserver)
        || (typeof MutationObserver === "function" ? MutationObserver : null);
    if (ObserverCtor) {
        observer = new ObserverCtor(sync);
        observer.observe(body, {childList: true});
    }

    let timer = null;
    const setTimer = (view && view.setInterval) ? view.setInterval.bind(view)
        : (typeof setInterval === "function" ? setInterval : null);
    const clearTimer = (view && view.clearInterval) ? view.clearInterval.bind(view)
        : (typeof clearInterval === "function" ? clearInterval : null);
    if (setTimer) {
        timer = setTimer(sync, FALLBACK_INTERVAL);
        if (timer && typeof timer.unref === "function") {
            timer.unref();
        }
    }

    sync();

    return () => {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
        if (timer !== null && clearTimer) {
            clearTimer(timer);
            timer = null;
        }
        body.classList.remove(DIALOG_OPEN_CLASS);
    };
}
