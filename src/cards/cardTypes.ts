import type { Precision, ToolDefinition } from "../content/contentTypes";

export type CardKind = "list" | "keyed" | "next" | "reverse" | "exact" | "reference";

export interface AnswerItem {
    officialText: string;
    alternatives: string[];
    note: string;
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

export type StudyCard = ListCard | ExactCard | ReferenceCard;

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
