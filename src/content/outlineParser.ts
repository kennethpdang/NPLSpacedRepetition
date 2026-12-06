import {
    TOOL_PARTS,
    type ContentProblem,
    type ExactText,
    type KeyedQuestion,
    type OutlineLine,
    type Precision,
    type ToolDefinition,
    type ToolPart,
} from "./contentTypes";

export const MAXIMUM_ITEMS_PER_CARD = 7;

const ORDERED_MARKER = "(ordered)";
const ANNOTATION_PATTERN = /\{\s*([a-zA-Z]+)\s*:\s*([^}]*)\}/g;
const TAB_WIDTH = 4;

interface ParsedLineText {
    wordings: string[];
    note: string;
    reference: string;
    customPrompt: string;
    ordered: boolean;
    precision: Precision;
}

interface OutlineStackEntry {
    indentation: number;
    line: OutlineLine;
}

type OpenBlock =
    | { kind: "none" }
    | { kind: "outline"; stack: OutlineStackEntry[] }
    | { kind: "keyed"; keyedQuestion: KeyedQuestion }
    | { kind: "exact"; exactText: ExactText };

function measureIndentation(rawLine: string): number {
    let indentation = 0;
    for (let characterIndex = 0; characterIndex < rawLine.length; characterIndex++) {
        const character = rawLine[characterIndex];
        if (character === " ") {
            indentation += 1;
        } else if (character === "\t") {
            indentation += TAB_WIDTH;
        } else {
            break;
        }
    }
    return indentation;
}

export function parseLineText(rawText: string, lineNumber: number, problems: ContentProblem[]): ParsedLineText {
    const parsed: ParsedLineText = {
        wordings: [],
        note: "",
        reference: "",
        customPrompt: "",
        ordered: false,
        precision: "keyword",
    };

    let remainingText = rawText.replace(ANNOTATION_PATTERN, (wholeMatch: string, annotationName: string, annotationValue: string) => {
        const annotationKey = annotationName.toLowerCase();
        const value = annotationValue.trim();
        if (annotationKey === "note") {
            parsed.note = value;
        } else if (annotationKey === "ref") {
            parsed.reference = value;
        } else if (annotationKey === "prompt") {
            parsed.customPrompt = value;
        } else if (annotationKey === "precision") {
            if (value.toLowerCase() === "phrase") {
                parsed.precision = "phrase";
            } else if (value.toLowerCase() === "keyword") {
                parsed.precision = "keyword";
            } else {
                problems.push({
                    lineNumber: lineNumber,
                    message: `Unknown precision "${value}". Use keyword or phrase.`,
                    severity: "warning",
                });
            }
        } else {
            problems.push({
                lineNumber: lineNumber,
                message: `Unknown annotation "${wholeMatch}". Known ones are note, ref, prompt and precision.`,
                severity: "warning",
            });
        }
        return " ";
    });

    if (remainingText.includes(ORDERED_MARKER)) {
        parsed.ordered = true;
        remainingText = remainingText.split(ORDERED_MARKER).join(" ");
    }

    const wordingParts = remainingText.split("|");
    for (let partIndex = 0; partIndex < wordingParts.length; partIndex++) {
        const wording = wordingParts[partIndex].replace(/\s+/g, " ").trim();
        if (wording.length > 0) {
            parsed.wordings.push(wording);
        }
    }
    return parsed;
}

function createOutlineLine(rawText: string, lineNumber: number, problems: ContentProblem[]): OutlineLine {
    const parsed = parseLineText(rawText, lineNumber, problems);
    if (parsed.wordings.length === 0) {
        problems.push({
            lineNumber: lineNumber,
            message: "This line has no text besides its annotations.",
            severity: "error",
        });
    }
    return {
        officialText: parsed.wordings.length > 0 ? parsed.wordings[0] : "(empty)",
        alternatives: parsed.wordings.slice(1),
        note: parsed.note,
        reference: parsed.reference,
        customPrompt: parsed.customPrompt,
        ordered: parsed.ordered,
        precision: parsed.precision,
        children: [],
        lineNumber: lineNumber,
    };
}

