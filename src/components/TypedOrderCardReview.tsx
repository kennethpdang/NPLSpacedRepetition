import { useCallback, useState } from "react";
import type { OrderCard, SortingGroupAnswer } from "../cards/cardTypes";
import { gradeSorting, type GroupsGradeResult } from "../matching/groupsMatcher";
import { itemKeyOf } from "../matching/listMatcher";
import { recognizeTypedSlots } from "../matching/typedItemMatcher";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { AnswerItemList } from "./AnswerItemList";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import type { SortingGroupView } from "./SortingBoardView";
import { createEmptyTextGrid, focusNextTypedSlot, TypedSlotGroups, withSlotText } from "./TypedSlotGroups";
import { useEnterKey } from "./useEnterKey";

interface TypedOrderCardReviewProps {
    card: OrderCard;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// The card's items as one group in order, so typed items are graded like tapped ones: an item out of
// place is one mistake, not one for every item after it.
function asOrderedGroup(card: OrderCard): SortingGroupAnswer[] {
    return [{ items: card.items, ordered: true }];
}

function buildOrderView(card: OrderCard): SortingGroupView[] {
    const slotNumbers: Array<number | null> = [];
    for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
        slotNumbers.push(itemIndex + 1);
    }
    return [{ groupKey: "order", heading: "", spokenName: "Your order", slotNumbers: slotNumbers }];
}

// The typed stage of an order card: type each item into its numbered slot, then Check.
export function TypedOrderCardReview(props: TypedOrderCardReviewProps) {
    const card = props.card;
    const slotCounts = [card.items.length];
    const [typedTexts, setTypedTexts] = useState<string[][]>(() => {
        return createEmptyTextGrid(slotCounts);
    });
    const [result, setResult] = useState<GroupsGradeResult | null>(null);

    const checkOrder = useCallback(() => {
        const orderedGroup = asOrderedGroup(card);
        setResult(gradeSorting(orderedGroup, recognizeTypedSlots(orderedGroup, typedTexts, "keyword")));
    }, [card, typedTexts]);

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
            itemOutcomes.push({
                itemKey: itemKeyOf(card.items[itemIndex]),
                recalled: result.itemRecalled[0][itemIndex],
            });
        }
        props.onContinue({
            cardId: card.id,
            grade: result.grade,
            hintUsed: false,
            detail: `${result.correctCount} / ${result.totalCount} in order`,
            itemOutcomes: itemOutcomes,
        });
    }, [result, card, props]);

    useEnterKey(result !== null, handleContinue);

    const slots = (
        <TypedSlotGroups
            cardId={card.id}
            groups={buildOrderView(card)}
            typedTexts={typedTexts}
            slotCorrect={result === null ? null : result.slotCorrect}
            onTextChange={(groupIndex, slotIndex, text) => {
                setTypedTexts(withSlotText(typedTexts, groupIndex, slotIndex, text));
            }}
            onSlotEnter={(groupIndex, slotIndex) => {
                if (!focusNextTypedSlot(card.id, slotCounts, groupIndex, slotIndex)) {
                    checkOrder();
                }
            }}
            autoFocusFirst={true}
        />
    );

    if (result === null) {
        return (
            <div className="order-card typed-card">
                <h3 className="pane-label">Type each item in its place</h3>
                {slots}
                <button type="button" className="primary-button wide" onClick={checkOrder}>Check</button>
                <p className="small-print">Enter moves to the next slot. An item's key word is enough.</p>
            </div>
        );
    }

    return (
        <div className="order-card typed-card exercise-split">
            <div className="exercise-pane">
                <h3 className="pane-label">Your order</h3>
                {slots}
            </div>
            <div className="result exercise-pane">
                <div className="score">{result.correctCount} / {result.totalCount} in order</div>
                <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} />
                <h3>Correct order</h3>
                <AnswerItemList items={card.items} ordered={true} />
                {card.reference.length > 0 ? <p className="item-note">{card.reference}</p> : null}
                {card.note.length > 0 ? <p className="item-note">{card.note}</p> : null}
                <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
            </div>
        </div>
    );
}
