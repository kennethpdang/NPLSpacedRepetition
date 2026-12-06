import { useState } from "react";
import { findDiagramLayout, listDiagramLayouts } from "../diagrams/diagramLayouts";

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
            <input type="text" value={question} placeholder="Question" onChange={(changeEvent) => {
                setQuestion(changeEvent.target.value);
            }} />
            <textarea rows={3} value={answers} placeholder={"One answer item per line, at most 7.\nAdd | for other accepted wordings."} onChange={(changeEvent) => {
                setAnswers(changeEvent.target.value);
            }} />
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
            <input type="text" value={title} placeholder="Title, such as John 3:16 or My testimony" onChange={(changeEvent) => {
                setTitle(changeEvent.target.value);
            }} />
            <input type="text" value={reference} placeholder="Bible reference (optional)" onChange={(changeEvent) => {
                setReference(changeEvent.target.value);
            }} />
            <textarea rows={4} value={passage} placeholder={"The exact text. Put each verse or sentence on its own line;\nlines over about 25 words are split automatically."} onChange={(changeEvent) => {
                setPassage(changeEvent.target.value);
            }} />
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
    const itemLines = toIndentedLines(items);
    const canAdd = prompt.trim().length > 0 && itemLines.length >= 2;

    return (
        <div className="short-form">
            <h3>Add an order exercise</h3>
            <input type="text" value={prompt} placeholder="Prompt, such as SWORD: put the four questions in order" onChange={(changeEvent) => {
                setPrompt(changeEvent.target.value);
            }} />
            <textarea rows={4} value={items} placeholder={"The items in their correct order, one per line, at most 7."} onChange={(changeEvent) => {
                setItems(changeEvent.target.value);
            }} />
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                props.onAppend(`order: ${prompt.trim()}\n${itemLines.join("\n")}`);
                setPrompt("");
                setItems("");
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
    const groupLines = toGroupLines(groupsText);
    const canAdd = prompt.trim().length > 0 && countGroupHeadings(groupLines) >= 2;

    return (
        <div className="short-form">
            <h3>Add a groups exercise</h3>
            <input type="text" value={prompt} placeholder="Prompt, such as 3/3rds: put each part in its third" onChange={(changeEvent) => {
                setPrompt(changeEvent.target.value);
            }} />
            <textarea rows={4} value={groupsText} placeholder={"One group per line: the heading, a colon, then its items.\nLook back: Care, Worship, Loving accountability, Vision\nLook up: New lesson, Practice"} onChange={(changeEvent) => {
                setGroupsText(changeEvent.target.value);
            }} />
            <label className="checkbox-label">
                <input type="checkbox" checked={isOrdered} onChange={(changeEvent) => {
                    setIsOrdered(changeEvent.target.checked);
                }} />
                The order within each group counts
            </label>
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                const orderedText = isOrdered ? " (ordered)" : "";
                props.onAppend(`groups: ${prompt.trim()}${orderedText}\n${groupLines.join("\n")}`);
                setPrompt("");
                setGroupsText("");
                setIsOrdered(false);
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
                <input key={anchor.regionKey} type="text" value={label} placeholder={`${anchor.regionKey}: ${anchor.description}`} onChange={(changeEvent) => {
                    const updatedLabels = { ...labels };
                    updatedLabels[anchor.regionKey] = changeEvent.target.value;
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
            <input type="text" value={prompt} placeholder="Prompt, such as Label the Four Fields" onChange={(changeEvent) => {
                setPrompt(changeEvent.target.value);
            }} />
            {labelInputs}
            <button type="button" className="secondary-button" disabled={!canAdd} onClick={() => {
                props.onAppend(`diagram: ${prompt.trim()} {drawing: ${drawingName}}\n${labelLines.join("\n")}`);
                setPrompt("");
                setLabels({});
            }}>Add diagram</button>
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
            <input type="text" value={title} placeholder="Title, such as John 3:16 or My testimony" onChange={(changeEvent) => {
                setTitle(changeEvent.target.value);
            }} />
            <input type="text" value={reference} placeholder="Bible reference (optional)" onChange={(changeEvent) => {
                setReference(changeEvent.target.value);
            }} />
            <textarea rows={4} value={passage} placeholder={"The text. Put each verse or sentence on its own line; each line is one card.\nA few words are hidden at first, and more as you get better."} onChange={(changeEvent) => {
                setPassage(changeEvent.target.value);
            }} />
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
