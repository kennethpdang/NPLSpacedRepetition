import { useCallback, useState } from "react";
import type { ClozeCard } from "../cards/cardTypes";
import { chooseHiddenWordIndexes } from "../cards/clozeHiding";
import { clozeWordMatches, splitWordParts } from "../matching/clozeMatcher";
import { gradeByMistakes } from "../matching/mistakeGrading";
import { CLOZE_HIDDEN_SHARES, describeLevelChange, hiddenShareFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { BlankWords, useBlankAnswers } from "./BlankWords";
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

// Progressive cloze: type the missing words. The stronger the card, the more words are missing.
export function ClozeCardReview(props: ClozeCardReviewProps) {
    const card = props.card;
    const [blankWordIndexes] = useState<number[]>(() => {
        return listBlankWordIndexes(card, props.exerciseLevel);
    });
    const [isChecked, setIsChecked] = useState(blankWordIndexes.length === 0);
    const blanks = useBlankAnswers(blankWordIndexes.length, () => {
        setIsChecked(true);
    });
    const typedWords = blanks.typedWords;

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

    const levelNumber = Math.min(props.exerciseLevel, CLOZE_HIDDEN_SHARES.length - 1) + 1;
    return (
        <div className="cloze-card">
            {card.contextBefore.length > 0 ? <p className="passage-context">{card.contextBefore}</p> : null}
            <p className="passage cloze-passage">
                <BlankWords words={card.words} blankIndexByWord={blankIndexByWord} blanks={blanks} isChecked={isChecked} blankCorrect={blankCorrect} />
            </p>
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
