import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { GroupsCard } from "../cards/cardTypes";
import { gradeGroups, type GroupsGradeResult } from "../matching/groupsMatcher";
import { itemKeyOf } from "../matching/listMatcher";
import { describeLevelChange, distractorCountFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { GroupAnswerList } from "./GroupAnswerList";
import { shuffleCopy } from "./shuffle";
import { useEnterKey } from "./useEnterKey";

// How far a press must move before it becomes a drag rather than a tap.
const DRAG_START_DISTANCE = 6;
// Holding a drag within this distance of the top or the bottom of the groups scrolls the page,
// by up to this many pixels a frame, faster closer to the edge.
const EDGE_SCROLL_ZONE = 56;
const EDGE_SCROLL_MAXIMUM_STEP = 12;

interface GroupChip {
    chipKey: string;
    text: string;
    itemKey: string;
}

interface SlotPosition {
    groupIndex: number;
    slotIndex: number;
}

// Where a dragged item would land if let go: a slot, back in the tray, or nowhere.
type DropTarget = SlotPosition | "tray" | null;

interface DragState {
    chipKey: string;
    pointerId: number;
    startX: number;
    startY: number;
    pointerX: number;
    pointerY: number;
    isDragging: boolean;
    source: SlotPosition | null;
    // True for an item in the tray on a phone, where a sideways swipe scrolls the row of items instead.
    swipeScrollsRow: boolean;
    // What the board highlights, so the item lands where it shows.
    dropTarget: DropTarget;
    // A drag that starts in the tray below the groups scrolls down only once it has been up among them.
    hasBeenAboveBottomZone: boolean;
}

// For each group, the chip in each of its slots, or null for an empty slot.
type SlotGrid = Array<Array<string | null>>;

interface GroupsCardReviewProps {
    card: GroupsCard;
    exerciseLevel: number;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// Every item of every group, plus items from other lists once the card is strong enough, shuffled.
function createChips(card: GroupsCard, distractorCount: number): GroupChip[] {
    const chips: GroupChip[] = [];
    for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
        const groupItems = card.groups[groupIndex].items;
        for (let itemIndex = 0; itemIndex < groupItems.length; itemIndex++) {
            chips.push({
                chipKey: `item-${groupIndex}-${itemIndex}`,
                text: groupItems[itemIndex].officialText,
                itemKey: itemKeyOf(groupItems[itemIndex]),
            });
        }
    }
    const candidates = shuffleCopy(card.distractorCandidates);
    for (let distractorIndex = 0; distractorIndex < distractorCount; distractorIndex++) {
        chips.push({
            chipKey: `extra-${distractorIndex}`,
            text: candidates[distractorIndex].officialText,
            itemKey: itemKeyOf(candidates[distractorIndex]),
        });
    }
    return shuffleCopy(chips);
}

function createEmptySlots(card: GroupsCard): SlotGrid {
    const slots: SlotGrid = [];
    for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
        const groupSlots: Array<string | null> = [];
        for (let itemIndex = 0; itemIndex < card.groups[groupIndex].items.length; itemIndex++) {
            groupSlots.push(null);
        }
        slots.push(groupSlots);
    }
    return slots;
}

function copySlots(slots: SlotGrid): SlotGrid {
    const copiedSlots: SlotGrid = [];
    for (let groupIndex = 0; groupIndex < slots.length; groupIndex++) {
        copiedSlots.push(slots[groupIndex].slice());
    }
    return copiedSlots;
}

function findChipSlot(slots: SlotGrid, chipKey: string): SlotPosition | null {
    for (let groupIndex = 0; groupIndex < slots.length; groupIndex++) {
        for (let slotIndex = 0; slotIndex < slots[groupIndex].length; slotIndex++) {
            if (slots[groupIndex][slotIndex] === chipKey) {
                return { groupIndex: groupIndex, slotIndex: slotIndex };
            }
        }
    }
    return null;
}

// Puts a chip in a slot. A chip already there swaps places with it when the chip came from
// another slot, and goes back to the tray when the chip came from the tray.
function placeChip(slots: SlotGrid, chipKey: string, target: SlotPosition): SlotGrid {
    const updatedSlots = copySlots(slots);
    const source = findChipSlot(updatedSlots, chipKey);
    const occupantKey = updatedSlots[target.groupIndex][target.slotIndex];
    if (source !== null) {
        updatedSlots[source.groupIndex][source.slotIndex] = occupantKey;
    }
    updatedSlots[target.groupIndex][target.slotIndex] = chipKey;
    return updatedSlots;
}

