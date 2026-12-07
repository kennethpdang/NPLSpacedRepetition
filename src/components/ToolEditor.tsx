import { useEffect, useState } from "react";
import { generateCardsForTool } from "../cards/cardGenerator";
import { answerItemsOf, isTypedStage, type AnswerItem, type DiagramCard, type StudyCard } from "../cards/cardTypes";
import type { ContentFile, ToolDefinition } from "../content/contentTypes";
import { parseToolFile } from "../content/outlineParser";
import type { CardCorrections, ItemCorrections } from "../matching/listMatcher";
import type { StageStatus } from "../scheduling/cardStages";
import type { CardProgress, UserData } from "../storage/userDataStore";
import { downloadTextFile } from "./fileDownload";
import { ClozeForm, DiagramForm, ExactTextForm, FactsForm, GroupsForm, KeyedQuestionForm, OrderForm } from "./ShortForms";

const AUTOSAVE_DELAY_MILLISECONDS = 700;

interface ToolEditorProps {
    contentFile: ContentFile;
    repositoryText: string | undefined;
    savedCards: StudyCard[];
    userData: UserData;
    stageStatus: StageStatus;
    onSaveText: (fileName: string, text: string) => void;
    onResetText: (fileName: string) => void;
    onDeleteFile: (fileName: string) => void;
    onConfirmTool: (toolName: string, isConfirmed: boolean) => void;
    onCardFlags: (cardId: string, changes: Partial<Pick<CardProgress, "suspended" | "deleted">>) => void;
    onCorrectionsChange: (cardId: string, corrections: CardCorrections) => void;
    onClose: () => void;
}

// Where a stage of a card that grows stands, or "" for a card in play or one that does not grow.
function describeStageState(card: StudyCard, stageStatus: StageStatus): string {
    if (card.stage === undefined) {
        return "";
    }
    if (stageStatus.grownCardIds.has(card.id)) {
        return `Grown into stage ${card.stage.stageNumber + 1}`;
    }
    if (stageStatus.readyCardIds.has(card.id)) {
        return "Ready: comes up as a new card";
    }
    if (stageStatus.waitingCardIds.has(card.id)) {
        return `Starts once stage ${card.stage.stageNumber - 1} is known`;
    }
    return "";
}

function describeCardState(card: StudyCard, progress: CardProgress | undefined, stageStatus: StageStatus): string {
    if (progress !== undefined && progress.deleted) {
        return "Deleted";
    }
    if (progress !== undefined && progress.suspended) {
        return "Suspended";
    }
    const stageState = describeStageState(card, stageStatus);
    if (stageState.length > 0) {
        return stageState;
    }
    if (progress === undefined || progress.fsrsCard === null) {
        return "New";
    }
    return `Due ${new Date(progress.fsrsCard.due).toLocaleDateString()}`;
}

function describeKind(card: StudyCard): string {
    const kindName = isTypedStage(card) ? `${card.kind}, typed` : card.kind;
    if (card.stage === undefined) {
        return kindName;
    }
    return `${kindName} · stage ${card.stage.stageNumber} of ${card.stage.stageCount}`;
}

function joinItemTexts(items: AnswerItem[], ordered: boolean): string {
    const itemTexts: string[] = [];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
        itemTexts.push(items[itemIndex].officialText);
    }
    return itemTexts.join(ordered ? " → " : ", ");
}

// Each label of a drawing, followed by its details when the card has grown.
function describeDiagramAnswer(card: DiagramCard): string {
    const regionTexts: string[] = [];
    for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
        const region = card.regions[regionIndex];
        let regionText = region.item.officialText;
        for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
            const detailGroup = card.details[groupIndex];
            if (detailGroup.regionKey === region.regionKey) {
                regionText = `${regionText}: ${joinItemTexts(detailGroup.items, detailGroup.ordered)}`;
            }
        }
        regionTexts.push(regionText);
    }
    return regionTexts.join(card.details.length > 0 ? " · " : "; ");
}

function describeAnswer(card: StudyCard): string {
    if (card.kind === "reference") {
        return card.verseOnly ? `${card.chapterLabel}:${card.expectedVerse}` : card.expectedReference;
    }
    if (card.kind === "exact" || card.kind === "cloze") {
        return `${card.words.length} words`;
    }
    if (card.kind === "groups") {
        const groupTexts: string[] = [];
        for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
            const group = card.groups[groupIndex];
            groupTexts.push(`${group.heading.officialText}: ${joinItemTexts(group.items, group.ordered)}`);
        }
        return groupTexts.join(" · ");
    }
    if (card.kind === "diagram") {
        return describeDiagramAnswer(card);
    }
    if (card.kind === "facts") {
        const factTexts: string[] = [];
        for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
            const fact = card.facts[factIndex];
            const separator = fact.label.endsWith("?") ? " " : ": ";
            factTexts.push(`${fact.label}${separator}${fact.item.officialText}`);
        }
        return factTexts.join(" · ");
    }
    const items = answerItemsOf(card);
    const texts: string[] = [];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
        texts.push(items[itemIndex].officialText);
    }
    return texts.join(card.kind === "order" ? " → " : "; ");
}

