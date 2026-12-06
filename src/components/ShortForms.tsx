import { useState } from "react";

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