function removeChip(slots: SlotGrid, chipKey: string): SlotGrid {
    const updatedSlots = copySlots(slots);
    const source = findChipSlot(updatedSlots, chipKey);
    if (source !== null) {
        updatedSlots[source.groupIndex][source.slotIndex] = null;
    }
    return updatedSlots;
}

function countFilledSlots(slots: SlotGrid): number {
    let filledCount = 0;
    for (let groupIndex = 0; groupIndex < slots.length; groupIndex++) {
        for (let slotIndex = 0; slotIndex < slots[groupIndex].length; slotIndex++) {
            if (slots[groupIndex][slotIndex] !== null) {
                filledCount += 1;
            }
        }
    }
    return filledCount;
}

// The slot or the tray under a point on the screen, found from the data attributes on them.
function findDropTarget(pointX: number, pointY: number): DropTarget {
    const element = document.elementFromPoint(pointX, pointY);
    if (element === null) {
        return null;
    }
    const slotElement = element.closest("[data-group-index]");
    if (slotElement !== null) {
        return {
            groupIndex: Number(slotElement.getAttribute("data-group-index")),
            slotIndex: Number(slotElement.getAttribute("data-slot-index")),
        };
    }
    if (element.closest("[data-chip-tray]") !== null) {
        return "tray";
    }
    return null;
}

function isSameSlot(firstSlot: SlotPosition | null, secondSlot: SlotPosition | null): boolean {
    if (firstSlot === null || secondSlot === null) {
        return false;
    }
    return firstSlot.groupIndex === secondSlot.groupIndex && firstSlot.slotIndex === secondSlot.slotIndex;
}

function isSameDropTarget(firstTarget: DropTarget, secondTarget: DropTarget): boolean {
    if (firstTarget === null || firstTarget === "tray" || secondTarget === null || secondTarget === "tray") {
        return firstTarget === secondTarget;
    }
    return isSameSlot(firstTarget, secondTarget);
}

function slotOf(dropTarget: DropTarget): SlotPosition | null {
    if (dropTarget === null || dropTarget === "tray") {
        return null;
    }
    return dropTarget;
}

// A drag that starts more sideways than up or down, in a row the browser scrolls sideways, is that scroll.
function startsDrag(dragState: DragState, pointX: number, pointY: number): boolean {
    const movedX = pointX - dragState.startX;
    const movedY = pointY - dragState.startY;
    if (Math.hypot(movedX, movedY) < DRAG_START_DISTANCE) {
        return false;
    }
    return !(dragState.swipeScrollsRow && Math.abs(movedX) > Math.abs(movedY));
}

function isItemOfCard(card: GroupsCard, itemKey: string): boolean {
    for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
        const groupItems = card.groups[groupIndex].items;
        for (let itemIndex = 0; itemIndex < groupItems.length; itemIndex++) {
            if (itemKeyOf(groupItems[itemIndex]) === itemKey) {
                return true;
            }
        }
    }
    return false;
}

// How far down the window the groups show: above the tray when it sits at the bottom of a phone screen.
function visibleBoardBottom(trayElement: HTMLElement | null): number {
    if (trayElement === null || window.getComputedStyle(trayElement).position !== "sticky") {
        return window.innerHeight;
    }
    return Math.min(window.innerHeight, trayElement.getBoundingClientRect().top);
}

// Pixels to scroll this frame while a drag is held near the top (negative) or the bottom (positive) of the groups.
function edgeScrollStep(dragState: DragState, boardBottom: number): number {
    if (dragState.pointerY < EDGE_SCROLL_ZONE) {
        const depth = EDGE_SCROLL_ZONE - Math.max(dragState.pointerY, 0);
        return -Math.ceil((EDGE_SCROLL_MAXIMUM_STEP * depth) / EDGE_SCROLL_ZONE);
    }
    const bottomZoneStart = boardBottom - EDGE_SCROLL_ZONE;
    if (dragState.hasBeenAboveBottomZone && dragState.pointerY > bottomZoneStart && dragState.pointerY <= boardBottom) {
        const depth = dragState.pointerY - bottomZoneStart;
        return Math.ceil((EDGE_SCROLL_MAXIMUM_STEP * depth) / EDGE_SCROLL_ZONE);
    }
    return 0;
}

