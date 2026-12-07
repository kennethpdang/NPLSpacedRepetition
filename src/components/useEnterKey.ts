import { useEffect } from "react";

// Elements that do something with Enter themselves: text boxes, buttons, links and lists.
const ELEMENTS_THAT_HANDLE_ENTER = ["INPUT", "TEXTAREA", "BUTTON", "A", "SELECT"];

// Lets Enter continue from a result, without catching Enter meant for one of those elements.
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
            if (target !== null && ELEMENTS_THAT_HANDLE_ENTER.includes(target.tagName)) {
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
