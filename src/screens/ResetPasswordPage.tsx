import { useEffect, useState, type FormEvent } from "react";
import { describeAuthError, resetPassword } from "../account/authClient";
import { InternalLink } from "../routing";
import { AuthLayout } from "./AuthLayout";

// /reset-password: the link in a password reset email lands here with a token (or with an error when
// the link has expired), and the learner chooses a new password.

interface ResetPasswordPageProps {
    search: string;
}

export function ResetPasswordPage(props: ResetPasswordPageProps) {
    const searchParameters = new URLSearchParams(props.search);
    const token = searchParameters.get("token");
    const linkError = searchParameters.get("error");
    const [newPassword, setNewPassword] = useState("");
    const [isBusy, setIsBusy] = useState(false);
    const [isDone, setIsDone] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        document.title = "New password · NPL Trainer";
    }, []);

    async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>): Promise<void> {
        submitEvent.preventDefault();
        if (token === null) {
            return;
        }
        setIsBusy(true);
        setErrorMessage("");
        const result = await resetPassword(newPassword, token);
        setIsBusy(false);
        if (result.error !== null) {
            setErrorMessage(describeAuthError(result.error));
            return;
        }
        setIsDone(true);
    }

    if (isDone) {
        return (
            <AuthLayout title="Password changed" lead="Sign in with your new password. For your safety, other devices were signed out.">
                <InternalLink to="/sign-in" className="primary-button wide">Sign in</InternalLink>
            </AuthLayout>
        );
    }

    if (token === null || linkError !== null) {
        return (
            <AuthLayout title="This link has expired" lead="Reset links work once, for an hour. Ask for a new one and use the newest email.">
                <InternalLink to="/sign-in?mode=forgot-password" className="primary-button wide">Send me a new link</InternalLink>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Choose a new password" lead="">
            <form className="auth-form" onSubmit={(submitEvent) => {
                void handleSubmit(submitEvent);
            }}>
                <label className="setting">
                    <span className="setting-name">New password</span>
                    <input type="password" required minLength={8} autoComplete="new-password" value={newPassword} onChange={(changeEvent) => {
                        setNewPassword(changeEvent.target.value);
                    }} />
                    <span className="small-print">At least 8 characters.</span>
                </label>
                {errorMessage.length > 0 ? <p className="form-error" role="alert">{errorMessage}</p> : null}
                <button type="submit" className="primary-button wide" disabled={isBusy}>
                    {isBusy ? "One moment…" : "Save new password"}
                </button>
            </form>
        </AuthLayout>
    );
}
