import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PendingUpload, UploadRequest } from "../src/account/progressChanges";
import type { UploadResult } from "../src/account/progressApi";
import { ProgressUploader, type PendingUploadStore, type SaveStatus } from "../src/account/progressUploader";
import type { ReviewRecord } from "../src/storage/userDataStore";

const USER_ID = "learner";

function reviewAt(reviewedAt: string): ReviewRecord {
    return {
        cardId: "card",
        reviewedAt: reviewedAt,
        grade: "good",
        hintUsed: false,
        detail: "",
    };
}

function uploadOf(reviewedAt: string): PendingUpload {
    return { replaceAll: false, changes: { reviews: [reviewAt(reviewedAt)] } };
}

function createMemoryStore(): PendingUploadStore & { saved: Record<string, PendingUpload> } {
    const saved: Record<string, PendingUpload> = {};
    return {
        saved: saved,
        load(userId: string): PendingUpload | null {
            return saved[userId] === undefined ? null : saved[userId];
        },
        save(userId: string, upload: PendingUpload): void {
            saved[userId] = upload;
        },
        clear(userId: string): void {
            delete saved[userId];
        },
    };
}

interface UploaderUnderTest {
    uploader: ProgressUploader;
    store: ReturnType<typeof createMemoryStore>;
    sentRequests: UploadRequest[];
    statuses: SaveStatus[];
    setResult: (result: UploadResult) => void;
}

function createUploader(store?: ReturnType<typeof createMemoryStore>): UploaderUnderTest {
    const memoryStore = store === undefined ? createMemoryStore() : store;
    const sentRequests: UploadRequest[] = [];
    const statuses: SaveStatus[] = [];
    let nextResult: UploadResult = "saved";
    const uploader = new ProgressUploader(USER_ID, async (request: UploadRequest) => {
        sentRequests.push(request);
        return nextResult;
    }, memoryStore, (status: SaveStatus) => {
        statuses.push(status);
    });
    return {
        uploader: uploader,
        store: memoryStore,
        sentRequests: sentRequests,
        statuses: statuses,
        setResult: (result: UploadResult) => {
            nextResult = result;
        },
    };
}

describe("ProgressUploader", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("waits a moment and sends a burst of changes in one request", async () => {
        const test = createUploader();
        test.uploader.queue(uploadOf("2026-12-01T10:00:00Z"));
        test.uploader.queue(uploadOf("2026-12-01T10:00:01Z"));
        expect(test.store.saved[USER_ID]).toBeDefined();
        expect(test.sentRequests).toHaveLength(0);

        await vi.advanceTimersByTimeAsync(1000);
        expect(test.sentRequests).toHaveLength(1);
        expect(test.sentRequests[0].changes.reviews).toHaveLength(2);
        expect(test.uploader.getStatus()).toBe("saved");
        expect(test.store.saved[USER_ID]).toBeUndefined();
    });

    it("keeps a failed save, retries with growing pauses and adds what came meanwhile", async () => {
        const test = createUploader();
        test.setResult("failed");
        test.uploader.queue(uploadOf("2026-12-01T10:00:00Z"));
        await vi.advanceTimersByTimeAsync(1000);
        expect(test.sentRequests).toHaveLength(1);
        expect(test.uploader.getStatus()).toBe("retrying");
        expect(test.store.saved[USER_ID]).toBeDefined();

        // A new change tries again soon; the pause after this second failure has doubled to 4 seconds.
        test.uploader.queue(uploadOf("2026-12-01T10:00:05Z"));
        await vi.advanceTimersByTimeAsync(1000);
        expect(test.sentRequests).toHaveLength(2);
        expect(test.sentRequests[1].changes.reviews).toHaveLength(2);

        await vi.advanceTimersByTimeAsync(3700);
        expect(test.sentRequests).toHaveLength(2);
        test.setResult("saved");
        await vi.advanceTimersByTimeAsync(200);
        expect(test.sentRequests).toHaveLength(3);
        expect(test.uploader.getStatus()).toBe("saved");
        expect(test.store.saved[USER_ID]).toBeUndefined();
    });

    it("stops when signed out and keeps the changes for next time", async () => {
        const test = createUploader();
        test.setResult("signed-out");
        test.uploader.queue(uploadOf("2026-12-01T10:00:00Z"));
        await vi.advanceTimersByTimeAsync(1000);
        expect(test.uploader.getStatus()).toBe("signed-out");
        await vi.advanceTimersByTimeAsync(120000);
        expect(test.sentRequests).toHaveLength(1);
        expect(test.store.saved[USER_ID].changes.reviews).toHaveLength(1);
    });

    it("sends what was left from last time when asked", async () => {
        const store = createMemoryStore();
        store.save(USER_ID, uploadOf("2026-12-01T10:00:00Z"));
        const test = createUploader(store);
        expect(test.uploader.getStatus()).toBe("saving");
        expect(test.uploader.hasUnsavedChanges()).toBe(true);
        test.uploader.sendNow(false);
        await vi.advanceTimersByTimeAsync(0);
        expect(test.sentRequests).toHaveLength(1);
        expect(test.uploader.hasUnsavedChanges()).toBe(false);
    });

    it("tells whether everything was saved in time", async () => {
        const test = createUploader();
        test.uploader.queue(uploadOf("2026-12-01T10:00:00Z"));
        const savedPromise = test.uploader.waitUntilSaved(5000);
        await vi.advanceTimersByTimeAsync(0);
        await expect(savedPromise).resolves.toBe(true);

        test.setResult("failed");
        test.uploader.queue(uploadOf("2026-12-01T10:00:01Z"));
        const failedPromise = test.uploader.waitUntilSaved(3000);
        await vi.advanceTimersByTimeAsync(3000);
        await expect(failedPromise).resolves.toBe(false);
    });
});
