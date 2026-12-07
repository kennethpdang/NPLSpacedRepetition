import type { DiagramExercise, DiagramRegionLine, FactsExercise, GroupsExercise, KeyedQuestion, OrderExercise, OutlineLine, PassageText, ToolDefinition, TypedStage } from "../content/contentTypes";
import { findFactOptions } from "../content/factOptions";
import { MAXIMUM_ITEMS_PER_CARD } from "../content/outlineParser";
import { splitLongSegment, splitPassageWords } from "../matching/exactTextMatcher";
import { splitChapterAndVerse } from "../matching/referenceMatcher";
import { normalizeForKey } from "../matching/textNormalizer";
import { buildCardId, sortedItemKeys } from "./cardIdentity";
import {
    answerItemsOf,
    hasSortedItems,
    placedItemsOf,
    type AnswerItem,
    type CardStage,
    type ClozeCard,
    type Deck,
    type DiagramCard,
    type DiagramDetailGroup,
    type DiagramRegionAnswer,
    type ExactCard,
    type FactAnswer,
    type FactsCard,
    type GroupAnswer,
    type GroupsCard,
    type ListCard,
    type OrderCard,
    type ReferenceCard,
    type SortingCard,
    type StudyCard,
} from "./cardTypes";
import { buildHidingOrder } from "./clozeHiding";

const LIST_CARD_SECONDS = 10;
const REFERENCE_CARD_SECONDS = 8;
const EXACT_CARD_BASE_SECONDS = 4;
const EXACT_CARD_SECONDS_PER_WORD = 0.6;
const ORDER_CARD_BASE_SECONDS = 3;
const ORDER_CARD_SECONDS_PER_ITEM = 2;
const GROUPS_CARD_BASE_SECONDS = 4;
const GROUPS_CARD_SECONDS_PER_ITEM = 2.5;
const DIAGRAM_CARD_BASE_SECONDS = 5;
const DIAGRAM_CARD_SECONDS_PER_LABEL = 4;
const DIAGRAM_CARD_SECONDS_PER_DETAIL = 2.5;
const CLOZE_CARD_BASE_SECONDS = 5;
const CLOZE_CARD_SECONDS_PER_WORD = 1;
const FACTS_CARD_BASE_SECONDS = 4;
const FACTS_CARD_SECONDS_PER_CHOICE = 4;
const TYPED_CARD_SECONDS_PER_ITEM = 5;
const CONTEXT_WORD_COUNT = 6;
const OPENING_WORD_COUNT = 7;
const MAXIMUM_DISTRACTOR_CANDIDATES = 6;

// What the typed stage of a card adds to the stage before it, read as "it comes back as a new card with …".
export const TYPED_ITEMS_ADDITION = "each item typed instead of placed";
export const TYPED_DETAILS_ADDITION = "each detail typed instead of placed";
export const TYPED_FACTS_ADDITION = "the answers filled in instead of chosen";

interface ReferenceSpec {
    shownText: string;
    reference: string;
    isItemReference: boolean;
    belongsToCardId: string;
    identityParts: string[];
}

interface FlashcardGroups {
    listCards: StudyCard[];
    keyedCards: StudyCard[];
    extraCards: StudyCard[];
}

// The cards of one exercise block, kept with the line the block starts on.
interface ExerciseBlock {
    lineNumber: number;
    cards: StudyCard[];
}

function toAnswerItem(line: OutlineLine): AnswerItem {
    return {
        officialText: line.officialText,
        alternatives: line.alternatives,
        note: line.note,
        reference: line.reference,
    };
}

function toAnswerItems(lines: OutlineLine[]): AnswerItem[] {
    const items: AnswerItem[] = [];
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        items.push(toAnswerItem(lines[lineIndex]));
    }
    return items;
}

function officialTextsOf(lines: OutlineLine[]): string[] {
    const texts: string[] = [];
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        texts.push(lines[lineIndex].officialText);
    }
    return texts;
}

// More than 7 lines in one list are split into consecutive cards until they are grouped.
function chunkLines(lines: OutlineLine[]): OutlineLine[][] {
    const chunks: OutlineLine[][] = [];
    if (lines.length === 0) {
        return chunks;
    }
    const chunkCount = Math.ceil(lines.length / MAXIMUM_ITEMS_PER_CARD);
    const linesPerChunk = Math.ceil(lines.length / chunkCount);
    for (let startIndex = 0; startIndex < lines.length; startIndex += linesPerChunk) {
        chunks.push(lines.slice(startIndex, startIndex + linesPerChunk));
    }
    return chunks;
}

function describeRequest(itemCount: number, ordered: boolean): string {
    if (itemCount === 1) {
        return "name the one item";
    }
    return `name all ${itemCount}` + (ordered ? " in order" : "");
}

function addPartLabel(prompt: string, chunkIndex: number, chunkCount: number): string {
    if (chunkCount <= 1) {
        return prompt;
    }
    return `${prompt} (part ${chunkIndex + 1} of ${chunkCount})`;
}

function createListCard(
    kind: ListCard["kind"],
    id: string,
    toolName: string,
    prompt: string,
    items: AnswerItem[],
    contrastItems: AnswerItem[],
    ordered: boolean,
    precision: ListCard["precision"],
): ListCard {
    return {
        id: id,
        kind: kind,
        toolName: toolName,
        prompt: prompt,
        introductionRank: 0,
        estimatedSeconds: LIST_CARD_SECONDS,
        items: items,
        contrastItems: contrastItems,
        ordered: ordered,
        precision: precision,
    };
}

