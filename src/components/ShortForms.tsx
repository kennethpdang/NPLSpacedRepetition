import { useState } from "react";
import { findDiagramLayout, listDiagramLayouts } from "../diagrams/diagramLayouts";
import { AutoGrowTextArea } from "./AutoGrowTextArea";

interface ShortFormProps {
    onAppend: (blockText: string) => void;
}

function toIndentedLines(multilineText: string): string[] {
    const indentedLines: string[] = [];
    const rawLines = multilineText.split(/\r?\n/);
    for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex++) {
        const trimmedLine = rawLines[lineIndex].trim();
        if (trimmedLine.length > 0) {
            indentedLines.push("    " + trimmedLine);
        }
    }
    return indentedLines;
}

interface ThenTypeCheckboxProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    text: string;
}

// Adds "then type" after the block: once its card is known, it grows into a card typed from memory.
function ThenTypeCheckbox(props: ThenTypeCheckboxProps) {
    return (
        <label className="checkbox-label">
            <input type="checkbox" checked={props.checked} onChange={(changeEvent) => {
                props.onChange(changeEvent.target.checked);
            }} />
            {props.text}
        </label>
    );
}

function thenTypeLine(isChecked: boolean): string {
    return isChecked ? "\nthen type" : "";
}

// The short form for a keyed question: the question, then one answer item per line.
export function KeyedQuestionForm(props: ShortFormProps) {
    const [question, setQuestion] = useState("");
    const [answers, setAnswers] = useState("");
    const [usePhrasePrecision, setUsePhrasePrecision] = useState(false);
    const answerLines = toIndentedLines(answers);
    const canAdd = question.trim().length > 0 && answerLines.length > 0;

    return (
        <div className="short-form">
            <h3>Add a keyed question</h3>
            <AutoGrowTextArea singleLine value={question} placeholder="Question" onValueChange={setQuestion} />
            <AutoGrowTextArea rows={3} value={answers} placeholder={"One answer item per line, at most 7.\nAdd | for other accepted wordings."} onValueChange={setAnswers} />
            <label className="checkbox-label">
                <input type="checkbox" checked={usePhrasePrecision} onChange={(changeEvent) => {
                    setUsePhrasePrecision(changeEvent.target.checked);
                }} />
                Phrase precision (every key word must be typed)
            </label>
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                const precisionText = usePhrasePrecision ? " {precision: phrase}" : "";
                props.onAppend(`keyed: ${question.trim()}${precisionText}\n${answerLines.join("\n")}`);
                setQuestion("");
                setAnswers("");
                setUsePhrasePrecision(false);
            }}>Add keyed question</button>
        </div>
    );
}

// The short form for an exact text: a title, an optional reference, and the text itself.
export function ExactTextForm(props: ShortFormProps) {
    const [title, setTitle] = useState("");
    const [reference, setReference] = useState("");
    const [passage, setPassage] = useState("");
    const passageLines = toIndentedLines(passage);
    const canAdd = title.trim().length > 0 && passageLines.length > 0;

    return (
        <div className="short-form">
            <h3>Add an exact text</h3>
            <AutoGrowTextArea singleLine value={title} placeholder="Title, such as John 3:16 or My testimony" onValueChange={setTitle} />
            <AutoGrowTextArea singleLine value={reference} placeholder="Bible reference (optional)" onValueChange={setReference} />
            <AutoGrowTextArea rows={4} value={passage} placeholder={"The exact text. Put each verse or sentence on its own line;\nlines over about 25 words are split automatically."} onValueChange={setPassage} />
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                const referenceText = reference.trim().length > 0 ? ` {ref: ${reference.trim()}}` : "";
                props.onAppend(`exact: ${title.trim()}${referenceText}\n${passageLines.join("\n")}`);
                setTitle("");
                setReference("");
                setPassage("");
            }}>Add exact text</button>
        </div>
    );
}

