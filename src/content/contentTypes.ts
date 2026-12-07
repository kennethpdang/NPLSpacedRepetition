export type Precision = "keyword" | "phrase";

export type ToolPart =
    | "Framework"
    | "Entry"
    | "Gospel"
    | "Discipleship"
    | "Church formation"
    | "Leadership development"
    | "Vision";

export const TOOL_PARTS: ToolPart[] = [
    "Framework",
    "Entry",
    "Gospel",
    "Discipleship",
    "Church formation",
    "Leadership development",
    "Vision",
];

export interface ContentProblem {
    lineNumber: number;
    message: string;
    severity: "error" | "warning";
}

export interface OutlineLine {
    officialText: string;
    alternatives: string[];
    note: string;
    reference: string;
    customPrompt: string;
    ordered: boolean;
    precision: Precision;
    children: OutlineLine[];
    lineNumber: number;
}

export interface KeyedQuestion {
    question: string;
    note: string;
    ordered: boolean;
    precision: Precision;
    items: OutlineLine[];
    lineNumber: number;
}

// A text learned word for word: an exact: block (first-letter typing) or a cloze: block
// (progressive fill in the blanks). Each indented line is one segment.
export interface PassageText {
    title: string;
    reference: string;
    note: string;
    segments: string[];
    lineNumber: number;
}

// An order: block. Its items are put back in order by tapping them into numbered slots.
export interface OrderExercise {
    prompt: string;
    reference: string;
    note: string;
    items: OutlineLine[];
    lineNumber: number;
}

// A groups: block. Each group is a heading line with its items indented beneath it.
// The items are shown shuffled and dropped into the slots of the group they belong to;
// with (ordered) on the block line, they must also be in order within each group.
export interface GroupsExercise {
    prompt: string;
    reference: string;
    note: string;
    ordered: boolean;
    groups: OutlineLine[];
    lineNumber: number;
}

// One label of a diagram: block, written as "regionKey: Label". A label line indented under another
// label is a place the card adds when it grows. Lines indented under a label without a place of the
// drawing are its details, kept in label.children: once the card grows, they are put under it.
export interface DiagramRegionLine {
    regionKey: string;
    label: OutlineLine;
    // The place of the label this one is indented under, or "" for a label of the card's first stage.
    parentRegionKey: string;
}

// A diagram: block. Its labels are typed onto a drawing. When some labels have lines indented
// beneath them, the block makes a card that grows: first the labels, then the labels and those lines.
export interface DiagramExercise {
    prompt: string;
    drawingName: string;
    reference: string;
    note: string;
    precision: Precision;
    regions: DiagramRegionLine[];
    lineNumber: number;
}

export interface ToolDefinition {
    fileName: string;
    name: string;
    part: ToolPart;
    status: "unverified" | "verified";
    source: string;
    generateFlashcards: boolean;
    generateNextCards: boolean;
    generateReverseCards: boolean;
    outlineRoots: OutlineLine[];
    keyedQuestions: KeyedQuestion[];
    exactTexts: PassageText[];
    clozeTexts: PassageText[];
    orderExercises: OrderExercise[];
    groupsExercises: GroupsExercise[];
    diagramExercises: DiagramExercise[];
    problems: ContentProblem[];
}

export interface ContentFile {
    fileName: string;
    text: string;
    isFromRepository: boolean;
    isEditedHere: boolean;
}
