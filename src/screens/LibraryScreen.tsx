import { useState } from "react";
import type { Deck } from "../cards/cardTypes";
import type { ContentFile } from "../content/contentTypes";
import { ToolEditor } from "../components/ToolEditor";
import type { CardCorrections } from "../matching/listMatcher";
import { isActiveCard, isIntroduced } from "../scheduling/sessionBuilder";
import type { CardProgress, UserData } from "../storage/userDataStore";

interface LibraryScreenProps {
    deck: Deck;
    contentFiles: ContentFile[];
    repositoryFiles: Record<string, string>;
    userData: UserData;
    onSaveText: (fileName: string, text: string) => void;
    onResetText: (fileName: string) => void;
    onDeleteFile: (fileName: string) => void;
    onAddTool: () => string;
    onConfirmTool: (toolName: string, isConfirmed: boolean) => void;
    onCardFlags: (cardId: string, changes: Partial<Pick<CardProgress, "suspended" | "deleted">>) => void;
    onCorrectionsChange: (cardId: string, corrections: CardCorrections) => void;
}

export function LibraryScreen(props: LibraryScreenProps) {
    const [openFileName, setOpenFileName] = useState<string | null>(null);

    let openFile: ContentFile | null = null;
    for (let fileIndex = 0; fileIndex < props.contentFiles.length; fileIndex++) {
        if (props.contentFiles[fileIndex].fileName === openFileName) {
            openFile = props.contentFiles[fileIndex];
        }
    }

    if (openFile !== null) {
        let toolName = "";
        for (let toolIndex = 0; toolIndex < props.deck.tools.length; toolIndex++) {
            if (props.deck.tools[toolIndex].fileName === openFile.fileName) {
                toolName = props.deck.tools[toolIndex].name;
            }
        }
        const savedCards = props.deck.cardsByTool[toolName] === undefined ? [] : props.deck.cardsByTool[toolName];
        return (
            <ToolEditor
                key={openFile.fileName}
                contentFile={openFile}
                repositoryText={props.repositoryFiles[openFile.fileName]}
                savedCards={savedCards}
                userData={props.userData}
                onSaveText={props.onSaveText}
                onResetText={props.onResetText}
                onDeleteFile={(fileName) => {
                    props.onDeleteFile(fileName);
                    setOpenFileName(null);
                }}
                onConfirmTool={props.onConfirmTool}
                onCardFlags={props.onCardFlags}
                onCorrectionsChange={props.onCorrectionsChange}
                onClose={() => {
                    setOpenFileName(null);
                }}
            />
        );
    }

    const toolRows = [];
    for (let toolIndex = 0; toolIndex < props.deck.tools.length; toolIndex++) {
        const tool = props.deck.tools[toolIndex];
        const toolCards = props.deck.cardsByTool[tool.name];
        let introducedCount = 0;
        let activeCount = 0;
        for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
            const progress = props.userData.cardProgress[toolCards[cardIndex].id];
            if (isActiveCard(progress)) {
                activeCount += 1;
                if (isIntroduced(progress)) {
                    introducedCount += 1;
                }
            }
        }
        const warningCount = tool.problems.length;
        const isConfirmed = tool.status === "verified" || props.userData.confirmedTools[tool.name] === true;
        const contentFile = props.contentFiles[toolIndex];
        toolRows.push(
            <li key={tool.fileName}>
                <button type="button" className="tool-row" onClick={() => {
                    setOpenFileName(tool.fileName);
                }}>
                    <span className="tool-row-name">{tool.name}</span>
                    <span className="tool-row-detail">
                        {tool.part} · {introducedCount}/{activeCount} cards started
                        {warningCount > 0 ? ` · ${warningCount} to look at` : ""}
                    </span>
                    <span className="badge-row">
                        <span className={isConfirmed ? "badge confirmed" : "badge unverified"}>{isConfirmed ? "Confirmed" : "Unverified"}</span>
                        {contentFile !== undefined && contentFile.isEditedHere ? <span className="badge edited">Edited here</span> : null}
                    </span>
                </button>
            </li>,
        );
    }

    return (
        <div className="screen">
            <h1>Library</h1>
            <p className="small-print">
                Every tool is a plain-text outline in content/tools. Open one to edit its outline, keyed questions, exact texts and
                accepted wordings, to confirm it, or to suspend and delete cards.
            </p>
            <button type="button" className="secondary-button" onClick={() => {
                setOpenFileName(props.onAddTool());
            }}>Add a tool</button>
            <ul className="tool-list">{toolRows}</ul>
        </div>
    );
}
