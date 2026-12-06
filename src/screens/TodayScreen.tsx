import type { Deck, StudyCard } from "../cards/cardTypes";
import { needsSplitSuggestion } from "../scheduling/reviewRecorder";
import { isActiveCard, isLearned, type SessionPlan } from "../scheduling/sessionBuilder";
import type { UserData } from "../storage/userDataStore";

const DAYS_BETWEEN_REHEARSALS = 7;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

interface TodayScreenProps {
    deck: Deck;
    userData: UserData;
    plan: SessionPlan;
    lastSessionCount: number | null;
    onStart: () => void;
    onRehearsalDone: () => void;
    onOpenLibrary: () => void;
}

function findFullyLearnedTools(deck: Deck, userData: UserData): string[] {
    const learnedTools: string[] = [];
    for (let toolIndex = 0; toolIndex < deck.tools.length; toolIndex++) {
        const toolName = deck.tools[toolIndex].name;
        const toolCards = deck.cardsByTool[toolName];
        let activeCount = 0;
        let allLearned = true;
        for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
            const progress = userData.cardProgress[toolCards[cardIndex].id];
            if (!isActiveCard(progress)) {
                continue;
            }
            activeCount += 1;
            if (!isLearned(progress)) {
                allLearned = false;
            }
        }
        if (activeCount > 0 && allLearned) {
            learnedTools.push(toolName);
        }
    }
    return learnedTools;
}

// The weekly, ungraded rehearsal: one fully learned tool to draw or teach.
function pickRehearsalTool(deck: Deck, userData: UserData, now: Date): string | null {
    if (userData.lastRehearsalAt.length > 0) {
        const daysSince = (now.getTime() - new Date(userData.lastRehearsalAt).getTime()) / MILLISECONDS_PER_DAY;
        if (daysSince < DAYS_BETWEEN_REHEARSALS) {
            return null;
        }
    }
    const learnedTools = findFullyLearnedTools(deck, userData);
    if (learnedTools.length === 0) {
        return null;
    }
    const weekNumber = Math.floor(now.getTime() / (MILLISECONDS_PER_DAY * DAYS_BETWEEN_REHEARSALS));
    return learnedTools[weekNumber % learnedTools.length];
}

function findCardsToSplit(deck: Deck, userData: UserData): StudyCard[] {
    const flaggedCards: StudyCard[] = [];
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const progress = userData.cardProgress[deck.cards[cardIndex].id];
        if (isActiveCard(progress) && needsSplitSuggestion(progress)) {
            flaggedCards.push(deck.cards[cardIndex]);
        }
    }
    return flaggedCards;
}

function countUnverifiedTools(deck: Deck, userData: UserData): number {
    let unverifiedCount = 0;
    for (let toolIndex = 0; toolIndex < deck.tools.length; toolIndex++) {
        const tool = deck.tools[toolIndex];
        if (tool.status !== "verified" && userData.confirmedTools[tool.name] !== true) {
            unverifiedCount += 1;
        }
    }
    return unverifiedCount;
}

export function TodayScreen(props: TodayScreenProps) {
    const now = new Date();
    const plan = props.plan;
    const estimatedMinutes = Math.max(1, Math.round(plan.estimatedSeconds / 60));
    const rehearsalTool = pickRehearsalTool(props.deck, props.userData, now);
    const cardsToSplit = findCardsToSplit(props.deck, props.userData);
    const unverifiedCount = countUnverifiedTools(props.deck, props.userData);
    const backlogLeft = plan.dueTotal - plan.dueIncluded;

    const splitItems = [];
    for (let cardIndex = 0; cardIndex < cardsToSplit.length; cardIndex++) {
        splitItems.push(
            <li key={cardsToSplit[cardIndex].id}>
                <strong>{cardsToSplit[cardIndex].toolName}:</strong> {cardsToSplit[cardIndex].prompt}
            </li>,
        );
    }

    return (
        <div className="screen">
            <h1>Today</h1>
            {props.lastSessionCount !== null ? (
                <p className="notice success">Session done: {props.lastSessionCount} {props.lastSessionCount === 1 ? "answer" : "answers"} graded.</p>
            ) : null}
            <div className="stat-grid">
                <div className="stat">
                    <span className="stat-number">{plan.dueIncluded}</span>
                    <span className="stat-label">reviews due</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{plan.newIncluded}</span>
                    <span className="stat-label">new cards</span>
                </div>
                <div className="stat">
                    <span className="stat-number">{plan.entries.length > 0 ? estimatedMinutes : 0}</span>
                    <span className="stat-label">minutes</span>
                </div>
            </div>
            {backlogLeft > 0 ? (
                <p className="notice">
                    {plan.dueTotal} reviews are waiting. This session shows the {plan.dueIncluded} most at risk of being forgotten; start another session afterwards if you have time.
                </p>
            ) : null}
            {plan.entries.length > 0 ? (
                <button type="button" className="primary-button wide start-button" onClick={props.onStart} autoFocus>Start</button>
            ) : (
                <p className="notice">Nothing is due right now. {plan.newRemainingToday === 0 ? "You have met today's new-card limit." : "Every card has been introduced."}</p>
            )}

            {rehearsalTool !== null ? (
                <div className="panel">
                    <h2>This week's rehearsal</h2>
                    <p>Draw <strong>{rehearsalTool}</strong> from memory, or teach it to someone. Nothing is graded.</p>
                    <button type="button" className="secondary-button" onClick={props.onRehearsalDone}>Done</button>
                </div>
            ) : null}

            {cardsToSplit.length > 0 ? (
                <div className="panel">
                    <h2>Cards to consider splitting</h2>
                    <p>These cards have been missed four or more times. Smaller cards are easier to learn.</p>
                    <ul className="plain-list">{splitItems}</ul>
                    <button type="button" className="secondary-button" onClick={props.onOpenLibrary}>Open the Library</button>
                </div>
            ) : null}

            {unverifiedCount > 0 ? (
                <p className="small-print">
                    {unverifiedCount} tools are still marked unverified. Confirm each one in the Library once it matches your team's wording.
                </p>
            ) : null}
        </div>
    );
}
