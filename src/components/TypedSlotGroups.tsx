import { AutoGrowTextArea } from "./AutoGrowTextArea";
import type { SortingGroupView } from "./SortingBoardView";

// The slots of a typed card, group by group: a text box in each, where the placed card had a slot to drop
// an item in. Used by the typed stages of order, groups and drawing cards.

export function createEmptyTextGrid(slotCounts: number[]): string[][] {
    const textGrid: string[][] = [];
    for (let groupIndex = 0; groupIndex < slotCounts.length; groupIndex++) {
        const groupTexts: string[] = [];
        for (let slotIndex = 0; slotIndex < slotCounts[groupIndex]; slotIndex++) {
            groupTexts.push("");
        }
        textGrid.push(groupTexts);
    }
    return textGrid;
}

// A copy of the grid with one slot's text changed.
export function withSlotText(textGrid: string[][], groupIndex: number, slotIndex: number, text: string): string[][] {
    const updatedGrid: string[][] = [];
    for (let rowIndex = 0; rowIndex < textGrid.length; rowIndex++) {
        updatedGrid.push(textGrid[rowIndex].slice());
    }
    updatedGrid[groupIndex][slotIndex] = text;
    return updatedGrid;
}

export function typedSlotInputId(cardId: string, groupIndex: number, slotIndex: number): string {
    return `typed-${cardId}-${groupIndex}-${slotIndex}`;
}

function focusElement(elementId: string): void {
    const element = document.getElementById(elementId);
    if (element !== null) {
        element.focus();
    }
}

export function focusTypedSlot(cardId: string, groupIndex: number, slotIndex: number): void {
    focusElement(typedSlotInputId(cardId, groupIndex, slotIndex));
}

// Moves to the slot after this one, on through the groups. False when this was the last slot.
export function focusNextTypedSlot(cardId: string, slotCounts: number[], groupIndex: number, slotIndex: number): boolean {
    let nextGroupIndex = groupIndex;
    let nextSlotIndex = slotIndex + 1;
    while (nextGroupIndex < slotCounts.length && nextSlotIndex >= slotCounts[nextGroupIndex]) {
        nextGroupIndex += 1;
        nextSlotIndex = 0;
    }
    if (nextGroupIndex >= slotCounts.length) {
        return false;
    }
    focusTypedSlot(cardId, nextGroupIndex, nextSlotIndex);
    return true;
}

interface TypedSlotGroupsProps {
    cardId: string;
    groups: SortingGroupView[];
    typedTexts: string[][];
    // After checking: whether each slot names the right item. Null while answering.
    slotCorrect: boolean[][] | null;
    onTextChange: (groupIndex: number, slotIndex: number, text: string) => void;
    onSlotEnter: (groupIndex: number, slotIndex: number) => void;
    autoFocusFirst: boolean;
}

function countSlots(typedTexts: string[][]): number {
    let slotCount = 0;
    for (let groupIndex = 0; groupIndex < typedTexts.length; groupIndex++) {
        slotCount += typedTexts[groupIndex].length;
    }
    return slotCount;
}

// Each group under its heading, with a text box in each slot. After checking, each slot shows what was
// typed in it, right or wrong.
export function TypedSlotGroups(props: TypedSlotGroupsProps) {
    const slotCount = countSlots(props.typedTexts);
    let slotPosition = 0;
    const groupColumns = [];
    for (let groupIndex = 0; groupIndex < props.groups.length; groupIndex++) {
        const group = props.groups[groupIndex];
        const groupTexts = props.typedTexts[groupIndex];
        const slotElements = [];
        for (let slotIndex = 0; slotIndex < groupTexts.length; slotIndex++) {
            slotPosition += 1;
            const slotNumber = slotIndex < group.slotNumbers.length ? group.slotNumbers[slotIndex] : null;
            const numberBadge = slotNumber !== null ? <span className="order-slot-number">{slotNumber}</span> : null;
            const typedText = groupTexts[slotIndex];
            if (props.slotCorrect === null) {
                slotElements.push(
                    <li key={slotIndex} className="typed-slot">
                        {numberBadge}
                        <AutoGrowTextArea
                            id={typedSlotInputId(props.cardId, groupIndex, slotIndex)}
                            className="typed-slot-input"
                            value={typedText}
                            onValueChange={(text) => {
                                props.onTextChange(groupIndex, slotIndex, text);
                            }}
                            onEnter={() => {
                                props.onSlotEnter(groupIndex, slotIndex);
                            }}
                            autoFocus={props.autoFocusFirst && slotPosition === 1}
                            autoComplete="off"
                            autoCapitalize="none"
                            autoCorrect="off"
                            spellCheck={false}
                            enterKeyHint={slotPosition < slotCount ? "next" : "done"}
                            aria-label={`${group.spokenName}, slot ${slotNumber === null ? slotIndex + 1 : slotNumber}`}
                        />
                    </li>,
                );
                continue;
            }
            const isCorrect = props.slotCorrect[groupIndex][slotIndex];
            const shownText = typedText.trim().length > 0 ? typedText : "(nothing)";
            slotElements.push(
                <li key={slotIndex}>
                    <div className={`order-slot group-slot typed-slot-result ${isCorrect ? "in-order" : "out-of-order"}`}>
                        {numberBadge}
                        <span className="order-slot-text">{shownText}</span>
                        <span className="order-slot-mark">{isCorrect ? "✓" : "✗"}</span>
                    </div>
                </li>,
            );
        }
        groupColumns.push(
            <section key={group.groupKey} className="group-column">
                {group.heading !== "" ? <h4 className="group-heading">{group.heading}</h4> : null}
                <ol className="group-slots">{slotElements}</ol>
            </section>,
        );
    }
    return <div className="groups-board typed-groups">{groupColumns}</div>;
}
