import { describe, expect, it } from "vitest";
import { buildDeck, generateCardsForTool, MAXIMUM_ADDITIONS_PER_STAGE } from "../src/cards/cardGenerator";
import { answerItemsOf, type Deck, type DiagramCard, type StudyCard } from "../src/cards/cardTypes";
import { parseToolFile } from "../src/content/outlineParser";
import { gradeDiagram } from "../src/matching/diagramMatcher";
import { itemKeyOf } from "../src/matching/listMatcher";
import { becomesKnownWith, describeGrowth, findStageStatus, isCardInPlay, isStageKnown } from "../src/scheduling/cardStages";
import type { Grade } from "../src/scheduling/gradeTypes";
import { buildReviewForecast, summarizeDeckProgress } from "../src/scheduling/reviewOutlook";
import { recordReview, updateCardFlags } from "../src/scheduling/reviewRecorder";
import { buildSessionPlan, countCardsNotStarted } from "../src/scheduling/sessionBuilder";
import { createEmptyUserData, type UserData } from "../src/storage/userDataStore";

const HAND_LINES = [
    "@tool Hand",
    "@part Church formation",
    "diagram: Hand: label each finger {drawing: right-hand}",
    "    thumb: Head",
    "        Jesus Christ",
    "    index: Authorities",
    "        Scripture",
    "        Holy Spirit",
    "    middle: Servant roles",
    "    ring: Selfs",
    "    pinky: Parts (ordered)",
    "        Go",
    "        Gospel",
    "        Grow",
];

const OTHER_TOOL_TEXT = [
    "@tool Other",
    "@part Church formation",
    "order: Other: put the steps in order",
    "    First",
    "    Second",
    "    Third",
].join("\n");

const DAY_ONE = new Date("2026-12-01T09:00:00");
const DAY_TWO = new Date("2026-12-02T09:00:00");
const DAY_FOUR = new Date("2026-12-04T09:00:00");

function cardsOf(toolLines: string[]): StudyCard[] {
    return generateCardsForTool(parseToolFile("hand.txt", toolLines.join("\n")));
}

function withoutIndentedLines(toolLines: string[]): string[] {
    const keptLines: string[] = [];
    for (let lineIndex = 0; lineIndex < toolLines.length; lineIndex++) {
        if (!toolLines[lineIndex].startsWith("        ")) {
            keptLines.push(toolLines[lineIndex]);
        }
    }
    return keptLines;
}

function buildHandDeck(): Deck {
    return buildDeck([parseToolFile("hand.txt", HAND_LINES.join("\n")), parseToolFile("other.txt", OTHER_TOOL_TEXT)]);
}

function stageOf(deck: Deck, stageNumber: number): DiagramCard {
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (card.kind === "diagram" && card.stage !== undefined && card.stage.stageNumber === stageNumber) {
            return card;
        }
    }
    throw new Error(`No stage ${stageNumber}`);
}

function review(userData: UserData, cardId: string, grade: Grade, reviewedAt: Date): UserData {
    return recordReview(userData, {
        cardId: cardId,
        grade: grade,
        hintUsed: false,
        detail: "",
        itemOutcomes: [],
    }, reviewedAt);
}

function plannedCardIds(deck: Deck, userData: UserData, now: Date): string[] {
    const plan = buildSessionPlan(deck, userData, now, 0);
    const cardIds: string[] = [];
    for (let entryIndex = 0; entryIndex < plan.entries.length; entryIndex++) {
        cardIds.push(plan.entries[entryIndex].cardId);
    }
    return cardIds;
}

// The detail slots as a learner fills them: for each label with details, the texts in its slots.
function placeDetails(placedTexts: string[][]): Array<Array<string | null>> {
    const placedKeys: Array<Array<string | null>> = [];
    for (let groupIndex = 0; groupIndex < placedTexts.length; groupIndex++) {
        const groupKeys: Array<string | null> = [];
        for (let slotIndex = 0; slotIndex < placedTexts[groupIndex].length; slotIndex++) {
            groupKeys.push(itemKeyOf({ officialText: placedTexts[groupIndex][slotIndex], alternatives: [], note: "", reference: "" }));
        }
        placedKeys.push(groupKeys);
    }
    return placedKeys;
}

