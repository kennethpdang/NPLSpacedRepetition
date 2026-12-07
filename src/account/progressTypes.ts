import type { CardCorrections } from "../matching/listMatcher";
import type { CardProgress, ReviewRecord, Settings } from "../storage/userDataStore";

// What the browser and the server send each other about one account's progress.
// The server keeps it in three parts: the profile (settings and other small records),
// one row per card, and one row per answer.

export interface LearnerProfile {
    settings: Settings;
    corrections: Record<string, CardCorrections>;
    contentOverrides: Record<string, string>;
    confirmedTools: Record<string, boolean>;
    lastRehearsalAt: string;
}

// Changes to save. Each part is optional: a review sends its card and its answer, a settings
// change sends the profile. When everything is replaced (restore, start over, bringing in this
// browser's earlier progress), the same shape holds all of it.
export interface ProgressChanges {
    profile?: LearnerProfile;
    cards?: Record<string, CardProgress>;
    reviews?: ReviewRecord[];
}

export interface AccountUser {
    id: string;
    name: string;
    email: string;
    image: string | null;
}

export interface ProgressResponse {
    user: AccountUser;
    profile: LearnerProfile | null;
    cards: Record<string, CardProgress>;
    reviews: ReviewRecord[];
}

// What this deployment offers, so the sign-in page shows only what works.
export interface ServerStatus {
    accountsReady: boolean;
    googleSignIn: boolean;
    passwordReset: boolean;
}

// Limits the server enforces on one request, shared so the browser splits its uploads to fit.
export const MAXIMUM_CARDS_PER_REQUEST = 5000;
export const MAXIMUM_REVIEWS_PER_REQUEST = 2000;