// Sorting into groups: drag each item into a slot of its group, or tap an item and then a slot.
export function GroupsCardReview(props: GroupsCardReviewProps) {
    const card = props.card;
    const distractorCount = distractorCountFor(props.exerciseLevel, card.distractorCandidates.length);
    const [chips] = useState<GroupChip[]>(() => {
        return createChips(card, distractorCount);
    });
    const [slots, setSlots] = useState<SlotGrid>(() => {
        return createEmptySlots(card);
    });
    const [selectedChipKey, setSelectedChipKey] = useState<string | null>(null);
    const [dragState, setDragState] = useState<DragState | null>(null);
    const [hoveredSlot, setHoveredSlot] = useState<SlotPosition | null>(null);
    const [result, setResult] = useState<GroupsGradeResult | null>(null);
    const dragRef = useRef<DragState | null>(null);
    const suppressClickRef = useRef(false);
    const trayRef = useRef<HTMLDivElement | null>(null);
    const edgeScrollFrameRef = useRef<number | null>(null);

    useEffect(() => {
        return () => {
            if (edgeScrollFrameRef.current !== null) {
                window.cancelAnimationFrame(edgeScrollFrameRef.current);
            }
        };
    }, []);

    const chipsByKey: Record<string, GroupChip> = {};
    for (let chipIndex = 0; chipIndex < chips.length; chipIndex++) {
        chipsByKey[chips[chipIndex].chipKey] = chips[chipIndex];
    }
    let slotCount = 0;
    for (let groupIndex = 0; groupIndex < slots.length; groupIndex++) {
        slotCount += slots[groupIndex].length;
    }
    const filledCount = countFilledSlots(slots);
    const allSlotsFilled = filledCount === slotCount;
    const levelAfter = result === null ? props.exerciseLevel : nextExerciseLevel(props.exerciseLevel, result.grade, maximumLevelOf(card));

    const checkGroups = useCallback(() => {
        const placedKeys: Array<Array<string | null>> = [];
        for (let groupIndex = 0; groupIndex < slots.length; groupIndex++) {
            const groupKeys: Array<string | null> = [];
            for (let slotIndex = 0; slotIndex < slots[groupIndex].length; slotIndex++) {
                const chipKey = slots[groupIndex][slotIndex];
                groupKeys.push(chipKey === null ? null : chipsByKey[chipKey].itemKey);
            }
            placedKeys.push(groupKeys);
        }
        setSelectedChipKey(null);
        setResult(gradeGroups(card, placedKeys));
    }, [slots, chipsByKey, card]);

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
        } else if (allSlotsFilled) {
            checkGroups();
        }
    }, [result, allSlotsFilled, handleContinue, checkGroups]);

    useEnterKey(true, handleEnter);

    // A click that ends a drag is not also a tap.
    function consumeSuppressedClick(): boolean {
        if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return true;
        }
        return false;
    }

    function handleChipClick(chipKey: string): void {
        if (consumeSuppressedClick()) {
            return;
        }
        setSelectedChipKey(selectedChipKey === chipKey ? null : chipKey);
    }

    function handleSlotClick(position: SlotPosition): void {
        if (consumeSuppressedClick()) {
            return;
        }
        if (selectedChipKey !== null) {
            const chipToPlace = selectedChipKey;
            setSlots((currentSlots) => {
                return placeChip(currentSlots, chipToPlace, position);
            });
            setSelectedChipKey(null);
            return;
        }
        const occupantKey = slots[position.groupIndex][position.slotIndex];
        if (occupantKey !== null) {
            setSlots((currentSlots) => {
                return removeChip(currentSlots, occupantKey);
            });
        }
    }

    function handlePointerDown(pointerEvent: ReactPointerEvent<HTMLElement>, chipKey: string, source: SlotPosition | null): void {
        if (pointerEvent.button !== 0 || result !== null) {
            return;
        }
        // On a touch screen a placed item is moved by tapping, so a swipe across the slots still scrolls.
        if (source !== null && pointerEvent.pointerType !== "mouse") {
            return;
        }
        pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
        dragRef.current = {
            chipKey: chipKey,
            pointerId: pointerEvent.pointerId,
            startX: pointerEvent.clientX,
            startY: pointerEvent.clientY,
            pointerX: pointerEvent.clientX,
            pointerY: pointerEvent.clientY,
            isDragging: false,
            source: source,
            swipeScrollsRow: pointerEvent.pointerType !== "mouse" && window.getComputedStyle(pointerEvent.currentTarget).touchAction === "pan-x",
            dropTarget: null,
            hasBeenAboveBottomZone: false,
        };
    }

    // Finds what is under the dragged item now, and highlights it when it is a slot.
    function refreshDropTarget(): void {
        const currentDrag = dragRef.current;
        if (currentDrag === null) {
            return;
        }
        const dropTarget = findDropTarget(currentDrag.pointerX, currentDrag.pointerY);
        if (isSameDropTarget(dropTarget, currentDrag.dropTarget)) {
            return;
        }
        dragRef.current = { ...currentDrag, dropTarget: dropTarget };
        setHoveredSlot(slotOf(dropTarget));
    }

    function stopEdgeScroll(): void {
        if (edgeScrollFrameRef.current !== null) {
            window.cancelAnimationFrame(edgeScrollFrameRef.current);
            edgeScrollFrameRef.current = null;
        }
    }

    // Keeps scrolling, a step each frame, for as long as the drag is held near the top or the bottom of the groups.
    function scrollWhileNearEdge(): void {
        edgeScrollFrameRef.current = null;
        const currentDrag = dragRef.current;
        if (currentDrag === null || !currentDrag.isDragging) {
            return;
        }
        const scrollStep = edgeScrollStep(currentDrag, visibleBoardBottom(trayRef.current));
        if (scrollStep === 0) {
            return;
        }
        window.scrollBy(0, scrollStep);
        refreshDropTarget();
        edgeScrollFrameRef.current = window.requestAnimationFrame(scrollWhileNearEdge);
    }

    function handlePointerMove(pointerEvent: ReactPointerEvent<HTMLElement>): void {
        const currentDrag = dragRef.current;
        if (currentDrag === null || currentDrag.pointerId !== pointerEvent.pointerId) {
            return;
        }
        const bottomZoneStart = visibleBoardBottom(trayRef.current) - EDGE_SCROLL_ZONE;
        const updatedDrag: DragState = {
            ...currentDrag,
            pointerX: pointerEvent.clientX,
            pointerY: pointerEvent.clientY,
            isDragging: currentDrag.isDragging || startsDrag(currentDrag, pointerEvent.clientX, pointerEvent.clientY),
            hasBeenAboveBottomZone: currentDrag.hasBeenAboveBottomZone || pointerEvent.clientY < bottomZoneStart,
        };
        dragRef.current = updatedDrag;
        if (!updatedDrag.isDragging) {
            return;
        }
        pointerEvent.preventDefault();
        setDragState(updatedDrag);
        setSelectedChipKey(null);
        refreshDropTarget();
        if (edgeScrollFrameRef.current === null) {
            scrollWhileNearEdge();
        }
    }

    function finishDrag(pointerEvent: ReactPointerEvent<HTMLElement>, isCancelled: boolean): void {
        const currentDrag = dragRef.current;
        if (currentDrag === null || currentDrag.pointerId !== pointerEvent.pointerId) {
            return;
        }
        dragRef.current = null;
        stopEdgeScroll();
        setDragState(null);
        setHoveredSlot(null);
        if (!currentDrag.isDragging || isCancelled) {
            return;
        }
        // The browser may follow the drop with a click on the dragged item. Ignore it, but only it.
        suppressClickRef.current = true;
        window.setTimeout(() => {
            suppressClickRef.current = false;
        }, 0);
        const dropSlot = slotOf(currentDrag.dropTarget);
        if (dropSlot !== null) {
            setSlots((currentSlots) => {
                return placeChip(currentSlots, currentDrag.chipKey, dropSlot);
            });
        } else if (currentDrag.source !== null) {
            setSlots((currentSlots) => {
                return removeChip(currentSlots, currentDrag.chipKey);
            });
        }
    }

    function pointerHandlers(chipKey: string, source: SlotPosition | null) {
        return {
            onPointerDown: (pointerEvent: ReactPointerEvent<HTMLElement>) => {
                handlePointerDown(pointerEvent, chipKey, source);
            },
            onPointerMove: handlePointerMove,
            onPointerUp: (pointerEvent: ReactPointerEvent<HTMLElement>) => {
                finishDrag(pointerEvent, false);
            },
            onPointerCancel: (pointerEvent: ReactPointerEvent<HTMLElement>) => {
                finishDrag(pointerEvent, true);
            },
        };
    }

    const draggedChipKey = dragState !== null && dragState.isDragging ? dragState.chipKey : null;
    const placedChipKeys = new Set<string>();
    const groupColumns = [];
    let slotNumber = 0;
    for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
        const group = card.groups[groupIndex];
        const slotElements = [];
        for (let slotIndex = 0; slotIndex < slots[groupIndex].length; slotIndex++) {
            slotNumber += 1;
            const position: SlotPosition = { groupIndex: groupIndex, slotIndex: slotIndex };
            const chipKey = slots[groupIndex][slotIndex];
            const chip = chipKey === null ? null : chipsByKey[chipKey];
            if (chipKey !== null) {
                placedChipKeys.add(chipKey);
            }
            let slotClass = chip === null ? "order-slot group-slot empty" : "order-slot group-slot";
            if (result !== null) {
                slotClass += result.slotCorrect[groupIndex][slotIndex] ? " in-order" : " out-of-order";
            } else {
                if (isSameSlot(hoveredSlot, position)) {
                    slotClass += " drop-target";
                }
                if (selectedChipKey !== null) {
                    slotClass += " awaiting-choice";
                }
                if (chipKey !== null && chipKey === draggedChipKey) {
                    slotClass += " is-dragging";
                }
            }
            const slotLabel = chip === null ? "empty" : chip.text;
            const dragHandlers = chipKey === null ? {} : pointerHandlers(chipKey, position);
            slotElements.push(
                <li key={slotIndex}>
                    <button
                        type="button"
                        className={slotClass}
                        data-group-index={groupIndex}
                        data-slot-index={slotIndex}
                        disabled={result !== null || (chip === null && selectedChipKey === null)}
                        onClick={() => {
                            handleSlotClick(position);
                        }}
                        {...dragHandlers}
                        aria-label={`${group.heading.officialText}, slot ${card.ordered ? slotNumber : slotIndex + 1}: ${slotLabel}`}
                    >
                        {card.ordered ? <span className="order-slot-number">{slotNumber}</span> : null}
                        <span className="order-slot-text">
                            {chip === null ? (selectedChipKey !== null ? "Place here" : "Empty") : chip.text}
                            {result !== null && chip !== null && !result.slotCorrect[groupIndex][slotIndex] && !isItemOfCard(card, chip.itemKey) ? (
                                <span className="order-slot-flag">not in this exercise</span>
                            ) : null}
                        </span>
                        {result !== null ? <span className="order-slot-mark">{result.slotCorrect[groupIndex][slotIndex] ? "✓" : "✗"}</span> : null}
                    </button>
                </li>,
            );
        }
        groupColumns.push(
            <section key={groupIndex} className="group-column">
                <h4 className="group-heading">{group.heading.officialText}</h4>
                <ol className="group-slots">{slotElements}</ol>
            </section>,
        );
    }

    const board = <div className="groups-board">{groupColumns}</div>;

    if (result !== null) {
        return (
            <div className="groups-card exercise-split">
                <div className="exercise-pane">
                    <h3 className="pane-label">Your groups</h3>
                    {board}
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

    const chipElements = [];
    for (let chipIndex = 0; chipIndex < chips.length; chipIndex++) {
        const chip = chips[chipIndex];
        if (placedChipKeys.has(chip.chipKey)) {
            continue;
        }
        let chipClass = "order-chip group-chip";
        if (chip.chipKey === selectedChipKey) {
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
                aria-pressed={chip.chipKey === selectedChipKey}
                onClick={() => {
                    handleChipClick(chip.chipKey);
                }}
                {...pointerHandlers(chip.chipKey, null)}
            >
                {chip.text}
            </button>,
        );
    }

    const emptySlotCount = slotCount - filledCount;
    let trayLabel = "Drag each item to its slot, or tap it and then the slot";
    if (selectedChipKey !== null) {
        trayLabel = `Now tap a slot for "${chipsByKey[selectedChipKey].text}"`;
    } else if (allSlotsFilled) {
        trayLabel = "Every slot is filled";
    }

    let dragGhost = null;
    if (dragState !== null && dragState.isDragging) {
        dragGhost = (
            <div className="order-chip group-chip drag-ghost" style={{ left: dragState.pointerX, top: dragState.pointerY }} aria-hidden="true">
                {chipsByKey[dragState.chipKey].text}
            </div>
        );
    }

    return (
        <div className="groups-card">
            {distractorCount > 0 ? (
                <p className="notice">{distractorCount === 1 ? "One item is from another list. Leave it out." : `${distractorCount} items are from other lists. Leave them out.`}</p>
            ) : null}
            {board}
            <div className="groups-tray" data-chip-tray="true" ref={trayRef}>
                <div className="tray-header">
                    <p className="pane-label tray-label" aria-live="polite">{trayLabel}</p>
                    {emptySlotCount > 0 ? <span className="tray-count">{emptySlotCount} to place</span> : null}
                </div>
                <div className="order-chips">
                    {chipElements.length > 0 ? chipElements : <span className="small-print">Check your groups, or tap a slot to take an item back.</span>}
                </div>
                <div className="button-row">
                    <button type="button" className="secondary-button" disabled={filledCount === 0} onClick={() => {
                        setSlots(createEmptySlots(card));
                        setSelectedChipKey(null);
                    }}>Reset</button>
                    <button type="button" className="primary-button" disabled={!allSlotsFilled} onClick={checkGroups}>Check</button>
                </div>
            </div>
            {dragGhost}
        </div>
    );
}
