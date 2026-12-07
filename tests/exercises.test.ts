import { describe, expect, it } from "vitest";
import { buildDeck, generateCardsForTool } from "../src/cards/cardGenerator";
import { isListCard, type AnswerItem, type ClozeCard, type DiagramCard, type OrderCard, type StudyCard } from "../src/cards/cardTypes";
import { chooseHiddenWordIndexes } from "../src/cards/clozeHiding";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../src/content/contentLibrary";
import { parseToolFile } from "../src/content/outlineParser";
import { clozeWordMatches, splitWordParts } from "../src/matching/clozeMatcher";
import { acceptWordingForRegion, gradeDiagram } from "../src/matching/diagramMatcher";
import { gradeByMistakes } from "../src/matching/mistakeGrading";
import { DISTRACTOR_INDEX, gradeOrder } from "../src/matching/orderMatcher";
import { isIgnoredWord, splitIntoTokens } from "../src/matching/textNormalizer";
import {
    CLOZE_HIDDEN_SHARES,
    describeLevelChange,
    distractorCountFor,
    hiddenShareFor,
    maximumLevelOf,
    nextExerciseLevel,
} from "../src/scheduling/exerciseLevels";
import { recordReview } from "../src/scheduling/reviewRecorder";
import { createEmptyUserData } from "../src/storage/userDataStore";

const starterDeck = buildDeck(parseAllTools(getContentFiles(getRepositoryFiles(), {})));

function findCard(kind: StudyCard["kind"], promptStart: string): StudyCard {
    for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
        const card = starterDeck.cards[cardIndex];
        if (card.kind === kind && card.prompt.startsWith(promptStart)) {
            return card;
        }
    }
    throw new Error(`No ${kind} card starts with "${promptStart}"`);
}

function findOrderCard(promptStart: string): OrderCard {
    return findCard("order", promptStart) as OrderCard;
}

function findDiagramCard(promptStart: string): DiagramCard {
    return findCard("diagram", promptStart) as DiagramCard;
}

function findClozeCard(promptStart: string): ClozeCard {
    return findCard("cloze", promptStart) as ClozeCard;
}

function textsOf(items: AnswerItem[]): string[] {
    const texts: string[] = [];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
        texts.push(items[itemIndex].officialText);
    }
    return texts;
}

// The slots as a learner fills them by tapping items: each text becomes its item's index,
// or the distractor index when it is not one of the card's items.
function placeByTexts(card: OrderCard, placedTexts: string[]): number[] {
    const placedItemIndexes: number[] = [];
    for (let slotIndex = 0; slotIndex < placedTexts.length; slotIndex++) {
        let placedIndex = DISTRACTOR_INDEX;
        for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
            if (card.items[itemIndex].officialText === placedTexts[slotIndex]) {
                placedIndex = itemIndex;
            }
        }
        placedItemIndexes.push(placedIndex);
    }
    return placedItemIndexes;
}

describe("the starter deck", () => {
    it("has no typed flashcards, only order, groups, diagram and fill-in exercises", () => {
        for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
            const card = starterDeck.cards[cardIndex];
            expect(isListCard(card), card.prompt).toBe(false);
            expect(["order", "groups", "diagram", "cloze"]).toContain(card.kind);
        }
    });

    it("draws Elder Burger, Four Fields, 3 Circles, Identity, SWORD and the Bridge to Discipleship as diagrams", () => {
        const drawingsByTool: Record<string, string> = {};
        for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
            const card = starterDeck.cards[cardIndex];
            if (card.kind === "diagram") {
                drawingsByTool[card.toolName] = card.drawingName;
            }
        }
        expect(drawingsByTool).toEqual({
            "Four Fields": "four-fields",
            "15-second testimony": "testimony",
            "3 Circles": "three-circles",
            "Elder Burger": "elder-burger",
            "Identity": "identity",
            "SWORD": "sword",
            "Bridge to Discipleship": "bridge-to-discipleship",
        });
    });

    it("adds Identity from 2 Corinthians 5:17-21: a diagram of six labels and the five verses to fill in", () => {
        const identityCards = starterDeck.cardsByTool["Identity"];
        expect(identityCards.length).toBe(6);
        const diagramCard = findDiagramCard("Label who we are in Christ");
        expect(diagramCard.regions.length).toBe(6);
        expect(findClozeCard("2 Corinthians 5:17-21 (part 1 of 5)").text.startsWith("Therefore if anyone is in Christ")).toBe(true);
    });

    it("turns the typed flashcards back on with @options flashcards", () => {
        const toolText = getRepositoryFiles()["02-tools-by-part.txt"];
        const exerciseCards = generateCardsForTool(parseToolFile("02-tools-by-part.txt", toolText));
        expect(exerciseCards.length).toBe(2);
        expect(isListCard(exerciseCards[0])).toBe(false);
        const withFlashcards = toolText.replace("@status unverified", "@status unverified\n@options flashcards");
        const cards = generateCardsForTool(parseToolFile("02-tools-by-part.txt", withFlashcards));
        expect(cards.length).toBe(8);
        expect(isListCard(cards[2])).toBe(true);
    });
});

