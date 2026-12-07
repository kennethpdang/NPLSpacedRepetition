import { useCallback, useRef, useState } from "react";
import type { DiagramCard } from "../cards/cardTypes";
import { gradeDiagram } from "../matching/diagramMatcher";
import { itemKeyOf, type CardCorrections } from "../matching/listMatcher";
import { describeLevelChange, distractorCountFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { DiagramBoard, diagramInputId } from "./DiagramBoard";
import { detailAnswerGroups, detailHeadingText } from "./diagramDetailHeadings";
import { DiagramLabelResults } from "./DiagramLabelResults";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { GroupAnswerList } from "./GroupAnswerList";
import { ChipTray, DistractorNotice, DragGhost, SortingGroups, type SortingGroupView } from "./SortingBoardView";
import { useEnterKey } from "./useEnterKey";
import { createSortingChips, isItemOfGroups, placedItemKeysOf, slotCountsOf, useSortingBoard, type SortingChip } from "./useSortingBoard";

interface DiagramDetailsCardReviewProps {
    card: DiagramCard;
    exerciseLevel: number;
    corrections: CardCorrections;
    onCorrectionsChange: (corrections: CardCorrections) => void;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// The heading above each label's details: its place, then the label typed so far, or after checking the
// official label. Details in order are numbered from 1.
function buildDetailGroupViews(card: DiagramCard, labelFor: (regionKey: string) => string): SortingGroupView[] {
    const groupViews: SortingGroupView[] = [];
    for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
        const detailGroup = card.details[groupIndex];
        const slotNumbers: Array<number | null> = [];
        for (let itemIndex = 0; itemIndex < detailGroup.items.length; itemIndex++) {
            slotNumbers.push(detailGroup.ordered ? itemIndex + 1 : null);
        }
        const headingText = detailHeadingText(card, detailGroup.regionKey, labelFor(detailGroup.regionKey));
        groupViews.push({
            groupKey: detailGroup.regionKey,
            heading: headingText,
            spokenName: headingText,
            slotNumbers: slotNumbers,
        });
    }
    return groupViews;
}

function officialLabelOf(card: DiagramCard, regionKey: string): string {
    for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
        if (card.regions[regionIndex].regionKey === regionKey) {
            return card.regions[regionIndex].item.officialText;
        }
    }
    return "";
}

