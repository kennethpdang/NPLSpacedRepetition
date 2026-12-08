import { describe, expect, it } from "vitest";
import { buildDeck, generateCardsForTool, TYPED_FACTS_ADDITION } from "../src/cards/cardGenerator";
import type { FactsCard } from "../src/cards/cardTypes";
import { chooseFactOptions, MAXIMUM_WRONG_CHOICES } from "../src/components/factChoices";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../src/content/contentLibrary";
import type { ContentProblem } from "../src/content/contentTypes";
import { parseToolFile } from "../src/content/outlineParser";
import { splitWordParts } from "../src/matching/clozeMatcher";
import { gradeFactBlanks, gradeFactChoices, listFactBlanks, type FactBlank } from "../src/matching/factsMatcher";
import { CLOZE_HIDDEN_SHARES, describeLevelChange, hiddenShareFor, maximumLevelOf } from "../src/scheduling/exerciseLevels";

const starterDeck = buildDeck(parseAllTools(getContentFiles(getRepositoryFiles(), {})));

// The facts card whose prompt starts so: the card to choose, or its typed stage.
function findFactsCard(promptStart: string, typed: boolean): FactsCard {
    for (let cardIndex = 0; cardIndex < starterDeck.cards.length; cardIndex++) {
        const card = starterDeck.cards[cardIndex];
        if (card.kind === "facts" && card.typed === typed && card.prompt.startsWith(promptStart)) {
            return card;
        }
    }
    throw new Error(`No ${typed ? "typed " : ""}facts card starts with "${promptStart}"`);
}

function labelsOf(card: FactsCard): string[] {
    const labels: string[] = [];
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        labels.push(card.facts[factIndex].label);
    }
    return labels;
}

function rightAnswersOf(card: FactsCard): string[] {
    const answers: string[] = [];
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        answers.push(card.facts[factIndex].item.officialText);
    }
    return answers;
}

// The word each blank hides, as a learner who knows the card types it.
function expectedWordsOf(card: FactsCard, blanks: FactBlank[]): string[] {
    const words: string[] = [];
    for (let blankIndex = 0; blankIndex < blanks.length; blankIndex++) {
        const blank = blanks[blankIndex];
        words.push(splitWordParts(card.facts[blank.factIndex].words[blank.wordIndex]).core);
    }
    return words;
}

function blankKeysOf(blanks: FactBlank[]): string[] {
    const keys: string[] = [];
    for (let blankIndex = 0; blankIndex < blanks.length; blankIndex++) {
        keys.push(`${blanks[blankIndex].factIndex}:${blanks[blankIndex].wordIndex}`);
    }
    return keys;
}

function problemMessagesOf(problems: ContentProblem[], severity: ContentProblem["severity"]): string[] {
    const messages: string[] = [];
    for (let problemIndex = 0; problemIndex < problems.length; problemIndex++) {
        if (problems[problemIndex].severity === severity) {
            messages.push(problems[problemIndex].message);
        }
    }
    return messages;
}