function collectOutlineCards(
    tool: ToolDefinition,
    line: OutlineLine,
    ancestorTexts: string[],
    siblingLines: OutlineLine[],
    containingCardId: string,
    flashcards: FlashcardGroups,
    referenceSpecs: ReferenceSpec[],
): void {
    const pathTexts = ancestorTexts.concat([line.officialText]);
    const isRoot = ancestorTexts.length === 0;
    const chunks = chunkLines(line.children);
    const cardIdByChildIndex: string[] = [];
    let firstOwnCardId = "";

    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        const cardId = buildCardId("list", [tool.name].concat(pathTexts, sortedItemKeys(officialTextsOf(chunk))));
        const basePrompt = line.customPrompt.length > 0 ? line.customPrompt : `${pathTexts.join(", ")}: ${describeRequest(chunk.length, line.ordered)}`;
        flashcards.listCards.push(createListCard(
            "list",
            cardId,
            tool.name,
            addPartLabel(basePrompt, chunkIndex, chunks.length),
            toAnswerItems(chunk),
            [],
            line.ordered,
            line.precision,
        ));
        if (firstOwnCardId.length === 0) {
            firstOwnCardId = cardId;
        }
        for (let lineIndex = 0; lineIndex < chunk.length; lineIndex++) {
            cardIdByChildIndex.push(cardId);
        }
    }

    if (line.reference.length > 0) {
        referenceSpecs.push({
            shownText: pathTexts.join(" › "),
            reference: line.reference,
            isItemReference: !isRoot,
            belongsToCardId: isRoot ? firstOwnCardId : containingCardId,
            identityParts: [tool.name].concat(pathTexts),
        });
    }

    if (tool.generateNextCards && line.ordered && line.children.length >= 2) {
        for (let childIndex = 0; childIndex + 1 < line.children.length; childIndex++) {
            const currentLine = line.children[childIndex];
            const nextLine = line.children[childIndex + 1];
            const otherLines: OutlineLine[] = [];
            for (let otherIndex = 0; otherIndex < line.children.length; otherIndex++) {
                if (otherIndex !== childIndex + 1) {
                    otherLines.push(line.children[otherIndex]);
                }
            }
            flashcards.extraCards.push(createListCard(
                "next",
                buildCardId("next", [tool.name].concat(pathTexts, [currentLine.officialText, nextLine.officialText])),
                tool.name,
                `${pathTexts.join(", ")}: what comes after "${currentLine.officialText}"?`,
                [toAnswerItem(nextLine)],
                toAnswerItems(otherLines),
                false,
                line.precision,
            ));
        }
    }

    if (tool.generateReverseCards && !isRoot && line.children.length > 0) {
        const otherSiblings: OutlineLine[] = [];
        for (let siblingIndex = 0; siblingIndex < siblingLines.length; siblingIndex++) {
            if (siblingLines[siblingIndex] !== line) {
                otherSiblings.push(siblingLines[siblingIndex]);
            }
        }
        for (let childIndex = 0; childIndex < line.children.length; childIndex++) {
            const childLine = line.children[childIndex];
            flashcards.extraCards.push(createListCard(
                "reverse",
                buildCardId("reverse", [tool.name].concat(pathTexts, [childLine.officialText])),
                tool.name,
                `"${childLine.officialText}" belongs to which part of ${ancestorTexts.join(", ")}?`,
                [toAnswerItem(line)],
                toAnswerItems(otherSiblings),
                false,
                "keyword",
            ));
        }
    }

    for (let childIndex = 0; childIndex < line.children.length; childIndex++) {
        collectOutlineCards(tool, line.children[childIndex], pathTexts, line.children, cardIdByChildIndex[childIndex], flashcards, referenceSpecs);
    }
}

function collectKeyedCards(tool: ToolDefinition, keyedQuestion: KeyedQuestion, flashcards: FlashcardGroups, referenceSpecs: ReferenceSpec[]): void {
    const chunks = chunkLines(keyedQuestion.items);
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        const cardId = buildCardId("keyed", [tool.name, keyedQuestion.question].concat(sortedItemKeys(officialTextsOf(chunk))));
        flashcards.keyedCards.push(createListCard(
            "keyed",
            cardId,
            tool.name,
            addPartLabel(keyedQuestion.question, chunkIndex, chunks.length),
            toAnswerItems(chunk),
            [],
            keyedQuestion.ordered,
            keyedQuestion.precision,
        ));
        for (let lineIndex = 0; lineIndex < chunk.length; lineIndex++) {
            const itemLine = chunk[lineIndex];
            if (itemLine.reference.length > 0) {
                referenceSpecs.push({
                    shownText: `${keyedQuestion.question} › ${itemLine.officialText}`,
                    reference: itemLine.reference,
                    isItemReference: true,
                    belongsToCardId: cardId,
                    identityParts: [tool.name, keyedQuestion.question, itemLine.officialText],
                });
            }
        }
    }
}

// Makes the given cards the stages of one card that grows, in their order. Each stage after the first
// says what it adds to the stage before it.
function chainStages(stageCards: StudyCard[], chainKey: string, addedDescriptions: string[]): void {
    for (let stageIndex = 0; stageIndex < stageCards.length; stageIndex++) {
        stageCards[stageIndex].stage = {
            chainKey: chainKey,
            stageNumber: stageIndex + 1,
            stageCount: stageCards.length,
            addedDescription: stageIndex < addedDescriptions.length ? addedDescriptions[stageIndex] : "",
        };
    }
}

// The prompt of a typed stage: the one its "then type" line gives, or else the block's own.
function typedPromptOf(typedStage: TypedStage | null, blockPrompt: string): string {
    if (typedStage === null || typedStage.prompt.length === 0) {
        return blockPrompt;
    }
    return typedStage.prompt;
}