describe("drawings that grow", () => {
    it("keeps a drawing's history when details are indented under its labels, and adds them as a second stage", () => {
        const plainCards = cardsOf(withoutIndentedLines(HAND_LINES));
        const grownCards = cardsOf(HAND_LINES);
        expect(plainCards.length).toBe(1);
        expect(plainCards[0].stage).toBeUndefined();
        expect(grownCards.length).toBe(2);
        expect(grownCards[0].id).toBe(plainCards[0].id);
        expect(grownCards[0].stage).toEqual({ chainKey: "hand.txt:3", stageNumber: 1, stageCount: 2, addedDescription: "" });

        const grownCard = grownCards[1] as DiagramCard;
        expect(grownCard.prompt).toBe("Hand: label each finger, then put each detail under its label");
        expect(grownCard.stage?.addedDescription).toBe("6 details under Head, Authorities and Parts");
        expect(grownCard.regions.length).toBe(5);
        expect(grownCard.details.length).toBe(3);
        expect(grownCard.details[0].regionKey).toBe("thumb");
        expect(grownCard.details[2].regionKey).toBe("pinky");
        expect(grownCard.details[1].ordered).toBe(false);
        expect(grownCard.details[2].ordered).toBe(true);
        expect(answerItemsOf(grownCard).length).toBe(11);
    });

    it("adds a place indented under a label as one more label to type", () => {
        const cards = cardsOf([
            "@tool Circles",
            "diagram: Label the circles {drawing: three-circles}",
            "    design: God's design",
            "    jesus: Jesus",
            "        down: Came down",
            "        up: Rose again",
            "    sin: Sin",
        ]);
        expect(cards.length).toBe(2);
        const firstStage = cards[0] as DiagramCard;
        const grownStage = cards[1] as DiagramCard;
        expect(firstStage.regions.length).toBe(3);
        expect(grownStage.prompt).toBe("Label the circles");
        expect(grownStage.details.length).toBe(0);
        expect(grownStage.stage?.addedDescription).toBe("2 more labels");
        const grownKeys: string[] = [];
        for (let regionIndex = 0; regionIndex < grownStage.regions.length; regionIndex++) {
            grownKeys.push(grownStage.regions[regionIndex].regionKey);
        }
        expect(grownKeys).toEqual(["design", "jesus", "down", "up", "sin"]);
    });

    it("grows in more stages when the details add up to more than a sort card holds", () => {
        const toolLines = ["@tool Big", "diagram: Big hand {drawing: left-hand}"];
        const fingers = ["pinky", "ring", "middle", "index", "thumb"];
        for (let fingerIndex = 0; fingerIndex < fingers.length; fingerIndex++) {
            toolLines.push(`    ${fingers[fingerIndex]}: Finger ${fingerIndex + 1}`);
            for (let detailNumber = 1; detailNumber <= 4; detailNumber++) {
                toolLines.push(`        Detail ${fingerIndex + 1}.${detailNumber}`);
            }
        }
        const cards = cardsOf(toolLines);
        expect(cards.length).toBe(3);
        expect(cards[1].stage?.addedDescription).toBe("12 details under Finger 1, Finger 2 and Finger 3");
        expect(cards[2].stage?.addedDescription).toBe("8 details under Finger 4 and Finger 5");
        for (let cardIndex = 1; cardIndex < cards.length; cardIndex++) {
            const added = answerItemsOf(cards[cardIndex]).length - answerItemsOf(cards[cardIndex - 1]).length;
            expect(added).toBeLessThanOrEqual(MAXIMUM_ADDITIONS_PER_STAGE);
            expect(cards[cardIndex].stage?.stageCount).toBe(3);
        }
        expect(answerItemsOf(cards[2]).length).toBe(25);
    });

    it("says when details are nested too deep, too many, or under no label", () => {
        const deepLines = ["@tool Deep", "diagram: Deep {drawing: right-hand}", "    thumb: Head", "        Jesus Christ", "            Lord"];
        const deepTool = parseToolFile("deep.txt", deepLines.join("\n"));
        expect(deepTool.problems.length).toBe(1);
        expect(deepTool.problems[0].severity).toBe("warning");
        expect(deepTool.problems[0].message).toContain("Details have one level");

        const crowdedLines = ["@tool Crowded", "diagram: Crowded {drawing: right-hand}", "    thumb: Head"];
        for (let detailNumber = 1; detailNumber <= 8; detailNumber++) {
            crowdedLines.push(`        Detail ${detailNumber}`);
        }
        const crowdedTool = parseToolFile("crowded.txt", crowdedLines.join("\n"));
        expect(crowdedTool.problems.length).toBe(1);
        expect(crowdedTool.problems[0].message).toContain("has 8 details under it");

        const shallowTool = parseToolFile("shallow.txt", ["@tool Shallow", "diagram: Shallow {drawing: right-hand}", "        thumb: Head", "    index: Authorities"].join("\n"));
        expect(shallowTool.problems[0].severity).toBe("error");
    });

    it("grades the labels and the details together, each counting the same", () => {
        const grownCard = stageOf(buildHandDeck(), 2);
        const allLabels = { thumb: "Head", index: "Authorities", middle: "Servant roles", ring: "Selfs", pinky: "Parts" };
        const allRight = gradeDiagram(grownCard, allLabels, {}, placeDetails([["Jesus Christ"], ["Holy Spirit", "Scripture"], ["Go", "Gospel", "Grow"]]));
        expect(allRight.totalCount).toBe(11);
        expect(allRight.correctCount).toBe(11);
        expect(allRight.labelCorrectCount).toBe(5);
        expect(allRight.grade).toBe("good");

        // The Parts are in order, so two swapped count as one slip; the Authorities are not.
        const partsSwapped = gradeDiagram(grownCard, allLabels, {}, placeDetails([["Jesus Christ"], ["Scripture", "Holy Spirit"], ["Gospel", "Go", "Grow"]]));
        expect(partsSwapped.detailResult?.mistakeCount).toBe(1);
        expect(partsSwapped.grade).toBe("hard");

        const detailInWrongPlace = gradeDiagram(grownCard, allLabels, {}, placeDetails([["Scripture"], ["Jesus Christ", "Holy Spirit"], ["Go", "Gospel", "Grow"]]));
        expect(detailInWrongPlace.detailResult?.mistakeCount).toBe(2);
        expect(detailInWrongPlace.grade).toBe("again");

        const oneLabelMissed = gradeDiagram(grownCard, { ...allLabels, ring: "" }, {}, placeDetails([["Jesus Christ"], ["Scripture", "Holy Spirit"], ["Go", "Gospel", "Grow"]]));
        expect(oneLabelMissed.correctCount).toBe(10);
        expect(oneLabelMissed.grade).toBe("hard");
    });
});