describe("a card of facts to choose", () => {
    it("asks each command's passage, what, how and practice, in the order of the card", () => {
        const card = findFactsCard("Commands of Christ 1: Surrender", false);
        expect(labelsOf(card)).toEqual(["Passage", "What?", "How?", "Practice"]);
        expect(rightAnswersOf(card)).toEqual([
            "Mark 8:31-38",
            "Trust Jesus as king of your whole life.",
            "What do I need to stop or start doing?",
            "Pray. Set 1 stop/start goal for this week.",
        ]);
        expect(starterDeck.cardsByTool["Commands of Christ"].length).toBe(15);
    });

    it("offers the other commands' answers under the same label to choose from", () => {
        const card = findFactsCard("Commands of Christ 1: Surrender", false);
        expect(card.facts[0].wrongAnswers).toEqual([]);
        expect(card.facts[0].otherAnswers).toEqual([
            "Luke 11:1-13",
            "Mark 1:14-20",
            "Acts 8:26-40, Matthew 28:18-20",
            "Luke 10:25-37, John 14:15",
            "1 Corinthians 11:23-34",
            "Acts 2:36-47",
        ]);
        expect(card.facts[1].otherAnswers).toContain("Conversation with God.");
        expect(card.facts[1].otherAnswers).not.toContain("Luke 11:1-13");
    });

    it("offers a fact's own wrong answers, and for each light what happened at the other lights", () => {
        const card = findFactsCard("Four Responses: where they come from", false);
        expect(card.facts[0].label).toBe("Passage");
        expect(card.facts[0].item.officialText).toBe("Acts 17:32-34");
        expect(card.facts[0].wrongAnswers).toEqual(["Acts 2:36-47", "Matthew 13:1-23", "Acts 8:26-40"]);
        expect(card.facts[0].otherAnswers).toEqual([]);
        expect(card.facts[1].label).toBe("Red light");
        expect(card.facts[1].otherAnswers).toEqual(["Others said, \"We want to hear you again on this topic.\"", "Some joined him and believed."]);
    });

    it("splits what to say with the 3 Circles into three cards that follow the walkthrough's steps", () => {
        expect(labelsOf(findFactsCard("3 Circles: what to say, steps 1 to 3", false))).toEqual(["Brokenness", "God's design", "Sin"]);
        const middleCard = findFactsCard("3 Circles: what to say, steps 4 to 6", false);
        expect(labelsOf(middleCard)).toEqual(["Ways we try to escape", "Like rubber bands", "What God made us for"]);
        expect(labelsOf(findFactsCard("3 Circles: what to say, steps 7 to 10", false))).toEqual(["Jesus", "Repent and believe", "Recover and pursue", "Go"]);
        // Each answer is chosen among the other answers of its own step, then filled in.
        expect(middleCard.facts[1].otherAnswers).toEqual([middleCard.facts[0].item.officialText, middleCard.facts[2].item.officialText]);
        expect(rightAnswersOf(findFactsCard("3 Circles: what to say, steps 4 to 6", true))).toEqual(rightAnswersOf(middleCard));
    });

    it("shows the right answer among at most three wrong ones, its own wrong answers first", () => {
        const passageFact = findFactsCard("Four Responses: where they come from", false).facts[0];
        for (let attemptIndex = 0; attemptIndex < 10; attemptIndex++) {
            const options = chooseFactOptions(passageFact);
            expect(options.slice().sort()).toEqual(["Acts 17:32-34", "Acts 2:36-47", "Acts 8:26-40", "Matthew 13:1-23"].sort());
        }
        const commandPassage = findFactsCard("Commands of Christ 1: Surrender", false).facts[0];
        const commandOptions = chooseFactOptions(commandPassage);
        expect(commandOptions.length).toBe(MAXIMUM_WRONG_CHOICES + 1);
        expect(commandOptions).toContain("Mark 8:31-38");
        const redLight = findFactsCard("Four Responses: where they come from", false).facts[1];
        expect(chooseFactOptions(redLight).length).toBe(3);
    });

    it("grades each fact once: all right is Good, one slip in four is Hard, two are Again", () => {
        const card = findFactsCard("Commands of Christ 2: Pray", false);
        const rightAnswers = rightAnswersOf(card);
        expect(gradeFactChoices(card, rightAnswers).grade).toBe("good");
        const oneWrong = rightAnswers.slice();
        oneWrong[0] = "Mark 8:31-38";
        const oneWrongResult = gradeFactChoices(card, oneWrong);
        expect(oneWrongResult.factCorrect).toEqual([false, true, true, true]);
        expect(oneWrongResult.grade).toBe("hard");
        expect(gradeFactChoices(card, [null, null, rightAnswers[2], rightAnswers[3]]).grade).toBe("again");
    });
});

describe("a facts card that grows into one to fill in", () => {
    it("comes back with the answers to fill in once the choices are known", () => {
        const chosenCard = findFactsCard("Commands of Christ 1: Surrender", false);
        const typedCard = findFactsCard("Commands of Christ 1: Surrender", true);
        const chosenStage = chosenCard.stage;
        const typedStage = typedCard.stage;
        if (chosenStage === undefined || typedStage === undefined) {
            throw new Error("The two cards should be stages of one card");
        }
        expect(chosenStage.stageNumber).toBe(1);
        expect(typedStage.stageNumber).toBe(2);
        expect(typedStage.chainKey).toBe(chosenStage.chainKey);
        expect(typedStage.addedDescription).toBe(TYPED_FACTS_ADDITION);
        expect(typedCard.id).not.toBe(chosenCard.id);
        expect(typedCard.prompt).toBe(chosenCard.prompt);
        expect(maximumLevelOf(chosenCard)).toBe(0);
        expect(maximumLevelOf(typedCard)).toBe(CLOZE_HIDDEN_SHARES.length - 1);
    });

    it("hides a word of every answer first, and more at each level, until every word is typed", () => {
        const typedCard = findFactsCard("Commands of Christ 1: Surrender", true);
        const firstBlanks = listFactBlanks(typedCard, hiddenShareFor(0));
        const factsWithBlanks = new Set<number>();
        for (let blankIndex = 0; blankIndex < firstBlanks.length; blankIndex++) {
            factsWithBlanks.add(firstBlanks[blankIndex].factIndex);
        }
        expect(factsWithBlanks.size).toBe(typedCard.facts.length);

        const secondKeys = blankKeysOf(listFactBlanks(typedCard, hiddenShareFor(1)));
        const firstKeys = blankKeysOf(firstBlanks);
        expect(secondKeys.length).toBeGreaterThan(firstKeys.length);
        for (let keyIndex = 0; keyIndex < firstKeys.length; keyIndex++) {
            expect(secondKeys).toContain(firstKeys[keyIndex]);
        }

        let wordCount = 0;
        for (let factIndex = 0; factIndex < typedCard.facts.length; factIndex++) {
            wordCount += typedCard.facts[factIndex].words.length;
        }
        expect(listFactBlanks(typedCard, hiddenShareFor(maximumLevelOf(typedCard))).length).toBe(wordCount);
        expect(describeLevelChange(typedCard, 0, 1)).toBe("Next time 40% of the words are hidden.");
    });

    it("grades the words filled in like a fill-in text, allowing one wrong letter in a longer word", () => {
        const typedCard = findFactsCard("Commands of Christ 2: Pray", true);
        const blanks = listFactBlanks(typedCard, 1);
        const typedWords = expectedWordsOf(typedCard, blanks);
        expect(gradeFactBlanks(typedCard, blanks, typedWords).grade).toBe("good");

        const conversationIndex = typedWords.indexOf("Conversation");
        expect(conversationIndex).toBeGreaterThan(-1);
        const withTypo = typedWords.slice();
        withTypo[conversationIndex] = "Conversaton";
        expect(gradeFactBlanks(typedCard, blanks, withTypo).grade).toBe("good");

        const oneWordWrong = typedWords.slice();
        oneWordWrong[conversationIndex] = "Talking";
        const oneWrongResult = gradeFactBlanks(typedCard, blanks, oneWordWrong);
        expect(oneWrongResult.blankCorrect[conversationIndex]).toBe(false);
        expect(oneWrongResult.grade).toBe("hard");
    });
});