describe("ordered reconstruction", () => {
    it("grades the three thirds of a 3/3rds gathering", () => {
        const thirdsText = "@tool 3/3rds\norder: Reconstruct a 3/3rds gathering in the correct order\n    Look Back\n    Look Up\n    Look Forward";
        const card = generateCardsForTool(parseToolFile("thirds.txt", thirdsText))[0] as OrderCard;
        expect(textsOf(card.items)).toEqual(["Look Back", "Look Up", "Look Forward"]);
        expect(gradeOrder(placeByTexts(card, ["Look Back", "Look Up", "Look Forward"]), 3).grade).toBe("good");
        const oneOutOfPlace = gradeOrder(placeByTexts(card, ["Look Up", "Look Back", "Look Forward"]), 3);
        expect(oneOutOfPlace.mistakeCount).toBe(1);
        expect(oneOutOfPlace.grade).toBe("hard");
        expect(gradeOrder(placeByTexts(card, ["Look Forward", "Look Up", "Look Back"]), 3).grade).toBe("again");
    });

    it("counts an item moved to the wrong place as one mistake, not one for every item it pushed along", () => {
        const card = findOrderCard("Commands of Christ");
        const placedTexts = ["Make disciples"];
        for (let itemIndex = 0; itemIndex < card.items.length - 1; itemIndex++) {
            placedTexts.push(card.items[itemIndex].officialText);
        }
        const result = gradeOrder(placeByTexts(card, placedTexts), card.items.length);
        expect(result.mistakeCount).toBe(1);
        expect(result.slotInOrder[0]).toBe(false);
        expect(result.slotInOrder[1]).toBe(true);
        expect(result.grade).toBe("hard");
    });

    it("counts an item from another list as a mistake", () => {
        const card = findOrderCard("SWORD");
        const result = gradeOrder(placeByTexts(card, ["What do we learn about God, or the Father's heart?", "What do we learn about mankind?", "Look Back", "What are examples or commands to avoid?"]), 4);
        expect(result.inOrderCount).toBe(3);
        expect(result.slotInOrder[2]).toBe(false);
        expect(result.grade).toBe("hard");
    });

    it("mixes in items from other lists only as the card gets stronger, nearest lists first", () => {
        const partsCard = findOrderCard("Mature church: put the 5 Parts");
        expect(partsCard.distractorCandidates[0].officialText).toBe("Jesus Christ");
        const swordCard = findOrderCard("SWORD");
        const swordTexts = textsOf(swordCard.items);
        for (let candidateIndex = 0; candidateIndex < swordCard.distractorCandidates.length; candidateIndex++) {
            expect(swordTexts).not.toContain(swordCard.distractorCandidates[candidateIndex].officialText);
        }
        expect(maximumLevelOf(swordCard)).toBe(3);
        expect(distractorCountFor(0, swordCard.distractorCandidates.length)).toBe(0);
        expect(distractorCountFor(2, swordCard.distractorCandidates.length)).toBe(2);
        expect(describeLevelChange(swordCard, 0, 1)).toBe("Next time 1 item from another list is mixed in.");
    });
});

