import { useEffect } from "react";

// Lets Enter continue from a result, without catching Enter typed into a text box.
export function useEnterKey(isEnabled: boolean, onEnter: () => void): void {
    useEffect(() => {
        if (!isEnabled) {
            return;
        }
        function handleKeyDown(keyboardEvent: KeyboardEvent): void {
            if (keyboardEvent.key !== "Enter") {
                return;
            }
            const target = keyboardEvent.target as HTMLElement | null;
            if (target !== null && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "BUTTON")) {
                return;
            }
            keyboardEvent.preventDefault();
            onEnter();
        }
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [isEnabled, onEnter]);
}