function createEmptyTool(fileName: string): ToolDefinition {
    return {
        fileName: fileName,
        name: "",
        part: "Framework",
        status: "unverified",
        source: "",
        generateNextCards: false,
        generateReverseCards: false,
        outlineRoots: [],
        keyedQuestions: [],
        exactTexts: [],
        problems: [],
    };
}

function applyHeaderLine(tool: ToolDefinition, headerText: string, lineNumber: number): void {
    const withoutMarker = headerText.slice(1).trim();
    const firstSpaceIndex = withoutMarker.search(/\s/);
    const headerName = (firstSpaceIndex === -1 ? withoutMarker : withoutMarker.slice(0, firstSpaceIndex)).toLowerCase();
    const headerValue = firstSpaceIndex === -1 ? "" : withoutMarker.slice(firstSpaceIndex).trim();

    if (headerName === "tool") {
        tool.name = headerValue;
    } else if (headerName === "part") {
        let matchedPart: ToolPart | null = null;
        for (let partIndex = 0; partIndex < TOOL_PARTS.length; partIndex++) {
            if (TOOL_PARTS[partIndex].toLowerCase() === headerValue.toLowerCase()) {
                matchedPart = TOOL_PARTS[partIndex];
            }
        }
        if (matchedPart === null) {
            tool.problems.push({
                lineNumber: lineNumber,
                message: `Unknown part "${headerValue}". Use one of: ${TOOL_PARTS.join(", ")}.`,
                severity: "warning",
            });
        } else {
            tool.part = matchedPart;
        }
    } else if (headerName === "status") {
        tool.status = headerValue.toLowerCase() === "verified" ? "verified" : "unverified";
    } else if (headerName === "source") {
        tool.source = headerValue;
    } else if (headerName === "options") {
        const optionNames = headerValue.toLowerCase().split(/[\s,]+/);
        for (let optionIndex = 0; optionIndex < optionNames.length; optionIndex++) {
            const optionName = optionNames[optionIndex];
            if (optionName === "next") {
                tool.generateNextCards = true;
            } else if (optionName === "reverse") {
                tool.generateReverseCards = true;
            } else if (optionName.length > 0) {
                tool.problems.push({
                    lineNumber: lineNumber,
                    message: `Unknown option "${optionName}". Known options are next and reverse.`,
                    severity: "warning",
                });
            }
        }
    } else {
        tool.problems.push({
            lineNumber: lineNumber,
            message: `Unknown header "@${headerName}". Known headers are @tool, @part, @status, @source and @options.`,
            severity: "warning",
        });
    }
}

function startsWithKeyword(trimmedLine: string, keyword: string): boolean {
    return trimmedLine.toLowerCase().startsWith(keyword);
}

function checkOutlineLine(line: OutlineLine, isRoot: boolean, problems: ContentProblem[]): void {
    if (isRoot && line.children.length === 0) {
        problems.push({
            lineNumber: line.lineNumber,
            message: `"${line.officialText}" has no lines beneath it, so it makes no card yet.`,
            severity: "warning",
        });
    }
    if (line.children.length > MAXIMUM_ITEMS_PER_CARD) {
        problems.push({
            lineNumber: line.lineNumber,
            message: `"${line.officialText}" has ${line.children.length} lines beneath it. Please group them into at most ${MAXIMUM_ITEMS_PER_CARD}; until then they are split into consecutive cards.`,
            severity: "warning",
        });
    }
    for (let childIndex = 0; childIndex < line.children.length; childIndex++) {
        checkOutlineLine(line.children[childIndex], false, problems);
    }
}

