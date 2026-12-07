import { describe, expect, it } from "vitest";
import { buildDeck, generateCardsForTool, TYPED_DETAILS_ADDITION, TYPED_ITEMS_ADDITION } from "../src/cards/cardGenerator";
import type { DiagramCard, GroupsCard, OrderCard, SortingGroupAnswer, StudyCard } from "../src/cards/cardTypes";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../src/content/contentLibrary";
import type { ContentProblem } from "../src/content/contentTypes";
import { parseToolFile } from "../src/content/outlineParser";
import { gradeDiagram } from "../src/matching/diagramMatcher";
import { gradeSorting } from "../src/matching/groupsMatcher";
import { recognizeTypedSlots } from "../src/matching/typedItemMatcher";
import { describeGrowth, findStageStatus, mayStartByStage } from "../src/scheduling/cardStages";
import { recordReview } from "../src/scheduling/reviewRecorder";
import { createEmptyUserData, type UserData } from "../src/storage/userDataStore";

const starterDeck = buildDeck(parseAllTools(getContentFiles(getRepositoryFiles(), {})));

const MAWL_LINES = [
    "@tool MAWL",
    "@part Leadership development",
    "order: MAWL: put the four steps in order",
    "    Model",
    "    Assist",
    "    Watch",
    "    Launch",
];

// The card of a tool at a stage: placed or typed.
function findToolCard(toolName: string, kind: StudyCard["kind"], typed: boolean): StudyCard {
    const toolCards = starterDeck.cardsByTool[toolName];
    for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
        const card = toolCards[cardIndex];
        if (card.kind === kind && "typed" in card && card.typed === typed) {
            return card;
        }
    }
    throw new Error(`${toolName} has no ${typed ? "typed " : ""}${kind} card`);
}

function warningsOf(problems: ContentProblem[]): string[] {
    const messages: string[] = [];
    for (let problemIndex = 0; problemIndex < problems.length; problemIndex++) {
        if (problems[problemIndex].severity === "warning") {
            messages.push(problems[problemIndex].message);
        }
    }
    return messages;
}

function errorsOf(problems: ContentProblem[]): string[] {
    const messages: string[] = [];
    for (let problemIndex = 0; problemIndex < problems.length; problemIndex++) {
        if (problems[problemIndex].severity === "error") {
            messages.push(problems[problemIndex].message);
        }
    }
    return messages;
}

function reviewGood(userData: UserData, cardId: string, reviewedAt: Date): UserData {
    return recordReview(userData, {
        cardId: cardId,
        grade: "good",
        hintUsed: false,
        detail: "",
        itemOutcomes: [],
    }, reviewedAt);
}

describe("then type", () => {
    it("keeps the placed card and its history, and adds the typed card as its next stage", () => {
        const placedOnly = generateCardsForTool(parseToolFile("mawl.txt", MAWL_LINES.join("\n")));
        const withTyping = generateCardsForTool(parseToolFile("mawl.txt", MAWL_LINES.concat(["then type: MAWL: type the four steps in order"]).join("\n")));
        expect(placedOnly.length).toBe(1);
        expect(placedOnly[0].stage).toBeUndefined();
        expect(withTyping.length).toBe(2);
        expect(withTyping[0].id).toBe(placedOnly[0].id);
        const typedCard = withTyping[1] as OrderCard;
        expect(typedCard.id).not.toBe(placedOnly[0].id);
        expect(typedCard.typed).toBe(true);
        expect(typedCard.prompt).toBe("MAWL: type the four steps in order");
        expect(typedCard.stage).toMatchObject({ stageNumber: 2, stageCount: 2, addedDescription: TYPED_ITEMS_ADDITION });
        expect(withTyping[0].stage).toMatchObject({ stageNumber: 1, stageCount: 2 });
    });

    it("uses the block's own prompt when \"then type\" gives none", () => {
        const cards = generateCardsForTool(parseToolFile("mawl.txt", MAWL_LINES.concat(["then type"]).join("\n")));
        expect(cards[1].prompt).toBe("MAWL: put the four steps in order");
    });

    it("brings the typed card in only once the placed card is known", () => {
        const deck = buildDeck([parseToolFile("mawl.txt", MAWL_LINES.concat(["then type"]).join("\n"))]);
        const placedCard = deck.cards[0];
        const typedCard = deck.cards[1];
        let userData = createEmptyUserData();
        expect(mayStartByStage(placedCard, findStageStatus(deck, userData))).toBe(true);
        expect(mayStartByStage(typedCard, findStageStatus(deck, userData))).toBe(false);
        userData = reviewGood(userData, placedCard.id, new Date("2026-12-01T09:00:00"));
        expect(describeGrowth(placedCard, deck, userData, "good", new Date("2026-12-01T18:00:00"))).toBe("Get it right again on another day and this card grows, with each item typed instead of placed.");
        expect(mayStartByStage(typedCard, findStageStatus(deck, userData))).toBe(false);
        userData = reviewGood(userData, placedCard.id, new Date("2026-12-02T09:00:00"));
        expect(mayStartByStage(typedCard, findStageStatus(deck, userData))).toBe(true);
    });

    it("says when \"then type\" follows no block, or a block has two", () => {
        const noBlock = parseToolFile("mawl.txt", "@tool MAWL\nthen type");
        expect(errorsOf(noBlock.problems)).toEqual(["\"then type\" goes right after an order:, groups:, diagram: or facts: block, unindented."]);
        const twice = parseToolFile("mawl.txt", MAWL_LINES.concat(["then type", "then type"]).join("\n"));
        expect(warningsOf(twice.problems)).toEqual([]);
        expect(errorsOf(twice.problems)).toEqual(["\"then type\" goes right after an order:, groups:, diagram: or facts: block, unindented."]);
        const misspelled = parseToolFile("mawl.txt", MAWL_LINES.concat(["then typed"]).join("\n"));
        expect(errorsOf(misspelled.problems)).toEqual(["Write \"then type\", or \"then type: \" and the typed card's prompt."]);
    });

    it("adds no typed stage to a drawing whose labels have no details, since its labels are typed already", () => {
        const tool = parseToolFile("circles.txt", [
            "@tool 3 Circles",
            "diagram: Label the 3 Circles {drawing: three-circles}",
            "    design: God's design",
            "    brokenness: Brokenness",
            "then type",
        ].join("\n"));
        expect(warningsOf(tool.problems)[0]).toContain("\"then type\" types the details under a drawing's labels");
        expect(generateCardsForTool(tool).length).toBe(1);
    });
});

