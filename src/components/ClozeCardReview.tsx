import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import type { ClozeCard } from "../cards/cardTypes";
import { chooseHiddenWordIndexes } from "../cards/clozeHiding";
import { clozeWordMatches, splitWordParts } from "../matching/clozeMatcher";
import { gradeByMistakes } from "../matching/mistakeGrading";
import { CLOZE_HIDDEN_SHARES, describeLevelChange, hiddenShareFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { useEnterKey } from "./useEnterKey";

interface ClozeCardReviewProps {
    card: ClozeCard;
    exerciseLevel: number;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

function listBlankWordIndexes(card: ClozeCard, level: number): number[] {
    const hiddenWordIndexes = chooseHiddenWordIndexes(card.hidingOrder, hiddenShareFor(level));
    const blankWordIndexes: number[] = [];
    for (let wordIndex = 0; wordIndex < card.words.length; wordIndex++) {
        if (hiddenWordIndexes.has(wordIndex)) {
            blankWordIndexes.push(wordIndex);
        }
    }
    return blankWordIndexes;
}

function createEmptyAnswers(answerCount: number): string[] {
    const answers: string[] = [];
    for (let answerIndex = 0; answerIndex < answerCount; answerIndex++) {
        answers.push("");
    }
    return answers;
}

// Progressive cloze: type the missing words. The stronger the card, the more words are missing.
export function ClozeCardReview(props: ClozeCardReviewProps) {
    const card = props.card;
    const [blankWordIndexes] = useState<number[]>(() => {
        return listBlankWordIndexes(card, props.exerciseLevel);
    });
    const [typedWords, setTypedWords] = useState<string[]>(() => {
        return createEmptyAnswers(blankWordIndexes.length);
    });
    const [isChecked, setIsChecked] = useState(blankWordIndexes.length === 0);
    const inputReferences = useRef<Array<HTMLInputElement | null>>([]);

    const blankIndexByWord: Record<number, number> = {};
    const blankCorrect: boolean[] = [];
    let correctCount = 0;
    for (let blankIndex = 0; blankIndex < blankWordIndexes.length; blankIndex++) {
        const wordIndex = blankWordIndexes[blankIndex];
        blankIndexByWord[wordIndex] = blankIndex;
        const isCorrect = clozeWordMatches(typedWords[blankIndex], splitWordParts(card.words[wordIndex]).core);
        blankCorrect.push(isCorrect);
        if (isCorrect) {
            correctCount += 1;
        }
    }
    const blankCount = blankWordIndexes.length;
    const grade: Grade | null = isChecked ? gradeByMistakes(blankCount - correctCount, blankCount) : null;
    const levelAfter = grade === null ? props.exerciseLevel : nextExerciseLevel(props.exerciseLevel, grade, maximumLevelOf(card));

    const handleContinue = useCallback(() => {
        if (grade === null) {
            return;
        }
        props.onContinue({
            cardId: card.id,
            grade: grade,
            hintUsed: false,
            detail: `${correctCount} / ${blankCount} words`,
            itemOutcomes: [],
            exerciseLevelAfter: levelAfter,
        });
    }, [grade, card.id, correctCount, blankCount, levelAfter, props]);

    useEnterKey(isChecked, handleContinue);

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

    // Space moves to the next blank; Enter does too, and checks after the last one.
    function moveOn(blankIndex: number, checkAfterLast: boolean): void {
        if (blankIndex + 1 < blankCount) {
            focusBlank(blankIndex + 1);
        } else if (checkAfterLast) {
            setIsChecked(true);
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

    const wordElements = [];
    for (let wordIndex = 0; wordIndex < card.words.length; wordIndex++) {
        const word = card.words[wordIndex];
        const blankIndex = blankIndexByWord[wordIndex];
        if (blankIndex === undefined) {
            wordElements.push(<span key={wordIndex} className="cloze-word">{word}</span>);
        } else if (!isChecked) {
            const wordParts = splitWordParts(word);
            wordElements.push(
                <span key={wordIndex} className="cloze-blank">
                    {wordParts.leading}
                    <input
                        ref={(inputElement) => {
                            inputReferences.current[blankIndex] = inputElement;
                        }}
                        className="cloze-input"
                        type="text"
                        style={{ width: `${Math.max(3, wordParts.core.length + 1)}ch` }}
                        value={typedWords[blankIndex]}
                        onChange={(changeEvent) => {
                            handleChange(blankIndex, changeEvent.target.value);
                        }}
                        onKeyDown={(keyboardEvent) => {
                            handleKeyDown(keyboardEvent, blankIndex);
                        }}
                        autoFocus={blankIndex === 0}
                        autoComplete="off"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        enterKeyHint={blankIndex + 1 < blankCount ? "next" : "done"}
                        aria-label={`Missing word ${blankIndex + 1} of ${blankCount}`}
                    />
                    {wordParts.trailing}
                </span>,
            );
        } else if (blankCorrect[blankIndex]) {
            wordElements.push(<span key={wordIndex} className="cloze-word correct">{word}</span>);
        } else {
            wordElements.push(
                <span key={wordIndex} className="cloze-word wrong">
                    <span className="cloze-typed">{typedWords[blankIndex].length > 0 ? typedWords[blankIndex] : "—"}</span> {word}
                </span>,
            );
        }
        wordElements.push(" ");
    }

    const levelNumber = Math.min(props.exerciseLevel, CLOZE_HIDDEN_SHARES.length - 1) + 1;
    return (
        <div className="cloze-card">
            {card.contextBefore.length > 0 ? <p className="passage-context">{card.contextBefore}</p> : null}
            <p className="passage cloze-passage">{wordElements}</p>
            {grade === null ? (
                <div className="answer-form">
                    <button type="button" className="primary-button wide" onClick={() => {
                        setIsChecked(true);
                    }}>Check</button>
                    <p className="small-print">
                        Level {levelNumber} of {CLOZE_HIDDEN_SHARES.length}: {blankCount} of {card.hidingOrder.length} words hidden.
                        Space or Enter moves to the next blank.
                    </p>
                </div>
            ) : (
                <div className="result">
                    <div className="score">{correctCount} / {blankCount} words</div>
                    <GradeVerdict grade={grade} details={props.verdictFor(grade)} levelNote={describeLevelChange(card, props.exerciseLevel, levelAfter)} />
                    {card.passageReference.length > 0 ? <p className="item-note">{card.passageReference}</p> : null}
                    <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
                </div>
            )}
        </div>
    );
}
