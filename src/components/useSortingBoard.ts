import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { AnswerItem, SortingGroupAnswer } from "../cards/cardTypes";
import { itemKeyOf } from "../matching/listMatcher";
import { shuffleCopy } from "./shuffle";

// The state and the drag, tap and scroll handling of items sorted into groups of slots. Used by the
// groups exercise and by the details of a drawing's grown card. SortingBoardView.tsx draws it.

// How far a press must move before it becomes a drag rather than a tap.
const DRAG_START_DISTANCE = 6;
// Holding a drag within this distance of the top or the bottom of the groups scrolls the page,
// by up to this many pixels a frame, faster closer to the edge.
const EDGE_SCROLL_ZONE = 56;
const EDGE_SCROLL_MAXIMUM_STEP = 12;

export interface SortingChip {
    chipKey: string;
    text: string;
    itemKey: string;
}

export interface SlotPosition {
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
export type SlotGrid = Array<Array<string | null>>;

export interface PointerHandlers {
    onPointerDown: (pointerEvent: ReactPointerEvent<HTMLElement>) => void;
    onPointerMove: (pointerEvent: ReactPointerEvent<HTMLElement>) => void;
    onPointerUp: (pointerEvent: ReactPointerEvent<HTMLElement>) => void;
    onPointerCancel: (pointerEvent: ReactPointerEvent<HTMLElement>) => void;
}

export interface DragPointer {
    chipKey: string;
    pointerX: number;
    pointerY: number;
}

export interface SortingBoard {
    chips: SortingChip[];
    chipsByKey: Record<string, SortingChip>;
    slots: SlotGrid;
    selectedChipKey: string | null;
    hoveredSlot: SlotPosition | null;
    dragPointer: DragPointer | null;
    trayRef: RefObject<HTMLDivElement | null>;
    slotCount: number;
    filledCount: number;
    allSlotsFilled: boolean;
    placedChipKeys: Set<string>;
    isLocked: boolean;
    selectChip: (chipKey: string) => void;
    pressSlot: (position: SlotPosition) => void;
    pointerHandlers: (chipKey: string, source: SlotPosition | null) => PointerHandlers;
    clearSelection: () => void;
    resetSlots: () => void;
}

function createEmptySlots(slotCounts: number[]): SlotGrid {
    const slots: SlotGrid = [];
    for (let groupIndex = 0; groupIndex < slotCounts.length; groupIndex++) {
        const groupSlots: Array<string | null> = [];
        for (let slotIndex = 0; slotIndex < slotCounts[groupIndex]; slotIndex++) {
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

export function isSameSlot(firstSlot: SlotPosition | null, secondSlot: SlotPosition | null): boolean {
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

// Items go into slots by dragging, or by tapping an item and then a slot. A tap on a filled slot
// takes its item back. slotCounts gives the number of slots in each group; it is read once.
// isLocked stops all changes, once the answer is checked.
export function useSortingBoard(slotCounts: number[], chips: SortingChip[], isLocked: boolean): SortingBoard {
    const [slots, setSlots] = useState<SlotGrid>(() => {
        return createEmptySlots(slotCounts);
    });
    const [selectedChipKey, setSelectedChipKey] = useState<string | null>(null);
    const [dragState, setDragState] = useState<DragState | null>(null);
    const [hoveredSlot, setHoveredSlot] = useState<SlotPosition | null>(null);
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

    const chipsByKey: Record<string, SortingChip> = {};
    for (let chipIndex = 0; chipIndex < chips.length; chipIndex++) {
        chipsByKey[chips[chipIndex].chipKey] = chips[chipIndex];
    }
    let slotCount = 0;
    const placedChipKeys = new Set<string>();
    for (let groupIndex = 0; groupIndex < slots.length; groupIndex++) {
        slotCount += slots[groupIndex].length;
        for (let slotIndex = 0; slotIndex < slots[groupIndex].length; slotIndex++) {
            const chipKey = slots[groupIndex][slotIndex];
            if (chipKey !== null) {
                placedChipKeys.add(chipKey);
            }
        }
    }
    const filledCount = countFilledSlots(slots);

    // A click that ends a drag is not also a tap.
    function consumeSuppressedClick(): boolean {
        if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return true;
        }
        return false;
    }

    function selectChip(chipKey: string): void {
        if (consumeSuppressedClick() || isLocked) {
            return;
        }
        setSelectedChipKey(selectedChipKey === chipKey ? null : chipKey);
    }

    function pressSlot(position: SlotPosition): void {
        if (consumeSuppressedClick() || isLocked) {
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
        if (pointerEvent.button !== 0 || isLocked) {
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

    function pointerHandlers(chipKey: string, source: SlotPosition | null): PointerHandlers {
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

    let dragPointer: DragPointer | null = null;
    if (dragState !== null && dragState.isDragging) {
        dragPointer = {
            chipKey: dragState.chipKey,
            pointerX: dragState.pointerX,
            pointerY: dragState.pointerY,
        };
    }

    return {
        chips: chips,
        chipsByKey: chipsByKey,
        slots: slots,
        selectedChipKey: selectedChipKey,
        hoveredSlot: hoveredSlot,
        dragPointer: dragPointer,
        trayRef: trayRef,
        slotCount: slotCount,
        filledCount: filledCount,
        allSlotsFilled: filledCount === slotCount,
        placedChipKeys: placedChipKeys,
        isLocked: isLocked,
        selectChip: selectChip,
        pressSlot: pressSlot,
        pointerHandlers: pointerHandlers,
        clearSelection: () => {
            setSelectedChipKey(null);
        },
        resetSlots: () => {
            setSlots(createEmptySlots(slotCounts));
            setSelectedChipKey(null);
        },
    };
}

// The item key in each slot, group by group, for grading.
export function placedItemKeysOf(board: SortingBoard): Array<Array<string | null>> {
    const placedKeys: Array<Array<string | null>> = [];
    for (let groupIndex = 0; groupIndex < board.slots.length; groupIndex++) {
        const groupKeys: Array<string | null> = [];
        for (let slotIndex = 0; slotIndex < board.slots[groupIndex].length; slotIndex++) {
            const chipKey = board.slots[groupIndex][slotIndex];
            groupKeys.push(chipKey === null ? null : board.chipsByKey[chipKey].itemKey);
        }
        placedKeys.push(groupKeys);
    }
    return placedKeys;
}

// Every item of every group, plus items from other lists once the card is strong enough, shuffled.
export function createSortingChips(groups: SortingGroupAnswer[], distractorCandidates: AnswerItem[], distractorCount: number): SortingChip[] {
    const chips: SortingChip[] = [];
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
        const groupItems = groups[groupIndex].items;
        for (let itemIndex = 0; itemIndex < groupItems.length; itemIndex++) {
            chips.push({
                chipKey: `item-${groupIndex}-${itemIndex}`,
                text: groupItems[itemIndex].officialText,
                itemKey: itemKeyOf(groupItems[itemIndex]),
            });
        }
    }
    const candidates = shuffleCopy(distractorCandidates);
    for (let distractorIndex = 0; distractorIndex < distractorCount && distractorIndex < candidates.length; distractorIndex++) {
        chips.push({
            chipKey: `extra-${distractorIndex}`,
            text: candidates[distractorIndex].officialText,
            itemKey: itemKeyOf(candidates[distractorIndex]),
        });
    }
    return shuffleCopy(chips);
}

export function slotCountsOf(groups: SortingGroupAnswer[]): number[] {
    const slotCounts: number[] = [];
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
        slotCounts.push(groups[groupIndex].items.length);
    }
    return slotCounts;
}

// True when the item key belongs to one of the groups, as opposed to an item from another list.
export function isItemOfGroups(groups: SortingGroupAnswer[], itemKey: string): boolean {
    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
        const groupItems = groups[groupIndex].items;
        for (let itemIndex = 0; itemIndex < groupItems.length; itemIndex++) {
            if (itemKeyOf(groupItems[itemIndex]) === itemKey) {
                return true;
            }
        }
    }
    return false;
}
