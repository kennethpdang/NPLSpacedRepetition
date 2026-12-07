import { useEffect, useState, type FormEvent } from "react";
import { describeAuthError, requestPasswordReset, signInWithEmail, signUpWithEmail, startGoogleSignIn } from "../account/authClient";
import { loadServerStatus } from "../account/progressApi";
import type { ServerStatus } from "../account/progressTypes";
import { rememberSignedIn } from "../account/signedInHint";
import { InternalLink, navigate, readNextPath } from "../routing";
import { AuthLayout } from "./AuthLayout";

type SignInMode = "sign-in" | "sign-up" | "forgot-password";

interface SignInPageProps {
    search: string;
}

function readMode(search: string): SignInMode {
    const mode = new URLSearchParams(search).get("mode");
    if (mode === "sign-up" || mode === "forgot-password") {
        return mode;
    }
    return "sign-in";
}

function nameFromEmail(email: string): string {
    const atIndex = email.indexOf("@");
    return atIndex > 0 ? email.slice(0, atIndex) : email;
}

function GoogleLogo() {
    return (
        <svg className="google-logo" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
    );
}

export function SignInPage(props: SignInPageProps) {
    const nextPath = readNextPath(props.search);
    const [mode, setMode] = useState<SignInMode>(() => readMode(props.search));
    const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
    const [isStatusLoaded, setIsStatusLoaded] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isBusy, setIsBusy] = useState(false);
    const [errorMessage, setErrorMessage] = useState(() => {
        const errorCode = new URLSearchParams(props.search).get("error");
        return errorCode === null ? "" : describeAuthError({ code: errorCode });
    });
    const [infoMessage, setInfoMessage] = useState("");

    useEffect(() => {
        document.title = "Sign in · NPL Trainer";
        let isCurrent = true;
        loadServerStatus().then((status) => {
            if (isCurrent) {
                setServerStatus(status);
                setIsStatusLoaded(true);
            }
        });
        return () => {
            isCurrent = false;
        };
    }, []);

    const accountsReady = serverStatus !== null && serverStatus.accountsReady;
    const googleSignIn = serverStatus !== null && serverStatus.googleSignIn;
    const passwordReset = serverStatus !== null && serverStatus.passwordReset;

    function switchMode(nextMode: SignInMode): void {
        setMode(nextMode);
        setErrorMessage("");
        setInfoMessage("");
    }

    function finishSignIn(): void {
        rememberSignedIn();
        navigate(nextPath, true);
    }

    async function handleGoogle(): Promise<void> {
        setIsBusy(true);
        setErrorMessage("");
        const result = await startGoogleSignIn(nextPath);
        // On success the browser is already on its way to Google.
        if (result.error !== null) {
            setErrorMessage(describeAuthError(result.error));
            setIsBusy(false);
        }
    }

    async function handleSubmit(submitEvent: FormEvent<HTMLFormElement>): Promise<void> {
        submitEvent.preventDefault();
        setIsBusy(true);
        setErrorMessage("");
        setInfoMessage("");
        const trimmedEmail = email.trim();
        if (mode === "forgot-password") {
            const result = await requestPasswordReset(trimmedEmail);
            setIsBusy(false);
            if (result.error !== null) {
                setErrorMessage(describeAuthError(result.error));
                return;
            }
            setInfoMessage("If an account uses this email, a link to choose a new password is on its way. Check your inbox and spam folder.");
            return;
        }
        if (mode === "sign-up") {
            const trimmedName = name.trim();
            const result = await signUpWithEmail(trimmedName.length > 0 ? trimmedName : nameFromEmail(trimmedEmail), trimmedEmail, password);
            if (result.error !== null) {
                setErrorMessage(describeAuthError(result.error));
                setIsBusy(false);
                return;
            }
            finishSignIn();
            return;
        }
        const result = await signInWithEmail(trimmedEmail, password);
        if (result.error !== null) {
            setErrorMessage(describeAuthError(result.error));
            setIsBusy(false);
            return;
        }
        finishSignIn();
    }

    let title = "Sign in";
    let lead = "Welcome back. Your progress is waiting.";
    let submitLabel = "Sign in";
    if (mode === "sign-up") {
        title = "Create your account";
        lead = "Free, with Google or any email address. Your progress is saved to your account, so it is on every device.";
        submitLabel = "Create account";
    } else if (mode === "forgot-password") {
        title = "Reset your password";
        lead = "Enter the email you signed up with and we'll send you a link to choose a new password.";
        submitLabel = "Send me a link";
    }

    return (
        <AuthLayout title={title} lead={lead}>
            {isStatusLoaded && serverStatus === null ? (
                <p className="notice">Can't reach the server. Check your connection and reload the page.</p>
            ) : null}
            {isStatusLoaded && serverStatus !== null && !accountsReady ? (
                <div className="notice">
                    <p>Accounts aren't switched on for this site yet: its owner still needs to connect a database.</p>
                    <p>You can use the trainer now, with your progress kept in this browser.</p>
                    <InternalLink to="/app" className="secondary-button">Open the trainer</InternalLink>
                </div>
            ) : null}

            {googleSignIn && mode !== "forgot-password" ? (
                <>
                    <button type="button" className="secondary-button wide google-button" disabled={isBusy || !accountsReady} onClick={() => {
                        void handleGoogle();
                    }}>
                        <GoogleLogo />
                        Continue with Google
                    </button>
                    <div className="auth-divider"><span>or with email</span></div>
                </>
            ) : null}

            <form className="auth-form" onSubmit={(submitEvent) => {
                void handleSubmit(submitEvent);
            }}>
                {mode === "sign-up" ? (
                    <label className="setting">
                        <span className="setting-name">Your name</span>
                        <input type="text" autoComplete="name" value={name} onChange={(changeEvent) => {
                            setName(changeEvent.target.value);
                        }} />
                    </label>
                ) : null}
                <label className="setting">
                    <span className="setting-name">Email</span>
                    <input type="email" required autoComplete="email" inputMode="email" value={email} onChange={(changeEvent) => {
                        setEmail(changeEvent.target.value);
                    }} />
                </label>
                {mode !== "forgot-password" ? (
                    <label className="setting">
                        <span className="setting-name">Password</span>
                        <input
                            type="password"
                            required
                            minLength={mode === "sign-up" ? 8 : undefined}
                            autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                            value={password}
                            onChange={(changeEvent) => {
                                setPassword(changeEvent.target.value);
                            }}
                        />
                        {mode === "sign-up" ? <span className="small-print">At least 8 characters.</span> : null}
                    </label>
                ) : null}
                {errorMessage.length > 0 ? <p className="form-error" role="alert">{errorMessage}</p> : null}
                {infoMessage.length > 0 ? <p className="notice" role="status">{infoMessage}</p> : null}
                <button type="submit" className="primary-button wide" disabled={isBusy || !accountsReady}>
                    {isBusy ? "One moment…" : submitLabel}
                </button>
            </form>

            <div className="auth-switches">
                {mode === "sign-in" ? (
                    <>
                        <p>New here? <button type="button" className="link-button" onClick={() => {
                            switchMode("sign-up");
                        }}>Create an account</button></p>
                        {passwordReset ? (
                            <p><button type="button" className="link-button" onClick={() => {
                                switchMode("forgot-password");
                            }}>Forgot your password?</button></p>
                        ) : (
                            <p className="small-print">Forgot your password? Reset emails aren't switched on for this site yet, so ask the person who runs it.</p>
                        )}
                    </>
                ) : (
                    <p>Already have an account? <button type="button" className="link-button" onClick={() => {
                        switchMode("sign-in");
                    }}>Sign in</button></p>
                )}
            </div>
        </AuthLayout>
    );
}
