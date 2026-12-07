import { useEffect, useState } from "react";
import { App } from "../App";
import { AccountTrainer } from "../account/AccountTrainer";
import { BrowserOnlyStatus } from "../account/accountDisplay";
import { loadAccountProgress } from "../account/progressApi";
import { applyPendingUpload, userDataFromResponse } from "../account/progressChanges";
import type { AccountUser } from "../account/progressTypes";
import { browserPendingUploadStore } from "../account/progressUploader";
import { forgetSignedIn, rememberSignedIn } from "../account/signedInHint";
import { BrandMark } from "../components/Navigation";
import { navigate } from "../routing";
import { loadUserData, saveUserData, type UserData } from "../storage/userDataStore";
import { AuthLayout } from "./AuthLayout";

// /app: loads the signed-in account's progress, then shows the trainer. Without a sign-in it goes to
// the sign-in page. On a site whose accounts are not set up yet, progress stays in this browser.

type TrainerLoad =
    | { kind: "loading" }
    | { kind: "account"; user: AccountUser; userData: UserData }
    | { kind: "browser-only" }
    | { kind: "failed" };

export function TrainerPage() {
    const [load, setLoad] = useState<TrainerLoad>({ kind: "loading" });
    const [attemptNumber, setAttemptNumber] = useState(0);

    useEffect(() => {
        document.title = "NPL Trainer";
        let isCurrent = true;
        loadAccountProgress().then((result) => {
            if (!isCurrent) {
                return;
            }
            if (result.kind === "signed-out") {
                forgetSignedIn();
                navigate("/sign-in?next=%2Fapp", true);
                return;
            }
            if (result.kind === "not-configured") {
                setLoad({ kind: "browser-only" });
                return;
            }
            if (result.kind === "failed") {
                setLoad({ kind: "failed" });
                return;
            }
            rememberSignedIn();
            const user = result.response.user;
            const accountData = userDataFromResponse(result.response);
            // Changes that were not saved last time (offline, or the tab was closed) are laid over
            // the account's data, and sent again once the trainer starts.
            const unsavedUpload = browserPendingUploadStore.load(user.id);
            setLoad({
                kind: "account",
                user: user,
                userData: unsavedUpload === null ? accountData : applyPendingUpload(accountData, unsavedUpload),
            });
        });
        return () => {
            isCurrent = false;
        };
    }, [attemptNumber]);

    if (load.kind === "account") {
        return <AccountTrainer user={load.user} initialUserData={load.userData} />;
    }
    if (load.kind === "browser-only") {
        return <BrowserOnlyTrainer />;
    }
    if (load.kind === "failed") {
        return (
            <AuthLayout title="Can't reach NPL Trainer" lead="Your progress is safe in your account. Check your connection, then try again.">
                <button type="button" className="primary-button wide" onClick={() => {
                    setLoad({ kind: "loading" });
                    setAttemptNumber(attemptNumber + 1);
                }}>Try again</button>
            </AuthLayout>
        );
    }
    return (
        <div className="page-loading" role="status">
            <BrandMark />
            <span>Loading your progress…</span>
        </div>
    );
}

// Before the site's owner connects a database, the trainer works as it always did: progress is kept
// in this browser only.
function BrowserOnlyTrainer() {
    const [userData, setUserData] = useState<UserData>(loadUserData);

    useEffect(() => {
        saveUserData(userData);
    }, [userData]);

    return <App userData={userData} onUpdate={setUserData} notice={null} status={<BrowserOnlyStatus />} accountCard={null} />;
}
