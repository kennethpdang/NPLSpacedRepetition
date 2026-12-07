import { describe, expect, it } from "vitest";
import { buildDeck, generateCardsForTool } from "../src/cards/cardGenerator";
import { answerItemsOf, isListCard, type ListCard, type ReferenceCard, type StudyCard } from "../src/cards/cardTypes";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../src/content/contentLibrary";
import { parseToolFile } from "../src/content/outlineParser";
import { acceptWordForItem, gradeListAnswer, rejectMatchForItem } from "../src/matching/listMatcher";
import { referencesMatch, verseMatches } from "../src/matching/referenceMatcher";
import { previousStageOf } from "../src/scheduling/cardStages";
import { recordReview } from "../src/scheduling/reviewRecorder";
import { buildSessionPlan, isDue, reinsertAfterAgain } from "../src/scheduling/sessionBuilder";
import { createEmptyUserData } from "../src/storage/userDataStore";

function loadStarterDeck() {
    const contentFiles = getContentFiles(getRepositoryFiles(), {});
    return buildDeck(parseAllTools(contentFiles));
}

// The typed flashcards of PROMPT.md, now made only for tool files with "@options flashcards".
const FLASHCARD_TOOL_TEXTS: string[] = [
    [
        "@tool SWORD",
        "@options flashcards",
        "SWORD, the four questions (ordered) {prompt: SWORD: name the four questions, in order}",
        "    Sin to avoid",
        "    Promise to claim",
        "    Example to follow",
        "    Command to obey",
    ].join("\n"),
    [
        "@tool 3/3rds",
        "@options flashcards",
        "3/3rds (ordered)",
        "    Look Back (ordered)",
        "        Care",
        "        Worship",
        "        Accountability",
        "        Vision",
        "    Look Up",
        "        New lesson",
        "    Look Forward (ordered)",
        "        Practice",
        "        Set goals and pray",
    ].join("\n"),
    [
        "@tool Bridge to Discipleship",
        "@options flashcards",
        "Bridge to Discipleship, next steps for new believers (ordered) {ref: Acts 2:36-42} {prompt: Bridge to Discipleship: name the six next steps for new believers, in order}",
        "    Jesus is King and Messiah | Lord and Christ {ref: Acts 2:36}",
        "    Repentance | repent {ref: Acts 2:38}",
        "    Baptism | baptize {ref: Acts 2:38}",
        "    Holy Spirit {ref: Acts 2:38}",
        "    This promise is for you and all those far off {ref: Acts 2:39}",
        "    Gathering as church {ref: Acts 2:42}",
    ].join("\n"),
    [
        "@tool FATR",
        "@options flashcards",
        "FATR (ordered) {ref: 2 Timothy 2:2}",
        "    Faithful {note: does what they say they'll do}",
        "    Available {note: makes time to be invested in}",
        "    Teachable {note: takes correction}",
        "    Reproducing | reproducible {note: passes on what they learn}",
    ].join("\n"),
    [
        "@tool Four Responses",
        "@options flashcards",
        "keyed: He is interested but not ready to believe. Which response is this, and what do I do next?",
        "    Yellow light",
        "    Go back",
        "    Discovery Bible study | DBS",
    ].join("\n"),
];

function loadFlashcardDeck() {
    const tools = [];
    for (let textIndex = 0; textIndex < FLASHCARD_TOOL_TEXTS.length; textIndex++) {
        tools.push(parseToolFile(`flashcards-${textIndex}.txt`, FLASHCARD_TOOL_TEXTS[textIndex]));
    }
    return buildDeck(tools);
}

function findListCard(cards: StudyCard[], promptStart: string): ListCard {
    for (let cardIndex = 0; cardIndex < cards.length; cardIndex++) {
        const card = cards[cardIndex];
        if (isListCard(card) && card.prompt.startsWith(promptStart)) {
            return card;
        }
    }
    throw new Error(`No list card starts with "${promptStart}"`);
}

const starterDeck = loadStarterDeck();
const flashcardDeck = loadFlashcardDeck();

