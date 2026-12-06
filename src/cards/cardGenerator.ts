import type { DiagramExercise, GroupsExercise, KeyedQuestion, OrderExercise, OutlineLine, PassageText, ToolDefinition } from "../content/contentTypes";
import { MAXIMUM_ITEMS_PER_CARD } from "../content/outlineParser";
import { splitLongSegment, splitPassageWords } from "../matching/exactTextMatcher";
import { splitChapterAndVerse } from "../matching/referenceMatcher";
import { normalizeForKey } from "../matching/textNormalizer";
import { buildCardId, sortedItemKeys } from "./cardIdentity";
import {
    answerItemsOf,
    type AnswerItem,
    type ClozeCard,
    type Deck,
    type DiagramCard,
    type DiagramRegionAnswer,
    type ExactCard,
    type GroupAnswer,
    type GroupsCard,
    type ListCard,
    type OrderCard,
    type ReferenceCard,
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
const CLOZE_CARD_BASE_SECONDS = 5;
const CLOZE_CARD_SECONDS_PER_WORD = 1;
const CONTEXT_WORD_COUNT = 6;
const OPENING_WORD_COUNT = 7;
const MAXIMUM_DISTRACTOR_CANDIDATES = 6;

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

// The cards that can mix in items from other lists as they get stronger.
type SortingCard = OrderCard | GroupsCard;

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

function collectOrderCards(tool: ToolDefinition, orderExercise: OrderExercise): OrderCard[] {
    const orderCards: OrderCard[] = [];
    if (orderExercise.items.length < 2) {
        return orderCards;
    }
    const chunks = chunkLines(orderExercise.items);
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        orderCards.push({
            id: buildCardId("order", [tool.name].concat(officialTextsOf(chunk))),
            kind: "order",
            toolName: tool.name,
            prompt: addPartLabel(orderExercise.prompt, chunkIndex, chunks.length),
            introductionRank: 0,
            estimatedSeconds: ORDER_CARD_BASE_SECONDS + ORDER_CARD_SECONDS_PER_ITEM * chunk.length,
            items: toAnswerItems(chunk),
            reference: orderExercise.reference,
            note: orderExercise.note,
            distractorCandidates: [],
        });
    }
    return orderCards;
}

// A groups card is known by its headings and the items of each, so moving an item to another
// group makes a new card. Without (ordered), reordering items or groups keeps the history.
function collectGroupsCards(tool: ToolDefinition, groupsExercise: GroupsExercise): GroupsCard[] {
    const groups: GroupAnswer[] = [];
    const identityParts: string[] = [];
    let itemCount = 0;
    for (let groupIndex = 0; groupIndex < groupsExercise.groups.length; groupIndex++) {
        const groupLine = groupsExercise.groups[groupIndex];
        if (groupLine.children.length === 0) {
            continue;
        }
        groups.push({
            heading: toAnswerItem(groupLine),
            items: toAnswerItems(groupLine.children),
        });
        itemCount += groupLine.children.length;
        const itemTexts = officialTextsOf(groupLine.children);
        const itemKeys = groupsExercise.ordered ? itemTexts : sortedItemKeys(itemTexts);
        identityParts.push(normalizeForKey(groupLine.officialText) + " " + itemKeys.join(" ␞ "));
    }
    if (groups.length < 2) {
        return [];
    }
    if (!groupsExercise.ordered) {
        identityParts.sort();
    }
    return [
        {
            id: buildCardId("groups", [tool.name, groupsExercise.ordered ? "in order" : "any order"].concat(identityParts)),
            kind: "groups",
            toolName: tool.name,
            prompt: groupsExercise.prompt,
            introductionRank: 0,
            estimatedSeconds: GROUPS_CARD_BASE_SECONDS + GROUPS_CARD_SECONDS_PER_ITEM * itemCount,
            groups: groups,
            ordered: groupsExercise.ordered,
            reference: groupsExercise.reference,
            note: groupsExercise.note,
            distractorCandidates: [],
        },
    ];
}

function collectDiagramCards(tool: ToolDefinition, diagramExercise: DiagramExercise): DiagramCard[] {
    if (diagramExercise.regions.length === 0) {
        return [];
    }
    const regions: DiagramRegionAnswer[] = [];
    const identityLabels: string[] = [];
    for (let regionIndex = 0; regionIndex < diagramExercise.regions.length; regionIndex++) {
        const regionLine = diagramExercise.regions[regionIndex];
        regions.push({
            regionKey: regionLine.regionKey,
            item: toAnswerItem(regionLine.label),
        });
        identityLabels.push(`${regionLine.regionKey} ${regionLine.label.officialText}`);
    }
    return [
        {
            id: buildCardId("diagram", [tool.name, diagramExercise.drawingName].concat(sortedItemKeys(identityLabels))),
            kind: "diagram",
            toolName: tool.name,
            prompt: diagramExercise.prompt,
            introductionRank: 0,
            estimatedSeconds: DIAGRAM_CARD_BASE_SECONDS + DIAGRAM_CARD_SECONDS_PER_LABEL * regions.length,
            drawingName: diagramExercise.drawingName,
            regions: regions,
            precision: diagramExercise.precision,
            reference: diagramExercise.reference,
            note: diagramExercise.note,
        },
    ];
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

// Cards come out in the order they are introduced: the exercise blocks (order, groups, diagram,
// cloze and exact) in the order they appear in the file. Only with "@options flashcards" do the typed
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

function isSortingCard(card: StudyCard): card is SortingCard {
    return card.kind === "order" || card.kind === "groups";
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

// Items an order or groups card can mix in once it gets stronger: items of the other order and
// groups cards, taken first from the same tool, then from tools in the same part of the Four Fields,
// then from any tool.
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
            if (!isSortingCard(otherCard) || otherCard.id === card.id || preferenceOf(otherCard, card, deck) !== preference) {
                continue;
            }
            const otherItems = answerItemsOf(otherCard);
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
        }
    }
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (isSortingCard(card)) {
            card.distractorCandidates = collectDistractorCandidates(card, deck);
        }
    }
    return deck;
}
