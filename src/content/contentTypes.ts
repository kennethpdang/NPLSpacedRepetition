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

export interface ExactText {
    title: string;
    reference: string;
    note: string;
    segments: string[];
    lineNumber: number;
}

export interface ToolDefinition {
    fileName: string;
    name: string;
    part: ToolPart;
    status: "unverified" | "verified";
    source: string;
    generateNextCards: boolean;
    generateReverseCards: boolean;
    outlineRoots: OutlineLine[];
    keyedQuestions: KeyedQuestion[];
    exactTexts: ExactText[];
    problems: ContentProblem[];
}

export interface ContentFile {
    fileName: string;
    text: string;
    isFromRepository: boolean;
    isEditedHere: boolean;
}
