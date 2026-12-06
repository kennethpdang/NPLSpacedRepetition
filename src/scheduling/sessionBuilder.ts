import type { Deck, StudyCard } from "../cards/cardTypes";
import type { CardProgress, UserData } from "../storage/userDataStore";
import { getRetrievability } from "./fsrsScheduler";

export const NEW_CARD_STUDY_SECONDS = 10;
// How many extra new cards one press of "Learn more" on the Today screen adds.
export const LEARN_MORE_CARD_COUNT = 5;

export interface SessionEntry {
    cardId: string;
    isNew: boolean;
}

export interface SessionPlan {
    entries: SessionEntry[];
    dueTotal: number;
    dueIncluded: number;
    newIncluded: number;
    newRemainingToday: number;
    estimatedSeconds: number;
}

export function isSameLocalDay(firstDate: Date, secondDate: Date): boolean {
    return firstDate.getFullYear() === secondDate.getFullYear()
        && firstDate.getMonth() === secondDate.getMonth()
        && firstDate.getDate() === secondDate.getDate();
}

function endOfLocalDay(now: Date): Date {
    const endOfDay = new Date(now.getTime());
    endOfDay.setHours(23, 59, 59, 999);
    return endOfDay;
}

export function isActiveCard(progress: CardProgress | undefined): boolean {
    return progress === undefined || (!progress.suspended && !progress.deleted);
}

export function isIntroduced(progress: CardProgress | undefined): boolean {
    return progress !== undefined && progress.fsrsCard !== null;
}

export function isDue(progress: CardProgress | undefined, now: Date): boolean {
    if (progress === undefined || progress.fsrsCard === null || !isActiveCard(progress)) {
        return false;
    }
    if (progress.pendingRelearn) {
        return true;
    }
    return new Date(progress.fsrsCard.due).getTime() <= endOfLocalDay(now).getTime();
}

// A card counts as learned once it has been answered without a pending Again.
export function isLearned(progress: CardProgress | undefined): boolean {
    return isIntroduced(progress) && progress !== undefined && !progress.pendingRelearn && progress.lastGrade !== "again";
}

export function isStrong(progress: CardProgress | undefined, now: Date, desiredRetention: number): boolean {
    if (progress === undefined || progress.fsrsCard === null || progress.pendingRelearn) {
        return false;
    }
    return getRetrievability(progress.fsrsCard, now, desiredRetention) >= desiredRetention;
}

export function riskOf(progress: CardProgress, now: Date, desiredRetention: number): number {
    if (progress.pendingRelearn || progress.fsrsCard === null) {
        return 1;
    }
    return 1 - getRetrievability(progress.fsrsCard, now, desiredRetention);
}

// Only cards in the current deck count. Progress kept for cards that were removed or changed
// (for example the typed flashcards of the first version) must not use up today's new cards.
export function countIntroducedToday(deck: Deck, userData: UserData, now: Date): number {
    let introducedToday = 0;
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const progress = userData.cardProgress[deck.cards[cardIndex].id];
        if (progress !== undefined && progress.firstStudiedAt.length > 0 && isSameLocalDay(new Date(progress.firstStudiedAt), now)) {
            introducedToday += 1;
        }
    }
    return introducedToday;
}

// Active cards that have never been studied.
export function countCardsNotStarted(deck: Deck, userData: UserData): number {
    let notStartedCount = 0;
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const progress = userData.cardProgress[deck.cards[cardIndex].id];
        if (isActiveCard(progress) && !isIntroduced(progress)) {
            notStartedCount += 1;
        }
    }
    return notStartedCount;
}

function isEligibleNewCard(card: StudyCard, userData: UserData, selectedIds: Set<string>): boolean {
    const progress = userData.cardProgress[card.id];
    if (!isActiveCard(progress) || isIntroduced(progress) || selectedIds.has(card.id)) {
        return false;
    }
    if (card.kind === "reference" && card.belongsToCardId.length > 0) {
        const ownerProgress = userData.cardProgress[card.belongsToCardId];
        const ownerIsAvailable = isIntroduced(ownerProgress) || selectedIds.has(card.belongsToCardId) || !isActiveCard(ownerProgress);
        if (!ownerIsAvailable) {
            return false;
        }
    }
    if (card.kind === "exact" && card.isWholePassage) {
        for (let requiredIndex = 0; requiredIndex < card.requiredCardIds.length; requiredIndex++) {
            if (!isLearned(userData.cardProgress[card.requiredCardIds[requiredIndex]])) {
                return false;
            }
        }
    }
    return true;
}

function findNextNewCardForTool(toolCards: StudyCard[], userData: UserData, selectedIds: Set<string>): StudyCard | null {
    for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
        if (isEligibleNewCard(toolCards[cardIndex], userData, selectedIds)) {
            return toolCards[cardIndex];
        }
    }
    return null;
}

interface DueCandidate {
    card: StudyCard;
    risk: number;
}

interface ToolTurn {
    toolName: string;
    introducedCount: number;
    fileOrder: number;
}

