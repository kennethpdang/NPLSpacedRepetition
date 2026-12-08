import { describe, expect, it } from "vitest";
import { buildDeck, generateCardsForTool } from "../src/cards/cardGenerator";
import type { DiagramCard, GroupsCard, StudyCard } from "../src/cards/cardTypes";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../src/content/contentLibrary";
import { parseToolFile } from "../src/content/outlineParser";
import { gradeGroups } from "../src/matching/groupsMatcher";
import { normalizeForKey } from "../src/matching/textNormalizer";
import { describeLevelChange, maximumLevelOf } from "../src/scheduling/exerciseLevels";

const starterDeck = buildDeck(parseAllTools(getContentFiles(getRepositoryFiles(), {})));

function findCardByPrompt(promptStart: string): StudyCard {
    for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
        if (starterDeck.cards[cardIndex].prompt.startsWith(promptStart)) {
            return starterDeck.cards[cardIndex];
        }
    }
    throw new Error(`No card starts with "${promptStart}"`);
}

function findGroupsCard(promptStart: string): GroupsCard {
    const card = findCardByPrompt(promptStart);
    if (card.kind !== "groups") {
        throw new Error(`"${promptStart}" is a ${card.kind} card`);
    }
    return card;
}

function groupsCardFromText(toolText: string): GroupsCard {
    const cards = generateCardsForTool(parseToolFile("test.txt", toolText));
    expect(cards.length).toBe(1);
    return cards[0] as GroupsCard;
}

// The slots as a learner fills them: for each group, the texts placed in its slots, in slot order.
function placeTexts(placedTexts: string[][]): Array<Array<string | null>> {
    const placedKeys: Array<Array<string | null>> = [];
    for (let groupIndex = 0; groupIndex < placedTexts.length; groupIndex++) {
        const groupKeys: Array<string | null> = [];
        for (let slotIndex = 0; slotIndex < placedTexts[groupIndex].length; slotIndex++) {
            groupKeys.push(normalizeForKey(placedTexts[groupIndex][slotIndex]));
        }
        placedKeys.push(groupKeys);
    }
    return placedKeys;
}

const THIRDS_IN_PLACE = [
    ["Care", "Worship", "Loving accountability", "Vision"],
    ["New lesson", "Close Bible and retell", "Practice", "Communion (church only)"],
    ["Set goals", "Commission and pray"],
];