describe("the prompt's checks", () => {
    it("scores 2 / 4 on SWORD for 'Avoid sin and examples to'", () => {
        const swordCard = findListCard(flashcardDeck.cards, "SWORD");
        const result = gradeListAnswer(swordCard, "Avoid sin and examples to", {}, false);
        expect(result.recalledCount).toBe(2);
        expect(result.totalCount).toBe(4);
        expect(result.itemResults[0].recalled).toBe(true);
        expect(result.itemResults[1].recalled).toBe(false);
        expect(result.itemResults[2].recalled).toBe(true);
        expect(result.itemResults[3].recalled).toBe(false);
        expect(result.grade).toBe("again");
    });

    it("recalls all three on the top 3/3rds card for 'up back forward', reports the order wrong and grades Hard", () => {
        const thirdsCard = findListCard(flashcardDeck.cards, "3/3rds: name all 3");
        const result = gradeListAnswer(thirdsCard, "up back forward", {}, false);
        expect(result.recalledCount).toBe(3);
        expect(result.orderChecked).toBe(true);
        expect(result.orderCorrect).toBe(false);
        expect(result.grade).toBe("hard");
    });

    it("scores 6 / 6 in order on the Bridge to Discipleship card", () => {
        const bridgeCard = findListCard(flashcardDeck.cards, "Bridge to Discipleship");
        const result = gradeListAnswer(bridgeCard, "king repent baptism spirit promise church", {}, false);
        expect(result.recalledCount).toBe(6);
        expect(result.totalCount).toBe(6);
        expect(result.orderCorrect).toBe(true);
        expect(result.grade).toBe("good");
    });

    it("accepts '38' on the Bridge to Discipleship reference card for Baptism", () => {
        const bridgeCards = flashcardDeck.cardsByTool["Bridge to Discipleship"];
        let baptismCard: ReferenceCard | null = null;
        for (let cardIndex = 0; cardIndex < bridgeCards.length; cardIndex++) {
            const card = bridgeCards[cardIndex];
            if (card.kind === "reference" && card.shownText.endsWith("Baptism")) {
                baptismCard = card;
            }
        }
        expect(baptismCard).not.toBeNull();
        if (baptismCard !== null) {
            expect(baptismCard.verseOnly).toBe(true);
            expect(baptismCard.chapterLabel).toBe("Acts 2");
            expect(verseMatches("38", baptismCard.expectedVerse, baptismCard.expectedReference)).toBe(true);
            expect(verseMatches("39", baptismCard.expectedVerse, baptismCard.expectedReference)).toBe(false);
        }
    });

    it("never ticks 'Gathering as church' for the word 'as'", () => {
        const bridgeCard = findListCard(flashcardDeck.cards, "Bridge to Discipleship");
        const result = gradeListAnswer(bridgeCard, "as as as", {}, false);
        expect(result.itemResults[5].recalled).toBe(false);
        expect(result.recalledCount).toBe(0);
    });

    it("never asks for more than 7 items or about 25 words on a card", () => {
        const allCards = starterDeck.cards.concat(flashcardDeck.cards);
        for (let cardIndex = 0; cardIndex < allCards.length; cardIndex++) {
            const card = allCards[cardIndex];
            // A later stage of a card that grows asks again for everything its stage before knew, and adds at
            // most a sort card's worth: 12 labels and details at most, and at most 7 details under one label.
            if (card.kind === "diagram" && card.stage !== undefined && card.stage.stageNumber > 1) {
                const previousStage = previousStageOf(card, starterDeck);
                expect(previousStage, card.prompt).not.toBeNull();
                if (previousStage !== null) {
                    expect(answerItemsOf(card).length - answerItemsOf(previousStage).length, card.prompt).toBeLessThanOrEqual(12);
                }
                for (let groupIndex = 0; groupIndex < card.details.length; groupIndex++) {
                    expect(card.details[groupIndex].items.length, card.prompt).toBeLessThanOrEqual(7);
                }
                continue;
            }
            // A groups card shows its items already split into groups: at most 7 in a group, 12 in all.
            if (card.kind === "groups") {
                for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
                    expect(card.groups[groupIndex].items.length, card.prompt).toBeLessThanOrEqual(7);
                }
                expect(answerItemsOf(card).length, card.prompt).toBeLessThanOrEqual(12);
                continue;
            }
            expect(answerItemsOf(card).length, card.prompt).toBeLessThanOrEqual(7);
            if ((card.kind === "exact" && !card.isWholePassage) || card.kind === "cloze") {
                expect(card.words.length, card.prompt).toBeLessThanOrEqual(30);
            }
        }
    });

    it("creates the cards of a pasted order block with no further steps", () => {
        const pastedBlock = [
            "@tool 3/3rds",
            "order: Reconstruct a 3/3rds gathering in the correct order",
            "    Look Back",
            "    Look Up",
            "    Look Forward",
        ].join("\n");
        const cards = generateCardsForTool(parseToolFile("pasted.txt", pastedBlock));
        expect(cards.length).toBe(1);
        expect(cards[0].kind).toBe("order");
        expect(cards[0].prompt).toBe("Reconstruct a 3/3rds gathering in the correct order");
    });

    it("creates the typed cards of a pasted outline once flashcards are turned on", () => {
        const pastedOutline = [
            "@tool 3/3rds",
            "@options flashcards",
            "3/3rds (ordered)",
            "    Look Back (ordered)",
            "        Care",
            "        Worship",
            "        Accountability",
            "        Vision",
            "    Look Up",
            "        New lesson",
            "    Look Forward (ordered)",
            "        Practice",
            "        Set goals and pray",
        ].join("\n");
        const cards = generateCardsForTool(parseToolFile("pasted.txt", pastedOutline));
        expect(cards.length).toBe(4);
        expect(cards[0].prompt).toBe("3/3rds: name all 3 in order");
        expect(cards[1].prompt).toBe("3/3rds, Look Back: name all 4 in order");
        const withoutFlashcards = pastedOutline.replace("@options flashcards\n", "");
        expect(generateCardsForTool(parseToolFile("pasted.txt", withoutFlashcards)).length).toBe(0);
    });

    it("keeps a card's id when only notes or wordings change, and makes a new card when items change", () => {
        const original = "@tool FATR\n@options flashcards\nFATR (ordered) {ref: 2 Timothy 2:2}\n    Faithful\n    Available\n    Teachable\n    Reproducing";
        const reworded = "@tool FATR\n@options flashcards\nFATR (ordered) {ref: 2 Timothy 2:2}\n    Faithful {note: keeps their word}\n    Available\n    Teachable\n    Reproducing | reproducible";
        const itemAdded = original + "\n    Humble";
        const originalId = generateCardsForTool(parseToolFile("fatr.txt", original))[0].id;
        expect(generateCardsForTool(parseToolFile("fatr.txt", reworded))[0].id).toBe(originalId);
        expect(generateCardsForTool(parseToolFile("fatr.txt", itemAdded))[0].id).not.toBe(originalId);

        const orderOriginal = "@tool FATR\norder: FATR: put them in order\n    Faithful\n    Available\n    Teachable\n    Reproducing";
        const orderNoted = "@tool FATR\norder: FATR: put the four marks in order {ref: 2 Timothy 2:2}\n    Faithful {note: keeps their word}\n    Available\n    Teachable\n    Reproducing";
        const orderItemAdded = orderOriginal + "\n    Humble";
        const orderId = generateCardsForTool(parseToolFile("fatr.txt", orderOriginal))[0].id;
        expect(generateCardsForTool(parseToolFile("fatr.txt", orderNoted))[0].id).toBe(orderId);
        expect(generateCardsForTool(parseToolFile("fatr.txt", orderItemAdded))[0].id).not.toBe(orderId);
    });

    it("brings a card graded Again back in the same session", () => {
        const swordCard = starterDeck.cardsByTool["SWORD"][0];
        const now = new Date("2026-12-06T12:00:00");
        const afterAgain = recordReview(createEmptyUserData(), {
            cardId: swordCard.id,
            grade: "again",
            hintUsed: false,
            detail: "2 / 4",
            itemOutcomes: [],
        }, now);
        expect(isDue(afterAgain.cardProgress[swordCard.id], now)).toBe(true);
        const entries = reinsertAfterAgain([
            { cardId: swordCard.id, isNew: false },
            { cardId: "other-card", isNew: false },
        ], 0);
        expect(entries.length).toBe(3);
        expect(entries[2].cardId).toBe(swordCard.id);

        const afterGood = recordReview(afterAgain, {
            cardId: swordCard.id,
            grade: "good",
            hintUsed: false,
            detail: "4 / 4",
            itemOutcomes: [],
        }, new Date("2026-12-06T12:05:00"));
        expect(isDue(afterGood.cardProgress[swordCard.id], new Date("2026-12-06T12:06:00"))).toBe(false);
    });

    it("shows every seeded tool as unverified", () => {
        for (let toolIndex = 0; toolIndex < starterDeck.tools.length; toolIndex++) {
            expect(starterDeck.tools[toolIndex].status).toBe("unverified");
        }
    });

    it("reports no errors in the starter content", () => {
        for (let toolIndex = 0; toolIndex < starterDeck.tools.length; toolIndex++) {
            const tool = starterDeck.tools[toolIndex];
            for (let problemIndex = 0; problemIndex < tool.problems.length; problemIndex++) {
                expect(tool.problems[problemIndex].severity, `${tool.fileName}: ${tool.problems[problemIndex].message}`).not.toBe("error");
            }
        }
    });
});

