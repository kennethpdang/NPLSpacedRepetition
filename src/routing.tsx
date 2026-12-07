import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

// Pages have real addresses (/, /sign-in, /app) so links can be shared and the back button works.
// vercel.json serves index.html for each of them.

const NAVIGATION_EVENT = "npl-trainer-navigate";

export interface CurrentLocation {
    pathname: string;
    search: string;
}

function readLocation(): CurrentLocation {
    const pathname = window.location.pathname.replace(/\/+$/, "");
    return {
        pathname: pathname.length === 0 ? "/" : pathname,
        search: window.location.search,
    };
}

export function navigate(path: string, replaceCurrent?: boolean): void {
    if (replaceCurrent === true) {
        window.history.replaceState(null, "", path);
    } else {
        window.history.pushState(null, "", path);
    }
    window.dispatchEvent(new Event(NAVIGATION_EVENT));
    window.scrollTo(0, 0);
}

export function useCurrentLocation(): CurrentLocation {
    const [location, setLocation] = useState<CurrentLocation>(readLocation);
    useEffect(() => {
        function handleLocationChange(): void {
            setLocation(readLocation());
        }
        window.addEventListener("popstate", handleLocationChange);
        window.addEventListener(NAVIGATION_EVENT, handleLocationChange);
        return () => {
            window.removeEventListener("popstate", handleLocationChange);
            window.removeEventListener(NAVIGATION_EVENT, handleLocationChange);
        };
    }, []);
    return location;
}

// Where to go after signing in: a path on this site, never another site.
export function readNextPath(search: string): string {
    const nextPath = new URLSearchParams(search).get("next");
    if (nextPath === null || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
        return "/app";
    }
    return nextPath;
}

interface InternalLinkProps {
    to: string;
    className?: string;
    children: ReactNode;
}

// A real link (it opens in a new tab with a middle click) that changes page without reloading.
export function InternalLink(props: InternalLinkProps) {
    function handleClick(clickEvent: MouseEvent<HTMLAnchorElement>): void {
        if (clickEvent.button !== 0 || clickEvent.metaKey || clickEvent.ctrlKey || clickEvent.shiftKey || clickEvent.altKey) {
            return;
        }
        clickEvent.preventDefault();
        navigate(props.to);
    }
    return (
        <a href={props.to} className={props.className} onClick={handleClick}>
            {props.children}
        </a>
    );
}

interface NavigatorWithStandalone extends Navigator {
    // Safari on iPhone and iPad: true when opened from the home screen.
    standalone?: boolean;
}

// Opened from a phone's home screen, the app goes straight to the trainer. Copies added to a home
// screen before the home page existed start at "/".
export function openTrainerWhenInstalled(): void {
    const isInstalled = window.matchMedia("(display-mode: standalone)").matches || (window.navigator as NavigatorWithStandalone).standalone === true;
    if (isInstalled && readLocation().pathname === "/") {
        window.history.replaceState(null, "", "/app");
    }
}
