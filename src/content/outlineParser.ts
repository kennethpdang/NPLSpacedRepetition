import { findDiagramLayout, findRegionAnchor, listDrawingNames, listRegionKeys } from "../diagrams/diagramLayouts";
import { normalizeForKey } from "../matching/textNormalizer";
import {
    TOOL_PARTS,
    type ContentProblem,
    type DiagramExercise,
    type DiagramRegionLine,
    type FactLine,
    type FactsExercise,
    type GroupsExercise,
    type KeyedQuestion,
    type OrderExercise,
    type OutlineLine,
    type PassageText,
    type Precision,
    type ToolDefinition,
    type ToolPart,
    type TypedStage,
} from "./contentTypes";
import { findFactOptions } from "./factOptions";

export const MAXIMUM_ITEMS_PER_CARD = 7;
// A groups exercise shows all its items at once, so it may hold more than a list, but not many more.
export const MAXIMUM_ITEMS_PER_GROUPS_CARD = 12;
// The details a drawing's grown card puts under its labels. They come once its labels are known, and
// each group of them is small, so a drawing may hold more than a groups exercise.
export const MAXIMUM_DETAILS_PER_DIAGRAM = 20;

const ORDERED_MARKER = "(ordered)";
const ANNOTATION_PATTERN = /\{\s*([a-zA-Z]+)\s*:\s*([^}]*)\}/g;
const REGION_LINE_PATTERN = /^([a-zA-Z][a-zA-Z0-9-]*)\s*:\s*(.*)$/;
// A fact: its label up to the first colon or question mark followed by a space, then its answer.
const FACT_LINE_PATTERN = /^(.+?)([?:])\s+(\S.*)$/;
// "then type", or "then type: the typed card's prompt".
const THEN_TYPE_PATTERN = /^then\s+type\s*(?::\s*(.*))?$/i;
const TAB_WIDTH = 4;

interface ParsedLineText {
    wordings: string[];
    note: string;
    reference: string;
    customPrompt: string;
    drawingName: string;
    wrongAnswers: string[];
    ordered: boolean;
    precision: Precision | null;
}

interface OutlineStackEntry {
    indentation: number;
    line: OutlineLine;
}

type OpenBlock =
    | { kind: "none" }
    | { kind: "outline"; stack: OutlineStackEntry[] }
    | { kind: "keyed"; keyedQuestion: KeyedQuestion }
    | { kind: "passage"; passage: PassageText }
    | { kind: "order"; orderExercise: OrderExercise }
    | { kind: "groups"; groupsExercise: GroupsExercise; groupIndentation: number }
    | { kind: "facts"; factsExercise: FactsExercise }
    | DiagramBlock;

// An open diagram: block. The first label sets the indentation of the labels; a line indented further
// belongs to the last label above it.
interface DiagramBlock {
    kind: "diagram";
    diagramExercise: DiagramExercise;
    labelIndentation: number;
    lastLabelRegion: DiagramRegionLine | null;
    detailIndentation: number;
}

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
        drawingName: "",
        wrongAnswers: [],
        ordered: false,
        precision: null,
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
        } else if (annotationKey === "drawing") {
            parsed.drawingName = value.toLowerCase();
        } else if (annotationKey === "wrong") {
            const wrongAnswers = value.split("|");
            for (let answerIndex = 0; answerIndex < wrongAnswers.length; answerIndex++) {
                const wrongAnswer = wrongAnswers[answerIndex].replace(/\s+/g, " ").trim();
                if (wrongAnswer.length > 0) {
                    parsed.wrongAnswers.push(wrongAnswer);
                }
            }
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
                message: `Unknown annotation "${wholeMatch}". Known ones are note, ref, prompt, precision, drawing and wrong.`,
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

function precisionOrDefault(precision: Precision | null, defaultPrecision: Precision): Precision {
    if (precision === null) {
        return defaultPrecision;
    }
    return precision;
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
        precision: precisionOrDefault(parsed.precision, "keyword"),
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
        generateFlashcards: false,
        generateNextCards: false,
        generateReverseCards: false,
        outlineRoots: [],
        keyedQuestions: [],
        exactTexts: [],
        clozeTexts: [],
        orderExercises: [],
        groupsExercises: [],
        diagramExercises: [],
        factsExercises: [],
        problems: [],
    };
}

