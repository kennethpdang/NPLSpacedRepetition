import { useEffect } from "react";
import { InternalLink } from "../routing";
import { AuthLayout } from "./AuthLayout";

// /privacy: what the site keeps about a learner, why, and how to remove it. Google's sign-in setup
// asks for this page's address before the Google button can be offered to everyone.

const LAST_UPDATED = "December 7, 2026";

export function PrivacyPage() {
    useEffect(() => {
        document.title = "Privacy · NPL Trainer";
    }, []);

    return (
        <AuthLayout title="Privacy policy" lead={"Last updated " + LAST_UPDATED + "."} isWide={true}>
            <div className="policy-text">
                <p>
                    NPL Trainer is a free study aid for learning the No Place Left tools. This page explains what it
                    keeps about you and why. In short: only what it needs to sign you in and save your practice.
                </p>

                <h2>What the site keeps</h2>
                <ul>
                    <li>
                        <strong>Your account:</strong> your name and email address. If you use a password, only a
                        scrambled (hashed) form of it is stored, never the password itself.
                    </li>
                    <li>
                        <strong>Google sign-in:</strong> if you sign in with Google, the site receives your name, email
                        address, profile picture and Google account number. It asks Google for nothing else, so it can't
                        see your Gmail, contacts, files or anything else in your Google account.
                    </li>
                    <li>
                        <strong>Your practice:</strong> your answers, when you gave them, your card schedule and your
                        settings, so your progress follows you to any device.
                    </li>
                    <li>
                        <strong>Sign-in sessions:</strong> when you sign in, the site saves the session with your IP
                        address and browser name, so it can keep you signed in and stop repeated password guessing.
                    </li>
                </ul>

                <h2>Cookies and browser storage</h2>
                <p>
                    The site uses one cookie, to keep you signed in. It also keeps a few small notes in your browser,
                    such as practice that hasn't been sent yet. There are no ads, no tracking cookies and no analytics.
                </p>

                <h2>Who else sees it</h2>
                <p>
                    Nobody. Your information is never sold, shared or used for marketing. It's stored with the
                    services that run the site: Vercel hosts it and Neon holds the database, both in the United
                    States. Like any web host, Vercel keeps short-lived logs of requests to the site.
                </p>

                <h2>Deleting your data</h2>
                <p>
                    You can delete your account at any time in the trainer's Settings. That removes your account,
                    your sign-in sessions and all of your practice from the database straight away. If you signed in
                    with Google, you can also remove the site's access from your Google account's security settings.
                </p>

                <h2>Changes</h2>
                <p>
                    If this policy changes, this page will show the new date at the top.
                </p>
            </div>
            <InternalLink to="/" className="secondary-button wide">Back to the home page</InternalLink>
        </AuthLayout>
    );
}