describe("sorting into groups", () => {
    it("builds the 3/3rds card from your whiteboard: three thirds, ten parts in order", () => {
        const card = findGroupsCard("3/3rds: put each part of the gathering in its third");
        expect(card.ordered).toBe(true);
        const headings: string[] = [];
        const itemCounts: number[] = [];
        for (let groupIndex = 0; groupIndex < card.groups.length; groupIndex++) {
            headings.push(card.groups[groupIndex].heading.officialText);
            itemCounts.push(card.groups[groupIndex].items.length);
        }
        expect(headings).toEqual(["Look back", "Look up", "Look forward"]);
        expect(itemCounts).toEqual([4, 4, 2]);
        // Once it is known, the card grows into one where each part is typed into its third.
        expect(starterDeck.cardsByTool["3/3rds"].length).toBe(2);
    });

    it("grades the 3/3rds card: in its third and in order", () => {
        const card = findGroupsCard("3/3rds: put each part of the gathering in its third");
        expect(gradeGroups(card, placeTexts(THIRDS_IN_PLACE)).grade).toBe("good");

        const twoSwapped = gradeGroups(card, placeTexts([
            ["Worship", "Care", "Loving accountability", "Vision"],
            ["New lesson", "Close Bible and retell", "Practice", "Communion (church only)"],
            ["Set goals", "Commission and pray"],
        ]));
        expect(twoSwapped.mistakeCount).toBe(1);
        expect(twoSwapped.grade).toBe("hard");

        const wrongThirds = gradeGroups(card, placeTexts([
            ["Care", "Worship", "Loving accountability", "Practice"],
            ["New lesson", "Close Bible and retell", "Vision", "Communion (church only)"],
            ["Set goals", "Commission and pray"],
        ]));
        expect(wrongThirds.mistakeCount).toBe(2);
        expect(wrongThirds.slotCorrect[0][3]).toBe(false);
        expect(wrongThirds.slotCorrect[1][2]).toBe(false);
        expect(wrongThirds.itemRecalled[0][3]).toBe(false);
        expect(wrongThirds.grade).toBe("again");
    });

    it("ignores the order within a group unless the block says (ordered)", () => {
        const card = groupsCardFromText([
            "@tool Mature church",
            "groups: Mature church: put each one under its number on the right hand",
            "    1 Head",
            "        Jesus Christ",
            "    2 Authorities",
            "        Scripture",
            "        Holy Spirit",
            "    3 Servant roles",
            "        Priesthood of every believer",
            "        Elder",
            "        Deacon",
            "    4 Selfs",
            "        Self-governing",
            "        Self-supporting",
            "        Self-reproducing",
            "        Self-correcting",
        ].join("\n"));
        expect(card.ordered).toBe(false);
        const reordered = gradeGroups(card, placeTexts([
            ["Jesus Christ"],
            ["Holy Spirit", "Scripture"],
            ["Deacon", "Elder", "Priesthood of every believer"],
            ["Self-correcting", "Self-governing", "Self-reproducing", "Self-supporting"],
        ]));
        expect(reordered.grade).toBe("good");
        expect(reordered.totalCount).toBe(10);

        const oneLeftOut = gradeGroups(card, placeTexts([
            ["Jesus Christ"],
            ["Scripture", "Go"],
            ["Priesthood of every believer", "Elder", "Deacon"],
            ["Self-governing", "Self-supporting", "Self-reproducing", "Self-correcting"],
        ]));
        expect(oneLeftOut.mistakeCount).toBe(1);
        expect(oneLeftOut.slotCorrect[1][1]).toBe(false);
        expect(oneLeftOut.grade).toBe("hard");
    });

    it("treats items with the same wording in two groups as interchangeable", () => {
        const card = groupsCardFromText([
            "@tool Responses",
            "groups: Put each next step under its response",
            "    Green light",
            "        Baptize them",
            "        Train them to share",
            "    Already a believer",
            "        Cast vision",
            "        Train them to share",
        ].join("\n"));
        const result = gradeGroups(card, placeTexts([
            ["Train them to share", "Baptize them"],
            ["Train them to share", "Cast vision"],
        ]));
        expect(result.grade).toBe("good");
    });

    it("keeps a card's history when items move within a group, but not between groups", () => {
        const original = groupsCardFromText("@tool Test\ngroups: Sort them\n    First\n        Alpha\n        Beta\n    Second\n        Gamma\n        Delta");
        const reordered = groupsCardFromText("@tool Test\ngroups: Sort them\n    Second\n        Delta\n        Gamma\n    First\n        Beta {note: the second letter}\n        Alpha");
        const moved = groupsCardFromText("@tool Test\ngroups: Sort them\n    First\n        Alpha\n        Gamma\n    Second\n        Beta\n        Delta");
        expect(reordered.id).toBe(original.id);
        expect(moved.id).not.toBe(original.id);

        const orderedOriginal = groupsCardFromText("@tool Test\ngroups: Sort them (ordered)\n    First\n        Alpha\n        Beta\n    Second\n        Gamma\n        Delta");
        const orderedSwapped = groupsCardFromText("@tool Test\ngroups: Sort them (ordered)\n    First\n        Beta\n        Alpha\n    Second\n        Gamma\n        Delta");
        expect(orderedSwapped.id).not.toBe(orderedOriginal.id);
        expect(orderedOriginal.id).not.toBe(original.id);
    });

    it("reports a groups block that cannot make a card", () => {
        const oneGroup = parseToolFile("test.txt", "@tool Test\ngroups: Sort them\n    Only\n        Alpha\n        Beta");
        expect(generateCardsForTool(oneGroup).length).toBe(0);
        expect(oneGroup.problems[0].message).toContain("needs at least 2 groups");

        const itemFirst = parseToolFile("test.txt", "@tool Test\ngroups: Sort them\n        Alpha\n    First\n        Beta");
        expect(itemFirst.problems[0].message).toContain("indented less than the first group heading");
        expect(itemFirst.problems[0].severity).toBe("error");
    });

    it("mixes in items from other lists as it gets stronger, from the same tool first", () => {
        const firstHalf = findGroupsCard("Four Fields: put each tool in its part (1 of 2)");
        expect(firstHalf.distractorCandidates[0].officialText).toBe("Church Circle");
        expect(maximumLevelOf(firstHalf)).toBe(3);
        expect(describeLevelChange(firstHalf, 1, 2)).toBe("Next time 2 items from other lists are mixed in.");
    });
});

