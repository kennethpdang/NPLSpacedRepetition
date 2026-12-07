import { useState, type FormEvent } from "react";
import { AccountIdentity } from "./accountDisplay";
import { describeSummary, type EarlierProgressSummary } from "./earlierProgress";
import type { AccountUser } from "./progressTypes";

// The account in Settings: who is signed in, sign out, bring in earlier progress, delete the account.

interface AccountCardProps {
    user: AccountUser;
    earlierProgress: EarlierProgressSummary | null;
    onAddEarlierProgress: () => void;
    // Each resolves to "" when it worked (and the page moves on), or to what went wrong.
    onSignOut: () => Promise<string>;
    onDeleteAccount: (password: string) => Promise<string>;
}

export function AccountCard(props: AccountCardProps) {
    const [isBusy, setIsBusy] = useState(false);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    async function runAction(action: () => Promise<string>): Promise<void> {
        setIsBusy(true);
        setErrorMessage("");
        const failureMessage = await action();
        if (failureMessage.length > 0) {
            setErrorMessage(failureMessage);
            setIsBusy(false);
        }
    }

    function handleDeleteSubmit(submitEvent: FormEvent<HTMLFormElement>): void {
        submitEvent.preventDefault();
        void runAction(() => {
            return props.onDeleteAccount(password);
        });
    }

    function cancelDelete(): void {
        setIsConfirmingDelete(false);
        setPassword("");
        setErrorMessage("");
    }

    return (
        <section className="card account-card">
            <h2 className="card-title">Account</h2>
            <AccountIdentity user={props.user} />
            <p className="small-print">Your progress is saved to this account, so it is the same on every device where you sign in.</p>
            <button type="button" className="secondary-button" disabled={isBusy} onClick={() => {
                void runAction(props.onSignOut);
            }}>Sign out</button>

            {props.earlierProgress !== null ? (
                <div className="account-section">
                    <h3>Progress from before accounts</h3>
                    <p className="small-print">
                        This browser also has {describeSummary(props.earlierProgress)} from before you signed in. Adding it keeps
                        every answer from both, and each card keeps its most recent review.
                    </p>
                    <button type="button" className="secondary-button" disabled={isBusy} onClick={props.onAddEarlierProgress}>Add it to my account</button>
                </div>
            ) : null}

            <div className="account-section">
                <h3>Delete account</h3>
                {isConfirmingDelete ? (
                    <form onSubmit={handleDeleteSubmit}>
                        <p className="small-print">
                            This deletes your account and all the progress saved to it, for good. Download a backup first if you
                            might want your progress later.
                        </p>
                        <label className="setting">
                            <span className="setting-name">Your password</span>
                            <input type="password" autoComplete="current-password" value={password} onChange={(changeEvent) => {
                                setPassword(changeEvent.target.value);
                            }} />
                            <span className="small-print">If you only sign in with Google, leave this empty.</span>
                        </label>
                        <div className="button-row">
                            <button type="submit" className="secondary-button danger" disabled={isBusy}>Delete my account</button>
                            <button type="button" className="secondary-button" disabled={isBusy} onClick={cancelDelete}>Cancel</button>
                        </div>
                    </form>
                ) : (
                    <button type="button" className="secondary-button danger" disabled={isBusy} onClick={() => {
                        setIsConfirmingDelete(true);
                        setErrorMessage("");
                    }}>Delete account…</button>
                )}
            </div>
            {errorMessage.length > 0 ? <p className="form-error" role="alert">{errorMessage}</p> : null}
        </section>
    );
}
