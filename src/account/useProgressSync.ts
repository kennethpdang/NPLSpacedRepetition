import { useEffect, useRef, useState } from "react";
import type { UserData } from "../storage/userDataStore";
import { sendUploadRequest } from "./progressApi";
import { changesForEverything, findProgressDifference } from "./progressChanges";
import { browserPendingUploadStore, ProgressUploader, type SaveStatus } from "./progressUploader";

// Keeps the account in step with the app: each change to the app's data is turned into an upload.

export interface ProgressSync {
    saveStatus: SaveStatus;
    // Call before showing data loaded from the server, so it is not sent back as a change.
    acceptServerData: (userData: UserData) => void;
    hasUnsavedChanges: () => boolean;
    waitUntilSaved: (timeoutMilliseconds: number) => Promise<boolean>;
}

export function useProgressSync(userId: string, userData: UserData): ProgressSync {
    const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
    const uploaderRef = useRef<ProgressUploader | null>(null);
    const savedDataRef = useRef<UserData>(userData);

    if (uploaderRef.current === null) {
        uploaderRef.current = new ProgressUploader(userId, sendUploadRequest, browserPendingUploadStore, setSaveStatus);
    }
    const uploader = uploaderRef.current;

    useEffect(() => {
        const previousData = savedDataRef.current;
        savedDataRef.current = userData;
        const difference = findProgressDifference(previousData, userData);
        if (difference.kind === "changes") {
            uploader.queue({ replaceAll: false, changes: difference.changes });
        } else if (difference.kind === "replace") {
            uploader.queue({ replaceAll: true, changes: changesForEverything(userData) });
        }
    }, [userData, uploader]);

    // Send right away when the page is hidden or closed, and anything left from last time on opening.
    useEffect(() => {
        setSaveStatus(uploader.getStatus());
        uploader.sendNow(false);
        function handleVisibilityChange(): void {
            if (document.visibilityState === "hidden") {
                uploader.sendNow(true);
            }
        }
        function handlePageHide(): void {
            uploader.sendNow(true);
        }
        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("pagehide", handlePageHide);
        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("pagehide", handlePageHide);
            uploader.stop();
        };
    }, [uploader]);

    return {
        saveStatus: saveStatus,
        acceptServerData: (serverData: UserData) => {
            savedDataRef.current = serverData;
        },
        hasUnsavedChanges: () => {
            return uploader.hasUnsavedChanges();
        },
        waitUntilSaved: (timeoutMilliseconds: number) => {
            return uploader.waitUntilSaved(timeoutMilliseconds);
        },
    };
}
