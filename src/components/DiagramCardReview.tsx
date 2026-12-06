import { useCallback, useState } from "react";
import type { DiagramCard } from "../cards/cardTypes";
import { acceptWordingForRegion, gradeDiagram } from "../matching/diagramMatcher";
import type { CardCorrections } from "../matching/listMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { DiagramBoard, diagramInputId } from "./DiagramBoard";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { useEnterKey } from "./useEnterKey";

interface DiagramCardReviewProps {
    card: DiagramCard;
    corrections: CardCorrections;
    onCorrectionsChange: (corrections: CardCorrections) => void;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// Diagram reconstruction: type each label in its place on the drawing, then Check.
export function DiagramCardReview(props: DiagramCardReviewProps) {
    const [typedTexts, setTypedTexts] = useState<Record<string, string>>({});
    const [isChecked, setIsChecked] = useState(false);
    const result = isChecked ? gradeDiagram(props.card, typedTexts, props.corrections) : null;

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let resultIndex = 0; resultIndex < result.regionResults.length; resultIndex++) {
            itemOutcomes.push({
                itemKey: result.regionResults[resultIndex].itemKey,
                recalled: result.regionResults[resultIndex].correct,
            });
        }
        props.onContinue({
            cardId: props.card.id,
            grade: result.grade,
            hintUsed: false,
            detail: `${result.correctCount} / ${result.totalCount} labels`,
            itemOutcomes: itemOutcomes,
        });
    }, [result, props]);

    useEnterKey(result !== null, handleContinue);

    function handleTypedTextChange(regionKey: string, text: string): void {
        const updatedTexts = { ...typedTexts };
        updatedTexts[regionKey] = text;
        setTypedTexts(updatedTexts);
    }

    function handleRegionEnter(regionIndex: number): void {
        const nextRegionIndex = regionIndex + 1;
        if (nextRegionIndex >= props.card.regions.length) {
            setIsChecked(true);
            return;
        }
        const nextInput = document.getElementById(diagramInputId(props.card.id, props.card.regions[nextRegionIndex].regionKey));
        if (nextInput !== null) {
            nextInput.focus();
        }
    }

    const board = (
        <DiagramBoard
            card={props.card}
            mode={result === null ? "answer" : "result"}
            typedTexts={typedTexts}
            regionResults={result === null ? [] : result.regionResults}
            onTypedTextChange={handleTypedTextChange}
            onRegionEnter={handleRegionEnter}
        />
    );

    if (result === null) {
        return (
            <div className="diagram-card diagram-answer">
                {board}
                <button type="button" className="primary-button wide" onClick={() => {
                    setIsChecked(true);
                }}>Check diagram</button>
                <p className="small-print">Type each label in its place. Enter moves to the next one.</p>
            </div>
        );
    }

    const labelRows = [];
    for (let resultIndex = 0; resultIndex < result.regionResults.length; resultIndex++) {
        const regionResult = result.regionResults[resultIndex];
        const canAcceptWording = !regionResult.correct && !regionResult.matchedAnyLabel && regionResult.typedText.trim().length > 0;
        labelRows.push(
            <li key={regionResult.regionKey} className={regionResult.correct ? "item-row recalled" : "item-row missed"}>
                <span className="item-mark">{regionResult.correct ? "✓" : "✗"}</span>
                <div className="item-text">
                    <span>{regionResult.item.officialText}</span>
                    {regionResult.item.reference.length > 0 ? <span className="item-reference"> · {regionResult.item.reference}</span> : null}
                    {!regionResult.correct ? (
                        <div className="item-note">
                            You typed: {regionResult.typedText.trim().length > 0 ? regionResult.typedText : "(nothing)"}
                            {canAcceptWording ? (
                                <button type="button" className="link-button" onClick={() => {
                                    props.onCorrectionsChange(acceptWordingForRegion(props.corrections, regionResult.itemKey, regionResult.typedText));
                                }}>Count my wording as right</button>
                            ) : null}
                        </div>
                    ) : null}
                    {regionResult.item.note.length > 0 ? <div className="item-note">{regionResult.item.note}</div> : null}
                </div>
            </li>,
        );
    }

    return (
        <div className="diagram-card exercise-split">
            <div className="exercise-pane">{board}</div>
            <div className="result exercise-pane">
                <div className="score">{result.correctCount} / {result.totalCount} labels</div>
                <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} />
                <ul className="item-list">{labelRows}</ul>
                {props.card.reference.length > 0 ? <p className="item-note">{props.card.reference}</p> : null}
                {props.card.note.length > 0 ? <p className="item-note">{props.card.note}</p> : null}
                <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
            </div>
        </div>
    );
}
