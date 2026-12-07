import type { ReactNode } from "react";
import { BrandMark } from "../components/Navigation";
import { InternalLink } from "../routing";

// The frame of the small pages around the trainer (sign in, new password, errors): the brand, which
// leads home, above one centred card. A wide card holds reading pages such as the privacy policy.

interface AuthLayoutProps {
    title: string;
    lead: string;
    isWide?: boolean;
    children: ReactNode;
}

export function AuthLayout(props: AuthLayoutProps) {
    let cardClassName = "card auth-card";
    if (props.isWide === true) {
        cardClassName = "card auth-card auth-card-wide";
    }
    return (
        <div className="auth-page">
            <header className="auth-header">
                <InternalLink to="/" className="home-brand">
                    <BrandMark />
                    <span>NPL Trainer</span>
                </InternalLink>
            </header>
            <main className="auth-main">
                <section className={cardClassName} aria-labelledby="auth-title">
                    <h1 id="auth-title" className="auth-title">{props.title}</h1>
                    {props.lead.length > 0 ? <p className="auth-lead">{props.lead}</p> : null}
                    {props.children}
                </section>
            </main>
        </div>
    );
}
