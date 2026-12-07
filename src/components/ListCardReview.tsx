import { useCallback, useState, type FormEvent } from "react";
import type { ListCard } from "../cards/cardTypes";
import {
    acceptWordForItem,
    buildListHint,
    gradeListAnswer,
    rejectMatchForItem,
    type CardCorrections,
} from "../matching/listMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { AutoGrowTextArea } from "./AutoGrowTextArea";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { useEnterKey } from "./useEnterKey";

interface ListCardReviewProps {
    card: ListCard;
    corrections: CardCorrections;
    onCorrectionsChange: (corrections: CardCorrections) => void;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

export function ListCardReview(props: ListCardReviewProps) {
    const [answerText, setAnswerText] = useState("");
    const [hintShown, setHintShown] = useState(false);
    const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(null);
    const [wordBeingAccepted, setWordBeingAccepted] = useState<string | null>(null);

    const result = submittedAnswer === null ? null : gradeListAnswer(props.card, submittedAnswer, props.corrections, hintShown);

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let resultIndex = 0; resultIndex < result.itemResults.length; resultIndex++) {
            itemOutcomes.push({
                itemKey: result.itemResults[resultIndex].itemKey,
                recalled: result.itemResults[resultIndex].recalled,
            });
        }
        props.onContinue({
            cardId: props.card.id,
            grade: result.grade,
            hintUsed: hintShown,
            detail: `${result.recalledCount} / ${result.totalCount}`,
            itemOutcomes: itemOutcomes,
        });
    }, [result, hintShown, props]);

    useEnterKey(result !== null && wordBeingAccepted === null, handleContinue);

    function submitAnswer(): void {
        setSubmittedAnswer(answerText);
    }

    function handleSubmit(formEvent: FormEvent<HTMLFormElement>): void {
        formEvent.preventDefault();
        submitAnswer();
    }

    function handleAcceptWord(itemKey: string): void {
        if (wordBeingAccepted === null) {
            return;
        }
        props.onCorrectionsChange(acceptWordForItem(props.corrections, itemKey, wordBeingAccepted));
        setWordBeingAccepted(null);
    }

    function handleRejectMatch(itemKey: string, matchedWords: string[]): void {
        props.onCorrectionsChange(rejectMatchForItem(props.corrections, itemKey, matchedWords));
    }

    if (result === null) {
        return (
            <form className="answer-form" onSubmit={handleSubmit}>
                <AutoGrowTextArea
                    className="answer-input"
                    value={answerText}
                    onValueChange={setAnswerText}
                    onEnter={submitAnswer}
                    placeholder="Type key words, then Enter"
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
                {hintShown ? <p className="hint-text">{buildListHint(props.card)}</p> : null}
            </form>
        );
    }

    const itemRows = [];
    for (let resultIndex = 0; resultIndex < result.itemResults.length; resultIndex++) {
        const itemResult = result.itemResults[resultIndex];
        itemRows.push(
            <li key={itemResult.itemKey + resultIndex} className={itemResult.recalled ? "item-row recalled" : "item-row missed"}>
                <button
                    type="button"
                    className="item-mark"
                    disabled={!itemResult.recalled}
                    title={itemResult.recalled ? "Tap to reject this match" : "Missed"}
                    onClick={() => {
                        handleRejectMatch(itemResult.itemKey, itemResult.matchedWords);
                    }}
                >
                    {itemResult.recalled ? "✓" : "✗"}
                </button>
                <div className="item-text">
                    <span>{itemResult.item.officialText}</span>
                    {itemResult.item.note.length > 0 ? <div className="item-note">{itemResult.item.note}</div> : null}
                </div>
            </li>,
        );
    }

    const typedOrderNames: string[] = [];
    for (let orderIndex = 0; orderIndex < result.typedOrder.length; orderIndex++) {
        typedOrderNames.push(props.card.items[result.typedOrder[orderIndex]].officialText);
    }

    const unrecognizedChips = [];
    for (let wordIndex = 0; wordIndex < result.unrecognizedWords.length; wordIndex++) {
        const word = result.unrecognizedWords[wordIndex];
        unrecognizedChips.push(
            <button key={word} type="button" className={wordBeingAccepted === word ? "word-chip selected" : "word-chip"} onClick={() => {
                setWordBeingAccepted(word);
            }}>
                {word}
            </button>,
        );
    }

    const pickerButtons = [];
    if (wordBeingAccepted !== null) {
        for (let itemIndex = 0; itemIndex < props.card.items.length; itemIndex++) {
            const itemKey = result.itemResults[itemIndex].itemKey;
            pickerButtons.push(
                <button key={itemKey + itemIndex} type="button" className="secondary-button" onClick={() => {
                    handleAcceptWord(itemKey);
                }}>
                    {props.card.items[itemIndex].officialText}
                </button>,
            );
        }
    }

    return (
        <div className="result">
            <div className="score">{result.recalledCount} / {result.totalCount} recalled</div>
            <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} />
            {result.orderChecked ? (
                <p className={result.orderCorrect ? "order-line order-right" : "order-line order-wrong"}>
                    {result.orderCorrect ? "Order: right" : `Order: wrong. You typed ${typedOrderNames.join(", ")}.`}
                </p>
            ) : null}
            <ul className="item-list">{itemRows}</ul>
            {result.unrecognizedWords.length > 0 ? (
                <div className="unrecognized">
                    <span className="label">Not recognized (tap to accept as a wording):</span>
                    <div className="chip-row">{unrecognizedChips}</div>
                </div>
            ) : null}
            {wordBeingAccepted !== null ? (
                <div className="picker">
                    <p>Accept "{wordBeingAccepted}" as a wording for:</p>
                    <div className="picker-buttons">{pickerButtons}</div>
                    <button type="button" className="link-button" onClick={() => {
                        setWordBeingAccepted(null);
                    }}>Cancel</button>
                </div>
            ) : null}
            <p className="typed-answer">You typed: {submittedAnswer !== null && submittedAnswer.length > 0 ? submittedAnswer : "(nothing)"}</p>
            <p className="small-print">Tap a ✓ to reject a wrong match.</p>
            <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
        </div>
    );
}