function createOrderCard(tool: ToolDefinition, orderExercise: OrderExercise, chunk: OutlineLine[], prompt: string, typed: boolean): OrderCard {
    return {
        id: buildCardId(typed ? "order-typed" : "order", [tool.name].concat(officialTextsOf(chunk))),
        kind: "order",
        toolName: tool.name,
        prompt: prompt,
        introductionRank: 0,
        estimatedSeconds: ORDER_CARD_BASE_SECONDS + (typed ? TYPED_CARD_SECONDS_PER_ITEM : ORDER_CARD_SECONDS_PER_ITEM) * chunk.length,
        items: toAnswerItems(chunk),
        typed: typed,
        reference: orderExercise.reference,
        note: orderExercise.note,
        distractorCandidates: [],
    };
}

// An order card for each chunk of at most 7 items. With "then type", each grows into a card where the
// items are typed into their slots.
function collectOrderCards(tool: ToolDefinition, orderExercise: OrderExercise): OrderCard[] {
    const orderCards: OrderCard[] = [];
    if (orderExercise.items.length < 2) {
        return orderCards;
    }
    const chunks = chunkLines(orderExercise.items);
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        const placedCard = createOrderCard(tool, orderExercise, chunk, addPartLabel(orderExercise.prompt, chunkIndex, chunks.length), false);
        orderCards.push(placedCard);
        if (orderExercise.typedStage !== null) {
            const typedPrompt = addPartLabel(typedPromptOf(orderExercise.typedStage, orderExercise.prompt), chunkIndex, chunks.length);
            const typedCard = createOrderCard(tool, orderExercise, chunk, typedPrompt, true);
            orderCards.push(typedCard);
            chainStages([placedCard, typedCard], `${tool.fileName}:${orderExercise.lineNumber}:${chunkIndex}`, ["", TYPED_ITEMS_ADDITION]);
        }
    }
    return orderCards;
}

// A groups card is known by its headings and the items of each, so moving an item to another
// group makes a new card. Without (ordered), reordering items or groups keeps the history.
// (ordered) on the block line puts the whole card in order; on a heading, only that group.
function collectGroupsCards(tool: ToolDefinition, groupsExercise: GroupsExercise): GroupsCard[] {
    const groups: GroupAnswer[] = [];
    const identityParts: string[] = [];
    let itemCount = 0;
    for (let groupIndex = 0; groupIndex < groupsExercise.groups.length; groupIndex++) {
        const groupLine = groupsExercise.groups[groupIndex];
        if (groupLine.children.length === 0) {
            continue;
        }
        const isGroupOrdered = groupsExercise.ordered || groupLine.ordered;
        groups.push({
            heading: toAnswerItem(groupLine),
            items: toAnswerItems(groupLine.children),
            ordered: isGroupOrdered,
        });
        itemCount += groupLine.children.length;
        const itemTexts = officialTextsOf(groupLine.children);
        const itemKeys = isGroupOrdered ? itemTexts : sortedItemKeys(itemTexts);
        identityParts.push(normalizeForKey(groupLine.officialText) + " " + itemKeys.join(" ␞ "));
    }
    if (groups.length < 2) {
        return [];
    }
    if (!groupsExercise.ordered) {
        identityParts.sort();
    }
    const identity = [tool.name, groupsExercise.ordered ? "in order" : "any order"].concat(identityParts);
    const placedCard = createGroupsCard(tool, groupsExercise, groups, identity, itemCount, false);
    if (groupsExercise.typedStage === null) {
        return [placedCard];
    }
    const typedCard = createGroupsCard(tool, groupsExercise, groups, identity, itemCount, true);
    chainStages([placedCard, typedCard], `${tool.fileName}:${groupsExercise.lineNumber}`, ["", TYPED_ITEMS_ADDITION]);
    return [placedCard, typedCard];
}

function createGroupsCard(tool: ToolDefinition, groupsExercise: GroupsExercise, groups: GroupAnswer[], identity: string[], itemCount: number, typed: boolean): GroupsCard {
    return {
        id: buildCardId(typed ? "groups-typed" : "groups", identity),
        kind: "groups",
        toolName: tool.name,
        prompt: typed ? typedPromptOf(groupsExercise.typedStage, groupsExercise.prompt) : groupsExercise.prompt,
        introductionRank: 0,
        estimatedSeconds: GROUPS_CARD_BASE_SECONDS + (typed ? TYPED_CARD_SECONDS_PER_ITEM : GROUPS_CARD_SECONDS_PER_ITEM) * itemCount,
        groups: groups,
        ordered: groupsExercise.ordered,
        typed: typed,
        reference: groupsExercise.reference,
        note: groupsExercise.note,
        distractorCandidates: [],
    };
}

function toRegionAnswers(regionLines: DiagramRegionLine[]): DiagramRegionAnswer[] {
    const regions: DiagramRegionAnswer[] = [];
    for (let regionIndex = 0; regionIndex < regionLines.length; regionIndex++) {
        regions.push({
            regionKey: regionLines[regionIndex].regionKey,
            item: toAnswerItem(regionLines[regionIndex].label),
        });
    }
    return regions;
}

// The details under each label that has some, in the order of the labels. (ordered) on a label
// puts its details in order.
function toDetailGroups(regionLines: DiagramRegionLine[]): DiagramDetailGroup[] {
    const detailGroups: DiagramDetailGroup[] = [];
    for (let regionIndex = 0; regionIndex < regionLines.length; regionIndex++) {
        const label = regionLines[regionIndex].label;
        if (label.children.length > 0) {
            detailGroups.push({
                regionKey: regionLines[regionIndex].regionKey,
                items: toAnswerItems(label.children),
                ordered: label.ordered,
            });
        }
    }
    return detailGroups;
}