// A drawing's grown card: type each label in its place, as before, then drag each detail under its label
// (or tap the detail and then the slot). Check grades both, and every label and detail counts the same.
export function DiagramDetailsCardReview(props: DiagramDetailsCardReviewProps) {
    const card = props.card;
    const distractorCount = distractorCountFor(props.exerciseLevel, card.distractorCandidates.length);
    const [typedTexts, setTypedTexts] = useState<Record<string, string>>({});
    const [chips] = useState<SortingChip[]>(() => {
        return createSortingChips(card.details, card.distractorCandidates, distractorCount);
    });
    const [isChecked, setIsChecked] = useState(false);
    const board = useSortingBoard(slotCountsOf(card.details), chips, isChecked);
    const detailsRef = useRef<HTMLDivElement | null>(null);
    // Graded again on each change, so a label's wording accepted after checking counts at once.
    const shownResult = isChecked ? gradeDiagram(card, typedTexts, props.corrections, placedItemKeysOf(board)) : null;
    const levelAfter = shownResult === null ? props.exerciseLevel : nextExerciseLevel(props.exerciseLevel, shownResult.grade, maximumLevelOf(card));

    const checkAnswer = useCallback(() => {
        board.clearSelection();
        setIsChecked(true);
    }, [board]);

    const handleContinue = useCallback(() => {
        if (shownResult === null || shownResult.detailResult === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let resultIndex = 0; resultIndex < shownResult.regionResults.length; resultIndex++) {
            itemOutcomes.push({
                itemKey: shownResult.regionResults[resultIndex].itemKey,
                recalled: shownResult.regionResults[resultIndex].correct,
            });
        }
        for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
            const detailItems = card.details[groupIndex].items;
            for (let itemIndex = 0; itemIndex < detailItems.length; itemIndex++) {
                itemOutcomes.push({
                    itemKey: itemKeyOf(detailItems[itemIndex]),
                    recalled: shownResult.detailResult.itemRecalled[groupIndex][itemIndex],
                });
            }
        }
        props.onContinue({
            cardId: card.id,
            grade: shownResult.grade,
            hintUsed: false,
            detail: `${shownResult.correctCount} / ${shownResult.totalCount} right`,
            itemOutcomes: itemOutcomes,
            exerciseLevelAfter: levelAfter,
        });
    }, [shownResult, card, levelAfter, props]);

    const handleEnter = useCallback(() => {
        if (isChecked) {
            handleContinue();
        } else if (board.allSlotsFilled) {
            checkAnswer();
        }
    }, [isChecked, board.allSlotsFilled, handleContinue, checkAnswer]);

    useEnterKey(true, handleEnter);

    function handleTypedTextChange(regionKey: string, text: string): void {
        const updatedTexts = { ...typedTexts };
        updatedTexts[regionKey] = text;
        setTypedTexts(updatedTexts);
    }

    // Enter moves to the next label. After the last one it checks when every detail is placed, and
    // otherwise closes the keyboard and brings the details into view.
    function handleRegionEnter(regionIndex: number): void {
        const nextRegionIndex = regionIndex + 1;
        if (nextRegionIndex < card.regions.length) {
            const nextInput = document.getElementById(diagramInputId(card.id, card.regions[nextRegionIndex].regionKey));
            if (nextInput !== null) {
                nextInput.focus();
            }
            return;
        }
        if (board.allSlotsFilled) {
            checkAnswer();
            return;
        }
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }
        if (detailsRef.current !== null) {
            detailsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }

    const drawing = (
        <DiagramBoard
            card={card}
            mode={shownResult === null ? "answer" : "result"}
            typedTexts={typedTexts}
            regionResults={shownResult === null ? [] : shownResult.regionResults}
            onTypedTextChange={handleTypedTextChange}
            onRegionEnter={handleRegionEnter}
        />
    );
    const detailGroups = (
        <SortingGroups
            board={board}
            groups={buildDetailGroupViews(card, (regionKey) => {
                if (shownResult !== null) {
                    return officialLabelOf(card, regionKey);
                }
                return typedTexts[regionKey] === undefined ? "" : typedTexts[regionKey];
            })}
            slotCorrect={shownResult === null || shownResult.detailResult === null ? null : shownResult.detailResult.slotCorrect}
            isForeignItem={(itemKey) => {
                return !isItemOfGroups(card.details, itemKey);
            }}
        />
    );

    if (shownResult !== null) {
        return (
            <div className="diagram-card diagram-details-card exercise-split">
                <div className="exercise-pane">
                    {drawing}
                    <h3 className="pane-label details-pane-label">Your details</h3>
                    {detailGroups}
                </div>
                <div className="result exercise-pane">
                    <div className="score">{shownResult.correctCount} / {shownResult.totalCount} right</div>
                    <GradeVerdict grade={shownResult.grade} details={props.verdictFor(shownResult.grade)} levelNote={describeLevelChange(card, props.exerciseLevel, levelAfter)} />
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
        <div className="diagram-card diagram-details-card">
            <DistractorNotice distractorCount={distractorCount} />
            <div className="diagram-details-layout">
                <div className="diagram-details-drawing">
                    <h3 className="pane-label">Type each label</h3>
                    {drawing}
                </div>
                <div className="diagram-details-groups" ref={detailsRef}>
                    <h3 className="pane-label">Put each detail under its label</h3>
                    {detailGroups}
                    <ChipTray board={board} onCheck={checkAnswer} canCheck={board.allSlotsFilled} />
                </div>
            </div>
            <DragGhost board={board} />
        </div>
    );
}
