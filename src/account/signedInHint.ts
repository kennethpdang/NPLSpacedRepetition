// A note in the browser that someone signed in here, so the home page can offer "Open the trainer"
// without asking the server. The real check happens when the trainer loads.

const SIGNED_IN_HINT_KEY = "npl-trainer-signed-in";

export function rememberSignedIn(): void {
    try {
        window.localStorage.setItem(SIGNED_IN_HINT_KEY, "yes");
    } catch {
        // Without storage the home page simply shows Sign in.
    }
}

export function forgetSignedIn(): void {
    try {
        window.localStorage.removeItem(SIGNED_IN_HINT_KEY);
    } catch {
        // Nothing to forget.
    }
}

export function wasSignedIn(): boolean {
    try {
        return window.localStorage.getItem(SIGNED_IN_HINT_KEY) === "yes";
    } catch {
        return false;
    }
}