// The short form for ordered reconstruction: a prompt, then the items in their correct order.
export function OrderForm(props: ShortFormProps) {
    const [prompt, setPrompt] = useState("");
    const [items, setItems] = useState("");
    const [thenType, setThenType] = useState(false);
    const itemLines = toIndentedLines(items);
    const canAdd = prompt.trim().length > 0 && itemLines.length >= 2;

    return (
        <div className="short-form">
            <h3>Add an order exercise</h3>
            <AutoGrowTextArea singleLine value={prompt} placeholder="Prompt, such as SWORD: put the four questions in order" onValueChange={setPrompt} />
            <AutoGrowTextArea rows={4} value={items} placeholder={"The items in their correct order, one per line, at most 7."} onValueChange={setItems} />
            <ThenTypeCheckbox checked={thenType} onChange={setThenType} text="Once it is known, type the items instead of tapping them" />
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                props.onAppend(`order: ${prompt.trim()}\n${itemLines.join("\n")}${thenTypeLine(thenType)}`);
                setPrompt("");
                setItems("");
                setThenType(false);
            }}>Add order exercise</button>
        </div>
    );
}

// One group per line, written as "Heading: item, item, item".
function toGroupLines(multilineText: string): string[] {
    const groupLines: string[] = [];
    const rawLines = multilineText.split(/\r?\n/);
    for (let lineIndex = 0; lineIndex < rawLines.length; lineIndex++) {
        const colonIndex = rawLines[lineIndex].indexOf(":");
        if (colonIndex === -1) {
            continue;
        }
        const heading = rawLines[lineIndex].slice(0, colonIndex).trim();
        const itemTexts = rawLines[lineIndex].slice(colonIndex + 1).split(",");
        const itemLines: string[] = [];
        for (let itemIndex = 0; itemIndex < itemTexts.length; itemIndex++) {
            const itemText = itemTexts[itemIndex].trim();
            if (itemText.length > 0) {
                itemLines.push("        " + itemText);
            }
        }
        if (heading.length > 0 && itemLines.length > 0) {
            groupLines.push("    " + heading);
            for (let itemIndex = 0; itemIndex < itemLines.length; itemIndex++) {
                groupLines.push(itemLines[itemIndex]);
            }
        }
    }
    return groupLines;
}

function countGroupHeadings(groupLines: string[]): number {
    let headingCount = 0;
    for (let lineIndex = 0; lineIndex < groupLines.length; lineIndex++) {
        if (!groupLines[lineIndex].startsWith("        ")) {
            headingCount += 1;
        }
    }
    return headingCount;
}

// The short form for sorting into groups: a prompt, then one line per group with its items.
export function GroupsForm(props: ShortFormProps) {
    const [prompt, setPrompt] = useState("");
    const [groupsText, setGroupsText] = useState("");
    const [isOrdered, setIsOrdered] = useState(false);
    const [thenType, setThenType] = useState(false);
    const groupLines = toGroupLines(groupsText);
    const canAdd = prompt.trim().length > 0 && countGroupHeadings(groupLines) >= 2;

    return (
        <div className="short-form">
            <h3>Add a groups exercise</h3>
            <AutoGrowTextArea singleLine value={prompt} placeholder="Prompt, such as 3/3rds: put each part in its third" onValueChange={setPrompt} />
            <AutoGrowTextArea rows={4} value={groupsText} placeholder={"One group per line: the heading, a colon, then its items.\nLook back: Care, Worship, Loving accountability, Vision\nLook up: New lesson, Practice"} onValueChange={setGroupsText} />
            <label className="checkbox-label">
                <input type="checkbox" checked={isOrdered} onChange={(changeEvent) => {
                    setIsOrdered(changeEvent.target.checked);
                }} />
                The order within each group counts
            </label>
            <ThenTypeCheckbox checked={thenType} onChange={setThenType} text="Once it is known, type the items instead of dragging them" />
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                const orderedText = isOrdered ? " (ordered)" : "";
                props.onAppend(`groups: ${prompt.trim()}${orderedText}\n${groupLines.join("\n")}${thenTypeLine(thenType)}`);
                setPrompt("");
                setGroupsText("");
                setIsOrdered(false);
                setThenType(false);
            }}>Add groups exercise</button>
        </div>
    );
}

