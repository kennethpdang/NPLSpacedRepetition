import type { AnswerItem, DiagramCard, GroupAnswer } from "../cards/cardTypes";
import { detailHeadingOf } from "../diagrams/diagramLayouts";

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
