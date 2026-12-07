import type { AccountUser } from "./progressTypes";
import type { SaveStatus } from "./progressUploader";

// Small pieces that show who is signed in and whether their progress is saved.

const SAVE_STATUS_TEXT: Record<SaveStatus, string> = {
    saved: "All progress saved",
    saving: "Saving…",
    retrying: "Offline. Will keep trying",
    "signed-out": "Signed out. Not saving",
};

function initialOf(user: AccountUser): string {
    const source = user.name.trim().length > 0 ? user.name.trim() : user.email;
    return source.charAt(0).toUpperCase();
}

function displayNameOf(user: AccountUser): string {
    return user.name.trim().length > 0 ? user.name.trim() : user.email;
}

interface AccountAvatarProps {
    user: AccountUser;
}

export function AccountAvatar(props: AccountAvatarProps) {
    return (
        <span className="account-avatar" aria-hidden="true">{initialOf(props.user)}</span>
    );
}

interface AccountIdentityProps {
    user: AccountUser;
}

// The avatar, name and email, as in the Settings account card.
export function AccountIdentity(props: AccountIdentityProps) {
    return (
        <div className="account-identity">
            <AccountAvatar user={props.user} />
            <div className="account-identity-text">
                <span className="account-name">{displayNameOf(props.user)}</span>
                <span className="account-email">{props.user.email}</span>
            </div>
        </div>
    );
}

interface AccountStatusProps {
    user: AccountUser;
    saveStatus: SaveStatus;
}

// Under the navigation on wide screens and in the top bar on phones (which shows only the status).
export function AccountStatus(props: AccountStatusProps) {
    return (
        <div className="account-status">
            <AccountAvatar user={props.user} />
            <span className="account-status-text">
                <span className="account-name">{displayNameOf(props.user)}</span>
                <span className={`save-status ${props.saveStatus}`}>{SAVE_STATUS_TEXT[props.saveStatus]}</span>
            </span>
        </div>
    );
}

// The same place when accounts are not set up and progress stays in this browser.
export function BrowserOnlyStatus() {
    return (
        <div className="account-status">
            <span className="account-status-text">
                <span className="save-status saved">Saved in this browser only</span>
            </span>
        </div>
    );
}
