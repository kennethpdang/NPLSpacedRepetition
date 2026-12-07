import { combinePendingUploads, planUploadRequests, type PendingUpload, type UploadRequest } from "./progressChanges";
import type { UploadResult } from "./progressApi";

// Saves progress to the account in the background. Changes wait a moment so a burst of them goes
// in one request, a failed save is retried with growing pauses, and anything not saved yet is kept
// in the browser so it is sent the next time the app opens, even after closing the tab offline.

export type SaveStatus = "saved" | "saving" | "retrying" | "signed-out";

export interface PendingUploadStore {
    load(userId: string): PendingUpload | null;
    save(userId: string, upload: PendingUpload): void;
    clear(userId: string): void;
}

export type SendUploadRequest = (request: UploadRequest, isLeavingPage: boolean) => Promise<UploadResult>;

const SAVE_DELAY_MILLISECONDS = 800;
const FIRST_RETRY_MILLISECONDS = 2000;
const LONGEST_RETRY_MILLISECONDS = 60000;
const PENDING_UPLOAD_KEY_PREFIX = "npl-trainer-unsaved-progress:";

export const browserPendingUploadStore: PendingUploadStore = {
    load(userId: string): PendingUpload | null {
        try {
            const storedText = window.localStorage.getItem(PENDING_UPLOAD_KEY_PREFIX + userId);
            return storedText === null ? null : JSON.parse(storedText) as PendingUpload;
        } catch {
            return null;
        }
    },
    save(userId: string, upload: PendingUpload): void {
        try {
            window.localStorage.setItem(PENDING_UPLOAD_KEY_PREFIX + userId, JSON.stringify(upload));
        } catch {
            // Storage can be full or blocked. The changes are still sent while the page is open.
        }
    },
    clear(userId: string): void {
        try {
            window.localStorage.removeItem(PENDING_UPLOAD_KEY_PREFIX + userId);
        } catch {
            // Nothing to clear.
        }
    },
};

export class ProgressUploader {
    private readonly userId: string;
    private readonly sendRequest: SendUploadRequest;
    private readonly store: PendingUploadStore;
    private readonly onStatusChange: (status: SaveStatus) => void;
    private pendingUpload: PendingUpload | null;
    private isSending = false;
    private retryMilliseconds = FIRST_RETRY_MILLISECONDS;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private status: SaveStatus;
    private idleWaiters: Array<() => void> = [];

    constructor(userId: string, sendRequest: SendUploadRequest, store: PendingUploadStore, onStatusChange: (status: SaveStatus) => void) {
        this.userId = userId;
        this.sendRequest = sendRequest;
        this.store = store;
        this.onStatusChange = onStatusChange;
        this.pendingUpload = store.load(userId);
        this.status = this.pendingUpload === null ? "saved" : "saving";
    }

    getStatus(): SaveStatus {
        return this.status;
    }

    hasUnsavedChanges(): boolean {
        return this.pendingUpload !== null || this.isSending;
    }

    queue(upload: PendingUpload): void {
        this.pendingUpload = combinePendingUploads(this.pendingUpload, upload);
        this.rememberPending();
        if (this.status !== "signed-out") {
            this.setStatus("saving");
            this.schedule(SAVE_DELAY_MILLISECONDS);
        }
    }

    // Sends now instead of after the pause, such as when the page is being hidden or closed.
    sendNow(isLeavingPage: boolean): void {
        if (this.pendingUpload === null || this.status === "signed-out") {
            return;
        }
        this.cancelTimer();
        void this.send(isLeavingPage);
    }

    // Resolves once nothing is waiting to be sent, or after the given time.
    waitUntilSaved(timeoutMilliseconds: number): Promise<boolean> {
        if (!this.hasUnsavedChanges()) {
            return Promise.resolve(true);
        }
        this.sendNow(false);
        return new Promise((resolve) => {
            const timeoutTimer = setTimeout(() => {
                resolve(!this.hasUnsavedChanges());
            }, timeoutMilliseconds);
            this.idleWaiters.push(() => {
                clearTimeout(timeoutTimer);
                resolve(true);
            });
        });
    }

    stop(): void {
        this.cancelTimer();
    }

    private setStatus(status: SaveStatus): void {
        if (this.status !== status) {
            this.status = status;
            this.onStatusChange(status);
        }
    }

    private rememberPending(): void {
        if (this.pendingUpload === null) {
            this.store.clear(this.userId);
        } else {
            this.store.save(this.userId, this.pendingUpload);
        }
    }

    private cancelTimer(): void {
        if (this.timer !== null) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    private schedule(delayMilliseconds: number): void {
        this.cancelTimer();
        this.timer = setTimeout(() => {
            this.timer = null;
            void this.send(false);
        }, delayMilliseconds);
    }

    private async send(isLeavingPage: boolean): Promise<void> {
        if (this.isSending || this.pendingUpload === null) {
            return;
        }
        this.isSending = true;
        const upload = this.pendingUpload;
        this.pendingUpload = null;
        const requests = planUploadRequests(upload);
        let result: UploadResult = "saved";
        for (let requestIndex = 0; requestIndex < requests.length && result === "saved"; requestIndex++) {
            result = await this.sendRequest(requests[requestIndex], isLeavingPage);
        }
        this.isSending = false;

        if (result === "saved") {
            this.retryMilliseconds = FIRST_RETRY_MILLISECONDS;
            this.rememberPending();
            if (this.pendingUpload === null) {
                this.setStatus("saved");
                this.notifyIdle();
            } else {
                this.schedule(SAVE_DELAY_MILLISECONDS);
            }
            return;
        }

        // Not saved: keep it ahead of anything queued meanwhile, and try again later.
        this.pendingUpload = combinePendingUploads(upload, this.pendingUpload);
        this.rememberPending();
        if (result === "signed-out") {
            this.setStatus("signed-out");
            return;
        }
        this.setStatus("retrying");
        this.schedule(this.retryMilliseconds);
        this.retryMilliseconds = Math.min(this.retryMilliseconds * 2, LONGEST_RETRY_MILLISECONDS);
    }

    private notifyIdle(): void {
        const waiters = this.idleWaiters;
        this.idleWaiters = [];
        for (let waiterIndex = 0; waiterIndex < waiters.length; waiterIndex++) {
            waiters[waiterIndex]();
        }
    }
}
