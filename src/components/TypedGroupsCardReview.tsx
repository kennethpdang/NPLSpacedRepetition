import { useCallback, useState } from "react";
import type { GroupsCard } from "../cards/cardTypes";
import { gradeGroups, type GroupsGradeResult } from "../matching/groupsMatcher";
import { itemKeyOf } from "../matching/listMatcher";
import { recognizeTypedSlots } from "../matching/typedItemMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { GroupAnswerList } from "./GroupAnswerList";
import { buildGroupViews } from "./GroupsCardReview";
import { createEmptyTextGrid, focusNextTypedSlot, TypedSlotGroups, withSlotText } from "./TypedSlotGroups";
import { useEnterKey } from "./useEnterKey";
import { slotCountsOf } from "./useSortingBoard";

interface TypedGroupsCardReviewProps {
    card: GroupsCard;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// The typed stage of a groups card: type each item into a slot of its group, in order where the order
// counts, then Check. It is graded like the groups card before it.
export function TypedGroupsCardReview(props: TypedGroupsCardReviewProps) {
    const card = props.card;
    const slotCounts = slotCountsOf(card.groups);
    const [typedTexts, setTypedTexts] = useState<string[][]>(() => {
        return createEmptyTextGrid(slotCounts);
    });
    const [result, setResult] = useState<GroupsGradeResult | null>(null);

    const checkGroups = useCallback(() => {
        setResult(gradeGroups(card, recognizeTypedSlots(card.groups, typedTexts, "keyword")));
    }, [card, typedTexts]);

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
        });
    }, [result, card, props]);

    useEnterKey(result !== null, handleContinue);

    const slots = (
        <TypedSlotGroups
            cardId={card.id}
            groups={buildGroupViews(card)}
            typedTexts={typedTexts}
            slotCorrect={result === null ? null : result.slotCorrect}
            onTextChange={(groupIndex, slotIndex, text) => {
                setTypedTexts(withSlotText(typedTexts, groupIndex, slotIndex, text));
            }}
            onSlotEnter={(groupIndex, slotIndex) => {
                if (!focusNextTypedSlot(card.id, slotCounts, groupIndex, slotIndex)) {
                    checkGroups();
                }
            }}
            autoFocusFirst={true}
        />
    );

    if (result === null) {
        return (
            <div className="groups-card typed-card">
                <h3 className="pane-label">Type each item in its group</h3>
                {slots}
                <button type="button" className="primary-button wide" onClick={checkGroups}>Check</button>
                <p className="small-print">Enter moves to the next slot. An item's key word is enough.</p>
            </div>
        );
    }

    return (
        <div className="groups-card typed-card exercise-split">
            <div className="exercise-pane">
                <h3 className="pane-label">Your groups</h3>
                {slots}
            </div>
            <div className="result exercise-pane">
                <div className="score">{result.correctCount} / {result.totalCount} in place</div>
                <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} />
                <h3>{card.ordered ? "Correct groups and order" : "Correct groups"}</h3>
                <GroupAnswerList groups={card.groups} ordered={card.ordered} layout="stacked" />
                {card.reference.length > 0 ? <p className="item-note">{card.reference}</p> : null}
                {card.note.length > 0 ? <p className="item-note">{card.note}</p> : null}
                <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
            </div>
        </div>
    );
}
