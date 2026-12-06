import type { KeyedQuestion, OutlineLine, ToolDefinition } from "../content/contentTypes";
import { MAXIMUM_ITEMS_PER_CARD } from "../content/outlineParser";
import { splitLongSegment, splitPassageWords } from "../matching/exactTextMatcher";
import { splitChapterAndVerse } from "../matching/referenceMatcher";
import { buildCardId, sortedItemKeys } from "./cardIdentity";
import type { AnswerItem, Deck, ExactCard, ListCard, ReferenceCard, StudyCard } from "./cardTypes";

const LIST_CARD_SECONDS = 10;
const REFERENCE_CARD_SECONDS = 8;
const EXACT_CARD_BASE_SECONDS = 4;
const EXACT_CARD_SECONDS_PER_WORD = 0.6;
const CONTEXT_WORD_COUNT = 6;
const OPENING_WORD_COUNT = 7;

interface ReferenceSpec {
    shownText: string;
    reference: string;
    isItemReference: boolean;
    belongsToCardId: string;
    identityParts: string[];
}

interface GeneratedCards {
    listCards: StudyCard[];
    keyedCards: StudyCard[];
    extraCards: StudyCard[];
    exactCards: StudyCard[];
    referenceSpecs: ReferenceSpec[];
}

function toAnswerItem(line: OutlineLine): AnswerItem {
    return {
        officialText: line.officialText,
        alternatives: line.alternatives,
        note: line.note,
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

// More than 7 lines beneath one line are split into consecutive cards until they are grouped.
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
    generated: GeneratedCards,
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
        generated.listCards.push(createListCard(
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
        generated.referenceSpecs.push({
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
            generated.extraCards.push(createListCard(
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
            generated.extraCards.push(createListCard(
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
        collectOutlineCards(tool, line.children[childIndex], pathTexts, line.children, cardIdByChildIndex[childIndex], generated);
    }
}

function collectKeyedCards(tool: ToolDefinition, keyedQuestion: KeyedQuestion, generated: GeneratedCards): void {
    const chunks = chunkLines(keyedQuestion.items);
    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
        const chunk = chunks[chunkIndex];
        const cardId = buildCardId("keyed", [tool.name, keyedQuestion.question].concat(sortedItemKeys(officialTextsOf(chunk))));
        generated.keyedCards.push(createListCard(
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
                generated.referenceSpecs.push({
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

function lastWords(text: string, wordCount: number): string {
    const words = splitPassageWords(text);
    if (words.length <= wordCount) {
        return words.join(" ");
    }
    return "…" + words.slice(words.length - wordCount).join(" ");
}

function createExactCard(
    id: string,
    toolName: string,
    passageTitle: string,
    passageReference: string,
    text: string,
    contextBefore: string,
    partLabel: string,
    isWholePassage: boolean,
    requiredCardIds: string[],
): ExactCard {
    const words = splitPassageWords(text);
    const promptSuffix = partLabel.length > 0 ? ` (${partLabel})` : "";
    return {
        id: id,
        kind: "exact",
        toolName: toolName,
        prompt: `${passageTitle}${promptSuffix}`,
        introductionRank: 0,
        estimatedSeconds: Math.round(EXACT_CARD_BASE_SECONDS + words.length * EXACT_CARD_SECONDS_PER_WORD),
        passageTitle: passageTitle,
        passageReference: passageReference,
        text: text,
        words: words,
        contextBefore: contextBefore,
        partLabel: partLabel,
        isWholePassage: isWholePassage,
        requiredCardIds: requiredCardIds,
    };
}

function collectExactCards(tool: ToolDefinition, generated: GeneratedCards): void {
    for (let exactIndex = 0; exactIndex < tool.exactTexts.length; exactIndex++) {
        const exactText = tool.exactTexts[exactIndex];
        const segments: string[] = [];
        for (let segmentIndex = 0; segmentIndex < exactText.segments.length; segmentIndex++) {
            const pieces = splitLongSegment(exactText.segments[segmentIndex]);
            for (let pieceIndex = 0; pieceIndex < pieces.length; pieceIndex++) {
                segments.push(pieces[pieceIndex]);
            }
        }
        if (segments.length === 0) {
            continue;
        }

        const segmentCardIds: string[] = [];
        for (let segmentIndex = 0; segmentIndex < segments.length; segmentIndex++) {
            const cardId = buildCardId("exact", [tool.name, exactText.title, segments[segmentIndex]]);
            const partLabel = segments.length > 1 ? `part ${segmentIndex + 1} of ${segments.length}` : "";
            const contextBefore = segmentIndex > 0 ? lastWords(segments[segmentIndex - 1], CONTEXT_WORD_COUNT) : "";
            generated.exactCards.push(createExactCard(cardId, tool.name, exactText.title, exactText.reference, segments[segmentIndex], contextBefore, partLabel, false, []));
            segmentCardIds.push(cardId);
        }

        const fullText = segments.join(" ");
        if (segments.length > 1) {
            const wholeCardId = buildCardId("exact-whole", [tool.name, exactText.title, fullText]);
            generated.exactCards.push(createExactCard(wholeCardId, tool.name, exactText.title, exactText.reference, fullText, "", "whole passage", true, segmentCardIds));
        }

        if (exactText.reference.length > 0) {
            const openingWords = splitPassageWords(fullText);
            const opening = openingWords.slice(0, OPENING_WORD_COUNT).join(" ") + (openingWords.length > OPENING_WORD_COUNT ? "…" : "");
            generated.referenceSpecs.push({
                shownText: `"${opening}"`,
                reference: exactText.reference,
                isItemReference: false,
                belongsToCardId: segmentCardIds[0],
                identityParts: [tool.name, "passage", exactText.title],
            });
        }
    }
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

// Cards come out in the order they are introduced: a tool's outline from the top,
// then its keyed questions, optional extra cards, exact texts, and last its reference cards.
export function generateCardsForTool(tool: ToolDefinition): StudyCard[] {
    const generated: GeneratedCards = {
        listCards: [],
        keyedCards: [],
        extraCards: [],
        exactCards: [],
        referenceSpecs: [],
    };
    for (let rootIndex = 0; rootIndex < tool.outlineRoots.length; rootIndex++) {
        collectOutlineCards(tool, tool.outlineRoots[rootIndex], [], tool.outlineRoots, "", generated);
    }
    for (let keyedIndex = 0; keyedIndex < tool.keyedQuestions.length; keyedIndex++) {
        collectKeyedCards(tool, tool.keyedQuestions[keyedIndex], generated);
    }
    collectExactCards(tool, generated);

    const orderedCards: StudyCard[] = [];
    const cardGroups: StudyCard[][] = [generated.listCards, generated.keyedCards, generated.extraCards, generated.exactCards, createReferenceCards(tool, generated.referenceSpecs)];
    for (let groupIndex = 0; groupIndex < cardGroups.length; groupIndex++) {
        for (let cardIndex = 0; cardIndex < cardGroups[groupIndex].length; cardIndex++) {
            orderedCards.push(cardGroups[groupIndex][cardIndex]);
        }
    }
    for (let cardIndex = 0; cardIndex < orderedCards.length; cardIndex++) {
        orderedCards[cardIndex].introductionRank = cardIndex;
    }
    return orderedCards;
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
    return deck;
}
