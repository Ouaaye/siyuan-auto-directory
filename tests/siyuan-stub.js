export class Plugin {
    constructor(options) {
        this.options = options;
    }
}

export class Dialog {
    constructor(options) {
        if (globalThis.__siyuanDialog) {
            return new globalThis.__siyuanDialog(options);
        }
        this.options = options;
    }
}

export async function confirm(title, text, confirmCallback, cancelCallback) {
    if (globalThis.__siyuanConfirm) {
        return globalThis.__siyuanConfirm(title, text, confirmCallback, cancelCallback);
    }
    return true;
}

export function fetchSyncPost(url, payload, headers, process) {
    return globalThis.__siyuanFetchSyncPost(url, payload, headers, process);
}

export function getAllEditor() {
    return [];
}

export function openTab() {}

export function showMessage(message, ...rest) {
    if (globalThis.__siyuanShowMessage) {
        globalThis.__siyuanShowMessage(message, ...rest);
    }
}
