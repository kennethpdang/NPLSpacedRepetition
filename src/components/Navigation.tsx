// The app's navigation: a sidebar on wide screens and a tab bar on phones, built from one list.

export type ScreenName = "today" | "map" | "library" | "settings";

interface NavigationItem {
    screen: ScreenName;
    label: string;
}

export const NAVIGATION_ITEMS: NavigationItem[] = [
    { screen: "today", label: "Today" },
    { screen: "map", label: "Map" },
    { screen: "library", label: "Library" },
    { screen: "settings", label: "Settings" },
];

export type NavigationVariant = "sidebar" | "tab-bar";

interface NavigationProps {
    variant: NavigationVariant;
    currentScreen: ScreenName;
    onNavigate: (screen: ScreenName) => void;
}

interface NavigationIconProps {
    screen: ScreenName;
}

// Simple line icons drawn on a 24-unit grid, in the current text colour.
function NavigationIcon(props: NavigationIconProps) {
    let iconShapes = null;
    if (props.screen === "today") {
        iconShapes = (
            <>
                <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
                <path d="M3.5 9.5h17M8 3v4M16 3v4" />
                <path d="M8.8 14.6l2.2 2.2 4.4-4.4" />
            </>
        );
    } else if (props.screen === "map") {
        iconShapes = (
            <>
                <rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.8" />
                <rect x="13" y="3.5" width="7.5" height="7.5" rx="1.8" />
                <rect x="3.5" y="13" width="7.5" height="7.5" rx="1.8" />
                <rect x="13" y="13" width="7.5" height="7.5" rx="1.8" />
                <circle cx="12" cy="12" r="2.6" className="icon-fill" />
            </>
        );
    } else if (props.screen === "library") {
        iconShapes = (
            <>
                <path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z" />
                <path d="M12 6.5V20" />
            </>
        );
    } else {
        iconShapes = (
            <>
                <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
                <circle cx="16" cy="7" r="2.2" />
                <circle cx="10" cy="17" r="2.2" />
            </>
        );
    }
    return (
        <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
            {iconShapes}
        </svg>
    );
}

// The Four Fields in miniature: four fields around a center, as in the app icon.
export function BrandMark() {
    return (
        <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" className="brand-mark-ground" />
            <rect x="7" y="7" width="7.6" height="7.6" rx="2" className="brand-mark-field" />
            <rect x="17.4" y="7" width="7.6" height="7.6" rx="2" className="brand-mark-field" />
            <rect x="7" y="17.4" width="7.6" height="7.6" rx="2" className="brand-mark-field" />
            <rect x="17.4" y="17.4" width="7.6" height="7.6" rx="2" className="brand-mark-field" />
            <circle cx="16" cy="16" r="4.4" className="brand-mark-center" />
        </svg>
    );
}

export function Navigation(props: NavigationProps) {
    const buttons = [];
    for (let itemIndex = 0; itemIndex < NAVIGATION_ITEMS.length; itemIndex++) {
        const item = NAVIGATION_ITEMS[itemIndex];
        const isCurrent = props.currentScreen === item.screen;
        buttons.push(
            <button
                key={item.screen}
                type="button"
                className={isCurrent ? "nav-button active" : "nav-button"}
                aria-current={isCurrent ? "page" : undefined}
                onClick={() => {
                    props.onNavigate(item.screen);
                }}
            >
                <NavigationIcon screen={item.screen} />
                <span className="nav-label">{item.label}</span>
            </button>,
        );
    }
    return (
        <nav className={props.variant === "sidebar" ? "side-nav" : "tab-bar"} aria-label="Main">
            {buttons}
        </nav>
    );
}
