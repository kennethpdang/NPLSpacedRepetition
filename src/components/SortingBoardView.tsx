import type { ReactNode } from "react";
import { isSameSlot, type SlotPosition, type SortingBoard } from "./useSortingBoard";

// How one group of slots is shown: its heading, the name read out for its slots, and a number for
// each slot when the order counts (null for none).
export interface SortingGroupView {
    groupKey: string;
    heading: ReactNode;
    spokenName: string;
    slotNumbers: Array<number | null>;
}

interface SortingGroupsProps {
    board: SortingBoard;
    groups: SortingGroupView[];
    // After checking: whether each slot holds the right item. Null while answering.
    slotCorrect: boolean[][] | null;
    // True for an item that is from another list, flagged after checking.
    isForeignItem: (itemKey: string) => boolean;
}

// The groups and their slots. Each slot is a drop target, a tap target, and once filled, a drag handle.
export function SortingGroups(props: SortingGroupsProps) {
    const board = props.board;
    const draggedChipKey = board.dragPointer === null ? null : board.dragPointer.chipKey;
    const groupColumns = [];
    for (let groupIndex = 0; groupIndex < props.groups.length; groupIndex++) {
        const group = props.groups[groupIndex];
        const slotElements = [];
        for (let slotIndex = 0; slotIndex < board.slots[groupIndex].length; slotIndex++) {
            const position: SlotPosition = { groupIndex: groupIndex, slotIndex: slotIndex };
            const chipKey = board.slots[groupIndex][slotIndex];
            const chip = chipKey === null ? null : board.chipsByKey[chipKey];
            const slotNumber = slotIndex < group.slotNumbers.length ? group.slotNumbers[slotIndex] : null;
            let slotClass = chip === null ? "order-slot group-slot empty" : "order-slot group-slot";
            let isCorrect = false;
            if (props.slotCorrect !== null) {
                isCorrect = props.slotCorrect[groupIndex][slotIndex];
                slotClass += isCorrect ? " in-order" : " out-of-order";
            } else {
                if (isSameSlot(board.hoveredSlot, position)) {
                    slotClass += " drop-target";
                }
                if (board.selectedChipKey !== null) {
                    slotClass += " awaiting-choice";
                }
                if (chipKey !== null && chipKey === draggedChipKey) {
                    slotClass += " is-dragging";
                }
            }
            let slotText = chip === null ? "Empty" : chip.text;
            if (chip === null && board.selectedChipKey !== null) {
                slotText = "Place here";
            }
            const dragHandlers = chipKey === null ? {} : board.pointerHandlers(chipKey, position);
            slotElements.push(
                <li key={slotIndex}>
                    <button
                        type="button"
                        className={slotClass}
                        data-group-index={groupIndex}
                        data-slot-index={slotIndex}
                        disabled={props.slotCorrect !== null || (chip === null && board.selectedChipKey === null)}
                        onClick={() => {
                            board.pressSlot(position);
                        }}
                        {...dragHandlers}
                        aria-label={`${group.spokenName}, slot ${slotNumber === null ? slotIndex + 1 : slotNumber}: ${chip === null ? "empty" : chip.text}`}
                    >
                        {slotNumber !== null ? <span className="order-slot-number">{slotNumber}</span> : null}
                        <span className="order-slot-text">
                            {slotText}
                            {props.slotCorrect !== null && chip !== null && !isCorrect && props.isForeignItem(chip.itemKey) ? (
                                <span className="order-slot-flag">not in this exercise</span>
                            ) : null}
                        </span>
                        {props.slotCorrect !== null ? <span className="order-slot-mark">{isCorrect ? "✓" : "✗"}</span> : null}
                    </button>
                </li>,
            );
        }
        groupColumns.push(
            <section key={group.groupKey} className="group-column">
                <h4 className="group-heading">{group.heading}</h4>
                <ol className="group-slots">{slotElements}</ol>
            </section>,
        );
    }
    return <div className="groups-board">{groupColumns}</div>;
}

interface ChipTrayProps {
    board: SortingBoard;
    onCheck: () => void;
    canCheck: boolean;
}

// The items still to place, with Reset and Check. On a phone it stays at the bottom of the screen.
export function ChipTray(props: ChipTrayProps) {
    const board = props.board;
    const draggedChipKey = board.dragPointer === null ? null : board.dragPointer.chipKey;
    const chipElements = [];
    for (let chipIndex = 0; chipIndex < board.chips.length; chipIndex++) {
        const chip = board.chips[chipIndex];
        if (board.placedChipKeys.has(chip.chipKey)) {
            continue;
        }
        let chipClass = "order-chip group-chip";
        if (chip.chipKey === board.selectedChipKey) {
            chipClass += " selected";
        }
        if (chip.chipKey === draggedChipKey) {
            chipClass += " is-dragging";
        }
        chipElements.push(
            <button
                key={chip.chipKey}
                type="button"
                className={chipClass}
                aria-pressed={chip.chipKey === board.selectedChipKey}
                onClick={() => {
                    board.selectChip(chip.chipKey);
                }}
                {...board.pointerHandlers(chip.chipKey, null)}
            >
                {chip.text}
            </button>,
        );
    }

    const emptySlotCount = board.slotCount - board.filledCount;
    let trayLabel = "Drag each item to its slot, or tap it and then the slot";
    if (board.selectedChipKey !== null) {
        trayLabel = `Now tap a slot for "${board.chipsByKey[board.selectedChipKey].text}"`;
    } else if (board.allSlotsFilled) {
        trayLabel = "Every slot is filled";
    }

    return (
        <div className="groups-tray" data-chip-tray="true" ref={board.trayRef}>
            <div className="tray-header">
                <p className="pane-label tray-label" aria-live="polite">{trayLabel}</p>
                {emptySlotCount > 0 ? <span className="tray-count">{emptySlotCount} to place</span> : null}
            </div>
            <div className="order-chips">
                {chipElements.length > 0 ? chipElements : <span className="small-print">Check your answer, or tap a slot to take an item back.</span>}
            </div>
            <div className="button-row">
                <button type="button" className="secondary-button" disabled={board.filledCount === 0} onClick={board.resetSlots}>Reset</button>
                <button type="button" className="primary-button" disabled={!props.canCheck} onClick={props.onCheck}>Check</button>
            </div>
        </div>
    );
}

// The item under the finger or the mouse while it is dragged.
export function DragGhost(props: { board: SortingBoard }) {
    const dragPointer = props.board.dragPointer;
    if (dragPointer === null) {
        return null;
    }
    return (
        <div className="order-chip group-chip drag-ghost" style={{ left: dragPointer.pointerX, top: dragPointer.pointerY }} aria-hidden="true">
            {props.board.chipsByKey[dragPointer.chipKey].text}
        </div>
    );
}

// A note above the groups when items from other lists are mixed in.
export function DistractorNotice(props: { distractorCount: number }) {
    if (props.distractorCount <= 0) {
        return null;
    }
    return (
        <p className="notice">{props.distractorCount === 1 ? "One item is from another list. Leave it out." : `${props.distractorCount} items are from other lists. Leave them out.`}</p>
    );
}