function hasGrowingCard(cards: StudyCard[]): boolean {
    for (let cardIndex = 0; cardIndex < cards.length; cardIndex++) {
        if (cards[cardIndex].stage !== undefined) {
            return true;
        }
    }
    return false;
}

function hasFlashcardContent(tool: ToolDefinition): boolean {
    return tool.outlineRoots.length > 0 || tool.keyedQuestions.length > 0;
}

export function ToolEditor(props: ToolEditorProps) {
    const [draftText, setDraftText] = useState(props.contentFile.text);
    const [saveStatus, setSaveStatus] = useState("");
    const draftTool = parseToolFile(props.contentFile.fileName, draftText);
    const draftCards = generateCardsForTool(draftTool);
    let errorCount = 0;
    for (let problemIndex = 0; problemIndex < draftTool.problems.length; problemIndex++) {
        if (draftTool.problems[problemIndex].severity === "error") {
            errorCount += 1;
        }
    }

    // Edits save themselves shortly after typing stops, so a pasted outline needs no further steps.
    useEffect(() => {
        if (draftText === props.contentFile.text) {
            return;
        }
        if (errorCount > 0) {
            setSaveStatus("Not saved: fix the errors below.");
            return;
        }
        setSaveStatus("Saving…");
        const timerId = window.setTimeout(() => {
            props.onSaveText(props.contentFile.fileName, draftText);
            setSaveStatus("Saved on this device.");
        }, AUTOSAVE_DELAY_MILLISECONDS);
        return () => {
            window.clearTimeout(timerId);
        };
    }, [draftText, errorCount, props]);

    function appendBlock(blockText: string): void {
        const separator = draftText.endsWith("\n") ? "\n" : "\n\n";
        setDraftText(draftText + separator + blockText + "\n");
    }

    const isConfirmed = draftTool.status === "verified" || props.userData.confirmedTools[draftTool.name] === true;

    const problemRows = [];
    for (let problemIndex = 0; problemIndex < draftTool.problems.length; problemIndex++) {
        const problem = draftTool.problems[problemIndex];
        problemRows.push(
            <li key={problemIndex} className={problem.severity === "error" ? "problem error" : "problem warning"}>
                Line {problem.lineNumber}: {problem.message}
            </li>,
        );
    }

    const cardRows = [];
    for (let cardIndex = 0; cardIndex < props.savedCards.length; cardIndex++) {
        const card = props.savedCards[cardIndex];
        const progress = props.userData.cardProgress[card.id];
        const isSuspended = progress !== undefined && progress.suspended;
        const isDeleted = progress !== undefined && progress.deleted;
        const failCount = progress === undefined ? 0 : progress.failCount;
        const correctionRows = [];
        const cardCorrections = props.userData.corrections[card.id];
        if (cardCorrections !== undefined) {
            const itemKeys = Object.keys(cardCorrections);
            for (let keyIndex = 0; keyIndex < itemKeys.length; keyIndex++) {
                const itemKey = itemKeys[keyIndex];
                const itemCorrections = cardCorrections[itemKey];
                const correctionKinds: Array<keyof ItemCorrections> = ["acceptedWords", "rejectedWords"];
                for (let kindIndex = 0; kindIndex < correctionKinds.length; kindIndex++) {
                    const correctionKind = correctionKinds[kindIndex];
                    const words = itemCorrections[correctionKind];
                    for (let wordIndex = 0; wordIndex < words.length; wordIndex++) {
                        const word = words[wordIndex];
                        correctionRows.push(
                            <li key={`${itemKey}-${correctionKind}-${word}`}>
                                {correctionKind === "acceptedWords" ? "Accepts" : "Never accepts"} "{word}" for "{itemKey}"
                                <button type="button" className="link-button" onClick={() => {
                                    const updated: CardCorrections = JSON.parse(JSON.stringify(cardCorrections)) as CardCorrections;
                                    const remaining: string[] = [];
                                    for (let remainingIndex = 0; remainingIndex < updated[itemKey][correctionKind].length; remainingIndex++) {
                                        if (updated[itemKey][correctionKind][remainingIndex] !== word) {
                                            remaining.push(updated[itemKey][correctionKind][remainingIndex]);
                                        }
                                    }
                                    updated[itemKey][correctionKind] = remaining;
                                    props.onCorrectionsChange(card.id, updated);
                                }}>remove</button>
                            </li>,
                        );
                    }
                }
            }
        }
        cardRows.push(
            <li key={card.id} className={isDeleted || isSuspended ? "card-row inactive" : "card-row"}>
                <div className="card-row-main">
                    <span className="card-row-kind">{describeKind(card)}</span>
                    <span className="card-row-prompt">{card.prompt}</span>
                    <span className="card-row-answer">{describeAnswer(card)}</span>
                    <span className="card-row-state">
                        {describeCardState(card, progress, props.stageStatus)}
                        {failCount >= 4 ? ` · missed ${failCount} times: consider splitting` : ""}
                    </span>
                </div>
                {correctionRows.length > 0 ? <ul className="correction-list">{correctionRows}</ul> : null}
                <div className="card-row-actions">
                    <button type="button" className="link-button" onClick={() => {
                        props.onCardFlags(card.id, {
                            suspended: !isSuspended,
                        });
                    }}>{isSuspended ? "Unsuspend" : "Suspend"}</button>
                    <button type="button" className="link-button" onClick={() => {
                        props.onCardFlags(card.id, {
                            deleted: !isDeleted,
                        });
                    }}>{isDeleted ? "Restore" : "Delete"}</button>
                </div>
            </li>,
        );
    }

    return (
        <div className="tool-editor">
            <button type="button" className="back-button" onClick={props.onClose}>← All tools</button>
            <section className="card editor-heading">
                <p className="eyebrow">{draftTool.part}</p>
                <h1 className="editor-title">{draftTool.name}</h1>
                <div className="badge-row">
                    <span className={isConfirmed ? "badge confirmed" : "badge unverified"}>{isConfirmed ? "Confirmed" : "Unverified"}</span>
                    {props.contentFile.isEditedHere ? <span className="badge edited">Edited on this device</span> : null}
                </div>
                {draftTool.source.length > 0 ? <p className="small-print">Source: {draftTool.source}</p> : null}
                <div className="button-row wrap">
                    {draftTool.status !== "verified" ? (
                        <button type="button" className="secondary-button" onClick={() => {
                            props.onConfirmTool(draftTool.name, !isConfirmed);
                        }}>{isConfirmed ? "Mark unverified" : "Confirm: matches my team's wording"}</button>
                    ) : null}
                    <button type="button" className="secondary-button" onClick={() => {
                        downloadTextFile(props.contentFile.fileName, draftText, "text/plain");
                    }}>Download file</button>
                    {props.contentFile.isEditedHere && props.repositoryText !== undefined ? (
                        <button type="button" className="secondary-button" onClick={() => {
                            props.onResetText(props.contentFile.fileName);
                            setDraftText(props.repositoryText === undefined ? draftText : props.repositoryText);
                        }}>Reset to the repository version</button>
                    ) : null}
                    {!props.contentFile.isFromRepository ? (
                        <button type="button" className="secondary-button danger" onClick={() => {
                            props.onDeleteFile(props.contentFile.fileName);
                        }}>Delete this tool</button>
                    ) : null}
                </div>
            </section>

            <section className="card">
                <h2 className="card-title">Exercises</h2>
                <p className="small-print">
                    Each block is one exercise, with its lines indented beneath it: "order:" lists items in their correct order,
                    "groups:" lists group headings with their items indented beneath each (add "(ordered)" when the order within a
                    group counts), "diagram:" labels a drawing ("entry: Entry"), "facts:" lists answers under labels to choose
                    ("Passage: Mark 8:31-38"), and "cloze:" holds text to fill in, one card per line.
                    Lines indented under a diagram label make the card grow: once its labels are known, it comes back with those details
                    to drag under their labels. A "then type" line right after an order, groups, diagram or facts block makes it grow
                    once more: what was placed or chosen is typed. On a line, "|" adds another accepted wording, {"{note: …}"} adds a note,
                    {"{ref: …}"} a Bible reference and {"{wrong: … | …}"} wrong answers to choose from.
                    Edits save on this device; use Download file to copy them into content/tools in the repository.
                </p>
                {hasFlashcardContent(draftTool) && !draftTool.generateFlashcards ? (
                    <p className="notice">
                        The outline and keyed questions in this file make no cards for now. Add the line "@options flashcards" to practise them as typed flashcards.
                    </p>
                ) : null}
                <textarea className="outline-editor" rows={16} value={draftText} spellCheck={false} onChange={(changeEvent) => {
                    setDraftText(changeEvent.target.value);
                }} />
                <p className="save-status">
                    {saveStatus} {draftCards.length} {draftCards.length === 1 ? "card" : "cards"} from this text{hasGrowingCard(draftCards) ? ", counting each stage of a card that grows" : ""}.
                </p>
                {problemRows.length > 0 ? <ul className="problem-list">{problemRows}</ul> : null}
            </section>

            <section className="card">
                <h2 className="card-title">Add an exercise</h2>
                <div className="short-forms">
                    <OrderForm onAppend={appendBlock} />
                    <GroupsForm onAppend={appendBlock} />
                    <DiagramForm onAppend={appendBlock} />
                    <FactsForm onAppend={appendBlock} />
                    <ClozeForm onAppend={appendBlock} />
                    <details className="more-forms">
                        <summary>More: typed flashcards and first-letter texts</summary>
                        <div className="short-forms">
                            <KeyedQuestionForm onAppend={appendBlock} />
                            <ExactTextForm onAppend={appendBlock} />
                        </div>
                    </details>
                </div>
            </section>

            <section className="card">
                <h2 className="card-title">Cards</h2>
                <ul className="card-list">{cardRows}</ul>
            </section>
        </div>
    );
}