describe("diagram reconstruction", () => {
    it("grades the Four Fields from the mockup", () => {
        const card = findDiagramCard("Label the five parts of the Four Fields");
        const result = gradeDiagram(card, {
            entry: "Empty field",
            gospel: "Gospel",
            church: "Church",
            discipleship: "Discpleship",
            center: "Leadership development",
        }, {});
        const correctByRegion: Record<string, boolean> = {};
        for (let resultIndex = 0; resultIndex < result.regionResults.length; resultIndex++) {
            correctByRegion[result.regionResults[resultIndex].regionKey] = result.regionResults[resultIndex].correct;
        }
        expect(correctByRegion).toEqual({
            entry: false,
            gospel: true,
            discipleship: true,
            church: true,
            center: true,
        });
        expect(result.grade).toBe("hard");
    });

    it("does not count a place where every label was typed", () => {
        const card = findDiagramCard("Label the five parts of the Four Fields");
        const result = gradeDiagram(card, { entry: "entry gospel discipleship church leadership" }, {});
        expect(result.regionResults[0].correct).toBe(false);
        expect(result.grade).toBe("again");
    });

    it("needs every key word of a label, but not the small words", () => {
        const card = findDiagramCard("Label the 3 Circles");
        expect(gradeDiagram(card, { design: "design" }, {}).regionResults[0].correct).toBe(false);
        expect(gradeDiagram(card, { design: "Gods design" }, {}).regionResults[0].correct).toBe(true);
        expect(gradeDiagram(card, { repent: "repent & believe" }, {}).regionResults[4].correct).toBe(true);
    });

    it("accepts my own wording for a label with one tap", () => {
        const card = findDiagramCard("Label the Elder Burger");
        const typedTexts = { household: "Shepherd the flock" };
        const firstResult = gradeDiagram(card, typedTexts, {});
        expect(firstResult.regionResults[1].correct).toBe(false);
        expect(firstResult.regionResults[1].matchedAnyLabel).toBe(false);
        const corrections = acceptWordingForRegion({}, firstResult.regionResults[1].itemKey, "Shepherd the flock");
        expect(gradeDiagram(card, typedTexts, corrections).regionResults[1].correct).toBe(true);
    });

    it("grades the SWORD arrows from short answers or the whole question", () => {
        const card = findDiagramCard("SWORD: label each arrow");
        const shortResult = gradeDiagram(card, { god: "God", mankind: "mankind", follow: "follow", avoid: "avoid" }, {});
        expect(shortResult.correctCount).toBe(4);
        const questionResult = gradeDiagram(card, {
            god: "What do we learn about the Father's heart?",
            mankind: "What do we learn about man?",
            follow: "Commands to follow",
            avoid: "Examples to avoid",
        }, {});
        expect(questionResult.correctCount).toBe(4);
        const sidesSwapped = gradeDiagram(card, { god: "God", mankind: "mankind", follow: "avoid", avoid: "follow" }, {});
        expect(sidesSwapped.correctCount).toBe(2);
    });

    it("labels the six Bridge to Discipleship drawings in order", () => {
        const card = findDiagramCard("Bridge to Discipleship: label the six drawings");
        expect(card.regions.length).toBe(6);
        const result = gradeDiagram(card, {
            lord: "Jesus is Lord and Savior",
            repent: "Repent",
            baptism: "Baptism",
            spirit: "Holy Spirit",
            promise: "The promise is for you and your children",
            church: "Healthy church",
        }, {});
        expect(result.correctCount).toBe(6);
        expect(result.grade).toBe("good");
        const outOfOrder = gradeDiagram(card, { lord: "Repent", repent: "Jesus is Lord" }, {});
        expect(outOfOrder.regionResults[0].correct).toBe(false);
        expect(outOfOrder.regionResults[1].correct).toBe(false);
    });

    it("reports unknown drawings and places as errors", () => {
        const unknownDrawing = parseToolFile("test.txt", "@tool Test\ndiagram: Label it {drawing: nowhere}\n    entry: Entry");
        expect(unknownDrawing.problems[0].severity).toBe("error");
        const unknownPlace = parseToolFile("test.txt", "@tool Test\ndiagram: Label it {drawing: four-fields}\n    middle: Entry");
        expect(unknownPlace.problems[0].message).toContain("is not a place in the four-fields drawing");
    });
});

