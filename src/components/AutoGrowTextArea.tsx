import { useLayoutEffect, useRef, type ChangeEvent, type KeyboardEvent, type TextareaHTMLAttributes } from "react";

// A text box with a fixed width whose height grows with what is typed, so long answers wrap
// onto new lines instead of scrolling sideways. A single-line box wraps the same way, but Enter
// never starts a new line in it: Enter calls onEnter instead, when there is one.
interface AutoGrowTextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> {
    value: string;
    onValueChange: (text: string) => void;
    singleLine?: boolean;
    onEnter?: () => void;
}

function fitHeightToText(textArea: HTMLTextAreaElement): void {
    textArea.style.height = "auto";
    const computedStyle = window.getComputedStyle(textArea);
    const borderHeight = parseFloat(computedStyle.borderTopWidth) + parseFloat(computedStyle.borderBottomWidth);
    textArea.style.height = `${textArea.scrollHeight + borderHeight}px`;
}

export function AutoGrowTextArea(props: AutoGrowTextAreaProps) {
    const { value, onValueChange, singleLine, onEnter, onKeyDown, rows, className, ...textAreaAttributes } = props;
    const textAreaReference = useRef<HTMLTextAreaElement | null>(null);
    const isSingleLine = singleLine === true || onEnter !== undefined;

    useLayoutEffect(() => {
        if (textAreaReference.current !== null) {
            fitHeightToText(textAreaReference.current);
        }
    }, [value]);

    // The width can change too (a phone turned sideways, a drawing that scales), which changes the wrapping.
    useLayoutEffect(() => {
        const textArea = textAreaReference.current;
        if (textArea === null || typeof ResizeObserver === "undefined") {
            return;
        }
        let lastWidth = textArea.clientWidth;
        const resizeObserver = new ResizeObserver(() => {
            if (textArea.clientWidth !== lastWidth) {
                lastWidth = textArea.clientWidth;
                fitHeightToText(textArea);
            }
        });
        resizeObserver.observe(textArea);
        return () => {
            resizeObserver.disconnect();
        };
    }, []);

    function handleChange(changeEvent: ChangeEvent<HTMLTextAreaElement>): void {
        if (isSingleLine) {
            onValueChange(changeEvent.target.value.replace(/\r?\n/g, " "));
        } else {
            onValueChange(changeEvent.target.value);
        }
    }

    function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLTextAreaElement>): void {
        if (isSingleLine && keyboardEvent.key === "Enter" && !keyboardEvent.nativeEvent.isComposing) {
            keyboardEvent.preventDefault();
            if (onEnter !== undefined) {
                onEnter();
            }
        }
        if (onKeyDown !== undefined) {
            onKeyDown(keyboardEvent);
        }
    }

    return (
        <textarea
            {...textAreaAttributes}
            ref={textAreaReference}
            className={className === undefined ? "auto-grow" : `${className} auto-grow`}
            rows={rows === undefined ? 1 : rows}
            value={value}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
        />
    );
}