describe("when a card grows", () => {
    it("starts with the first stage only, and does not count later stages as new cards yet", () => {
        const deck = buildHandDeck();
        const userData = createEmptyUserData();
        const status = findStageStatus(deck, userData);
        expect(status.waitingCardIds.has(stageOf(deck, 2).id)).toBe(true);
        expect(status.readyCardIds.size).toBe(0);
        expect(isCardInPlay(stageOf(deck, 1), status, userData)).toBe(true);
        expect(isCardInPlay(stageOf(deck, 2), status, userData)).toBe(false);
        expect(countCardsNotStarted(deck, userData)).toBe(2);
        expect(plannedCardIds(deck, userData, DAY_ONE)).not.toContain(stageOf(deck, 2).id);
    });

    it("grows once the card is answered with no mistakes on two days in a row", () => {
        const deck = buildHandDeck();
        const firstStage = stageOf(deck, 1);
        const grownStage = stageOf(deck, 2);
        let userData = review(createEmptyUserData(), firstStage.id, "good", DAY_ONE);
        expect(isStageKnown(userData, firstStage.id)).toBe(false);
        expect(describeGrowth(firstStage, deck, userData, "good", DAY_ONE)).toBe("Get it right again on another day and this card grows, with 6 details under Head, Authorities and Parts.");
        expect(becomesKnownWith(firstStage, deck, userData, "good", new Date("2026-12-01T18:00:00"))).toBe(false);
        expect(becomesKnownWith(firstStage, deck, userData, "good", DAY_TWO)).toBe(true);
        expect(becomesKnownWith(firstStage, deck, userData, "hard", DAY_TWO)).toBe(false);
        expect(describeGrowth(firstStage, deck, userData, "good", DAY_FOUR)).toBe("You know this card now, so it grows: it comes back as a new card with 6 details under Head, Authorities and Parts.");
        expect(describeGrowth(firstStage, deck, userData, "hard", DAY_FOUR)).toBe("");

        userData = review(userData, firstStage.id, "good", DAY_FOUR);
        expect(isStageKnown(userData, firstStage.id)).toBe(true);
        const status = findStageStatus(deck, userData);
        expect(status.readyCardIds.has(grownStage.id)).toBe(true);
        // The grown card comes before other new cards.
        const plannedIds = plannedCardIds(deck, userData, DAY_FOUR);
        expect(plannedIds[0]).toBe(grownStage.id);
        expect(plannedIds).not.toContain(firstStage.id);
    });

    it("does not grow after a slip: Hard or Again starts the count again", () => {
        const deck = buildHandDeck();
        const firstStage = stageOf(deck, 1);
        let userData = review(createEmptyUserData(), firstStage.id, "good", DAY_ONE);
        userData = review(userData, firstStage.id, "hard", DAY_TWO);
        expect(isStageKnown(userData, firstStage.id)).toBe(false);
        userData = review(userData, firstStage.id, "good", DAY_FOUR);
        expect(isStageKnown(userData, firstStage.id)).toBe(false);
        // Two Good reviews on one day count as one day.
        const sameDayData = review(review(createEmptyUserData(), firstStage.id, "good", DAY_ONE), firstStage.id, "good", new Date("2026-12-01T18:00:00"));
        expect(isStageKnown(sameDayData, firstStage.id)).toBe(false);
    });

    it("replaces the earlier stage once the grown card starts, and brings it back if the grown card is suspended", () => {
        const deck = buildHandDeck();
        const firstStage = stageOf(deck, 1);
        const grownStage = stageOf(deck, 2);
        let userData = review(createEmptyUserData(), firstStage.id, "good", DAY_ONE);
        userData = review(userData, firstStage.id, "good", DAY_FOUR);
        userData = review(userData, grownStage.id, "good", DAY_FOUR);
        const status = findStageStatus(deck, userData);
        expect(status.grownCardIds.has(firstStage.id)).toBe(true);
        expect(isCardInPlay(firstStage, status, userData)).toBe(false);
        expect(isCardInPlay(grownStage, status, userData)).toBe(true);

        // Only the grown card counts in progress and in the forecast.
        const progress = summarizeDeckProgress(deck, userData, DAY_FOUR);
        expect(progress.startedCount).toBe(1);
        let forecastTotal = 0;
        const forecast = buildReviewForecast(deck, userData, DAY_FOUR, 60);
        for (let dayIndex = 0; dayIndex < forecast.length; dayIndex++) {
            forecastTotal += forecast[dayIndex].cardCount;
        }
        expect(forecastTotal).toBe(1);

        const suspendedData = updateCardFlags(userData, grownStage.id, { suspended: true });
        const suspendedStatus = findStageStatus(deck, suspendedData);
        expect(isCardInPlay(firstStage, suspendedStatus, suspendedData)).toBe(true);
        expect(isCardInPlay(grownStage, suspendedStatus, suspendedData)).toBe(false);
    });
});