describe("progressive cloze", () => {
    it("hides more words at each level and keeps hiding the words hidden before", () => {
        const card = findClozeCard("Matthew 24:14");
        let previousHidden = new Set<number>();
        for (let level = 0; level < CLOZE_HIDDEN_SHARES.length; level++) {
            const hidden = chooseHiddenWordIndexes(card.hidingOrder, hiddenShareFor(level));
            expect(hidden.size).toBeGreaterThan(previousHidden.size);
            const previousWordIndexes = Array.from(previousHidden);
            for (let position = 0; position < previousWordIndexes.length; position++) {
                expect(hidden.has(previousWordIndexes[position])).toBe(true);
            }
            previousHidden = hidden;
        }
        expect(previousHidden.size).toBe(card.words.length);
    });

    it("hides the words that carry meaning before small words such as 'the' and 'of'", () => {
        const card = findClozeCard("Matthew 24:14");
        const hidden = chooseHiddenWordIndexes(card.hidingOrder, hiddenShareFor(0));
        const hiddenWordIndexes = Array.from(hidden);
        for (let position = 0; position < hiddenWordIndexes.length; position++) {
            const hiddenWord = card.words[hiddenWordIndexes[position]];
            const tokens = splitIntoTokens(hiddenWord);
            expect(isIgnoredWord(tokens[0]), hiddenWord).toBe(false);
        }
    });

    it("checks a blank ignoring capitals and punctuation, with one wrong letter in longer words", () => {
        expect(splitWordParts("kingdom,")).toEqual({ leading: "", core: "kingdom", trailing: "," });
        expect(splitWordParts("\"Those")).toEqual({ leading: "\"", core: "Those", trailing: "" });
        expect(clozeWordMatches("Kingdom", "kingdom")).toBe(true);
        expect(clozeWordMatches("kingdm", "kingdom")).toBe(true);
        expect(clozeWordMatches("someones", "someone's")).toBe(true);
        expect(clozeWordMatches("teh", "the")).toBe(false);
        expect(clozeWordMatches("3", "2")).toBe(false);
        expect(clozeWordMatches("", "gospel")).toBe(false);
    });

    it("grades by the share of blanks right", () => {
        expect(gradeByMistakes(0, 6)).toBe("good");
        expect(gradeByMistakes(1, 6)).toBe("hard");
        expect(gradeByMistakes(2, 6)).toBe("again");
        expect(gradeByMistakes(2, 20)).toBe("hard");
        expect(gradeByMistakes(3, 20)).toBe("again");
        expect(gradeByMistakes(1, 2)).toBe("again");
    });

    it("raises the level on Good, keeps it on Hard, lowers it on Again, and saves it with the review", () => {
        const card = findClozeCard("Matthew 24:14");
        const maximumLevel = maximumLevelOf(card);
        expect(nextExerciseLevel(0, "good", maximumLevel)).toBe(1);
        expect(nextExerciseLevel(2, "hard", maximumLevel)).toBe(2);
        expect(nextExerciseLevel(2, "again", maximumLevel)).toBe(1);
        expect(nextExerciseLevel(0, "again", maximumLevel)).toBe(0);
        expect(nextExerciseLevel(maximumLevel, "good", maximumLevel)).toBe(maximumLevel);
        expect(describeLevelChange(card, 0, 1)).toBe("Next time 40% of the words are hidden.");

        const afterGood = recordReview(createEmptyUserData(), {
            cardId: card.id,
            grade: "good",
            hintUsed: false,
            detail: "6 / 6 words",
            itemOutcomes: [],
            exerciseLevelAfter: 1,
        }, new Date("2026-12-06T12:00:00"));
        expect(afterGood.cardProgress[card.id].exerciseLevel).toBe(1);
    });
});