// A drawing's card is known by its labels and their places, and a grown card also by the details under
// each label. Without details this is the same identity a drawing has always had, so the first stage of
// a card that grows keeps the history of the card it was before.
function diagramIdentityParts(regions: DiagramRegionAnswer[], details: DiagramDetailGroup[]): string[] {
    const identityLabels: string[] = [];
    for (let regionIndex = 0; regionIndex < regions.length; regionIndex++) {
        identityLabels.push(`${regions[regionIndex].regionKey} ${regions[regionIndex].item.officialText}`);
    }
    const identityParts = sortedItemKeys(identityLabels);
    for (let groupIndex = 0; groupIndex < details.length; groupIndex++) {
        const detailGroup = details[groupIndex];
        const detailTexts: string[] = [];
        for (let itemIndex = 0; itemIndex < detailGroup.items.length; itemIndex++) {
            detailTexts.push(detailGroup.items[itemIndex].officialText);
        }
        const detailKeys = detailGroup.ordered ? detailTexts : sortedItemKeys(detailTexts);
        identityParts.push(`${detailGroup.regionKey} details${detailGroup.ordered ? " in order" : ""} ${detailKeys.join(" ␞ ")}`);
    }
    return identityParts;
}

function countWithNoun(count: number, singular: string, plural: string): string {
    return `${count} ${count === 1 ? singular : plural}`;
}

// "Head", "Head and Authorities", "Head, Authorities and Selfs".
function joinNames(names: string[]): string {
    if (names.length <= 1) {
        return names.join("");
    }
    return `${names.slice(0, names.length - 1).join(", ")} and ${names[names.length - 1]}`;
}

// What a grown stage adds to the stage before it, such as "2 more labels", "4 details under Selfs" or,
// when every label gets details at once, "5 details under the labels".
function describeAddition(addedLabelCount: number, detailCount: number, detailLabelNames: string[], labelCount: number): string {
    const additions: string[] = [];
    if (addedLabelCount > 0) {
        additions.push(countWithNoun(addedLabelCount, "more label", "more labels"));
    }
    if (detailCount > 0) {
        const placeText = detailLabelNames.length === labelCount ? "the labels" : joinNames(detailLabelNames);
        additions.push(`${countWithNoun(detailCount, "detail", "details")} under ${placeText}`);
    }
    return additions.join(" and ");
}

function describeDiagramPrompt(diagramExercise: DiagramExercise, detailCount: number, typed: boolean): string {
    if (typed) {
        return typedPromptOf(diagramExercise.typedStage, `${diagramExercise.prompt}, then type each detail under its label`);
    }
    return detailCount > 0 ? `${diagramExercise.prompt}, then put each detail under its label` : diagramExercise.prompt;
}

function createDiagramCard(tool: ToolDefinition, diagramExercise: DiagramExercise, regions: DiagramRegionAnswer[], details: DiagramDetailGroup[], typed: boolean): DiagramCard {
    let detailCount = 0;
    for (let groupIndex = 0; groupIndex < details.length; groupIndex++) {
        detailCount += details[groupIndex].items.length;
    }
    const secondsPerDetail = typed ? TYPED_CARD_SECONDS_PER_ITEM : DIAGRAM_CARD_SECONDS_PER_DETAIL;
    return {
        id: buildCardId(typed ? "diagram-typed" : "diagram", [tool.name, diagramExercise.drawingName].concat(diagramIdentityParts(regions, details))),
        kind: "diagram",
        toolName: tool.name,
        prompt: describeDiagramPrompt(diagramExercise, detailCount, typed),
        introductionRank: 0,
        estimatedSeconds: DIAGRAM_CARD_BASE_SECONDS + DIAGRAM_CARD_SECONDS_PER_LABEL * regions.length + secondsPerDetail * detailCount,
        drawingName: diagramExercise.drawingName,
        regions: regions,
        details: details,
        typed: typed,
        precision: diagramExercise.precision,
        reference: diagramExercise.reference,
        note: diagramExercise.note,
        distractorCandidates: [],
    };
}

// The most one stage of a growing drawing adds to the stage before it, labels and details together:
// about as many as a sort card holds.
export const MAXIMUM_ADDITIONS_PER_STAGE = 12;

// What one first-stage label brings when the card grows: the places indented under it and its details.
interface LabelAddition {
    regionLine: DiagramRegionLine;
    addedRegionCount: number;
    detailCount: number;
}

function findLabelAdditions(diagramExercise: DiagramExercise, firstStageLines: DiagramRegionLine[]): LabelAddition[] {
    const labelAdditions: LabelAddition[] = [];
    for (let labelIndex = 0; labelIndex < firstStageLines.length; labelIndex++) {
        const regionLine = firstStageLines[labelIndex];
        let addedRegionCount = 0;
        for (let regionIndex = 0; regionIndex < diagramExercise.regions.length; regionIndex++) {
            if (diagramExercise.regions[regionIndex].parentRegionKey === regionLine.regionKey) {
                addedRegionCount += 1;
            }
        }
        if (addedRegionCount > 0 || regionLine.label.children.length > 0) {
            labelAdditions.push({
                regionLine: regionLine,
                addedRegionCount: addedRegionCount,
                detailCount: regionLine.label.children.length,
            });
        }
    }
    return labelAdditions;
}

