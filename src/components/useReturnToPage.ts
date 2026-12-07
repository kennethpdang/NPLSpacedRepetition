import { useEffect, useRef } from "react";

// Calls onReturn when the page is shown again after being hidden (another tab, another app, a
// locked phone) for at least the given time.
export function useReturnToPage(minimumHiddenMilliseconds: number, onReturn: () => void): void {
    const onReturnRef = useRef(onReturn);

    useEffect(() => {
        onReturnRef.current = onReturn;
    });

    useEffect(() => {
        let hiddenSince = 0;
        function handleVisibilityChange(): void {
            if (document.visibilityState === "hidden") {
                hiddenSince = Date.now();
                return;
            }
            if (hiddenSince > 0 && Date.now() - hiddenSince >= minimumHiddenMilliseconds) {
                onReturnRef.current();
            }
            hiddenSince = 0;
        }
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
        };
    }, [minimumHiddenMilliseconds]);
}