function applyOptions(tool: ToolDefinition, optionsText: string, lineNumber: number): void {
    const optionNames = optionsText.toLowerCase().split(/[\s,]+/);
    for (let optionIndex = 0; optionIndex < optionNames.length; optionIndex++) {
        const optionName = optionNames[optionIndex];
        if (optionName === "flashcards") {
            tool.generateFlashcards = true;
        } else if (optionName === "next") {
            tool.generateNextCards = true;
        } else if (optionName === "reverse") {
            tool.generateReverseCards = true;
        } else if (optionName.length > 0) {
            tool.problems.push({
                lineNumber: lineNumber,
                message: `Unknown option "${optionName}". Known options are flashcards, next and reverse.`,
                severity: "warning",
            });
        }
    }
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
        applyOptions(tool, headerValue, lineNumber);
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

function createPassage(blockText: string, lineNumber: number, problems: ContentProblem[]): PassageText {
    const parsed = parseLineText(blockText, lineNumber, problems);
    return {
        title: parsed.wordings.join(" | "),
        reference: parsed.reference,
        note: parsed.note,
        segments: [],
        lineNumber: lineNumber,
    };
}

function createOrderExercise(blockText: string, lineNumber: number, problems: ContentProblem[]): OrderExercise {
    const parsed = parseLineText(blockText, lineNumber, problems);
    return {
        prompt: parsed.wordings.join(" | "),
        reference: parsed.reference,
        note: parsed.note,
        items: [],
        typedStage: null,
        lineNumber: lineNumber,
    };
}

function createGroupsExercise(blockText: string, lineNumber: number, problems: ContentProblem[]): GroupsExercise {
    const parsed = parseLineText(blockText, lineNumber, problems);
    return {
        prompt: parsed.wordings.join(" | "),
        reference: parsed.reference,
        note: parsed.note,
        ordered: parsed.ordered,
        groups: [],
        typedStage: null,
        lineNumber: lineNumber,
    };
}

// The first indented line of a groups: block is a group heading and sets the indentation of the
// headings after it. A line indented further is an item of the heading above it.
function addGroupsLine(openBlock: { groupsExercise: GroupsExercise; groupIndentation: number }, trimmedLine: string, indentation: number, lineNumber: number, problems: ContentProblem[]): void {
    if (openBlock.groupIndentation === -1) {
        openBlock.groupIndentation = indentation;
    }
    const groups = openBlock.groupsExercise.groups;
    if (indentation < openBlock.groupIndentation) {
        problems.push({
            lineNumber: lineNumber,
            message: "This line is indented less than the first group heading. Indent every heading the same, and its items further.",
            severity: "error",
        });
        return;
    }
    if (indentation === openBlock.groupIndentation) {
        groups.push(createOutlineLine(trimmedLine, lineNumber, problems));
        return;
    }
    groups[groups.length - 1].children.push(createOutlineLine(trimmedLine, lineNumber, problems));
}

// Diagram labels must match their whole wording unless the block says {precision: keyword}.
function createDiagramExercise(blockText: string, lineNumber: number, problems: ContentProblem[]): DiagramExercise {
    const parsed = parseLineText(blockText, lineNumber, problems);
    return {
        prompt: parsed.wordings.join(" | "),
        drawingName: parsed.drawingName,
        reference: parsed.reference,
        note: parsed.note,
        precision: precisionOrDefault(parsed.precision, "phrase"),
        regions: [],
        typedStage: null,
        lineNumber: lineNumber,
    };
}

function createFactsExercise(blockText: string, lineNumber: number, problems: ContentProblem[]): FactsExercise {
    const parsed = parseLineText(blockText, lineNumber, problems);
    return {
        prompt: parsed.wordings.join(" | "),
        reference: parsed.reference,
        note: parsed.note,
        facts: [],
        typedStage: null,
        lineNumber: lineNumber,
    };
}

// A line of a facts: block, such as "Passage: Mark 8:31-38" or "What? Conversation with God.". A label
// ending in a question mark keeps it. The answer may have other wordings after |, a {ref}, a {note}
// and {wrong: … | …} answers to choose between.
function parseFactLine(trimmedLine: string, lineNumber: number, problems: ContentProblem[]): FactLine | null {
    const parsed = parseLineText(trimmedLine, lineNumber, problems);
    if (parsed.wordings.length === 0) {
        problems.push({
            lineNumber: lineNumber,
            message: "This line has no text besides its annotations.",
            severity: "error",
        });
        return null;
    }
    const match = FACT_LINE_PATTERN.exec(parsed.wordings[0]);
    if (match === null) {
        problems.push({
            lineNumber: lineNumber,
            message: "Write each fact as its label, a colon and its answer, such as \"Passage: Mark 8:31-38\". A label may end in a question mark instead, as in \"What? Conversation with God.\"",
            severity: "error",
        });
        return null;
    }
    const labelText = match[1].trim();
    return {
        label: match[2] === "?" ? `${labelText}?` : labelText,
        answer: {
            officialText: match[3].trim(),
            alternatives: parsed.wordings.slice(1),
            note: parsed.note,
            reference: parsed.reference,
            customPrompt: "",
            ordered: false,
            precision: "keyword",
            children: [],
            lineNumber: lineNumber,
        },
        wrongAnswers: parsed.wrongAnswers,
    };
}

// The block a "then type" line adds its typed stage to: the order, groups, diagram or facts block above it.
function findTypedStageHolder(openBlock: OpenBlock): { typedStage: TypedStage | null } | null {
    if (openBlock.kind === "order") {
        return openBlock.orderExercise;
    }
    if (openBlock.kind === "groups") {
        return openBlock.groupsExercise;
    }
    if (openBlock.kind === "diagram") {
        return openBlock.diagramExercise;
    }
    if (openBlock.kind === "facts") {
        return openBlock.factsExercise;
    }
    return null;
}

// "then type" right after an order:, groups:, diagram: or facts: block: once the block's card is known,
// it grows into a card that asks for the same answers typed.
function attachTypedStage(openBlock: OpenBlock, trimmedLine: string, lineNumber: number, problems: ContentProblem[]): void {
    const match = THEN_TYPE_PATTERN.exec(trimmedLine);
    if (match === null) {
        problems.push({
            lineNumber: lineNumber,
            message: "Write \"then type\", or \"then type: \" and the typed card's prompt.",
            severity: "error",
        });
        return;
    }
    const holder = findTypedStageHolder(openBlock);
    if (holder === null) {
        problems.push({
            lineNumber: lineNumber,
            message: "\"then type\" goes right after an order:, groups:, diagram: or facts: block, unindented.",
            severity: "error",
        });
        return;
    }
    holder.typedStage = {
        prompt: match[1] === undefined ? "" : match[1].trim(),
        lineNumber: lineNumber,
    };
}

function parseRegionLine(trimmedLine: string, parentRegionKey: string, lineNumber: number, problems: ContentProblem[]): DiagramRegionLine | null {
    const match = REGION_LINE_PATTERN.exec(trimmedLine);
    if (match === null) {
        problems.push({
            lineNumber: lineNumber,
            message: "Start each label with its place in the drawing and a colon, such as \"entry: Entry\".",
            severity: "error",
        });
        return null;
    }
    return {
        regionKey: match[1].toLowerCase(),
        label: createOutlineLine(match[2], lineNumber, problems),
        parentRegionKey: parentRegionKey,
    };
}

// True when a line starts with a place of the drawing and a colon, such as "down: Came down".
function namesPlaceOfDrawing(trimmedLine: string, drawingName: string): boolean {
    const match = REGION_LINE_PATTERN.exec(trimmedLine);
    const layout = findDiagramLayout(drawingName);
    if (match === null || layout === null) {
        return false;
    }
    return findRegionAnchor(layout, match[1].toLowerCase()) !== null;
}

// The first indented line of a diagram: block is a label and sets the indentation of the labels after it.
// A line indented further belongs to the label above it, and the card shows it once it grows: a place of
// the drawing and a colon make it one more label to type, and any other line is a detail of that label,
// put under it by dragging. Details have one level; a line indented deeper still counts as one of them.
function addDiagramLine(openBlock: DiagramBlock, trimmedLine: string, indentation: number, lineNumber: number, problems: ContentProblem[]): void {
    if (openBlock.labelIndentation === -1) {
        openBlock.labelIndentation = indentation;
    }
    const diagramExercise = openBlock.diagramExercise;
    if (indentation < openBlock.labelIndentation) {
        problems.push({
            lineNumber: lineNumber,
            message: "This line is indented less than the first label. Indent every label the same, and its details further.",
            severity: "error",
        });
        return;
    }
    if (indentation === openBlock.labelIndentation) {
        const region = parseRegionLine(trimmedLine, "", lineNumber, problems);
        openBlock.lastLabelRegion = region;
        openBlock.detailIndentation = -1;
        if (region !== null) {
            diagramExercise.regions.push(region);
        }
        return;
    }
    const parentRegion = openBlock.lastLabelRegion;
    if (parentRegion === null) {
        problems.push({
            lineNumber: lineNumber,
            message: "This line is indented under a label, but there is no label above it.",
            severity: "error",
        });
        return;
    }
    if (openBlock.detailIndentation === -1) {
        openBlock.detailIndentation = indentation;
    } else if (indentation > openBlock.detailIndentation) {
        problems.push({
            lineNumber: lineNumber,
            message: `Details have one level. This line counts as another detail of "${parentRegion.label.officialText}".`,
            severity: "warning",
        });
    }
    if (namesPlaceOfDrawing(trimmedLine, diagramExercise.drawingName)) {
        const addedRegion = parseRegionLine(trimmedLine, parentRegion.regionKey, lineNumber, problems);
        if (addedRegion !== null) {
            diagramExercise.regions.push(addedRegion);
        }
        return;
    }
    parentRegion.label.children.push(createOutlineLine(trimmedLine, lineNumber, problems));
}

export function countDiagramDetails(diagramExercise: DiagramExercise): number {
    let detailCount = 0;
    for (let regionIndex = 0; regionIndex < diagramExercise.regions.length; regionIndex++) {
        detailCount += diagramExercise.regions[regionIndex].label.children.length;
    }
    return detailCount;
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

function checkOrderExercise(orderExercise: OrderExercise, problems: ContentProblem[]): void {
    if (orderExercise.items.length < 2) {
        problems.push({
            lineNumber: orderExercise.lineNumber,
            message: `"${orderExercise.prompt}" needs at least 2 items beneath it to put in order.`,
            severity: "warning",
        });
    }
    if (orderExercise.items.length > MAXIMUM_ITEMS_PER_CARD) {
        problems.push({
            lineNumber: orderExercise.lineNumber,
            message: `"${orderExercise.prompt}" has ${orderExercise.items.length} items. Please keep it to at most ${MAXIMUM_ITEMS_PER_CARD}; until then it is split into consecutive cards.`,
            severity: "warning",
        });
    }
    const seenTexts = new Set<string>();
    for (let itemIndex = 0; itemIndex < orderExercise.items.length; itemIndex++) {
        const item = orderExercise.items[itemIndex];
        const itemKey = normalizeForKey(item.officialText);
        if (seenTexts.has(itemKey)) {
            problems.push({
                lineNumber: item.lineNumber,
                message: `"${item.officialText}" appears twice, so its two places cannot be told apart.`,
                severity: "warning",
            });
        }
        seenTexts.add(itemKey);
    }
}

export function countGroupedItems(groupsExercise: GroupsExercise): number {
    let itemCount = 0;
    for (let groupIndex = 0; groupIndex < groupsExercise.groups.length; groupIndex++) {
        itemCount += groupsExercise.groups[groupIndex].children.length;
    }
    return itemCount;
}

function checkGroupsExercise(groupsExercise: GroupsExercise, problems: ContentProblem[]): void {
    let filledGroupCount = 0;
    for (let groupIndex = 0; groupIndex < groupsExercise.groups.length; groupIndex++) {
        const group = groupsExercise.groups[groupIndex];
        if (group.children.length === 0) {
            problems.push({
                lineNumber: group.lineNumber,
                message: `The group "${group.officialText}" has no items indented beneath it, so it is left out.`,
                severity: "warning",
            });
            continue;
        }
        filledGroupCount += 1;
        const seenTexts = new Set<string>();
        for (let itemIndex = 0; itemIndex < group.children.length; itemIndex++) {
            const item = group.children[itemIndex];
            const itemKey = normalizeForKey(item.officialText);
            if (seenTexts.has(itemKey)) {
                problems.push({
                    lineNumber: item.lineNumber,
                    message: `"${item.officialText}" appears twice in the group "${group.officialText}".`,
                    severity: "warning",
                });
            }
            seenTexts.add(itemKey);
        }
    }
    if (filledGroupCount < 2) {
        problems.push({
            lineNumber: groupsExercise.lineNumber,
            message: `"${groupsExercise.prompt}" needs at least 2 groups with items beneath them, so it makes no card yet.`,
            severity: "warning",
        });
    }
    const itemCount = countGroupedItems(groupsExercise);
    if (itemCount > MAXIMUM_ITEMS_PER_GROUPS_CARD) {
        problems.push({
            lineNumber: groupsExercise.lineNumber,
            message: `"${groupsExercise.prompt}" has ${itemCount} items. Please keep it to at most ${MAXIMUM_ITEMS_PER_GROUPS_CARD}, or split it into two groups exercises.`,
            severity: "warning",
        });
    }
}

function checkDiagramExercise(diagramExercise: DiagramExercise, problems: ContentProblem[]): void {
    const drawingList = listDrawingNames().join(", ");
    if (diagramExercise.drawingName.length === 0) {
        problems.push({
            lineNumber: diagramExercise.lineNumber,
            message: `"${diagramExercise.prompt}" needs a drawing, such as {drawing: four-fields}. Drawings: ${drawingList}.`,
            severity: "error",
        });
        return;
    }
    const layout = findDiagramLayout(diagramExercise.drawingName);
    if (layout === null) {
        problems.push({
            lineNumber: diagramExercise.lineNumber,
            message: `Unknown drawing "${diagramExercise.drawingName}". Drawings: ${drawingList}.`,
            severity: "error",
        });
        return;
    }
    if (diagramExercise.regions.length === 0) {
        problems.push({
            lineNumber: diagramExercise.lineNumber,
            message: `"${diagramExercise.prompt}" has no labels yet. Add them on indented lines, such as "${layout.anchors[0].regionKey}: …".`,
            severity: "warning",
        });
    }
    const seenKeys = new Set<string>();
    for (let regionIndex = 0; regionIndex < diagramExercise.regions.length; regionIndex++) {
        const region = diagramExercise.regions[regionIndex];
        if (findRegionAnchor(layout, region.regionKey) === null) {
            problems.push({
                lineNumber: region.label.lineNumber,
                message: `"${region.regionKey}" is not a place in the ${layout.drawingName} drawing. Its places are: ${listRegionKeys(layout).join(", ")}.`,
                severity: "error",
            });
        } else if (seenKeys.has(region.regionKey)) {
            problems.push({
                lineNumber: region.label.lineNumber,
                message: `"${region.regionKey}" is labelled twice in this diagram.`,
                severity: "error",
            });
        }
        seenKeys.add(region.regionKey);
        if (region.label.children.length > MAXIMUM_ITEMS_PER_CARD) {
            problems.push({
                lineNumber: region.label.lineNumber,
                message: `"${region.label.officialText}" has ${region.label.children.length} details under it. Please keep it to at most ${MAXIMUM_ITEMS_PER_CARD}.`,
                severity: "warning",
            });
        }
    }
    const detailCount = countDiagramDetails(diagramExercise);
    if (diagramExercise.typedStage !== null && detailCount === 0) {
        problems.push({
            lineNumber: diagramExercise.typedStage.lineNumber,
            message: `"then type" types the details under a drawing's labels, and "${diagramExercise.prompt}" has none. Its labels are typed already.`,
            severity: "warning",
        });
    }
    if (detailCount > MAXIMUM_DETAILS_PER_DIAGRAM) {
        problems.push({
            lineNumber: diagramExercise.lineNumber,
            message: `"${diagramExercise.prompt}" has ${detailCount} details under its labels. Please keep it to at most ${MAXIMUM_DETAILS_PER_DIAGRAM}, so its grown card stays quick to answer.`,
            severity: "warning",
        });
    }
}

function checkFactsExercise(tool: ToolDefinition, factsExercise: FactsExercise, problems: ContentProblem[]): void {
    if (factsExercise.facts.length === 0) {
        problems.push({
            lineNumber: factsExercise.lineNumber,
            message: `"${factsExercise.prompt}" has no facts yet. Add them on indented lines, such as "Passage: Mark 8:31-38".`,
            severity: "warning",
        });
    }
    if (factsExercise.facts.length > MAXIMUM_ITEMS_PER_CARD) {
        problems.push({
            lineNumber: factsExercise.lineNumber,
            message: `"${factsExercise.prompt}" has ${factsExercise.facts.length} facts. Please keep it to at most ${MAXIMUM_ITEMS_PER_CARD}, or split it into two facts: blocks.`,
            severity: "warning",
        });
    }
    const seenLabels = new Set<string>();
    for (let factIndex = 0; factIndex < factsExercise.facts.length; factIndex++) {
        const fact = factsExercise.facts[factIndex];
        const labelKey = normalizeForKey(fact.label);
        if (seenLabels.has(labelKey)) {
            problems.push({
                lineNumber: fact.answer.lineNumber,
                message: `The label "${fact.label}" appears twice in "${factsExercise.prompt}".`,
                severity: "warning",
            });
        }
        seenLabels.add(labelKey);
        const options = findFactOptions(tool, factsExercise, factIndex);
        if (options.wrongAnswers.length + options.otherAnswers.length === 0) {
            problems.push({
                lineNumber: fact.answer.lineNumber,
                message: `"${fact.label}" has nothing to choose between. Add wrong answers to choose from, such as {wrong: … | …}.`,
                severity: "warning",
            });
        }
    }
}

function checkPassages(passages: PassageText[], problems: ContentProblem[]): void {
    for (let passageIndex = 0; passageIndex < passages.length; passageIndex++) {
        const passage = passages[passageIndex];
        if (passage.segments.length === 0) {
            problems.push({
                lineNumber: passage.lineNumber,
                message: `"${passage.title}" has no text yet. Add it on indented lines beneath.`,
                severity: "warning",
            });
        }
    }
}

function checkTool(tool: ToolDefinition): void {
    if (tool.name.length === 0) {
        tool.problems.push({
            lineNumber: 1,
            message: "The file needs a line such as \"@tool SWORD\" that names the tool.",
            severity: "error",
        });
        tool.name = tool.fileName;
    }
    if ((tool.generateNextCards || tool.generateReverseCards) && !tool.generateFlashcards) {
        tool.problems.push({
            lineNumber: 1,
            message: "The next and reverse options add to the typed flashcards, so they only work together with the flashcards option.",
            severity: "warning",
        });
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
    for (let orderIndex = 0; orderIndex < tool.orderExercises.length; orderIndex++) {
        checkOrderExercise(tool.orderExercises[orderIndex], tool.problems);
    }
    for (let groupsIndex = 0; groupsIndex < tool.groupsExercises.length; groupsIndex++) {
        checkGroupsExercise(tool.groupsExercises[groupsIndex], tool.problems);
    }
    for (let diagramIndex = 0; diagramIndex < tool.diagramExercises.length; diagramIndex++) {
        checkDiagramExercise(tool.diagramExercises[diagramIndex], tool.problems);
    }
    for (let factsIndex = 0; factsIndex < tool.factsExercises.length; factsIndex++) {
        checkFactsExercise(tool, tool.factsExercises[factsIndex], tool.problems);
    }
    checkPassages(tool.exactTexts, tool.problems);
    checkPassages(tool.clozeTexts, tool.problems);
}

// An unindented line either is a header (@tool), starts a block (keyed:, exact:, cloze:, order:,
// groups:, diagram:, facts:) or starts an outline. Indented lines belong to the block or outline above them.
// A "then type" line is handled before this, since it adds to the block above it.
function openBlockAt(tool: ToolDefinition, trimmedLine: string, lineNumber: number): OpenBlock {
    if (trimmedLine.startsWith("@")) {
        applyHeaderLine(tool, trimmedLine, lineNumber);
        return { kind: "none" };
    }
    if (startsWithKeyword(trimmedLine, "keyed:")) {
        const parsed = parseLineText(trimmedLine.slice("keyed:".length), lineNumber, tool.problems);
        const keyedQuestion: KeyedQuestion = {
            question: parsed.wordings.join(" | "),
            note: parsed.note,
            ordered: parsed.ordered,
            precision: precisionOrDefault(parsed.precision, "keyword"),
            items: [],
            lineNumber: lineNumber,
        };
        tool.keyedQuestions.push(keyedQuestion);
        return { kind: "keyed", keyedQuestion: keyedQuestion };
    }
    if (startsWithKeyword(trimmedLine, "exact:")) {
        const passage = createPassage(trimmedLine.slice("exact:".length), lineNumber, tool.problems);
        tool.exactTexts.push(passage);
        return { kind: "passage", passage: passage };
    }
    if (startsWithKeyword(trimmedLine, "cloze:")) {
        const passage = createPassage(trimmedLine.slice("cloze:".length), lineNumber, tool.problems);
        tool.clozeTexts.push(passage);
        return { kind: "passage", passage: passage };
    }
    if (startsWithKeyword(trimmedLine, "order:")) {
        const orderExercise = createOrderExercise(trimmedLine.slice("order:".length), lineNumber, tool.problems);
        tool.orderExercises.push(orderExercise);
        return { kind: "order", orderExercise: orderExercise };
    }
    if (startsWithKeyword(trimmedLine, "groups:")) {
        const groupsExercise = createGroupsExercise(trimmedLine.slice("groups:".length), lineNumber, tool.problems);
        tool.groupsExercises.push(groupsExercise);
        return { kind: "groups", groupsExercise: groupsExercise, groupIndentation: -1 };
    }
    if (startsWithKeyword(trimmedLine, "diagram:")) {
        const diagramExercise = createDiagramExercise(trimmedLine.slice("diagram:".length), lineNumber, tool.problems);
        tool.diagramExercises.push(diagramExercise);
        return { kind: "diagram", diagramExercise: diagramExercise, labelIndentation: -1, lastLabelRegion: null, detailIndentation: -1 };
    }
    if (startsWithKeyword(trimmedLine, "facts:")) {
        const factsExercise = createFactsExercise(trimmedLine.slice("facts:".length), lineNumber, tool.problems);
        tool.factsExercises.push(factsExercise);
        return { kind: "facts", factsExercise: factsExercise };
    }
    const rootLine = createOutlineLine(trimmedLine, lineNumber, tool.problems);
    tool.outlineRoots.push(rootLine);
    return { kind: "outline", stack: [{ indentation: 0, line: rootLine }] };
}

function addOutlineChild(stack: OutlineStackEntry[], trimmedLine: string, indentation: number, lineNumber: number, problems: ContentProblem[]): void {
    while (stack.length > 0 && stack[stack.length - 1].indentation >= indentation) {
        stack.pop();
    }
    if (stack.length === 0) {
        problems.push({
            lineNumber: lineNumber,
            message: "This line is indented less than the line it belongs to.",
            severity: "error",
        });
        return;
    }
    const childLine = createOutlineLine(trimmedLine, lineNumber, problems);
    stack[stack.length - 1].line.children.push(childLine);
    stack.push({ indentation: indentation, line: childLine });
}

export function parseToolFile(fileName: string, fileText: string): ToolDefinition {
    const tool = createEmptyTool(fileName);
    const rawLines = fileText.split(/\r?\n/);
    let openBlock: OpenBlock = { kind: "none" };

    for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex++) {
        const rawLine = rawLines[lineIndex];
        const lineNumber = lineIndex + 1;
        const trimmedLine = rawLine.trim();

        if (trimmedLine.length === 0 || trimmedLine.startsWith("#")) {
            continue;
        }

        const indentation = measureIndentation(rawLine);
        if (indentation === 0) {
            if (/^then(\s|$)/i.test(trimmedLine)) {
                attachTypedStage(openBlock, trimmedLine, lineNumber, tool.problems);
                openBlock = { kind: "none" };
            } else {
                openBlock = openBlockAt(tool, trimmedLine, lineNumber);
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
        } else if (openBlock.kind === "passage") {
            openBlock.passage.segments.push(trimmedLine);
        } else if (openBlock.kind === "order") {
            openBlock.orderExercise.items.push(createOutlineLine(trimmedLine, lineNumber, tool.problems));
        } else if (openBlock.kind === "groups") {
            addGroupsLine(openBlock, trimmedLine, indentation, lineNumber, tool.problems);
        } else if (openBlock.kind === "diagram") {
            addDiagramLine(openBlock, trimmedLine, indentation, lineNumber, tool.problems);
        } else if (openBlock.kind === "facts") {
            const fact = parseFactLine(trimmedLine, lineNumber, tool.problems);
            if (fact !== null) {
                openBlock.factsExercise.facts.push(fact);
            }
        } else {
            addOutlineChild(openBlock.stack, trimmedLine, indentation, lineNumber, tool.problems);
        }
    }

    checkTool(tool);
    return tool;
}