// Splits the additions, label by label in their order, into the stages after the first, each adding at
// most MAXIMUM_ADDITIONS_PER_STAGE. One label's additions always stay in one stage.
function splitIntoStages(labelAdditions: LabelAddition[]): LabelAddition[][] {
    const stages: LabelAddition[][] = [];
    let currentStage: LabelAddition[] = [];
    let currentSize = 0;
    for (let additionIndex = 0; additionIndex < labelAdditions.length; additionIndex++) {
        const labelAddition = labelAdditions[additionIndex];
        const additionSize = labelAddition.addedRegionCount + labelAddition.detailCount;
        if (currentStage.length > 0 && currentSize + additionSize > MAXIMUM_ADDITIONS_PER_STAGE) {
            stages.push(currentStage);
            currentStage = [];
            currentSize = 0;
        }
        currentStage.push(labelAddition);
        currentSize += additionSize;
    }
    if (currentStage.length > 0) {
        stages.push(currentStage);
    }
    return stages;
}

function describeStageAddition(stageAdditions: LabelAddition[], labelCount: number): string {
    let addedLabelCount = 0;
    let detailCount = 0;
    const detailLabelNames: string[] = [];
    for (let additionIndex = 0; additionIndex < stageAdditions.length; additionIndex++) {
        const labelAddition = stageAdditions[additionIndex];
        addedLabelCount += labelAddition.addedRegionCount;
        detailCount += labelAddition.detailCount;
        if (labelAddition.detailCount > 0) {
            detailLabelNames.push(labelAddition.regionLine.label.officialText);
        }
    }
    return describeAddition(addedLabelCount, detailCount, detailLabelNames, labelCount);
}

// A drawing is one card. When its labels have lines indented under them, the card grows: stage 1 has the
// labels, and each later stage asks for everything of the stage before it and adds what is indented under
// a few more labels, at most MAXIMUM_ADDITIONS_PER_STAGE at a time: the places added under them, to label
// too, and their details, to put under them. With "then type", a last stage asks for every detail typed.
function collectDiagramCards(tool: ToolDefinition, diagramExercise: DiagramExercise): DiagramCard[] {
    const firstStageLines: DiagramRegionLine[] = [];
    for (let regionIndex = 0; regionIndex < diagramExercise.regions.length; regionIndex++) {
        if (diagramExercise.regions[regionIndex].parentRegionKey.length === 0) {
            firstStageLines.push(diagramExercise.regions[regionIndex]);
        }
    }
    if (firstStageLines.length === 0) {
        return [];
    }
    const laterStages = splitIntoStages(findLabelAdditions(diagramExercise, firstStageLines));
    const stageCards: DiagramCard[] = [createDiagramCard(tool, diagramExercise, toRegionAnswers(firstStageLines), [], false)];
    const addedDescriptions: string[] = [""];
    const grownLabelKeys = new Set<string>();
    for (let stageIndex = 0; stageIndex < laterStages.length; stageIndex++) {
        const stageAdditions = laterStages[stageIndex];
        for (let additionIndex = 0; additionIndex < stageAdditions.length; additionIndex++) {
            grownLabelKeys.add(stageAdditions[additionIndex].regionLine.regionKey);
        }
        const stageRegionLines: DiagramRegionLine[] = [];
        const grownLabelLines: DiagramRegionLine[] = [];
        for (let regionIndex = 0; regionIndex < diagramExercise.regions.length; regionIndex++) {
            const regionLine = diagramExercise.regions[regionIndex];
            if (regionLine.parentRegionKey.length === 0 || grownLabelKeys.has(regionLine.parentRegionKey)) {
                stageRegionLines.push(regionLine);
            }
            if (grownLabelKeys.has(regionLine.regionKey)) {
                grownLabelLines.push(regionLine);
            }
        }
        stageCards.push(createDiagramCard(tool, diagramExercise, toRegionAnswers(stageRegionLines), toDetailGroups(grownLabelLines), false));
        addedDescriptions.push(describeStageAddition(stageAdditions, firstStageLines.length));
    }
    const lastStageCard = stageCards[stageCards.length - 1];
    if (diagramExercise.typedStage !== null && lastStageCard.details.length > 0) {
        stageCards.push(createDiagramCard(tool, diagramExercise, lastStageCard.regions, lastStageCard.details, true));
        addedDescriptions.push(TYPED_DETAILS_ADDITION);
    }
    if (stageCards.length > 1) {
        chainStages(stageCards, `${tool.fileName}:${diagramExercise.lineNumber}`, addedDescriptions);
    }
    return stageCards;
}

// Each fact with what it can be confused with, and the order in which its words become blanks.
function toFactAnswers(tool: ToolDefinition, factsExercise: FactsExercise): FactAnswer[] {
    const factAnswers: FactAnswer[] = [];
    for (let factIndex = 0; factIndex < factsExercise.facts.length; factIndex++) {
        const fact = factsExercise.facts[factIndex];
        const options = findFactOptions(tool, factsExercise, factIndex);
        const words = splitPassageWords(fact.answer.officialText);
        factAnswers.push({
            label: fact.label,
            item: toAnswerItem(fact.answer),
            wrongAnswers: options.wrongAnswers,
            otherAnswers: options.otherAnswers,
            words: words,
            hidingOrder: buildHidingOrder(words, `${fact.label} ${fact.answer.officialText}`),
        });
    }
    return factAnswers;
}