describe("typing the items of a card that was placed", () => {
    it("recognizes each item from its key word and grades it like a placed one: one item out of place is one mistake", () => {
        const typedCard = findToolCard("MAWL", "order", true) as OrderCard;
        expect(typedCard.prompt).toBe("MAWL: type the four steps in order");
        const orderedGroup: SortingGroupAnswer[] = [{ items: typedCard.items, ordered: true }];
        const inOrder = recognizeTypedSlots(orderedGroup, [["model", "assist", "watch", "launch"]], "keyword");
        expect(gradeSorting(orderedGroup, inOrder).grade).toBe("good");
        const lastFirst = gradeSorting(orderedGroup, recognizeTypedSlots(orderedGroup, [["launch", "model", "assist", "watch"]], "keyword"));
        expect(lastFirst.mistakeCount).toBe(1);
        expect(lastFirst.grade).toBe("hard");
    });

    it("does not count a slot left empty or naming two items", () => {
        const typedCard = findToolCard("MAWL", "order", true) as OrderCard;
        const orderedGroup: SortingGroupAnswer[] = [{ items: typedCard.items, ordered: true }];
        const recognizedKeys = recognizeTypedSlots(orderedGroup, [["model assist", "", "watch", "launch"]], "keyword");
        expect(recognizedKeys[0][0]).toBeNull();
        expect(recognizedKeys[0][1]).toBeNull();
        expect(recognizedKeys[0][2]).not.toBeNull();
        expect(gradeSorting(orderedGroup, recognizedKeys).mistakeCount).toBe(2);
    });

    it("types each part of a 3/3rds gathering into its third, other wordings accepted", () => {
        const placedCard = findToolCard("3/3rds", "groups", false) as GroupsCard;
        const typedCard = findToolCard("3/3rds", "groups", true) as GroupsCard;
        expect(typedCard.prompt).toBe("3/3rds: type each part of the gathering in its third, in order");
        expect(typedCard.id).not.toBe(placedCard.id);
        const typedTexts = [
            ["care", "worship", "loving accountability", "vision"],
            ["new lesson", "retell", "practice", "Lord's Supper"],
            ["set goals", "commission and pray"],
        ];
        const result = gradeSorting(typedCard.groups, recognizeTypedSlots(typedCard.groups, typedTexts, "keyword"));
        expect(result.correctCount).toBe(10);
        expect(result.grade).toBe("good");
        const careInLookUp = gradeSorting(typedCard.groups, recognizeTypedSlots(typedCard.groups, [
            ["worship", "loving accountability", "vision", ""],
            ["care", "new lesson", "retell", "practice"],
            ["set goals", "commission and pray"],
        ], "keyword"));
        expect(careInLookUp.slotCorrect[1][0]).toBe(false);
        expect(careInLookUp.grade).toBe("again");
    });

    it("types what to do next under each light of the Four Responses, a step of two lights counting under either", () => {
        const typedCard = findToolCard("Four Responses", "diagram", true) as DiagramCard;
        expect(typedCard.drawingName).toBe("traffic-light");
        expect(typedCard.stage).toMatchObject({ stageNumber: 3, stageCount: 3, addedDescription: TYPED_DETAILS_ADDITION });
        const labels = { red: "not interested", yellow: "interested, not ready", green: "ready to believe", believer: "already a believer" };
        const detailTexts = [
            ["move on", "keep praying"],
            ["go back", "DBS"],
            ["baptize", "short-term discipleship", "train to share"],
            ["train them to share", "cast vision"],
        ];
        const result = gradeDiagram(typedCard, labels, {}, recognizeTypedSlots(typedCard.details, detailTexts, "keyword"));
        expect(result.labelCorrectCount).toBe(4);
        expect(result.correctCount).toBe(13);
        expect(result.grade).toBe("good");

        const sharingUnderRed = gradeDiagram(typedCard, labels, {}, recognizeTypedSlots(typedCard.details, [
            ["move on", "train to share"],
            ["go back", "DBS"],
            ["baptize", "short-term discipleship", "train to share"],
            ["train them to share", "cast vision"],
        ], "keyword"));
        expect(sharingUnderRed.detailResult?.slotCorrect[0][1]).toBe(false);
        expect(sharingUnderRed.correctCount).toBe(12);
        expect(sharingUnderRed.grade).toBe("hard");
    });
});
