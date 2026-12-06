// The width where the app switches from its phone layout to its desktop layout.
// Keep it in step with the min-width media queries in styles.css.
const DESKTOP_LAYOUT_QUERY = "(min-width: 900px)";

export function isDesktopLayout(): boolean {
    return window.matchMedia(DESKTOP_LAYOUT_QUERY).matches;
}
