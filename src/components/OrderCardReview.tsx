import { useCallback, useState } from "react";
import type { OrderCard } from "../cards/cardTypes";
import { itemKeyOf } from "../matching/listMatcher";
import { DISTRACTOR_INDEX, gradeOrder, isItemInOrder, type OrderGradeResult } from "../matching/orderMatcher";
import { describeLevelChange, distractorCountFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { AnswerItemList } from "./AnswerItemList";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { shuffleCopy } from "./shuffle";
import { useEnterKey } from "./useEnterKey";

const MAXIMUM_SHUFFLE_ATTEMPTS = 10;

interface OrderChip {
    chipKey: string;
    text: string;
    itemIndex: number;
}

interface OrderCardReviewProps {
    card: OrderCard;
    exerciseLevel: number;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

function isAlreadyInOrder(chips: OrderChip[]): boolean {
    let previousItemIndex = -1;
    for (let chipIndex = 0; chipIndex < chips.length; chipIndex++) {
        const itemIndex = chips[chipIndex].itemIndex;
        if (itemIndex === DISTRACTOR_INDEX) {
            continue;
        }
        if (itemIndex < previousItemIndex) {
            return false;
        }
        previousItemIndex = itemIndex;
    }
    return true;
}

// The card's items, plus items from other lists once the card is strong enough, never shown in order.
function createChips(card: OrderCard, distractorCount: number): OrderChip[] {
    const chips: OrderChip[] = [];
    for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
        chips.push({
            chipKey: `item-${itemIndex}`,
            text: card.items[itemIndex].officialText,
            itemIndex: itemIndex,
        });
    }
    const candidates = shuffleCopy(card.distractorCandidates);
    for (let distractorIndex = 0; distractorIndex < distractorCount; distractorIndex++) {
        chips.push({
            chipKey: `extra-${distractorIndex}`,
            text: candidates[distractorIndex].officialText,
            itemIndex: DISTRACTOR_INDEX,
        });
    }
    let shuffledChips = shuffleCopy(chips);
    for (let attempt = 0; attempt < MAXIMUM_SHUFFLE_ATTEMPTS && card.items.length >= 2 && isAlreadyInOrder(shuffledChips); attempt++) {
        shuffledChips = shuffleCopy(chips);
    }
    return shuffledChips;
}

function createEmptySlots(slotCount: number): Array<string | null> {
    const slots: Array<string | null> = [];
    for (let slotIndex = 0; slotIndex < slotCount; slotIndex++) {
        slots.push(null);
    }
    return slots;
}

// Ordered reconstruction: tap the items into numbered slots, then Check.
export function OrderCardReview(props: OrderCardReviewProps) {
    const card = props.card;
    const distractorCount = distractorCountFor(props.exerciseLevel, card.distractorCandidates.length);
    const [chips] = useState<OrderChip[]>(() => {
        return createChips(card, distractorCount);
    });
    const [slotChipKeys, setSlotChipKeys] = useState<Array<string | null>>(() => {
        return createEmptySlots(card.items.length);
    });
    const [result, setResult] = useState<OrderGradeResult | null>(null);

    const chipsByKey: Record<string, OrderChip> = {};
    for (let chipIndex = 0; chipIndex < chips.length; chipIndex++) {
        chipsByKey[chips[chipIndex].chipKey] = chips[chipIndex];
    }
    let filledCount = 0;
    for (let slotIndex = 0; slotIndex < slotChipKeys.length; slotIndex++) {
        if (slotChipKeys[slotIndex] !== null) {
            filledCount += 1;
        }
    }
    const allSlotsFilled = filledCount === slotChipKeys.length;
    const levelAfter = result === null ? props.exerciseLevel : nextExerciseLevel(props.exerciseLevel, result.grade, maximumLevelOf(card));

    const checkOrder = useCallback(() => {
        const placedItemIndexes: number[] = [];
        for (let slotIndex = 0; slotIndex < slotChipKeys.length; slotIndex++) {
            const chipKey = slotChipKeys[slotIndex];
            placedItemIndexes.push(chipKey === null ? DISTRACTOR_INDEX : chipsByKey[chipKey].itemIndex);
        }
        setResult(gradeOrder(placedItemIndexes, card.items.length));
    }, [slotChipKeys, chipsByKey, card.items.length]);

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
            itemOutcomes.push({
                itemKey: itemKeyOf(card.items[itemIndex]),
                recalled: isItemInOrder(result, itemIndex),
            });
        }
        props.onContinue({
            cardId: card.id,
            grade: result.grade,
            hintUsed: false,
            detail: `${result.inOrderCount} / ${result.totalCount} in order`,
            itemOutcomes: itemOutcomes,
            exerciseLevelAfter: levelAfter,
        });
    }, [result, card, levelAfter, props]);

    const handleEnter = useCallback(() => {
        if (result !== null) {
            handleContinue();
        } else if (allSlotsFilled) {
            checkOrder();
        }
    }, [result, allSlotsFilled, handleContinue, checkOrder]);

    useEnterKey(true, handleEnter);

    function placeChip(chipKey: string): void {
        const updatedSlots = slotChipKeys.slice();
        for (let slotIndex = 0; slotIndex < updatedSlots.length; slotIndex++) {
            if (updatedSlots[slotIndex] === null) {
                updatedSlots[slotIndex] = chipKey;
                setSlotChipKeys(updatedSlots);
                return;
            }
        }
    }

    function takeBackFromSlot(slotIndex: number): void {
        const updatedSlots = slotChipKeys.slice();
        updatedSlots[slotIndex] = null;
        setSlotChipKeys(updatedSlots);
    }

    const placedChipKeys = new Set<string>();
    const slotElements = [];
    for (let slotIndex = 0; slotIndex < slotChipKeys.length; slotIndex++) {
        const chipKey = slotChipKeys[slotIndex];
        const chip = chipKey === null ? null : chipsByKey[chipKey];
        if (chipKey !== null) {
            placedChipKeys.add(chipKey);
        }
        let slotClass = chip === null ? "order-slot empty" : "order-slot";
        if (result !== null) {
            slotClass += result.slotInOrder[slotIndex] ? " in-order" : " out-of-order";
        }
        slotElements.push(
            <li key={slotIndex}>
                <button
                    type="button"
                    className={slotClass}
                    disabled={chip === null || result !== null}
                    onClick={() => {
                        takeBackFromSlot(slotIndex);
                    }}
                    aria-label={chip === null ? `Slot ${slotIndex + 1}, empty` : `Slot ${slotIndex + 1}, ${chip.text}. Tap to take it back.`}
                >
                    <span className="order-slot-number">{slotIndex + 1}</span>
                    <span className="order-slot-text">
                        {chip === null ? "Empty" : chip.text}
                        {result !== null && chip !== null && chip.itemIndex === DISTRACTOR_INDEX ? <span className="order-slot-flag">not in this list</span> : null}
                    </span>
                    {result !== null ? <span className="order-slot-mark">{result.slotInOrder[slotIndex] ? "✓" : "✗"}</span> : null}
                </button>
            </li>,
        );
    }

    const chipElements = [];
    for (let chipIndex = 0; chipIndex < chips.length; chipIndex++) {
        const chip = chips[chipIndex];
        if (placedChipKeys.has(chip.chipKey)) {
            continue;
        }
        chipElements.push(
            <button
                key={chip.chipKey}
                type="button"
                className="order-chip"
                disabled={allSlotsFilled}
                onClick={() => {
                    placeChip(chip.chipKey);
                }}
            >
                {chip.text}
            </button>,
        );
    }

    if (result === null) {
        return (
            <div className="order-card">
                {distractorCount > 0 ? (
                    <p className="notice">{distractorCount === 1 ? "One item is from another list. Leave it out." : `${distractorCount} items are from other lists. Leave them out.`}</p>
                ) : null}
                <div className="exercise-split">
                    <div className="exercise-pane">
                        <h3 className="pane-label">Your order</h3>
                        <ul className="order-slots">{slotElements}</ul>
                    </div>
                    <div className="exercise-pane">
                        <h3 className="pane-label">Tap the items in order</h3>
                        <div className="order-chips">
                            {chipElements.length > 0 ? chipElements : <span className="small-print">All placed. Check your order, or tap a slot to take an item back.</span>}
                        </div>
                        <div className="button-row">
                            <button type="button" className="secondary-button" disabled={filledCount === 0} onClick={() => {
                                setSlotChipKeys(createEmptySlots(card.items.length));
                            }}>Reset</button>
                            <button type="button" className="primary-button" disabled={!allSlotsFilled} onClick={checkOrder}>Check</button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="order-card exercise-split">
            <div className="exercise-pane">
                <h3 className="pane-label">Your order</h3>
                <ul className="order-slots">{slotElements}</ul>
            </div>
            <div className="result exercise-pane">
                <div className="score">{result.inOrderCount} / {result.totalCount} in order</div>
                <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} levelNote={describeLevelChange(card, props.exerciseLevel, levelAfter)} />
                <h3>Correct order</h3>
                <AnswerItemList items={card.items} ordered={true} />
                {card.reference.length > 0 ? <p className="item-note">{card.reference}</p> : null}
                {card.note.length > 0 ? <p className="item-note">{card.note}</p> : null}
                <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
            </div>
        </div>
    );
}
