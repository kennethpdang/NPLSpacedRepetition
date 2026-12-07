import { useCallback, useState } from "react";
import type { DiagramCard } from "../cards/cardTypes";
import { gradeDiagram } from "../matching/diagramMatcher";
import type { CardCorrections } from "../matching/listMatcher";
import { recognizeTypedSlots } from "../matching/typedItemMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { DiagramBoard, diagramInputId } from "./DiagramBoard";
import { buildDetailGroupViews, detailAnswerGroups, diagramItemOutcomes, officialLabelOf } from "./diagramDetailHeadings";
import { DiagramLabelResults } from "./DiagramLabelResults";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { GroupAnswerList } from "./GroupAnswerList";
import { createEmptyTextGrid, focusNextTypedSlot, focusTypedSlot, TypedSlotGroups, withSlotText } from "./TypedSlotGroups";
import { useEnterKey } from "./useEnterKey";
import { slotCountsOf } from "./useSortingBoard";

interface TypedDiagramDetailsCardReviewProps {
    card: DiagramCard;
    corrections: CardCorrections;
    onCorrectionsChange: (corrections: CardCorrections) => void;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// The typed stage of a grown drawing: type each label in its place, as before, then type each detail
// under its label instead of dragging it there. Every label and detail counts the same.
export function TypedDiagramDetailsCardReview(props: TypedDiagramDetailsCardReviewProps) {
    const card = props.card;
    const slotCounts = slotCountsOf(card.details);
    const [labelTexts, setLabelTexts] = useState<Record<string, string>>({});
    const [detailTexts, setDetailTexts] = useState<string[][]>(() => {
        return createEmptyTextGrid(slotCounts);
    });
    const [isChecked, setIsChecked] = useState(false);
    // Graded again on each change, so a label's wording accepted after checking counts at once.
    const shownResult = isChecked ? gradeDiagram(card, labelTexts, props.corrections, recognizeTypedSlots(card.details, detailTexts, "keyword")) : null;

    const handleContinue = useCallback(() => {
        if (shownResult === null) {
            return;
        }
        props.onContinue({
            cardId: card.id,
            grade: shownResult.grade,
            hintUsed: false,
            detail: `${shownResult.correctCount} / ${shownResult.totalCount} right`,
            itemOutcomes: diagramItemOutcomes(card, shownResult),
        });
    }, [shownResult, card, props]);

    useEnterKey(isChecked, handleContinue);

    function handleLabelChange(regionKey: string, text: string): void {
        const updatedTexts = { ...labelTexts };
        updatedTexts[regionKey] = text;
        setLabelTexts(updatedTexts);
    }

    // Enter moves to the next label, and after the last one to the first detail.
    function handleRegionEnter(regionIndex: number): void {
        const nextRegionIndex = regionIndex + 1;
        if (nextRegionIndex < card.regions.length) {
            const nextInput = document.getElementById(diagramInputId(card.id, card.regions[nextRegionIndex].regionKey));
            if (nextInput !== null) {
                nextInput.focus();
            }
            return;
        }
        focusTypedSlot(card.id, 0, 0);
    }

    const drawing = (
        <DiagramBoard
            card={card}
            mode={shownResult === null ? "answer" : "result"}
            typedTexts={labelTexts}
            regionResults={shownResult === null ? [] : shownResult.regionResults}
            onTypedTextChange={handleLabelChange}
            onRegionEnter={handleRegionEnter}
        />
    );
    const detailSlots = (
        <TypedSlotGroups
            cardId={card.id}
            groups={buildDetailGroupViews(card, (regionKey) => {
                if (shownResult !== null) {
                    return officialLabelOf(card, regionKey);
                }
                return labelTexts[regionKey] === undefined ? "" : labelTexts[regionKey];
            })}
            typedTexts={detailTexts}
            slotCorrect={shownResult === null || shownResult.detailResult === null ? null : shownResult.detailResult.slotCorrect}
            onTextChange={(groupIndex, slotIndex, text) => {
                setDetailTexts(withSlotText(detailTexts, groupIndex, slotIndex, text));
            }}
            onSlotEnter={(groupIndex, slotIndex) => {
                if (!focusNextTypedSlot(card.id, slotCounts, groupIndex, slotIndex)) {
                    setIsChecked(true);
                }
            }}
            autoFocusFirst={false}
        />
    );

    if (shownResult !== null) {
        return (
            <div className="diagram-card diagram-details-card typed-card exercise-split">
                <div className="exercise-pane">
                    {drawing}
                    <h3 className="pane-label details-pane-label">Your details</h3>
                    {detailSlots}
                </div>
                <div className="result exercise-pane">
                    <div className="score">{shownResult.correctCount} / {shownResult.totalCount} right</div>
                    <GradeVerdict grade={shownResult.grade} details={props.verdictFor(shownResult.grade)} />
                    <h3>Labels: {shownResult.labelCorrectCount} / {card.regions.length}</h3>
                    <DiagramLabelResults regionResults={shownResult.regionResults} corrections={props.corrections} onCorrectionsChange={props.onCorrectionsChange} />
                    <h3>Details: {shownResult.detailResult === null ? 0 : shownResult.detailResult.correctCount} / {shownResult.detailResult === null ? 0 : shownResult.detailResult.totalCount}</h3>
                    <GroupAnswerList groups={detailAnswerGroups(card)} ordered={false} layout="stacked" />
                    {card.reference.length > 0 ? <p className="item-note">{card.reference}</p> : null}
                    {card.note.length > 0 ? <p className="item-note">{card.note}</p> : null}
                    <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
                </div>
            </div>
        );
    }

    return (
        <div className="diagram-card diagram-details-card typed-card">
            <div className="diagram-details-layout">
                <div className="diagram-details-drawing">
                    <h3 className="pane-label">Type each label</h3>
                    {drawing}
                </div>
                <div className="diagram-details-groups">
                    <h3 className="pane-label">Type each detail under its label</h3>
                    {detailSlots}
                    <button type="button" className="primary-button wide typed-check" onClick={() => {
                        setIsChecked(true);
                    }}>Check</button>
                    <p className="small-print">Enter moves to the next box. A detail's key word is enough.</p>
                </div>
            </div>
        </div>
    );
}