// The short form for a diagram: pick a drawing, then type the label for each of its places.
export function DiagramForm(props: ShortFormProps) {
    const layouts = listDiagramLayouts();
    const [drawingName, setDrawingName] = useState(layouts[0].drawingName);
    const [prompt, setPrompt] = useState("");
    const [labels, setLabels] = useState<Record<string, string>>({});
    const layout = findDiagramLayout(drawingName);

    const labelLines: string[] = [];
    const labelInputs = [];
    if (layout !== null) {
        for (let anchorIndex = 0; anchorIndex < layout.anchors.length; anchorIndex++) {
            const anchor = layout.anchors[anchorIndex];
            const label = labels[anchor.regionKey] === undefined ? "" : labels[anchor.regionKey];
            if (label.trim().length > 0) {
                labelLines.push(`    ${anchor.regionKey}: ${label.trim()}`);
            }
            labelInputs.push(
                <AutoGrowTextArea key={anchor.regionKey} singleLine value={label} placeholder={`${anchor.regionKey}: ${anchor.description}`} onValueChange={(text) => {
                    const updatedLabels = { ...labels };
                    updatedLabels[anchor.regionKey] = text;
                    setLabels(updatedLabels);
                }} />,
            );
        }
    }

    const drawingOptions = [];
    for (let layoutIndex = 0; layoutIndex < layouts.length; layoutIndex++) {
        drawingOptions.push(<option key={layouts[layoutIndex].drawingName} value={layouts[layoutIndex].drawingName}>{layouts[layoutIndex].title}</option>);
    }
    const canAdd = prompt.trim().length > 0 && labelLines.length > 0;

    return (
        <div className="short-form">
            <h3>Add a diagram</h3>
            <select value={drawingName} onChange={(changeEvent) => {
                setDrawingName(changeEvent.target.value);
                setLabels({});
            }}>{drawingOptions}</select>
            <AutoGrowTextArea singleLine value={prompt} placeholder="Prompt, such as Label the Four Fields" onValueChange={setPrompt} />
            {labelInputs}
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                props.onAppend(`diagram: ${prompt.trim()} {drawing: ${drawingName}}\n${labelLines.join("\n")}`);
                setPrompt("");
                setLabels({});
            }}>Add diagram</button>
        </div>
    );
}

// The short form for facts: a prompt, then one fact per line, its label, a colon and its answer. Each answer
// is chosen among the other answers under the same label, or among its own {wrong: …} answers.
export function FactsForm(props: ShortFormProps) {
    const [prompt, setPrompt] = useState("");
    const [facts, setFacts] = useState("");
    const [thenType, setThenType] = useState(true);
    const factLines = toIndentedLines(facts);
    const canAdd = prompt.trim().length > 0 && factLines.length > 0;

    return (
        <div className="short-form">
            <h3>Add facts to choose</h3>
            <AutoGrowTextArea singleLine value={prompt} placeholder="Prompt, such as Commands of Christ 2: Pray" onValueChange={setPrompt} />
            <AutoGrowTextArea rows={4} value={facts} placeholder={"One fact per line, at most 7: its label, a colon, then its answer.\nPassage: Luke 11:1-13\nWhat? Conversation with God. {wrong: A list of requests | A ritual}"} onValueChange={setFacts} />
            <ThenTypeCheckbox checked={thenType} onChange={setThenType} text="Once it is known, fill in the answers instead of choosing them" />
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                props.onAppend(`facts: ${prompt.trim()}\n${factLines.join("\n")}${thenTypeLine(thenType)}`);
                setPrompt("");
                setFacts("");
                setThenType(true);
            }}>Add facts</button>
        </div>
    );
}

// The short form for progressive cloze: a title, an optional reference, and the text itself.
export function ClozeForm(props: ShortFormProps) {
    const [title, setTitle] = useState("");
    const [reference, setReference] = useState("");
    const [passage, setPassage] = useState("");
    const passageLines = toIndentedLines(passage);
    const canAdd = title.trim().length > 0 && passageLines.length > 0;

    return (
        <div className="short-form">
            <h3>Add a fill-in text</h3>
            <AutoGrowTextArea singleLine value={title} placeholder="Title, such as John 3:16 or My testimony" onValueChange={setTitle} />
            <AutoGrowTextArea singleLine value={reference} placeholder="Bible reference (optional)" onValueChange={setReference} />
            <AutoGrowTextArea rows={4} value={passage} placeholder={"The text. Put each verse or sentence on its own line; each line is one card.\nA few words are hidden at first, and more as you get better."} onValueChange={setPassage} />
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                const referenceText = reference.trim().length > 0 ? ` {ref: ${reference.trim()}}` : "";
                props.onAppend(`cloze: ${title.trim()}${referenceText}\n${passageLines.join("\n")}`);
                setTitle("");
                setReference("");
                setPassage("");
            }}>Add fill-in text</button>
        </div>
    );
}