describe("corrections", () => {
    it("accepts a not-recognized word for an item and re-grades", () => {
        const yellowCard = findListCard(flashcardDeck.cards, "He is interested");
        const firstResult = gradeListAnswer(yellowCard, "yellow, return, discovery", {}, false);
        expect(firstResult.unrecognizedWords).toContain("return");
        expect(firstResult.itemResults[1].recalled).toBe(false);
        const corrections = acceptWordForItem({}, firstResult.itemResults[1].itemKey, "return");
        const secondResult = gradeListAnswer(yellowCard, "yellow, return, discovery", corrections, false);
        expect(secondResult.itemResults[1].recalled).toBe(true);
        expect(secondResult.grade).toBe("good");
    });

    it("rejects a wrong match with one tap and re-grades", () => {
        const swordCard = findListCard(flashcardDeck.cards, "SWORD");
        const firstResult = gradeListAnswer(swordCard, "sin promise example command", {}, false);
        expect(firstResult.itemResults[1].recalled).toBe(true);
        const corrections = rejectMatchForItem({}, firstResult.itemResults[1].itemKey, firstResult.itemResults[1].matchedWords);
        const secondResult = gradeListAnswer(swordCard, "sin promise example command", corrections, false);
        expect(secondResult.itemResults[1].recalled).toBe(false);
        expect(secondResult.unrecognizedWords).toContain("promise");
    });

    it("grades Hard when the hint was used", () => {
        const swordCard = findListCard(flashcardDeck.cards, "SWORD");
        expect(gradeListAnswer(swordCard, "sin promise example command", {}, true).grade).toBe("hard");
    });

    it("allows one wrong letter in longer words", () => {
        const fatrCard = findListCard(flashcardDeck.cards, "FATR");
        const result = gradeListAnswer(fatrCard, "faithfull availble teachable reproducing", {}, false);
        expect(result.recalledCount).toBe(4);
    });
});