// The stages of the 3 Circles drawing, from the first.
function findThreeCirclesStages(): DiagramCard[] {
    const stageCards: DiagramCard[] = [];
    for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
        const card = starterDeck.cards[cardIndex];
        if (card.kind === "diagram" && card.prompt === "Label the 3 Circles") {
            stageCards.push(card);
        }
    }
    return stageCards;
}

describe("the reworked testimony and 3 Circles", () => {
    it("draws the 15-second testimony as on the whiteboard: intro, two words before, one about meeting Jesus, two after, the question", () => {
        const card = findCardByPrompt("Label the 15-second testimony") as DiagramCard;
        expect(card.drawingName).toBe("testimony");
        const regionKeys: string[] = [];
        for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
            regionKeys.push(card.regions[regionIndex].regionKey);
        }
        expect(regionKeys).toEqual(["intro", "before", "met", "after", "question"]);
        expect(card.regions[4].item.officialText).toBe("Do you have a story like that?");
        // The drawing asks everything the frame's fill-in text did, so the drawing is the only card.
        expect(starterDeck.cardsByTool["15-second testimony"].length).toBe(1);
    });

    it("turns your own five words into a testimony card", () => {
        const ownWords = [
            "@tool 15-second testimony",
            "diagram: My 15-second testimony {drawing: testimony}",
            "    before-1: Selfish",
            "    before-2: Suicidal",
            "    encounter: Forgiven",
            "    after-1: Serve",
            "    after-2: Purpose",
        ].join("\n");
        const tool = parseToolFile("testimony.txt", ownWords);
        expect(tool.problems.length).toBe(0);
        const card = generateCardsForTool(tool)[0] as DiagramCard;
        expect(card.regions.length).toBe(5);
    });

    it("adds the pictures of the walkthrough once the 3 Circles are known, in the order they are drawn", () => {
        const stageLabels: string[][] = [];
        const stageCards = findThreeCirclesStages();
        for (let stageIndex = 0; stageIndex < stageCards.length; stageIndex++) {
            const labels: string[] = [];
            for (let regionIndex = 0; regionIndex < stageCards[stageIndex].regions.length; regionIndex++) {
                labels.push(stageCards[stageIndex].regions[regionIndex].item.officialText);
            }
            stageLabels.push(labels);
        }
        expect(stageLabels).toEqual([
            ["Brokenness", "God's design", "Sin", "Jesus", "Repent and believe", "Recover and pursue", "Go"],
            [
                "Brokenness",
                "God's design",
                "Sin",
                "Ways we try to escape",
                "Jesus",
                "Came down",
                "Died the death we deserve",
                "Rose again, defeating sin and death",
                "Repent and believe",
                "Turn away",
                "Make Jesus king",
                "Recover and pursue",
                "New creation",
                "Go",
            ],
        ]);
    });

    it("keeps the history of the first 3 Circles stage, whose labels only moved", () => {
        const earlierText = [
            "@tool 3 Circles",
            "diagram: Label the 3 Circles {drawing: three-circles}",
            "    design: God's design",
            "    brokenness: Brokenness",
            "    jesus: Jesus | gospel",
            "    sin: Sin",
            "    repent: Repent and believe",
            "    recover: Recover and pursue | grow",
            "    go: Go",
        ].join("\n");
        const earlierCard = generateCardsForTool(parseToolFile("05-3-circles.txt", earlierText))[0];
        expect(findThreeCirclesStages()[0].id).toBe(earlierCard.id);
    });
});
