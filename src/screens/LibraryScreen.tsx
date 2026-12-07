import { useState } from "react";
import type { Deck } from "../cards/cardTypes";
import { TOOL_PARTS, type ContentFile, type ToolDefinition } from "../content/contentTypes";
import { ToolEditor } from "../components/ToolEditor";
import type { CardCorrections } from "../matching/listMatcher";
import { findStageStatus, isCardInPlay, type StageStatus } from "../scheduling/cardStages";
import { isIntroduced } from "../scheduling/sessionBuilder";
import type { CardProgress, UserData } from "../storage/userDataStore";
import { isDesktopLayout } from "./screenLayout";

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

interface ToolRowProps {
    tool: ToolDefinition;
    deck: Deck;
    userData: UserData;
    stageStatus: StageStatus;
    contentFile: ContentFile | null;
    isOpen: boolean;
    onOpen: () => void;
}

// The first tool as the list shows it, grouped by part.
function findFirstListedTool(deck: Deck): string | null {
    for (let partIndex = 0; partIndex < TOOL_PARTS.length; partIndex++) {
        for (let toolIndex = 0; toolIndex < deck.tools.length; toolIndex++) {
            if (deck.tools[toolIndex].part === TOOL_PARTS[partIndex]) {
                return deck.tools[toolIndex].fileName;
            }
        }
    }
    return null;
}

function findContentFile(contentFiles: ContentFile[], fileName: string | null): ContentFile | null {
    for (let fileIndex = 0; fileIndex < contentFiles.length; fileIndex++) {
        if (contentFiles[fileIndex].fileName === fileName) {
            return contentFiles[fileIndex];
        }
    }
    return null;
}

// Counts only the cards in play, so a card that grows counts once, as the stage it is at now.
function ToolRow(props: ToolRowProps) {
    const toolCards = props.deck.cardsByTool[props.tool.name];
    let introducedCount = 0;
    let activeCount = 0;
    for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
        const card = toolCards[cardIndex];
        if (isCardInPlay(card, props.stageStatus, props.userData)) {
            activeCount += 1;
            if (isIntroduced(props.userData.cardProgress[card.id])) {
                introducedCount += 1;
            }
        }
    }
    const warningCount = props.tool.problems.length;
    const isConfirmed = props.tool.status === "verified" || props.userData.confirmedTools[props.tool.name] === true;
    const cardText = activeCount === 0 ? "No exercises yet" : `${introducedCount} of ${activeCount} ${activeCount === 1 ? "card" : "cards"} started`;
    return (
        <li>
            <button type="button" className={props.isOpen ? "tool-row active" : "tool-row"} aria-current={props.isOpen ? "true" : undefined} onClick={props.onOpen}>
                <span className="tool-row-main">
                    <span className="tool-row-name">{props.tool.name}</span>
                    <span className="tool-row-detail">
                        {cardText}
                        {warningCount > 0 ? ` · ${warningCount} to look at` : ""}
                    </span>
                </span>
                <span className="tool-row-status">
                    {props.contentFile !== null && props.contentFile.isEditedHere ? <span className="badge edited">Edited</span> : null}
                    {isConfirmed ? <span className="badge confirmed">Confirmed</span> : <span className="unverified-dot" title="Unverified" aria-label="unverified" />}
                </span>
            </button>
        </li>
    );
}

// The tools grouped by part. Wide screens show the list and the open tool side by side;
// phones show one at a time.
export function LibraryScreen(props: LibraryScreenProps) {
    // On a desktop the list and the open tool sit side by side, so open the first tool instead of leaving the space empty.
    const [openFileName, setOpenFileName] = useState<string | null>(() => {
        return isDesktopLayout() ? findFirstListedTool(props.deck) : null;
    });
    const openFile = findContentFile(props.contentFiles, openFileName);
    const stageStatus = findStageStatus(props.deck, props.userData);

    function openTool(fileName: string): void {
        setOpenFileName(fileName);
        window.scrollTo(0, 0);
    }

    const groups = [];
    for (let partIndex = 0; partIndex < TOOL_PARTS.length; partIndex++) {
        const part = TOOL_PARTS[partIndex];
        const rows = [];
        for (let toolIndex = 0; toolIndex < props.deck.tools.length; toolIndex++) {
            const tool = props.deck.tools[toolIndex];
            if (tool.part !== part) {
                continue;
            }
            rows.push(
                <ToolRow
                    key={tool.fileName}
                    tool={tool}
                    deck={props.deck}
                    userData={props.userData}
                    stageStatus={stageStatus}
                    contentFile={findContentFile(props.contentFiles, tool.fileName)}
                    isOpen={tool.fileName === openFileName}
                    onOpen={() => {
                        openTool(tool.fileName);
                    }}
                />,
            );
        }
        if (rows.length > 0) {
            groups.push(
                <section key={part} className="tool-group">
                    <h2 className="group-label">{part}</h2>
                    <ul className="tool-list">{rows}</ul>
                </section>,
            );
        }
    }

    let detail = (
        <div className="card empty-detail">
            <h2 className="card-title">Choose a tool</h2>
            <p className="small-print">
                Every tool is a plain-text file in content/tools. Open one to edit its exercises (order, diagram and fill-in) and accepted wordings,
                to confirm it, or to suspend and delete cards.
            </p>
        </div>
    );
    if (openFile !== null) {
        let toolName = "";
        for (let toolIndex = 0; toolIndex < props.deck.tools.length; toolIndex++) {
            if (props.deck.tools[toolIndex].fileName === openFile.fileName) {
                toolName = props.deck.tools[toolIndex].name;
            }
        }
        const savedCards = props.deck.cardsByTool[toolName] === undefined ? [] : props.deck.cardsByTool[toolName];
        detail = (
            <ToolEditor
                key={openFile.fileName}
                contentFile={openFile}
                repositoryText={props.repositoryFiles[openFile.fileName]}
                savedCards={savedCards}
                userData={props.userData}
                stageStatus={stageStatus}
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

    return (
        <div className={openFile !== null ? "screen library-screen has-open-tool" : "screen library-screen"}>
            <div className="library-layout">
                <div className="library-list-pane">
                    <header className="screen-header with-action">
                        <div>
                            <h1>Library</h1>
                            <p className="screen-intro">{props.deck.tools.length} tools, each a plain-text file.</p>
                        </div>
                        <button type="button" className="secondary-button" onClick={() => {
                            openTool(props.onAddTool());
                        }}>Add a tool</button>
                    </header>
                    {groups}
                </div>
                <div className="library-detail-pane">{detail}</div>
            </div>
        </div>
    );
}