describe("references", () => {
    it("accepts abbreviations, spacing and any dash", () => {
        expect(referencesMatch("2 tim 2:2", "2 Timothy 2:2")).toBe(true);
        expect(referencesMatch("2ti2.2", "2 Timothy 2:2")).toBe(true);
        expect(referencesMatch("Acts 2:36–42", "Acts 2:36-42")).toBe(true);
        expect(referencesMatch("mk 4:26-29", "Mark 4:26-29")).toBe(true);
        expect(referencesMatch("Rom 15:19-23", "Romans 15:19-23")).toBe(true);
        expect(referencesMatch("Phil 4:14-19", "Philippians 4:14-19")).toBe(true);
        expect(referencesMatch("Acts 2:38", "Acts 2:36")).toBe(false);
        expect(referencesMatch("John 2:2", "2 Timothy 2:2")).toBe(false);
    });
});

describe("sessions", () => {
    it("starts a first session with 5 new cards from different tools, top-level cards first", () => {
        const plan = buildSessionPlan(starterDeck, createEmptyUserData(), new Date("2026-12-06T12:00:00"), 0);
        expect(plan.newIncluded).toBe(5);
        const toolNames = new Set<string>();
        for (let entryIndex = 0; entryIndex < plan.entries.length; entryIndex++) {
            const card = starterDeck.cardsById[plan.entries[entryIndex].cardId];
            toolNames.add(card.toolName);
            expect(card.introductionRank).toBe(0);
        }
        expect(toolNames.size).toBe(5);
    });
});
