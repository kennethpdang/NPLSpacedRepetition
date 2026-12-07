import type { GroupsCard, SortingGroupAnswer } from "../cards/cardTypes";
import type { Grade } from "../scheduling/gradeTypes";
import { itemKeyOf } from "./listMatcher";
import { gradeByMistakes } from "./mistakeGrading";
import { DISTRACTOR_INDEX, gradeOrder } from "./orderMatcher";

export interface GroupsGradeResult {
    slotCorrect: boolean[][];
    itemRecalled: boolean[][];
    correctCount: number;
    mistakeCount: number;
    totalCount: number;
    grade: Grade;
}

interface GroupCheck {
    slotCorrect: boolean[];
    itemRecalled: boolean[];
}

function createFlags(flagCount: number): boolean[] {
    const flags: boolean[] = [];
    for (let flagIndex = 0; flagIndex < flagCount; flagIndex++) {
        flags.push(false);
    }
    return flags;
}

// The first item of the group with this key that no earlier slot has claimed, or -1.
// Items with the same wording are interchangeable, so either one may be claimed.
function claimItem(expectedKeys: string[], claimed: boolean[], placedKey: string | null): number {
    if (placedKey === null) {
        return -1;
    }
    for (let itemIndex = 0; itemIndex < expectedKeys.length; itemIndex++) {
        if (!claimed[itemIndex] && expectedKeys[itemIndex] === placedKey) {
            claimed[itemIndex] = true;
            return itemIndex;
        }
    }
    return -1;
}

// Any order within the group: a slot is right when it holds an item of this group.
function checkUnorderedGroup(expectedKeys: string[], placedKeys: Array<string | null>): GroupCheck {
    const itemRecalled = createFlags(expectedKeys.length);
    const slotCorrect: boolean[] = [];
    for (let slotIndex = 0; slotIndex < placedKeys.length; slotIndex++) {
        slotCorrect.push(claimItem(expectedKeys, itemRecalled, placedKeys[slotIndex]) !== -1);
    }
    return { slotCorrect: slotCorrect, itemRecalled: itemRecalled };
}

// In order within the group: of the items that belong here, the largest set already in the right
// order relative to each other counts as right, as on an order card. Every other slot is a mistake.
function checkOrderedGroup(expectedKeys: string[], placedKeys: Array<string | null>): GroupCheck {
    const claimed = createFlags(expectedKeys.length);
    const placedItemIndexes: number[] = [];
    for (let slotIndex = 0; slotIndex < placedKeys.length; slotIndex++) {
        const itemIndex = claimItem(expectedKeys, claimed, placedKeys[slotIndex]);
        placedItemIndexes.push(itemIndex === -1 ? DISTRACTOR_INDEX : itemIndex);
    }
    const orderResult = gradeOrder(placedItemIndexes, expectedKeys.length);
    const itemRecalled = createFlags(expectedKeys.length);
    for (let slotIndex = 0; slotIndex < placedItemIndexes.length; slotIndex++) {
        if (orderResult.slotInOrder[slotIndex]) {
            itemRecalled[placedItemIndexes[slotIndex]] = true;
        }
    }
    return { slotCorrect: orderResult.slotInOrder, itemRecalled: itemRecalled };
}

// placedKeys holds, for each group, the item key in each of its slots (null for an empty slot).
// Every item that is not in its group (or, in an ordered group, not in order within it) is one
// mistake. An item from another list takes the place of one that belongs, so it is one mistake too.
export function gradeGroups(card: GroupsCard, placedKeys: Array<Array<string | null>>): GroupsGradeResult {
    return gradeSorting(card.groups, placedKeys);
}

// The same check for any items sorted into groups of slots, such as the details under a drawing's labels.
export function gradeSorting(groups: SortingGroupAnswer[], placedKeys: Array<Array<string | null>>): GroupsGradeResult {
    const slotCorrect: boolean[][] = [];
    const itemRecalled: boolean[][] = [];
    let correctCount = 0;
    let totalCount = 0;
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
        const groupItems = groups[groupIndex].items;
        const expectedKeys: string[] = [];
        for (let itemIndex = 0; itemIndex < groupItems.length; itemIndex++) {
            expectedKeys.push(itemKeyOf(groupItems[itemIndex]));
        }
        const groupSlots = groupIndex < placedKeys.length ? placedKeys[groupIndex] : [];
        const groupCheck = groups[groupIndex].ordered ? checkOrderedGroup(expectedKeys, groupSlots) : checkUnorderedGroup(expectedKeys, groupSlots);
        slotCorrect.push(groupCheck.slotCorrect);
        itemRecalled.push(groupCheck.itemRecalled);
        totalCount += groupItems.length;
        for (let itemIndex = 0; itemIndex < groupCheck.itemRecalled.length; itemIndex++) {
            if (groupCheck.itemRecalled[itemIndex]) {
                correctCount += 1;
            }
        }
    }
    const mistakeCount = totalCount - correctCount;
    return {
        slotCorrect: slotCorrect,
        itemRecalled: itemRecalled,
        correctCount: correctCount,
        mistakeCount: mistakeCount,
        totalCount: totalCount,
        grade: gradeByMistakes(mistakeCount, totalCount),
    };
}