// A facts card is known by its labels and answers, in order. Its prompt, notes and wrong answers can
// change without starting it over.
function createFactsCard(tool: ToolDefinition, factsExercise: FactsExercise, factAnswers: FactAnswer[], typed: boolean): FactsCard {
    const identityParts: string[] = [tool.name];
    let wordCount = 0;
    for (let factIndex = 0; factIndex < factAnswers.length; factIndex++) {
        identityParts.push(`${factAnswers[factIndex].label} ${factAnswers[factIndex].item.officialText}`);
        wordCount += factAnswers[factIndex].words.length;
    }
    return {
        id: buildCardId(typed ? "facts-typed" : "facts", identityParts),
        kind: "facts",
        toolName: tool.name,
        prompt: typed ? typedPromptOf(factsExercise.typedStage, factsExercise.prompt) : factsExercise.prompt,
        introductionRank: 0,
        estimatedSeconds: typed ? CLOZE_CARD_BASE_SECONDS + CLOZE_CARD_SECONDS_PER_WORD * wordCount : FACTS_CARD_BASE_SECONDS + FACTS_CARD_SECONDS_PER_CHOICE * factAnswers.length,
        facts: factAnswers,
        typed: typed,
        reference: factsExercise.reference,
        note: factsExercise.note,
    };
}

// A facts card asks for each answer by choosing it among a few. With "then type", once that is known it
// grows into a card where the words of each answer are filled in.
function collectFactsCards(tool: ToolDefinition, factsExercise: FactsExercise): FactsCard[] {
    if (factsExercise.facts.length === 0) {
        return [];
    }
    const factAnswers = toFactAnswers(tool, factsExercise);
    const chosenCard = createFactsCard(tool, factsExercise, factAnswers, false);
    if (factsExercise.typedStage === null) {
        return [chosenCard];
    }
    const typedCard = createFactsCard(tool, factsExercise, factAnswers, true);
    chainStages([chosenCard, typedCard], `${tool.fileName}:${factsExercise.lineNumber}`, ["", TYPED_FACTS_ADDITION]);
    return [chosenCard, typedCard];
}

function lastWords(text: string, wordCount: number): string {
    const words = splitPassageWords(text);
    if (words.length <= wordCount) {
        return words.join(" ");
    }
    return "…" + words.slice(words.length - wordCount).join(" ");
}

// A passage's lines, with lines over about 25 words split by sentence.
function splitPassageSegments(passage: PassageText): string[] {
    const segments: string[] = [];
    for (let segmentIndex = 0; segmentIndex < passage.segments.length; segmentIndex++) {
        const pieces = splitLongSegment(passage.segments[segmentIndex]);
        for (let pieceIndex = 0; pieceIndex < pieces.length; pieceIndex++) {
            segments.push(pieces[pieceIndex]);
        }
    }
    return segments;
}

function describePart(segmentIndex: number, segmentCount: number): string {
    return segmentCount > 1 ? `part ${segmentIndex + 1} of ${segmentCount}` : "";
}

function withPartLabel(title: string, partLabel: string): string {
    return partLabel.length > 0 ? `${title} (${partLabel})` : title;
}

function collectClozeCards(tool: ToolDefinition, passage: PassageText): ClozeCard[] {
    const segments = splitPassageSegments(passage);
    const clozeCards: ClozeCard[] = [];
    for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex++) {
        const text = segments[segmentIndex];
        const words = splitPassageWords(text);
        const partLabel = describePart(segmentIndex, segments.length);
        clozeCards.push({
            id: buildCardId("cloze", [tool.name, passage.title, text]),
            kind: "cloze",
            toolName: tool.name,
            prompt: withPartLabel(passage.title, partLabel),
            introductionRank: 0,
            estimatedSeconds: CLOZE_CARD_BASE_SECONDS + CLOZE_CARD_SECONDS_PER_WORD * words.length,
            passageTitle: passage.title,
            passageReference: passage.reference,
            text: text,
            words: words,
            hidingOrder: buildHidingOrder(words, text),
            contextBefore: segmentIndex > 0 ? lastWords(segments[segmentIndex - 1], CONTEXT_WORD_COUNT) : "",
            partLabel: partLabel,
        });
    }
    return clozeCards;
}

function createExactCard(
    id: string,
    toolName: string,
    passage: PassageText,
    text: string,
    contextBefore: string,
    partLabel: string,
    isWholePassage: boolean,
    requiredCardIds: string[],
): ExactCard {
    const words = splitPassageWords(text);
    return {
        id: id,
        kind: "exact",
        toolName: toolName,
        prompt: withPartLabel(passage.title, partLabel),
        introductionRank: 0,
        estimatedSeconds: Math.round(EXACT_CARD_BASE_SECONDS + words.length * EXACT_CARD_SECONDS_PER_WORD),
        passageTitle: passage.title,
        passageReference: passage.reference,
        text: text,
        words: words,
        contextBefore: contextBefore,
        partLabel: partLabel,
        isWholePassage: isWholePassage,
        requiredCardIds: requiredCardIds,
    };
}

function collectExactCards(tool: ToolDefinition, passage: PassageText, referenceSpecs: ReferenceSpec[]): ExactCard[] {
    const exactCards: ExactCard[] = [];
    const segments = splitPassageSegments(passage);
    if (segments.length === 0) {
        return exactCards;
    }

    const segmentCardIds: string[] = [];
    for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex++) {
        const cardId = buildCardId("exact", [tool.name, passage.title, segments[segmentIndex]]);
        const contextBefore = segmentIndex > 0 ? lastWords(segments[segmentIndex - 1], CONTEXT_WORD_COUNT) : "";
        exactCards.push(createExactCard(cardId, tool.name, passage, segments[segmentIndex], contextBefore, describePart(segmentIndex, segments.length), false, []));
        segmentCardIds.push(cardId);
    }

    const fullText = segments.join(" ");
    if (segments.length > 1) {
        const wholeCardId = buildCardId("exact-whole", [tool.name, passage.title, fullText]);
        exactCards.push(createExactCard(wholeCardId, tool.name, passage, fullText, "", "whole passage", true, segmentCardIds));
    }

    if (passage.reference.length > 0) {
        const openingWords = splitPassageWords(fullText);
        const opening = openingWords.slice(0, OPENING_WORD_COUNT).join(" ") + (openingWords.length > OPENING_WORD_COUNT ? "…" : "");
        referenceSpecs.push({
            shownText: `"${opening}"`,
            reference: passage.reference,
            isItemReference: false,
            belongsToCardId: segmentCardIds[0],
            identityParts: [tool.name, "passage", passage.title],
        });
    }
    return exactCards;
}

