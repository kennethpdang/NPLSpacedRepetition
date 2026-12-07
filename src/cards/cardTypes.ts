import type { Precision, ToolDefinition } from "../content/contentTypes";

export type CardKind = "list" | "keyed" | "next" | "reverse" | "exact" | "reference" | "order" | "groups" | "diagram" | "cloze" | "facts";

export interface AnswerItem {
    officialText: string;
    alternatives: string[];
    note: string;
    reference: string;
}

// A card that grows is one card to the learner, made of stages. Each stage is a card of its own with
// its own schedule, and holds everything of the stage before it plus the next layer of detail. A later
// stage starts once the stage before it is known, and from then on the earlier stage stops coming up.
export interface CardStage {
    chainKey: string;
    stageNumber: number;
    stageCount: number;
    // What this stage adds to the one before it, such as "15 details under the labels". Empty for stage 1.
    addedDescription: string;
}

interface CardBase {
    id: string;
    kind: CardKind;
    toolName: string;
    prompt: string;
    introductionRank: number;
    estimatedSeconds: number;
    stage?: CardStage;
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
// A typed card is the stage that follows once that is known: each item is typed into its slot.
export interface OrderCard extends CardBase {
    kind: "order";
    items: AnswerItem[];
    typed: boolean;
    reference: string;
    note: string;
    distractorCandidates: AnswerItem[];
}

// The items that belong together in one group of slots. When the group is ordered, they must also be
// in this order.
export interface SortingGroupAnswer {
    items: AnswerItem[];
    ordered: boolean;
}

export interface GroupAnswer extends SortingGroupAnswer {
    heading: AnswerItem;
}

// Sorting into groups: the items are shown shuffled and dropped into the slots of their group,
// in order within the group when the group is ordered. ordered says the whole card is in order,
// numbered on through the groups. Like an order card, it mixes in items from other lists as it
// gets stronger, and those must be left out. On a typed card, each item is typed into a slot of its group.
export interface GroupsCard extends CardBase {
    kind: "groups";
    groups: GroupAnswer[];
    ordered: boolean;
    typed: boolean;
    reference: string;
    note: string;
    distractorCandidates: AnswerItem[];
}

export interface DiagramRegionAnswer {
    regionKey: string;
    item: AnswerItem;
}

// The details that go under one label of a drawing, such as Scripture and the Holy Spirit under Authorities.
export interface DiagramDetailGroup extends SortingGroupAnswer {
    regionKey: string;
}

// Diagram reconstruction: each label is typed into its place on a drawing. A grown card also has details:
// they are shown shuffled and dragged under their labels, and like a groups card it mixes in items from
// other lists as it gets stronger. On a typed card, the details are typed under their labels instead.
export interface DiagramCard extends CardBase {
    kind: "diagram";
    drawingName: string;
    regions: DiagramRegionAnswer[];
    details: DiagramDetailGroup[];
    typed: boolean;
    precision: Precision;
    reference: string;
    note: string;
    distractorCandidates: AnswerItem[];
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

// One row of a facts card: its label, such as "Passage" or "What?", always shown, and its answer.
export interface FactAnswer {
    label: string;
    item: AnswerItem;
    // The fact's own wrong answers, offered first, and other answers to fill up the choices.
    wrongAnswers: string[];
    otherAnswers: string[];
    // The answer's words and the order in which they become blanks on a typed card.
    words: string[];
    hidingOrder: number[];
}

// Facts: a few short answers under fixed labels, in their order, such as a command's passage, what it
// is, how to do it and its practice. Each answer is chosen among a few. A typed card is the stage that
// follows once that is known: the words of each answer are filled in, more of them as it gets stronger.
export interface FactsCard extends CardBase {
    kind: "facts";
    facts: FactAnswer[];
    typed: boolean;
    reference: string;
    note: string;
}

export type StudyCard = ListCard | ExactCard | ReferenceCard | OrderCard | GroupsCard | DiagramCard | ClozeCard | FactsCard;

export interface Deck {
    tools: ToolDefinition[];
    cards: StudyCard[];
    cardsById: Record<string, StudyCard>;
    cardsByTool: Record<string, StudyCard[]>;
    toolsByName: Record<string, ToolDefinition>;
    // The card ids of each card that grows, from its first stage to its last.
    stageChains: Record<string, string[]>;
}

export function isListCard(card: StudyCard): card is ListCard {
    return card.kind === "list" || card.kind === "keyed" || card.kind === "next" || card.kind === "reverse";
}

// The cards whose items are shown shuffled and placed: order and groups cards, and drawings with details.
// Their typed stages are not among them: nothing is placed, so nothing from other lists is mixed in.
export type SortingCard = OrderCard | GroupsCard | DiagramCard;

export function hasSortedItems(card: StudyCard): card is SortingCard {
    if (card.kind === "order" || card.kind === "groups") {
        return !card.typed;
    }
    return card.kind === "diagram" && card.details.length > 0 && !card.typed;
}

// True for the typed stage of an order, groups, diagram or facts card.
export function isTypedStage(card: StudyCard): boolean {
    if (card.kind === "order" || card.kind === "groups" || card.kind === "diagram" || card.kind === "facts") {
        return card.typed;
    }
    return false;
}

function appendItems(targetItems: AnswerItem[], itemsToAdd: AnswerItem[]): void {
    for (let itemIndex = 0; itemIndex < itemsToAdd.length; itemIndex++) {
        targetItems.push(itemsToAdd[itemIndex]);
    }
}

// Every detail of a drawing's grown card, label by label.
export function detailItemsOf(card: DiagramCard): AnswerItem[] {
    const detailItems: AnswerItem[] = [];
    for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
        appendItems(detailItems, card.details[groupIndex].items);
    }
    return detailItems;
}

// The items a sorting card shows shuffled to be placed: an order card's items, a groups card's items and
// a grown drawing's details (its labels are typed, not placed).
export function placedItemsOf(card: SortingCard): AnswerItem[] {
    if (card.kind === "diagram") {
        return detailItemsOf(card);
    }
    return answerItemsOf(card);
}

// The answer items a card checks one by one, used to track which items are missed most.
export function answerItemsOf(card: StudyCard): AnswerItem[] {
    if (isListCard(card) || card.kind === "order") {
        return card.items;
    }
    if (card.kind === "groups") {
        const groupedItems: AnswerItem[] = [];
        for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
            appendItems(groupedItems, card.groups[groupIndex].items);
        }
        return groupedItems;
    }
    if (card.kind === "diagram") {
        const regionItems: AnswerItem[] = [];
        for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
            regionItems.push(card.regions[regionIndex].item);
        }
        appendItems(regionItems, detailItemsOf(card));
        return regionItems;
    }
    if (card.kind === "facts") {
        const factItems: AnswerItem[] = [];
        for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
            factItems.push(card.facts[factIndex].item);
        }
        return factItems;
    }
    return [];
}
