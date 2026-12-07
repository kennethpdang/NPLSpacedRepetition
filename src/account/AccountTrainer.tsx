import { useEffect, useRef, useState } from "react";
import { App } from "../App";
import { useReturnToPage } from "../components/useReturnToPage";
import { InternalLink, navigate } from "../routing";
import type { UserData } from "../storage/userDataStore";
import { AccountCard } from "./AccountCard";
import { AccountStatus } from "./accountDisplay";
import { deleteAccount, describeAuthError, signOut } from "./authClient";
import {
    combineProgress,
    describeSummary,
    isEarlierProgressDeclined,
    markEarlierProgressAdded,
    markEarlierProgressDeclined,
    readEarlierProgress,
    releaseEarlierProgress,
    summarizeProgress,
} from "./earlierProgress";
import { loadAccountProgress } from "./progressApi";
import { userDataFromResponse } from "./progressChanges";
import type { AccountUser } from "./progressTypes";
import { browserPendingUploadStore } from "./progressUploader";
import { forgetSignedIn } from "./signedInHint";
import { useProgressSync } from "./useProgressSync";

// The trainer for a signed-in account: every change is saved to the account, and the account's
// progress is loaded again when the page comes back after a while, in case another device changed it.

// How long to wait for unsaved answers before signing out or loading newer progress.
const SAVE_WAIT_MILLISECONDS = 5000;
const REFRESH_AFTER_HIDDEN_MILLISECONDS = 60 * 1000;
const SIGN_IN_AGAIN_PATH = "/sign-in?next=%2Fapp";

interface AccountTrainerProps {
    user: AccountUser;
    initialUserData: UserData;
}

export function AccountTrainer(props: AccountTrainerProps) {
    const userId = props.user.id;
    const [userData, setUserData] = useState<UserData>(props.initialUserData);
    const sync = useProgressSync(userId, userData);
    const latestUserDataRef = useRef(userData);
    const [earlierData, setEarlierData] = useState<UserData | null>(readEarlierProgress);
    const [isOfferDeclined, setIsOfferDeclined] = useState(() => {
        return isEarlierProgressDeclined(userId);
    });
    const [wasEarlierProgressAdded, setWasEarlierProgressAdded] = useState(false);
    const [isSignedOutElsewhere, setIsSignedOutElsewhere] = useState(false);

    useEffect(() => {
        latestUserDataRef.current = userData;
    }, [userData]);

    useReturnToPage(REFRESH_AFTER_HIDDEN_MILLISECONDS, () => {
        void loadNewerProgress();
    });

    async function loadNewerProgress(): Promise<void> {
        const isSaved = await sync.waitUntilSaved(SAVE_WAIT_MILLISECONDS);
        if (!isSaved) {
            return;
        }
        const dataBeforeLoading = latestUserDataRef.current;
        const result = await loadAccountProgress();
        if (result.kind === "signed-out") {
            setIsSignedOutElsewhere(true);
            return;
        }
        if (result.kind !== "ready") {
            return;
        }
        if (result.response.user.id !== userId) {
            // Someone else signed in on this browser in another tab: start again as them.
            window.location.reload();
            return;
        }
        // Anything done while loading wins; the next return to the page catches up.
        if (latestUserDataRef.current !== dataBeforeLoading || sync.hasUnsavedChanges()) {
            return;
        }
        const newerData = userDataFromResponse(result.response);
        sync.acceptServerData(newerData);
        setUserData(newerData);
        setIsSignedOutElsewhere(false);
    }

    function addEarlierProgress(): void {
        if (earlierData === null) {
            return;
        }
        const dataToAdd = earlierData;
        setUserData((current) => {
            return combineProgress(current, dataToAdd);
        });
        markEarlierProgressAdded(userId);
        setEarlierData(null);
        setWasEarlierProgressAdded(true);
    }

    function declineEarlierProgress(): void {
        markEarlierProgressDeclined(userId);
        setIsOfferDeclined(true);
    }

    async function handleSignOut(): Promise<string> {
        await sync.waitUntilSaved(SAVE_WAIT_MILLISECONDS);
        const result = await signOut();
        if (result.error !== null) {
            return describeAuthError(result.error);
        }
        forgetSignedIn();
        navigate("/", true);
        return "";
    }

    async function handleDeleteAccount(password: string): Promise<string> {
        const result = await deleteAccount(password);
        if (result.error !== null) {
            return describeAuthError(result.error);
        }
        browserPendingUploadStore.clear(userId);
        releaseEarlierProgress(userId);
        forgetSignedIn();
        navigate("/?account=deleted", true);
        return "";
    }

    const notices = [];
    if (sync.saveStatus === "signed-out" || isSignedOutElsewhere) {
        notices.push(
            <div key="signed-out" className="notice notice-warning" role="alert">
                <p>You were signed out, so new answers are kept in this browser until you sign in again.</p>
                <InternalLink to={SIGN_IN_AGAIN_PATH} className="secondary-button">Sign in again</InternalLink>
            </div>,
        );
    }
    if (earlierData !== null && !isOfferDeclined) {
        notices.push(
            <div key="earlier-offer" className="notice notice-offer">
                <p>
                    <strong>This browser has progress from before accounts:</strong> {describeSummary(summarizeProgress(earlierData))}.
                    Add it to your account so it is on every device?
                </p>
                <div className="button-row wrap">
                    <button type="button" className="primary-button" onClick={addEarlierProgress}>Add it to my account</button>
                    <button type="button" className="secondary-button" onClick={declineEarlierProgress}>Not now</button>
                </div>
            </div>,
        );
    }
    if (wasEarlierProgressAdded) {
        notices.push(
            <div key="earlier-added" className="notice notice-success" role="status">
                <p>Added. Your earlier progress is now part of your account.</p>
                <button type="button" className="secondary-button" onClick={() => {
                    setWasEarlierProgressAdded(false);
                }}>OK</button>
            </div>,
        );
    }

    return (
        <App
            userData={userData}
            onUpdate={setUserData}
            notice={notices.length > 0 ? <div className="notice-stack">{notices}</div> : null}
            status={<AccountStatus user={props.user} saveStatus={sync.saveStatus} />}
            accountCard={
                <AccountCard
                    user={props.user}
                    earlierProgress={earlierData === null ? null : summarizeProgress(earlierData)}
                    onAddEarlierProgress={addEarlierProgress}
                    onSignOut={handleSignOut}
                    onDeleteAccount={handleDeleteAccount}
                />
            }
        />
    );
}
