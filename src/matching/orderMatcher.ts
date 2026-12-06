import type { Grade } from "../scheduling/gradeTypes";
import { gradeByMistakes } from "./mistakeGrading";

// The item index recorded for a slot that holds an item from another list.
export const DISTRACTOR_INDEX = -1;

export interface OrderGradeResult {
    placedItemIndexes: number[];
    slotInOrder: boolean[];
    inOrderCount: number;
    mistakeCount: number;
    totalCount: number;
    grade: Grade;
}

// The largest set of placed items that are already in the right order relative to each other.
// Every other item has to move, so moving one item to the wrong place costs one mistake,
// not one mistake for every item it pushed along.
function findSlotsInOrder(placedItemIndexes: number[]): boolean[] {
    const slotCount = placedItemIndexes.length;
    const runLengths: number[] = [];
    const previousSlots: number[] = [];
    let bestEndSlot = -1;
    for (let slotIndex = 0; slotIndex < slotCount; slotIndex++) {
        runLengths.push(0);
        previousSlots.push(-1);
        const itemIndex = placedItemIndexes[slotIndex];
        if (itemIndex === DISTRACTOR_INDEX) {
            continue;
        }
        runLengths[slotIndex] = 1;
        for (let earlierSlot = 0; earlierSlot < slotIndex; earlierSlot++) {
            const earlierItemIndex = placedItemIndexes[earlierSlot];
            const extendsRun = earlierItemIndex !== DISTRACTOR_INDEX && earlierItemIndex < itemIndex;
            if (extendsRun && runLengths[earlierSlot] + 1 > runLengths[slotIndex]) {
                runLengths[slotIndex] = runLengths[earlierSlot] + 1;
                previousSlots[slotIndex] = earlierSlot;
            }
        }
        if (bestEndSlot === -1 || runLengths[slotIndex] > runLengths[bestEndSlot]) {
            bestEndSlot = slotIndex;
        }
    }

    const slotInOrder: boolean[] = [];
    for (let slotIndex = 0; slotIndex < slotCount; slotIndex++) {
        slotInOrder.push(false);
    }
    let currentSlot = bestEndSlot;
    while (currentSlot !== -1) {
        slotInOrder[currentSlot] = true;
        currentSlot = previousSlots[currentSlot];
    }
    return slotInOrder;
}

// placedItemIndexes holds, for each numbered slot, the index of the item placed there
// (DISTRACTOR_INDEX for an item that does not belong to the list).
export function gradeOrder(placedItemIndexes: number[], totalCount: number): OrderGradeResult {
    const slotInOrder = findSlotsInOrder(placedItemIndexes);
    let inOrderCount = 0;
    for (let slotIndex = 0; slotIndex < slotInOrder.length; slotIndex++) {
        if (slotInOrder[slotIndex]) {
            inOrderCount += 1;
        }
    }
    const mistakeCount = totalCount - inOrderCount;
    return {
        placedItemIndexes: placedItemIndexes,
        slotInOrder: slotInOrder,
        inOrderCount: inOrderCount,
        mistakeCount: mistakeCount,
        totalCount: totalCount,
        grade: gradeByMistakes(mistakeCount, totalCount),
    };
}

// True when the item was placed and sits among the items in the right order.
export function isItemInOrder(result: OrderGradeResult, itemIndex: number): boolean {
    for (let slotIndex = 0; slotIndex < result.placedItemIndexes.length; slotIndex++) {
        if (result.placedItemIndexes[slotIndex] === itemIndex) {
            return result.slotInOrder[slotIndex];
        }
    }
    return false;
}
