import type { Precision, ToolDefinition } from "../content/contentTypes";

export type CardKind = "list" | "keyed" | "next" | "reverse" | "exact" | "reference" | "order" | "diagram" | "cloze";

export interface AnswerItem {
    officialText: string;
    alternatives: string[];
    note: string;
    reference: string;
}

interface CardBase {
    id: string;
    kind: CardKind;
    toolName: string;
    prompt: string;
    introductionRank: number;
    estimatedSeconds: number;
}

// List recall, keyed questions, and the optional "what comes next?" and reverse cards
// are all graded the same way: a fixed list of answer items matched by key words.
// They are the typed flashcards, made only when a tool file has "@options flashcards".
export interface ListCard extends CardBase {
    kind: "list" | "keyed" | "next" | "reverse";
    items: AnswerItem[];
    contrastItems: AnswerItem[];
    ordered: boolean;
    precision: Precision;
}

export interface ExactCard extends CardBase {
    kind: "exact";
    passageTitle: string;
    passageReference: string;
    text: string;
    words: string[];
    contextBefore: string;
    partLabel: string;
    isWholePassage: boolean;
    requiredCardIds: string[];
}

export interface ReferenceCard extends CardBase {
    kind: "reference";
    shownText: string;
    expectedReference: string;
    verseOnly: boolean;
    chapterLabel: string;
    expectedVerse: string;
    belongsToCardId: string;
}

// Ordered reconstruction: the items are shown shuffled and tapped into numbered slots.
// As the card gets stronger, items from other lists are mixed in and must be left out.
export interface OrderCard extends CardBase {
    kind: "order";
    items: AnswerItem[];
    reference: string;
    note: string;
    distractorCandidates: AnswerItem[];
}

export interface DiagramRegionAnswer {
    regionKey: string;
    item: AnswerItem;
}

// Diagram reconstruction: each label is typed into its place on a drawing.
export interface DiagramCard extends CardBase {
    kind: "diagram";
    drawingName: string;
    regions: DiagramRegionAnswer[];
    precision: Precision;
    reference: string;
    note: string;
}

// Progressive cloze: some words of the text are blanks, and more become blanks as the card gets stronger.
// hidingOrder lists the word positions in the order they are hidden.
export interface ClozeCard extends CardBase {
    kind: "cloze";
    passageTitle: string;
    passageReference: string;
    text: string;
    words: string[];
    hidingOrder: number[];
    contextBefore: string;
    partLabel: string;
}

export type StudyCard = ListCard | ExactCard | ReferenceCard | OrderCard | DiagramCard | ClozeCard;

export interface Deck {
    tools: ToolDefinition[];
    cards: StudyCard[];
    cardsById: Record<string, StudyCard>;
    cardsByTool: Record<string, StudyCard[]>;
    toolsByName: Record<string, ToolDefinition>;
}

export function isListCard(card: StudyCard): card is ListCard {
    return card.kind === "list" || card.kind === "keyed" || card.kind === "next" || card.kind === "reverse";
}

// The answer items a card checks one by one, used to track which items are missed most.
export function answerItemsOf(card: StudyCard): AnswerItem[] {
    if (isListCard(card) || card.kind === "order") {
        return card.items;
    }
    if (card.kind === "diagram") {
        const regionItems: AnswerItem[] = [];
        for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
            regionItems.push(card.regions[regionIndex].item);
        }
        return regionItems;
    }
    return [];
}
