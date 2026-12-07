import { useEffect, useRef, useState } from "react";
import { answerItemsOf, type Deck } from "../cards/cardTypes";
import type { ToolPart } from "../content/contentTypes";
import { itemKeyOf } from "../matching/listMatcher";
import { findStageStatus, isCardInPlay, type StageStatus } from "../scheduling/cardStages";
import { getRetrievability } from "../scheduling/fsrsScheduler";
import { isIntroduced, isStrong } from "../scheduling/sessionBuilder";
import type { UserData } from "../storage/userDataStore";
import { isDesktopLayout } from "./screenLayout";

interface ProgressMapScreenProps {
    deck: Deck;
    userData: UserData;
}

interface ToolStrength {
    toolName: string;
    strongCount: number;
    activeCount: number;
}

interface WeakItem {
    label: string;
    detail: string;
    weakness: number;
}

const WEAK_ITEM_LIMIT = 6;

// Counts only the cards in play, so a card that has grown counts once, as the stage it is at now.
function measureTool(deck: Deck, userData: UserData, stageStatus: StageStatus, toolName: string, now: Date): ToolStrength {
    const toolCards = deck.cardsByTool[toolName];
    let strongCount = 0;
    let activeCount = 0;
    for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
        const card = toolCards[cardIndex];
        if (!isCardInPlay(card, stageStatus, userData)) {
            continue;
        }
        activeCount += 1;
        if (isStrong(userData.cardProgress[card.id], now, userData.settings.desiredRetention)) {
            strongCount += 1;
        }
    }
    return {
        toolName: toolName,
        strongCount: strongCount,
        activeCount: activeCount,
    };
}

// Items missed most often first, then cards most likely to be forgotten.
function findWeakestItems(deck: Deck, userData: UserData, stageStatus: StageStatus, toolName: string, now: Date): WeakItem[] {
    const weakItems: WeakItem[] = [];
    const toolCards = deck.cardsByTool[toolName];
    for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
        const card = toolCards[cardIndex];
        const progress = userData.cardProgress[card.id];
        if (!isCardInPlay(card, stageStatus, userData) || !isIntroduced(progress) || progress === undefined || progress.fsrsCard === null) {
            continue;
        }
        const retrievability = getRetrievability(progress.fsrsCard, now, userData.settings.desiredRetention);
        const cardItems = answerItemsOf(card);
        const itemKeys = Object.keys(progress.itemMissCounts);
        for (let keyIndex = 0; keyIndex < itemKeys.length; keyIndex++) {
            const missedCount = progress.itemMissCounts[itemKeys[keyIndex]];
            const seenCount = progress.itemSeenCounts[itemKeys[keyIndex]] === undefined ? missedCount : progress.itemSeenCounts[itemKeys[keyIndex]];
            let itemLabel = itemKeys[keyIndex];
            for (let itemIndex = 0; itemIndex < cardItems.length; itemIndex++) {
                if (itemKeyOf(cardItems[itemIndex]) === itemKeys[keyIndex]) {
                    itemLabel = cardItems[itemIndex].officialText;
                }
            }
            weakItems.push({
                label: itemLabel,
                detail: `missed ${missedCount} of ${seenCount} ${seenCount === 1 ? "try" : "tries"} · ${card.prompt}`,
                weakness: 1 + missedCount / Math.max(1, seenCount),
            });
        }
        if (progress.pendingRelearn || retrievability < userData.settings.desiredRetention) {
            weakItems.push({
                label: card.prompt,
                detail: progress.pendingRelearn ? "missed last time" : `${Math.round(retrievability * 100)}% likely to be recalled now`,
                weakness: progress.pendingRelearn ? 1.5 : 1 - retrievability,
            });
        }
    }
    weakItems.sort((firstItem, secondItem) => {
        return secondItem.weakness - firstItem.weakness;
    });
    return weakItems.slice(0, WEAK_ITEM_LIMIT);
}

