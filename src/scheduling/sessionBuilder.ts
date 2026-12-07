import type { Deck, StudyCard } from "../cards/cardTypes";
import type { UserData } from "../storage/userDataStore";
import { findStageStatus, isCardInPlay, mayStartByStage, previousStageOf, type StageStatus } from "./cardStages";
import { isActiveCard, isDue, isIntroduced, isLearned, isSameLocalDay, riskOf } from "./cardStatus";

export { isActiveCard, isDue, isIntroduced, isLearned, isSameLocalDay, isStrong, riskOf } from "./cardStatus";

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

// Active cards that have never been studied and can start: a later stage of a card that grows
// counts once the stage before it is known.
export function countCardsNotStarted(deck: Deck, userData: UserData): number {
    const stageStatus = findStageStatus(deck, userData);
    let notStartedCount = 0;
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        const progress = userData.cardProgress[card.id];
        if (isActiveCard(progress) && !isIntroduced(progress) && mayStartByStage(card, stageStatus)) {
            notStartedCount += 1;
        }
    }
    return notStartedCount;
}

function isEligibleNewCard(card: StudyCard, userData: UserData, stageStatus: StageStatus, selectedIds: Set<string>): boolean {
    const progress = userData.cardProgress[card.id];
    if (!isActiveCard(progress) || isIntroduced(progress) || selectedIds.has(card.id) || !mayStartByStage(card, stageStatus)) {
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

function findNextNewCardForTool(toolCards: StudyCard[], userData: UserData, stageStatus: StageStatus, selectedIds: Set<string>): StudyCard | null {
    for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
        if (isEligibleNewCard(toolCards[cardIndex], userData, stageStatus, selectedIds)) {
            return toolCards[cardIndex];
        }
    }
    return null;
}

// Cards that have grown and can start now, at most the number of new cards left today. Each takes the
// place of the stage before it, which is known, so they come before other new cards.
function findGrownCardsToStart(deck: Deck, userData: UserData, stageStatus: StageStatus, limit: number): StudyCard[] {
    const grownCards: StudyCard[] = [];
    const noneSelected = new Set<string>();
    for (let cardIndex = 0; cardIndex < deck.cards.length && grownCards.length < limit; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (stageStatus.readyCardIds.has(card.id) && isEligibleNewCard(card, userData, stageStatus, noneSelected)) {
            grownCards.push(card);
        }
    }
    return grownCards;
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

// Due reviews first, most at risk first, then new cards: cards that have grown, then new cards taken
// from the tools in turn. The session stops filling at the soft time limit, so a backlog is never shown
// all at once. extraNewCards raises today's new-card limit when the learner asks to learn more.
export function buildSessionPlan(deck: Deck, userData: UserData, now: Date, extraNewCards: number): SessionPlan {
    const budgetSeconds = userData.settings.sessionMinutes * 60;
    const desiredRetention = userData.settings.desiredRetention;
    const stageStatus = findStageStatus(deck, userData);

    const newCardLimit = userData.settings.newCardsPerDay + extraNewCards;
    const newRemainingToday = Math.max(0, newCardLimit - countIntroducedToday(deck, userData, now));
    const grownCards = findGrownCardsToStart(deck, userData, stageStatus, newRemainingToday);
    // A stage about to grow is not reviewed as well in the same session.
    const replacedCardIds = new Set<string>();
    for (let grownIndex = 0; grownIndex < grownCards.length; grownIndex++) {
        const previousStage = previousStageOf(grownCards[grownIndex], deck);
        if (previousStage !== null) {
            replacedCardIds.add(previousStage.id);
        }
    }

    const dueCandidates: DueCandidate[] = [];
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        const progress = userData.cardProgress[card.id];
        if (progress !== undefined && isDue(progress, now) && isCardInPlay(card, stageStatus, userData) && !replacedCardIds.has(card.id)) {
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

    const selectedIds = new Set<string>();
    let newIncluded = 0;
    let budgetReached = dueIncluded < dueCandidates.length;

    // Adds a new card unless the session is full. Returns false once it is.
    function addNewCard(card: StudyCard): boolean {
        const cardSeconds = card.estimatedSeconds + NEW_CARD_STUDY_SECONDS;
        if (entries.length > 0 && estimatedSeconds + cardSeconds > budgetSeconds) {
            budgetReached = true;
            return false;
        }
        entries.push({
            cardId: card.id,
            isNew: true,
        });
        selectedIds.add(card.id);
        estimatedSeconds += cardSeconds;
        newIncluded += 1;
        return true;
    }

    for (let grownIndex = 0; grownIndex < grownCards.length && !budgetReached; grownIndex++) {
        addNewCard(grownCards[grownIndex]);
    }

    const toolNamesInTurn = orderToolsForNewCards(deck, userData);
    let foundCardThisRound = true;
    while (!budgetReached && foundCardThisRound && newIncluded < newRemainingToday) {
        foundCardThisRound = false;
        for (let toolIndex = 0; toolIndex < toolNamesInTurn.length; toolIndex++) {
            if (newIncluded >= newRemainingToday || budgetReached) {
                break;
            }
            const toolCards = deck.cardsByTool[toolNamesInTurn[toolIndex]];
            const nextCard = findNextNewCardForTool(toolCards, userData, stageStatus, selectedIds);
            if (nextCard === null) {
                continue;
            }
            if (!addNewCard(nextCard)) {
                break;
            }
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