export function parseToolFile(fileName: string, fileText: string): ToolDefinition {
    const tool = createEmptyTool(fileName);
    const rawLines = fileText.split(/\r?\n/);
    let openBlock: OpenBlock = { kind: "none" };

    for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex++) {
        const rawLine = rawLines[lineIndex];
        const lineNumber = lineIndex + 1;
        const trimmedLine = rawLine.trim();

        if (trimmedLine.length === 0) {
            continue;
        }
        if (trimmedLine.startsWith("#")) {
            continue;
        }

        const indentation = measureIndentation(rawLine);

        if (indentation === 0) {
            if (trimmedLine.startsWith("@")) {
                applyHeaderLine(tool, trimmedLine, lineNumber);
                openBlock = { kind: "none" };
            } else if (startsWithKeyword(trimmedLine, "keyed:")) {
                const parsed = parseLineText(trimmedLine.slice("keyed:".length), lineNumber, tool.problems);
                const keyedQuestion: KeyedQuestion = {
                    question: parsed.wordings.join(" | "),
                    note: parsed.note,
                    ordered: parsed.ordered,
                    precision: parsed.precision,
                    items: [],
                    lineNumber: lineNumber,
                };
                tool.keyedQuestions.push(keyedQuestion);
                openBlock = { kind: "keyed", keyedQuestion: keyedQuestion };
            } else if (startsWithKeyword(trimmedLine, "exact:")) {
                const parsed = parseLineText(trimmedLine.slice("exact:".length), lineNumber, tool.problems);
                const exactText: ExactText = {
                    title: parsed.wordings.join(" | "),
                    reference: parsed.reference,
                    note: parsed.note,
                    segments: [],
                    lineNumber: lineNumber,
                };
                tool.exactTexts.push(exactText);
                openBlock = { kind: "exact", exactText: exactText };
            } else {
                const rootLine = createOutlineLine(trimmedLine, lineNumber, tool.problems);
                tool.outlineRoots.push(rootLine);
                openBlock = { kind: "outline", stack: [{ indentation: 0, line: rootLine }] };
            }
            continue;
        }

        if (openBlock.kind === "none") {
            tool.problems.push({
                lineNumber: lineNumber,
                message: "This indented line has no line above it to belong to.",
                severity: "error",
            });
        } else if (openBlock.kind === "keyed") {
            openBlock.keyedQuestion.items.push(createOutlineLine(trimmedLine, lineNumber, tool.problems));
        } else if (openBlock.kind === "exact") {
            openBlock.exactText.segments.push(trimmedLine);
        } else {
            const stack = openBlock.stack;
            while (stack.length > 0 && stack[stack.length - 1].indentation >= indentation) {
                stack.pop();
            }
            if (stack.length === 0) {
                tool.problems.push({
                    lineNumber: lineNumber,
                    message: "This line is indented less than the line it belongs to.",
                    severity: "error",
                });
            } else {
                const childLine = createOutlineLine(trimmedLine, lineNumber, tool.problems);
                stack[stack.length - 1].line.children.push(childLine);
                stack.push({ indentation: indentation, line: childLine });
            }
        }
    }

    if (tool.name.length === 0) {
        tool.problems.push({
            lineNumber: 1,
            message: "The file needs a line such as \"@tool SWORD\" that names the tool.",
            severity: "error",
        });
        tool.name = fileName;
    }

    for (let rootIndex = 0; rootIndex < tool.outlineRoots.length; rootIndex++) {
        checkOutlineLine(tool.outlineRoots[rootIndex], true, tool.problems);
    }
    for (let keyedIndex = 0; keyedIndex < tool.keyedQuestions.length; keyedIndex++) {
        const keyedQuestion = tool.keyedQuestions[keyedIndex];
        if (keyedQuestion.items.length === 0) {
            tool.problems.push({
                lineNumber: keyedQuestion.lineNumber,
                message: `The keyed question "${keyedQuestion.question}" has no answer items yet.`,
                severity: "warning",
            });
        }
    }
    for (let exactIndex = 0; exactIndex < tool.exactTexts.length; exactIndex++) {
        const exactText = tool.exactTexts[exactIndex];
        if (exactText.segments.length === 0) {
            tool.problems.push({
                lineNumber: exactText.lineNumber,
                message: `"${exactText.title}" has no text yet. Add it on indented lines beneath.`,
                severity: "warning",
            });
        }
    }

    return tool;
}
