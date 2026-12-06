import { useCallback, useState, type FormEvent } from "react";
import type { ReferenceCard } from "../cards/cardTypes";
import { bookNameOf, referencesMatch, verseMatches } from "../matching/referenceMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { useEnterKey } from "./useEnterKey";

interface ReferenceCardReviewProps {
    card: ReferenceCard;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

export function buildReferenceHint(card: ReferenceCard): string {
    if (card.verseOnly) {
        return `The verse starts with ${card.expectedVerse[0]}`;
    }
    const bookName = bookNameOf(card.expectedReference);
    return bookName.length > 0 ? `Book: ${bookName}` : `Starts with ${card.expectedReference[0]}`;
}

export function correctAnswerText(card: ReferenceCard): string {
    return card.verseOnly ? `${card.chapterLabel}:${card.expectedVerse}` : card.expectedReference;
}

export function ReferenceCardReview(props: ReferenceCardReviewProps) {
    const [answerText, setAnswerText] = useState("");
    const [hintShown, setHintShown] = useState(false);
    const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(null);

    let grade: Grade | null = null;
    if (submittedAnswer !== null) {
        const isCorrect = props.card.verseOnly
            ? verseMatches(submittedAnswer, props.card.expectedVerse, props.card.expectedReference)
            : referencesMatch(submittedAnswer, props.card.expectedReference);
        if (!isCorrect) {
            grade = "again";
        } else if (hintShown) {
            grade = "hard";
        } else {
            grade = "good";
        }
    }

    const handleContinue = useCallback(() => {
        if (grade === null || submittedAnswer === null) {
            return;
        }
        props.onContinue({
            cardId: props.card.id,
            grade: grade,
            hintUsed: hintShown,
            detail: submittedAnswer,
            itemOutcomes: [],
        });
    }, [grade, submittedAnswer, hintShown, props]);

    useEnterKey(grade !== null, handleContinue);

    function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
        formEvent.preventDefault();
        setSubmittedAnswer(answerText);
    }

    if (grade === null) {
        return (
            <form className="answer-form" onSubmit={handleSubmit}>
                <p className="reference-request">
                    {props.card.verseOnly ? `Type the verse: ${props.card.chapterLabel}:__` : "Type the reference"}
                </p>
                <input
                    className="answer-input"
                    type="text"
                    inputMode={props.card.verseOnly ? "numeric" : "text"}
                    value={answerText}
                    onChange={(changeEvent) => {
                        setAnswerText(changeEvent.target.value);
                    }}
                    placeholder={props.card.verseOnly ? "Verse number" : "Book chapter:verse"}
                    autoFocus
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    enterKeyHint="done"
                    aria-label="Your answer"
                />
                <div className="button-row">
                    <button type="button" className="secondary-button" onClick={() => {
                        setHintShown(true);
                    }} disabled={hintShown}>
                        Hint
                    </button>
                    <button type="submit" className="primary-button">Check</button>
                </div>
                {hintShown ? <p className="hint-text">{buildReferenceHint(props.card)}</p> : null}
            </form>
        );
    }

    return (
        <div className="result">
            <div className="score">{grade === "again" ? "✗ Not quite" : "✓ Correct"}</div>
            <GradeVerdict grade={grade} details={props.verdictFor(grade)} />
            <p className="reference-answer">{correctAnswerText(props.card)}</p>
            <p className="typed-answer">You typed: {submittedAnswer !== null && submittedAnswer.length > 0 ? submittedAnswer : "(nothing)"}</p>
            <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
        </div>
    );
}