// When all of a tool's item references sit in one chapter, item reference cards ask only for the verse.
function allItemReferencesShareOneChapter(referenceSpecs: ReferenceSpec[]): boolean {
    let sharedChapter = "";
    let itemReferenceCount = 0;
    for (let specIndex = 0; specIndex < referenceSpecs.length; specIndex++) {
        const spec = referenceSpecs[specIndex];
        if (!spec.isItemReference) {
            continue;
        }
        itemReferenceCount += 1;
        const chapterAndVerse = splitChapterAndVerse(spec.reference);
        if (chapterAndVerse === null) {
            return false;
        }
        if (sharedChapter.length === 0) {
            sharedChapter = chapterAndVerse.chapterLabel;
        } else if (sharedChapter !== chapterAndVerse.chapterLabel) {
            return false;
        }
    }
    return itemReferenceCount > 0;
}

function createReferenceCards(tool: ToolDefinition, referenceSpecs: ReferenceSpec[]): ReferenceCard[] {
    const verseOnlyForItems = allItemReferencesShareOneChapter(referenceSpecs);
    const referenceCards: ReferenceCard[] = [];
    for (let specIndex = 0; specIndex < referenceSpecs.length; specIndex++) {
        const spec = referenceSpecs[specIndex];
        const chapterAndVerse = splitChapterAndVerse(spec.reference);
        const verseOnly = verseOnlyForItems && spec.isItemReference && chapterAndVerse !== null;
        referenceCards.push({
            id: buildCardId("ref", spec.identityParts.concat([spec.reference, verseOnly ? "verse" : "full"])),
            kind: "reference",
            toolName: tool.name,
            prompt: spec.shownText,
            introductionRank: 0,
            estimatedSeconds: REFERENCE_CARD_SECONDS,
            shownText: spec.shownText,
            expectedReference: spec.reference,
            verseOnly: verseOnly,
            chapterLabel: chapterAndVerse === null ? "" : chapterAndVerse.chapterLabel,
            expectedVerse: chapterAndVerse === null ? "" : chapterAndVerse.verse,
            belongsToCardId: spec.belongsToCardId,
        });
    }
    return referenceCards;
}

function appendCards(targetCards: StudyCard[], cardsToAdd: StudyCard[]): void {
    for (let cardIndex = 0; cardIndex < cardsToAdd.length; cardIndex++) {
        targetCards.push(cardsToAdd[cardIndex]);
    }
}

function collectExerciseBlocks(tool: ToolDefinition, referenceSpecs: ReferenceSpec[]): ExerciseBlock[] {
    const exerciseBlocks: ExerciseBlock[] = [];
    for (let orderIndex = 0; orderIndex < tool.orderExercises.length; orderIndex++) {
        const orderExercise = tool.orderExercises[orderIndex];
        exerciseBlocks.push({ lineNumber: orderExercise.lineNumber, cards: collectOrderCards(tool, orderExercise) });
    }
    for (let groupsIndex = 0; groupsIndex < tool.groupsExercises.length; groupsIndex++) {
        const groupsExercise = tool.groupsExercises[groupsIndex];
        exerciseBlocks.push({ lineNumber: groupsExercise.lineNumber, cards: collectGroupsCards(tool, groupsExercise) });
    }
    for (let diagramIndex = 0; diagramIndex < tool.diagramExercises.length; diagramIndex++) {
        const diagramExercise = tool.diagramExercises[diagramIndex];
        exerciseBlocks.push({ lineNumber: diagramExercise.lineNumber, cards: collectDiagramCards(tool, diagramExercise) });
    }
    for (let factsIndex = 0; factsIndex < tool.factsExercises.length; factsIndex++) {
        const factsExercise = tool.factsExercises[factsIndex];
        exerciseBlocks.push({ lineNumber: factsExercise.lineNumber, cards: collectFactsCards(tool, factsExercise) });
    }
    for (let clozeIndex = 0; clozeIndex < tool.clozeTexts.length; clozeIndex++) {
        const passage = tool.clozeTexts[clozeIndex];
        exerciseBlocks.push({ lineNumber: passage.lineNumber, cards: collectClozeCards(tool, passage) });
    }
    for (let exactIndex = 0; exactIndex < tool.exactTexts.length; exactIndex++) {
        const passage = tool.exactTexts[exactIndex];
        exerciseBlocks.push({ lineNumber: passage.lineNumber, cards: collectExactCards(tool, passage, referenceSpecs) });
    }
    exerciseBlocks.sort((firstBlock, secondBlock) => {
        return firstBlock.lineNumber - secondBlock.lineNumber;
    });
    return exerciseBlocks;
}

