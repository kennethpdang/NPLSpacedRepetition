import { useRef, useState, type KeyboardEvent } from "react";
import { splitWordParts } from "../matching/clozeMatcher";

// The text boxes of the missing words on a fill-in card, numbered from the first blank of the card to
// the last, even when the card shows them in several texts. Space or Enter moves to the next blank;
// Enter after the last one checks; Backspace in an empty blank goes back to the one before.
export interface BlankAnswers {
    typedWords: string[];
    blankCount: number;
    setInput: (blankIndex: number, inputElement: HTMLInputElement | null) => void;
    handleChange: (blankIndex: number, text: string) => void;
    handleKeyDown: (keyboardEvent: KeyboardEvent<HTMLInputElement>, blankIndex: number) => void;
}

function createEmptyAnswers(answerCount: number): string[] {
    const answers: string[] = [];
    for (let answerIndex = 0; answerIndex < answerCount; answerIndex++) {
        answers.push("");
    }
    return answers;
}

export function useBlankAnswers(blankCount: number, onCheck: () => void): BlankAnswers {
    const [typedWords, setTypedWords] = useState<string[]>(() => {
        return createEmptyAnswers(blankCount);
    });
    const inputReferences = useRef<Array<HTMLInputElement | null>>([]);

    function focusBlank(blankIndex: number): void {
        const input = inputReferences.current[blankIndex];
        if (input !== undefined && input !== null) {
            input.focus();
        }
    }

    function updateBlank(blankIndex: number, text: string): void {
        const updatedWords = typedWords.slice();
        updatedWords[blankIndex] = text;
        setTypedWords(updatedWords);
    }

    function moveOn(blankIndex: number, checkAfterLast: boolean): void {
        if (blankIndex + 1 < blankCount) {
            focusBlank(blankIndex + 1);
        } else if (checkAfterLast) {
            onCheck();
        }
    }

    function handleChange(blankIndex: number, text: string): void {
        if (text.includes(" ")) {
            const wordBeforeSpace = text.split(" ")[0];
            updateBlank(blankIndex, wordBeforeSpace);
            if (wordBeforeSpace.length > 0) {
                moveOn(blankIndex, false);
            }
            return;
        }
        updateBlank(blankIndex, text);
    }

    function handleKeyDown(keyboardEvent: KeyboardEvent<HTMLInputElement>, blankIndex: number): void {
        if (keyboardEvent.key === "Enter") {
            keyboardEvent.preventDefault();
            moveOn(blankIndex, true);
        } else if (keyboardEvent.key === "Backspace" && typedWords[blankIndex].length === 0 && blankIndex > 0) {
            keyboardEvent.preventDefault();
            focusBlank(blankIndex - 1);
        }
    }

    return {
        typedWords: typedWords,
        blankCount: blankCount,
        setInput: (blankIndex: number, inputElement: HTMLInputElement | null) => {
            inputReferences.current[blankIndex] = inputElement;
        },
        handleChange: handleChange,
        handleKeyDown: handleKeyDown,
    };
}

interface BlankWordsProps {
    words: string[];
    // The card's blank number for each hidden word of this text, by the word's place in the text.
    blankIndexByWord: Record<number, number>;
    blanks: BlankAnswers;
    isChecked: boolean;
    // After checking: whether each blank of the card is right.
    blankCorrect: boolean[];
}

// One text with its missing words as text boxes. After checking, a right word is marked right, and a
// wrong one shows what was typed next to the word itself.
export function BlankWords(props: BlankWordsProps) {
    const blanks = props.blanks;
    const wordElements = [];
    for (let wordIndex = 0; wordIndex < props.words.length; wordIndex++) {
        const word = props.words[wordIndex];
        const blankIndex = props.blankIndexByWord[wordIndex];
        if (blankIndex === undefined) {
            wordElements.push(<span key={wordIndex} className="cloze-word">{word}</span>);
        } else if (!props.isChecked) {
            const wordParts = splitWordParts(word);
            wordElements.push(
                <span key={wordIndex} className="cloze-blank">
                    {wordParts.leading}
                    <input
                        ref={(inputElement) => {
                            blanks.setInput(blankIndex, inputElement);
                        }}
                        className="cloze-input"
                        type="text"
                        style={{ width: `${Math.max(3, wordParts.core.length + 1)}ch` }}
                        value={blanks.typedWords[blankIndex]}
                        onChange={(changeEvent) => {
                            blanks.handleChange(blankIndex, changeEvent.target.value);
                        }}
                        onKeyDown={(keyboardEvent) => {
                            blanks.handleKeyDown(keyboardEvent, blankIndex);
                        }}
                        autoFocus={blankIndex === 0}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint={blankIndex + 1 < blanks.blankCount ? "next" : "done"}
                        aria-label={`Missing word ${blankIndex + 1} of ${blanks.blankCount}`}
                    />
                    {wordParts.trailing}
                </span>,
            );
        } else if (props.blankCorrect[blankIndex]) {
            wordElements.push(<span key={wordIndex} className="cloze-word correct">{word}</span>);
        } else {
            const typedWord = blanks.typedWords[blankIndex];
            wordElements.push(
                <span key={wordIndex} className="cloze-word wrong">
                    <span className="cloze-typed">{typedWord.length > 0 ? typedWord : "—"}</span> {word}
                </span>,
            );
        }
        wordElements.push(" ");
    }
    return <>{wordElements}</>;
}