// Tools with the fewest cards introduced so far take their turn first, so every tool's
// top-level card comes before any tool's deeper cards, and new cards stay mixed across tools.
function orderToolsForNewCards(deck: Deck, userData: UserData): string[] {
    const toolTurns: ToolTurn[] = [];
    for (let toolIndex = 0; toolIndex < deck.tools.length; toolIndex++) {
        const toolName = deck.tools[toolIndex].name;
        const toolCards = deck.cardsByTool[toolName];
        let introducedCount = 0;
        for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
            if (isIntroduced(userData.cardProgress[toolCards[cardIndex].id])) {
                introducedCount += 1;
            }
        }
        toolTurns.push({
            toolName: toolName,
            introducedCount: introducedCount,
            fileOrder: toolIndex,
        });
    }
    toolTurns.sort((firstTurn, secondTurn) => {
        if (firstTurn.introducedCount !== secondTurn.introducedCount) {
            return firstTurn.introducedCount - secondTurn.introducedCount;
        }
        return firstTurn.fileOrder - secondTurn.fileOrder;
    });
    const toolNames: string[] = [];
    for (let turnIndex = 0; turnIndex < toolTurns.length; turnIndex++) {
        toolNames.push(toolTurns[turnIndex].toolName);
    }
    return toolNames;
}

// Due reviews first, most at risk first, then new cards taken from the tools in turn.
// The session stops filling at the soft time limit, so a backlog is never shown all at once.
// extraNewCards raises today's new-card limit when the learner asks to learn more.
export function buildSessionPlan(deck: Deck, userData: UserData, now: Date, extraNewCards: number): SessionPlan {
    const budgetSeconds = userData.settings.sessionMinutes * 60;
    const desiredRetention = userData.settings.desiredRetention;

    const dueCandidates: DueCandidate[] = [];
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        const progress = userData.cardProgress[card.id];
        if (progress !== undefined && isDue(progress, now)) {
            dueCandidates.push({
                card: card,
                risk: riskOf(progress, now, desiredRetention),
            });
        }
    }
    dueCandidates.sort((firstCandidate, secondCandidate) => {
        return secondCandidate.risk - firstCandidate.risk;
    });

    const entries: SessionEntry[] = [];
    let estimatedSeconds = 0;
    for (let candidateIndex = 0; candidateIndex < dueCandidates.length; candidateIndex++) {
        const card = dueCandidates[candidateIndex].card;
        if (entries.length > 0 && estimatedSeconds + card.estimatedSeconds > budgetSeconds) {
            break;
        }
        entries.push({
            cardId: card.id,
            isNew: false,
        });
        estimatedSeconds += card.estimatedSeconds;
    }
    const dueIncluded = entries.length;

    const newCardLimit = userData.settings.newCardsPerDay + extraNewCards;
    const newRemainingToday = Math.max(0, newCardLimit - countIntroducedToday(deck, userData, now));
    const toolNamesInTurn = orderToolsForNewCards(deck, userData);
    const selectedIds = new Set<string>();
    let newIncluded = 0;
    let budgetReached = dueIncluded < dueCandidates.length;
    let foundCardThisRound = true;
    while (!budgetReached && foundCardThisRound && newIncluded < newRemainingToday) {
        foundCardThisRound = false;
        for (let toolIndex = 0; toolIndex < toolNamesInTurn.length; toolIndex++) {
            if (newIncluded >= newRemainingToday || budgetReached) {
                break;
            }
            const toolCards = deck.cardsByTool[toolNamesInTurn[toolIndex]];
            const nextCard = findNextNewCardForTool(toolCards, userData, selectedIds);
            if (nextCard === null) {
                continue;
            }
            const cardSeconds = nextCard.estimatedSeconds + NEW_CARD_STUDY_SECONDS;
            if (entries.length > 0 && estimatedSeconds + cardSeconds > budgetSeconds) {
                budgetReached = true;
                break;
            }
            entries.push({
                cardId: nextCard.id,
                isNew: true,
            });
            selectedIds.add(nextCard.id);
            estimatedSeconds += cardSeconds;
            newIncluded += 1;
            foundCardThisRound = true;
        }
    }

    return {
        entries: entries,
        dueTotal: dueCandidates.length,
        dueIncluded: dueIncluded,
        newIncluded: newIncluded,
        newRemainingToday: newRemainingToday,
        estimatedSeconds: estimatedSeconds,
    };
}

// Where a card graded Again goes back into the running session: a few cards later.
export const AGAIN_REINSERT_DISTANCE = 3;

export function reinsertAfterAgain(entries: SessionEntry[], currentIndex: number): SessionEntry[] {
    const updatedEntries = entries.slice();
    const failedEntry: SessionEntry = {
        cardId: entries[currentIndex].cardId,
        isNew: false,
    };
    const insertIndex = Math.min(updatedEntries.length, currentIndex + 1 + AGAIN_REINSERT_DISTANCE);
    updatedEntries.splice(insertIndex, 0, failedEntry);
    return updatedEntries;
}