describe("writing a facts: block", () => {
    it("reads each line as a label and its answer, keeping a label's question mark", () => {
        const tool = parseToolFile("pray.txt", [
            "@tool Pray",
            "facts: Pray: the card",
            "    Passage: Luke 11:1-13 {wrong: Luke 10:1-13 | Mark 11:1-13}",
            "    What? Conversation with God. {note: Both listening and talking.} {wrong: A list of requests. | A ritual.}",
            "then type: Pray: fill in the card",
        ].join("\n"));
        expect(problemMessagesOf(tool.problems, "error")).toEqual([]);
        expect(problemMessagesOf(tool.problems, "warning")).toEqual([]);
        const factsExercise = tool.factsExercises[0];
        expect(factsExercise.prompt).toBe("Pray: the card");
        expect(factsExercise.facts[0].label).toBe("Passage");
        expect(factsExercise.facts[0].answer.officialText).toBe("Luke 11:1-13");
        expect(factsExercise.facts[0].wrongAnswers).toEqual(["Luke 10:1-13", "Mark 11:1-13"]);
        expect(factsExercise.facts[1].label).toBe("What?");
        expect(factsExercise.facts[1].answer.officialText).toBe("Conversation with God.");
        expect(factsExercise.facts[1].answer.note).toBe("Both listening and talking.");
        expect(factsExercise.typedStage).toEqual({ prompt: "Pray: fill in the card", lineNumber: 5 });

        const cards = generateCardsForTool(tool);
        expect(cards.length).toBe(2);
        expect(cards[0].prompt).toBe("Pray: the card");
        expect(cards[1].prompt).toBe("Pray: fill in the card");
    });

    it("keeps a card's history when its wrong answers or notes change, and starts over when an answer changes", () => {
        const original = "@tool Pray\nfacts: Pray: the card\n    Passage: Luke 11:1-13 {wrong: Luke 10:1-13}\n    What? Conversation with God. {wrong: A ritual.}";
        const reworded = "@tool Pray\nfacts: Pray: what the card says\n    Passage: Luke 11:1-13 {wrong: Mark 11:1-13 | Luke 10:1-13}\n    What? Conversation with God. {note: Listen and talk.} {wrong: A ritual.}";
        const answerChanged = original.replace("Conversation with God.", "Talking with God.");
        const originalId = generateCardsForTool(parseToolFile("pray.txt", original))[0].id;
        expect(generateCardsForTool(parseToolFile("pray.txt", reworded))[0].id).toBe(originalId);
        expect(generateCardsForTool(parseToolFile("pray.txt", answerChanged))[0].id).not.toBe(originalId);
    });

    it("says when a line has no label, a label is used twice, or a fact has nothing to choose between", () => {
        const noLabel = parseToolFile("pray.txt", "@tool Pray\nfacts: Pray: the card\n    Luke 11:1-13\n    What? Conversation with God. {wrong: A ritual.}");
        expect(problemMessagesOf(noLabel.problems, "error")[0]).toContain("Write each fact as its label, a colon and its answer");

        const labelTwice = parseToolFile("pray.txt", "@tool Pray\nfacts: Pray: the card\n    What? Conversation with God.\n    What? Talking with God.");
        expect(problemMessagesOf(labelTwice.problems, "warning")).toEqual(["The label \"What?\" appears twice in \"Pray: the card\"."]);

        const nothingToChoose = parseToolFile("pray.txt", "@tool Pray\nfacts: Pray: the card\n    Passage: Luke 11:1-13");
        expect(problemMessagesOf(nothingToChoose.problems, "warning")[0]).toContain("\"Passage\" has nothing to choose between");
    });
});
