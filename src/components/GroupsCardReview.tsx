import { useCallback, useState } from "react";
import type { GroupsCard } from "../cards/cardTypes";
import { gradeGroups, type GroupsGradeResult } from "../matching/groupsMatcher";
import { itemKeyOf } from "../matching/listMatcher";
import { describeLevelChange, distractorCountFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { GroupAnswerList } from "./GroupAnswerList";
import { ChipTray, DistractorNotice, DragGhost, SortingGroups, type SortingGroupView } from "./SortingBoardView";
import { useEnterKey } from "./useEnterKey";
import { createSortingChips, isItemOfGroups, placedItemKeysOf, slotCountsOf, useSortingBoard, type SortingChip } from "./useSortingBoard";

interface GroupsCardReviewProps {
    card: GroupsCard;
    exerciseLevel: number;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// Each group under its heading. A card in order numbers its slots on through the groups; a group in
// order on its own numbers its slots from 1.
export function buildGroupViews(card: GroupsCard): SortingGroupView[] {
    const groupViews: SortingGroupView[] = [];
    let cardSlotNumber = 0;
    for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
        const group = card.groups[groupIndex];
        const slotNumbers: Array<number | null> = [];
        for (let itemIndex = 0; itemIndex < group.items.length; itemIndex++) {
            cardSlotNumber += 1;
            if (card.ordered) {
                slotNumbers.push(cardSlotNumber);
            } else if (group.ordered) {
                slotNumbers.push(itemIndex + 1);
            } else {
                slotNumbers.push(null);
            }
        }
        groupViews.push({
            groupKey: `group-${groupIndex}`,
            heading: group.heading.officialText,
            spokenName: group.heading.officialText,
            slotNumbers: slotNumbers,
        });
    }
    return groupViews;
}

// Sorting into groups: drag each item into a slot of its group, or tap an item and then a slot.
export function GroupsCardReview(props: GroupsCardReviewProps) {
    const card = props.card;
    const distractorCount = distractorCountFor(props.exerciseLevel, card.distractorCandidates.length);
    const [chips] = useState<SortingChip[]>(() => {
        return createSortingChips(card.groups, card.distractorCandidates, distractorCount);
    });
    const [result, setResult] = useState<GroupsGradeResult | null>(null);
    const board = useSortingBoard(slotCountsOf(card.groups), chips, result !== null);
    const levelAfter = result === null ? props.exerciseLevel : nextExerciseLevel(props.exerciseLevel, result.grade, maximumLevelOf(card));

    const checkGroups = useCallback(() => {
        board.clearSelection();
        setResult(gradeGroups(card, placedItemKeysOf(board)));
    }, [board, card]);

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
            const groupItems = card.groups[groupIndex].items;
            for (let itemIndex = 0; itemIndex < groupItems.length; itemIndex++) {
                itemOutcomes.push({
                    itemKey: itemKeyOf(groupItems[itemIndex]),
                    recalled: result.itemRecalled[groupIndex][itemIndex],
                });
            }
        }
        props.onContinue({
            cardId: card.id,
            grade: result.grade,
            hintUsed: false,
            detail: `${result.correctCount} / ${result.totalCount} in place`,
            itemOutcomes: itemOutcomes,
            exerciseLevelAfter: levelAfter,
        });
    }, [result, card, levelAfter, props]);

    const handleEnter = useCallback(() => {
        if (result !== null) {
            handleContinue();
        } else if (board.allSlotsFilled) {
            checkGroups();
        }
    }, [result, board.allSlotsFilled, handleContinue, checkGroups]);

    useEnterKey(true, handleEnter);

    const groupsBoard = (
        <SortingGroups
            board={board}
            groups={buildGroupViews(card)}
            slotCorrect={result === null ? null : result.slotCorrect}
            isForeignItem={(itemKey) => {
                return !isItemOfGroups(card.groups, itemKey);
            }}
        />
    );

    if (result !== null) {
        return (
            <div className="groups-card exercise-split">
                <div className="exercise-pane">
                    <h3 className="pane-label">Your groups</h3>
                    {groupsBoard}
                </div>
                <div className="result exercise-pane">
                    <div className="score">{result.correctCount} / {result.totalCount} in place</div>
                    <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} levelNote={describeLevelChange(card, props.exerciseLevel, levelAfter)} />
                    <h3>{card.ordered ? "Correct groups and order" : "Correct groups"}</h3>
                    <GroupAnswerList groups={card.groups} ordered={card.ordered} layout="stacked" />
                    {card.reference.length > 0 ? <p className="item-note">{card.reference}</p> : null}
                    {card.note.length > 0 ? <p className="item-note">{card.note}</p> : null}
                    <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
                </div>
            </div>
        );
    }

    return (
        <div className="groups-card">
            <DistractorNotice distractorCount={distractorCount} />
            {groupsBoard}
            <ChipTray board={board} onCheck={checkGroups} canCheck={board.allSlotsFilled} />
            <DragGhost board={board} />
        </div>
    );
}
