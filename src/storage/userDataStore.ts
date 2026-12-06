import type { CardCorrections } from "../matching/listMatcher";
import type { StoredFsrsCard } from "../scheduling/fsrsScheduler";
import type { Grade } from "../scheduling/gradeTypes";

// Review history and personal settings, kept apart from the content files.

export interface Settings {
    desiredRetention: number;
    newCardsPerDay: number;
    sessionMinutes: number;
}

export interface CardProgress {
    fsrsCard: StoredFsrsCard | null;
    suspended: boolean;
    deleted: boolean;
    failCount: number;
    pendingRelearn: boolean;
    firstStudiedAt: string;
    lastGrade: Grade | "";
    itemSeenCounts: Record<string, number>;
    itemMissCounts: Record<string, number>;
    exerciseLevel: number;
}

export interface ReviewRecord {
    cardId: string;
    reviewedAt: string;
    grade: Grade;
    hintUsed: boolean;
    detail: string;
}

export interface UserData {
    formatVersion: number;
    settings: Settings;
    cardProgress: Record<string, CardProgress>;
    reviewHistory: ReviewRecord[];
    corrections: Record<string, CardCorrections>;
    contentOverrides: Record<string, string>;
    confirmedTools: Record<string, boolean>;
    lastRehearsalAt: string;
}

export const STORAGE_KEY = "npl-trainer-user-data";
const CURRENT_FORMAT_VERSION = 1;

export const MINIMUM_RETENTION = 0.8;
export const MAXIMUM_RETENTION = 0.95;

export function createDefaultSettings(): Settings {
    return {
        desiredRetention: 0.9,
        newCardsPerDay: 5,
        sessionMinutes: 10,
    };
}

export function createEmptyUserData(): UserData {
    return {
        formatVersion: CURRENT_FORMAT_VERSION,
        settings: createDefaultSettings(),
        cardProgress: {},
        reviewHistory: [],
        corrections: {},
        contentOverrides: {},
        confirmedTools: {},
        lastRehearsalAt: "",
    };
}

export function createEmptyProgress(): CardProgress {
    return {
        fsrsCard: null,
        suspended: false,
        deleted: false,
        failCount: 0,
        pendingRelearn: false,
        firstStudiedAt: "",
        lastGrade: "",
        itemSeenCounts: {},
        itemMissCounts: {},
        exerciseLevel: 0,
    };
}

function clampNumber(value: unknown, minimum: number, maximum: number, fallback: number): number {
    if (typeof value !== "number" || Number.isNaN(value)) {
        return fallback;
    }
    return Math.min(maximum, Math.max(minimum, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Fills in anything missing so older or hand-edited backups still load.
export function normalizeUserData(rawValue: unknown): UserData {
    const userData = createEmptyUserData();
    if (!isRecord(rawValue)) {
        return userData;
    }
    const defaults = createDefaultSettings();
    if (isRecord(rawValue.settings)) {
        userData.settings = {
            desiredRetention: clampNumber(rawValue.settings.desiredRetention, MINIMUM_RETENTION, MAXIMUM_RETENTION, defaults.desiredRetention),
            newCardsPerDay: Math.round(clampNumber(rawValue.settings.newCardsPerDay, 0, 100, defaults.newCardsPerDay)),
            sessionMinutes: Math.round(clampNumber(rawValue.settings.sessionMinutes, 1, 120, defaults.sessionMinutes)),
        };
    }
    if (isRecord(rawValue.cardProgress)) {
        const cardIds = Object.keys(rawValue.cardProgress);
        for (let cardIndex = 0; cardIndex < cardIds.length; cardIndex++) {
            const storedProgress = rawValue.cardProgress[cardIds[cardIndex]];
            if (isRecord(storedProgress)) {
                userData.cardProgress[cardIds[cardIndex]] = {
                    ...createEmptyProgress(),
                    ...(storedProgress as Partial<CardProgress>),
                };
            }
        }
    }
    if (Array.isArray(rawValue.reviewHistory)) {
        userData.reviewHistory = rawValue.reviewHistory as ReviewRecord[];
    }
    if (isRecord(rawValue.corrections)) {
        userData.corrections = rawValue.corrections as Record<string, CardCorrections>;
    }
    if (isRecord(rawValue.contentOverrides)) {
        userData.contentOverrides = rawValue.contentOverrides as Record<string, string>;
    }
    if (isRecord(rawValue.confirmedTools)) {
        userData.confirmedTools = rawValue.confirmedTools as Record<string, boolean>;
    }
    if (typeof rawValue.lastRehearsalAt === "string") {
        userData.lastRehearsalAt = rawValue.lastRehearsalAt;
    }
    return userData;
}

export function loadUserData(): UserData {
    try {
        const storedText = window.localStorage.getItem(STORAGE_KEY);
        if (storedText === null) {
            return createEmptyUserData();
        }
        return normalizeUserData(JSON.parse(storedText));
    } catch {
        return createEmptyUserData();
    }
}

export function saveUserData(userData: UserData): void {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
    } catch {
        // Storage can be full or blocked (private browsing). The app keeps working for this visit.
    }
}

export interface BackupFile {
    application: string;
    exportedAt: string;
    userData: UserData;
    contentFiles: Record<string, string>;
}

export function createBackupText(userData: UserData, contentFiles: Record<string, string>): string {
    const backup: BackupFile = {
        application: "npl-spaced-repetition",
        exportedAt: new Date().toISOString(),
        userData: userData,
        contentFiles: contentFiles,
    };
    return JSON.stringify(backup, null, 2);
}

// Restores review history, settings, corrections and in-app content edits from a backup file.
export function readBackupText(backupText: string): UserData {
    const parsed: unknown = JSON.parse(backupText);
    if (!isRecord(parsed) || !isRecord(parsed.userData)) {
        throw new Error("This file is not a backup from this app.");
    }
    return normalizeUserData(parsed.userData);
}