export function ProgressMapScreen(props: ProgressMapScreenProps) {
    const [selectedTool, setSelectedTool] = useState<string | null>(null);
    const detailElementRef = useRef<HTMLElement | null>(null);
    const now = new Date();
    const stageStatus = findStageStatus(props.deck, props.userData);

    // On phones the detail card is below the map, so bring it into view after a tool is chosen.
    useEffect(() => {
        if (selectedTool === null || detailElementRef.current === null) {
            return;
        }
        if (!isDesktopLayout()) {
            detailElementRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, [selectedTool]);

    function renderToolsOfPart(part: ToolPart) {
        const chips = [];
        for (let toolIndex = 0; toolIndex < props.deck.tools.length; toolIndex++) {
            const tool = props.deck.tools[toolIndex];
            if (tool.part !== part) {
                continue;
            }
            const strength = measureTool(props.deck, props.userData, stageStatus, tool.name, now);
            const share = strength.activeCount === 0 ? 0 : strength.strongCount / strength.activeCount;
            const isConfirmed = tool.status === "verified" || props.userData.confirmedTools[tool.name] === true;
            chips.push(
                <button
                    key={tool.fileName}
                    type="button"
                    className={selectedTool === tool.name ? "tool-chip selected" : "tool-chip"}
                    onClick={() => {
                        setSelectedTool(selectedTool === tool.name ? null : tool.name);
                    }}
                >
                    <span className="tool-chip-name">
                        {tool.name}
                        {isConfirmed ? null : <span className="unverified-dot" title="Unverified" aria-label="unverified" />}
                    </span>
                    <span className="tool-chip-count">{strength.activeCount === 0 ? "no exercises yet" : `${strength.strongCount}/${strength.activeCount} strong`}</span>
                    <span className="strength-bar">
                        <span className="strength-fill" style={{ width: `${Math.round(share * 100)}%` }} />
                    </span>
                </button>,
            );
        }
        return <div className="chip-wrap">{chips}</div>;
    }

    let detailPanel = (
        <div className="card map-detail-card">
            <h2 className="card-title">Weakest items</h2>
            <p className="small-print">Choose a tool to see the items you miss most and the cards you are about to forget.</p>
        </div>
    );
    if (selectedTool !== null) {
        const weakItems = findWeakestItems(props.deck, props.userData, stageStatus, selectedTool, now);
        const weakRows = [];
        for (let itemIndex = 0; itemIndex < weakItems.length; itemIndex++) {
            weakRows.push(
                <li key={itemIndex}>
                    <strong>{weakItems[itemIndex].label}</strong>
                    <div className="item-note">{weakItems[itemIndex].detail}</div>
                </li>,
            );
        }
        detailPanel = (
            <div className="card map-detail-card">
                <p className="eyebrow">Weakest items</p>
                <h2 className="card-title">{selectedTool}</h2>
                {weakRows.length > 0 ? <ul className="weak-list">{weakRows}</ul> : <p className="small-print">Nothing weak yet. Cards you miss or are about to forget show up here.</p>}
            </div>
        );
    }

    return (
        <div className="screen map-screen">
            <header className="screen-header">
                <h1>Map</h1>
                <p className="screen-intro">
                    Every tool in its part of the Four Fields. The bar shows how many of a tool's cards are strong, likely to be recalled
                    at your desired retention. A gold dot marks a tool that is still unverified.
                </p>
            </header>
            <div className="map-layout">
                <div className="map-board">
                    <div className="framework-row">
                        <span className="field-label">Framework</span>
                        {renderToolsOfPart("Framework")}
                    </div>
                    <div className="vision-frame">
                        <span className="field-label vision-label">Vision</span>
                        {renderToolsOfPart("Vision")}
                        <div className="fields-grid">
                            <div className="field field-entry">
                                <span className="field-label">1 · Entry · empty field</span>
                                {renderToolsOfPart("Entry")}
                            </div>
                            <div className="field field-gospel">
                                <span className="field-label">2 · Gospel · seeded field</span>
                                {renderToolsOfPart("Gospel")}
                            </div>
                            <div className="field-center">
                                <span className="field-label">5 · Leadership development</span>
                                {renderToolsOfPart("Leadership development")}
                            </div>
                            <div className="field field-church">
                                <span className="field-label">4 · Church formation · harvest field</span>
                                {renderToolsOfPart("Church formation")}
                            </div>
                            <div className="field field-discipleship">
                                <span className="field-label">3 · Discipleship · growing field</span>
                                {renderToolsOfPart("Discipleship")}
                            </div>
                        </div>
                    </div>
                </div>
                <aside className="map-detail" ref={detailElementRef}>{detailPanel}</aside>
            </div>
        </div>
    );
}
