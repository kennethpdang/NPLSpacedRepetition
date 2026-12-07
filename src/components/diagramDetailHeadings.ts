import type { AnswerItem, DiagramCard, GroupAnswer } from "../cards/cardTypes";
import { detailHeadingOf } from "../diagrams/diagramLayouts";
import type { DiagramGradeResult } from "../matching/diagramMatcher";
import { itemKeyOf } from "../matching/listMatcher";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import type { SortingGroupView } from "./SortingBoardView";

function findRegionItem(card: DiagramCard, regionKey: string): AnswerItem | null {
    for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
        if (card.regions[regionIndex].regionKey === regionKey) {
            return card.regions[regionIndex].item;
        }
    }
    return null;
}

// The heading above a label's details: its place, and the label when it may be shown, such as
// "1 · Thumb: Head". While answering, the label shown is the one typed so far.
export function detailHeadingText(card: DiagramCard, regionKey: string, shownLabel: string): string {
    const placeName = detailHeadingOf(card.drawingName, regionKey);
    const trimmedLabel = shownLabel.trim();
    return trimmedLabel.length > 0 ? `${placeName}: ${trimmedLabel}` : placeName;
}

// The details of a grown drawing as groups under their places and official labels, to show as the answer.
export function detailAnswerGroups(card: DiagramCard): GroupAnswer[] {
    const answerGroups: GroupAnswer[] = [];
    for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
        const detailGroup = card.details[groupIndex];
        const regionItem = findRegionItem(card, detailGroup.regionKey);
        answerGroups.push({
            heading: {
                officialText: detailHeadingText(card, detailGroup.regionKey, regionItem === null ? "" : regionItem.officialText),
                alternatives: [],
                note: "",
                reference: "",
            },
            items: detailGroup.items,
            ordered: detailGroup.ordered,
        });
    }
    return answerGroups;
}

// The official label in a place of the drawing, or "" when the card has no label there.
export function officialLabelOf(card: DiagramCard, regionKey: string): string {
    const regionItem = findRegionItem(card, regionKey);
    return regionItem === null ? "" : regionItem.officialText;
}

// The heading above each label's details: its place, then the label typed so far, or after checking the
// official label. Details in order are numbered from 1.
export function buildDetailGroupViews(card: DiagramCard, labelFor: (regionKey: string) => string): SortingGroupView[] {
    const groupViews: SortingGroupView[] = [];
    for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
        const detailGroup = card.details[groupIndex];
        const slotNumbers: Array<number | null> = [];
        for (let itemIndex = 0; itemIndex < detailGroup.items.length; itemIndex++) {
            slotNumbers.push(detailGroup.ordered ? itemIndex + 1 : null);
        }
        const headingText = detailHeadingText(card, detailGroup.regionKey, labelFor(detailGroup.regionKey));
        groupViews.push({
            groupKey: detailGroup.regionKey,
            heading: headingText,
            spokenName: headingText,
            slotNumbers: slotNumbers,
        });
    }
    return groupViews;
}

// Whether each label and each detail of a grown drawing was right, to track which are missed most.
export function diagramItemOutcomes(card: DiagramCard, result: DiagramGradeResult): ReviewOutcome["itemOutcomes"] {
    const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
    for (let resultIndex = 0; resultIndex < result.regionResults.length; resultIndex++) {
        itemOutcomes.push({
            itemKey: result.regionResults[resultIndex].itemKey,
            recalled: result.regionResults[resultIndex].correct,
        });
    }
    if (result.detailResult === null) {
        return itemOutcomes;
    }
    for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
        const detailItems = card.details[groupIndex].items;
        for (let itemIndex = 0; itemIndex < detailItems.length; itemIndex++) {
            itemOutcomes.push({
                itemKey: itemKeyOf(detailItems[itemIndex]),
                recalled: result.detailResult.itemRecalled[groupIndex][itemIndex],
            });
        }
    }
    return itemOutcomes;
}