// Cards come out in the order they are introduced: the exercise blocks (order, groups, diagram, facts,
// cloze and exact) in the order they appear in the file, each stage of a card that grows after the one before it. Only with "@options flashcards" do the typed
// flashcards follow: the outline from the top, keyed questions, extra cards and reference cards.
export function generateCardsForTool(tool: ToolDefinition): StudyCard[] {
    const referenceSpecs: ReferenceSpec[] = [];
    const orderedCards: StudyCard[] = [];
    const exerciseBlocks = collectExerciseBlocks(tool, referenceSpecs);
    for (let blockIndex = 0; blockIndex < exerciseBlocks.length; blockIndex++) {
        appendCards(orderedCards, exerciseBlocks[blockIndex].cards);
    }

    if (tool.generateFlashcards) {
        const flashcards: FlashcardGroups = {
            listCards: [],
            keyedCards: [],
            extraCards: [],
        };
        for (let rootIndex = 0; rootIndex < tool.outlineRoots.length; rootIndex++) {
            collectOutlineCards(tool, tool.outlineRoots[rootIndex], [], tool.outlineRoots, "", flashcards, referenceSpecs);
        }
        for (let keyedIndex = 0; keyedIndex < tool.keyedQuestions.length; keyedIndex++) {
            collectKeyedCards(tool, tool.keyedQuestions[keyedIndex], flashcards, referenceSpecs);
        }
        appendCards(orderedCards, flashcards.listCards);
        appendCards(orderedCards, flashcards.keyedCards);
        appendCards(orderedCards, flashcards.extraCards);
        appendCards(orderedCards, createReferenceCards(tool, referenceSpecs));
    }

    for (let cardIndex = 0; cardIndex < orderedCards.length; cardIndex++) {
        orderedCards[cardIndex].introductionRank = cardIndex;
    }
    return orderedCards;
}

// True for two stages of one card that grows: a later stage's details are not another list.
function isStageOfSameCard(otherCard: StudyCard, card: StudyCard): boolean {
    return otherCard.stage !== undefined && card.stage !== undefined && otherCard.stage.chainKey === card.stage.chainKey;
}

function preferenceOf(otherCard: SortingCard, card: SortingCard, deck: Deck): number {
    if (otherCard.toolName === card.toolName) {
        return 0;
    }
    const tool = deck.toolsByName[card.toolName];
    const otherTool = deck.toolsByName[otherCard.toolName];
    if (tool !== undefined && otherTool !== undefined && tool.part === otherTool.part) {
        return 1;
    }
    return 2;
}

// Items an order, groups or grown diagram card can mix in once it gets stronger: the placed items of the
// other sorting cards (never a drawing's labels), taken first from the same tool, then from tools in the
// same part of the Four Fields, then from any tool. Nothing the card itself asks for, labels included.
function collectDistractorCandidates(card: SortingCard, deck: Deck): AnswerItem[] {
    const usedKeys = new Set<string>();
    const cardItems = answerItemsOf(card);
    for (let itemIndex = 0; itemIndex < cardItems.length; itemIndex++) {
        const item = cardItems[itemIndex];
        usedKeys.add(normalizeForKey(item.officialText));
        for (let alternativeIndex = 0; alternativeIndex < item.alternatives.length; alternativeIndex++) {
            usedKeys.add(normalizeForKey(item.alternatives[alternativeIndex]));
        }
    }
    const candidates: AnswerItem[] = [];
    for (let preference = 0; preference <= 2; preference++) {
        for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
            const otherCard = deck.cards[cardIndex];
            if (!hasSortedItems(otherCard) || otherCard.id === card.id || isStageOfSameCard(otherCard, card) || preferenceOf(otherCard, card, deck) !== preference) {
                continue;
            }
            const otherItems = placedItemsOf(otherCard);
            for (let itemIndex = 0; itemIndex < otherItems.length; itemIndex++) {
                const itemKey = normalizeForKey(otherItems[itemIndex].officialText);
                if (usedKeys.has(itemKey)) {
                    continue;
                }
                usedKeys.add(itemKey);
                candidates.push(otherItems[itemIndex]);
                if (candidates.length >= MAXIMUM_DISTRACTOR_CANDIDATES) {
                    return candidates;
                }
            }
        }
    }
    return candidates;
}

export function buildDeck(tools: ToolDefinition[]): Deck {
    const deck: Deck = {
        tools: tools,
        cards: [],
        cardsById: {},
        cardsByTool: {},
        toolsByName: {},
        stageChains: {},
    };
    for (let toolIndex = 0; toolIndex < tools.length; toolIndex++) {
        const tool = tools[toolIndex];
        deck.toolsByName[tool.name] = tool;
        const toolCards = generateCardsForTool(tool);
        deck.cardsByTool[tool.name] = [];
        for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
            const card = toolCards[cardIndex];
            let uniqueId = card.id;
            let duplicateCount = 1;
            while (deck.cardsById[uniqueId] !== undefined) {
                duplicateCount += 1;
                uniqueId = `${card.id}-${duplicateCount}`;
            }
            card.id = uniqueId;
            deck.cards.push(card);
            deck.cardsById[uniqueId] = card;
            deck.cardsByTool[tool.name].push(card);
            if (card.stage !== undefined) {
                addToStageChain(deck, card.stage, uniqueId);
            }
        }
    }
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (hasSortedItems(card)) {
            card.distractorCandidates = collectDistractorCandidates(card, deck);
        }
    }
    return deck;
}

function addToStageChain(deck: Deck, stage: CardStage, cardId: string): void {
    if (deck.stageChains[stage.chainKey] === undefined) {
        const emptyChain: string[] = [];
        for (let stageIndex = 0; stageIndex < stage.stageCount; stageIndex++) {
            emptyChain.push("");
        }
        deck.stageChains[stage.chainKey] = emptyChain;
    }
    deck.stageChains[stage.chainKey][stage.stageNumber - 1] = cardId;
}
