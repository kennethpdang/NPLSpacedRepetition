import { useCallback, useRef, useState, type ChangeEvent } from "react";
import type { ExactCard } from "../cards/cardTypes";
import { firstLetterOf, gradeExactText } from "../matching/exactTextMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { useEnterKey } from "./useEnterKey";

type WordStatus = "hidden" | "correct" | "missed";

interface ExactCardReviewProps {
    card: ExactCard;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

interface TypingState {
    statuses: WordStatus[];
    nextWordIndex: number;
}

// Words with no letter or digit (a lone dash, say) are shown for free.
function skipFreeWords(words: string[], state: TypingState): TypingState {
    const statuses = state.statuses.slice();
    let nextWordIndex = state.nextWordIndex;
    while (nextWordIndex < words.length && firstLetterOf(words[nextWordIndex]).length === 0) {
        statuses[nextWordIndex] = "correct";
        nextWordIndex += 1;
    }
    return {
        statuses: statuses,
        nextWordIndex: nextWordIndex,
    };
}

function createInitialState(words: string[]): TypingState {
    const statuses: WordStatus[] = [];
    for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
        statuses.push("hidden");
    }
    return skipFreeWords(words, {
        statuses: statuses,
        nextWordIndex: 0,
    });
}

function typeLetter(words: string[], state: TypingState, typedCharacter: string): TypingState {
    if (state.nextWordIndex >= words.length) {
        return state;
    }
    const statuses = state.statuses.slice();
    const expectedLetter = firstLetterOf(words[state.nextWordIndex]);
    statuses[state.nextWordIndex] = typedCharacter === expectedLetter ? "correct" : "missed";
    return skipFreeWords(words, {
        statuses: statuses,
        nextWordIndex: state.nextWordIndex + 1,
    });
}

export function ExactCardReview(props: ExactCardReviewProps) {
    const words = props.card.words;
    const [typingState, setTypingState] = useState<TypingState>(() => {
        return createInitialState(words);
    });
    const inputReference = useRef<HTMLInputElement>(null);
    const isFinished = typingState.nextWordIndex >= words.length;

    let correctCount = 0;
    for (let wordIndex = 0; wordIndex < typingState.statuses.length; wordIndex++) {
        if (typingState.statuses[wordIndex] === "correct") {
            correctCount += 1;
        }
    }
    const grade: Grade | null = isFinished ? gradeExactText(correctCount, words.length) : null;

    const handleContinue = useCallback(() => {
        if (grade === null) {
            return;
        }
        props.onContinue({
            cardId: props.card.id,
            grade: grade,
            hintUsed: false,
            detail: `${correctCount} / ${words.length} words`,
            itemOutcomes: [],
        });
    }, [grade, correctCount, words.length, props]);

    useEnterKey(isFinished, handleContinue);

    function handleTyping(changeEvent: ChangeEvent<HTMLInputElement>): void {
        const typedText = changeEvent.target.value.toLowerCase();
        let nextState = typingState;
        for (let characterIndex = 0; characterIndex < typedText.length; characterIndex++) {
            const typedCharacter = typedText[characterIndex];
            if (/[a-z0-9]/.test(typedCharacter)) {
                nextState = typeLetter(words, nextState, typedCharacter);
            }
        }
        setTypingState(nextState);
    }

    const wordElements = [];
    for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
        const status = typingState.statuses[wordIndex];
        const isCurrent = wordIndex === typingState.nextWordIndex;
        if (status === "hidden") {
            const placeholderLength = Math.min(Math.max(words[wordIndex].length, 2), 9);
            wordElements.push(
                <span key={wordIndex} className={isCurrent ? "passage-word hidden current" : "passage-word hidden"}>
                    {"_".repeat(placeholderLength)}
                </span>,
            );
        } else {
            wordElements.push(
                <span key={wordIndex} className={`passage-word ${status}`}>{words[wordIndex]}</span>,
            );
        }
        wordElements.push(" ");
    }

    return (
        <div className="exact-card">
            {props.card.contextBefore.length > 0 ? <p className="passage-context">{props.card.contextBefore}</p> : null}
            <p className="passage" onClick={() => {
                if (inputReference.current !== null) {
                    inputReference.current.focus();
                }
            }}>
                {wordElements}
            </p>
            {isFinished && grade !== null ? (
                <div className="result">
                    <div className="score">{correctCount} / {words.length} words ({Math.round((correctCount / Math.max(1, words.length)) * 100)}%)</div>
                    <GradeVerdict grade={grade} details={props.verdictFor(grade)} />
                    <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
                </div>
            ) : (
                <div className="answer-form">
                    <input
                        ref={inputReference}
                        className="answer-input letter-input"
                        type="text"
                        value=""
                        onChange={handleTyping}
                        placeholder="Type the first letter of each word"
                        autoFocus
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        aria-label="First letters"
                    />
                    <p className="small-print">Word {typingState.nextWordIndex + 1} of {words.length}. A wrong letter marks the word as missed and shows it.</p>
                </div>
            )}
        </div>
    );
}
