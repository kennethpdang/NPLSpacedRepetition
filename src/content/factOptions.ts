import { normalizeForKey } from "../matching/textNormalizer";
import type { FactsExercise, ToolDefinition } from "./contentTypes";

// The answers one fact of a facts: block can be confused with, to choose between before it is typed.
export interface FactOptions {
    // Its own {wrong: …} answers, shown first.
    wrongAnswers: string[];
    // Answers of other facts, used when it has fewer than the card shows.
    otherAnswers: string[];
}

function addAnswer(answers: string[], seenKeys: Set<string>, answerText: string): void {
    const answerKey = normalizeForKey(answerText);
    if (answerKey.length === 0 || seenKeys.has(answerKey)) {
        return;
    }
    seenKeys.add(answerKey);
    answers.push(answerText);
}

// The answers to choose between for one fact, besides its own: its {wrong: …} answers, then the answers
// under the same label in the tool's other facts: blocks, such as the other commands' passages. A fact
// with neither takes the answers of the other facts in its block that have no {wrong: …} answers either,
// so a block of matching facts, such as each light and what happened, is its own set of choices.
export function findFactOptions(tool: ToolDefinition, factsExercise: FactsExercise, factIndex: number): FactOptions {
    const fact = factsExercise.facts[factIndex];
    const seenKeys = new Set<string>();
    seenKeys.add(normalizeForKey(fact.answer.officialText));
    for (let alternativeIndex = 0; alternativeIndex < fact.answer.alternatives.length; alternativeIndex++) {
        seenKeys.add(normalizeForKey(fact.answer.alternatives[alternativeIndex]));
    }

    const wrongAnswers: string[] = [];
    for (let wrongIndex = 0; wrongIndex < fact.wrongAnswers.length; wrongIndex++) {
        addAnswer(wrongAnswers, seenKeys, fact.wrongAnswers[wrongIndex]);
    }

    const otherAnswers: string[] = [];
    const labelKey = normalizeForKey(fact.label);
    for (let blockIndex = 0; blockIndex < tool.factsExercises.length; blockIndex++) {
        const otherBlock = tool.factsExercises[blockIndex];
        if (otherBlock === factsExercise) {
            continue;
        }
        for (let otherIndex = 0; otherIndex < otherBlock.facts.length; otherIndex++) {
            const otherFact = otherBlock.facts[otherIndex];
            if (normalizeForKey(otherFact.label) === labelKey) {
                addAnswer(otherAnswers, seenKeys, otherFact.answer.officialText);
            }
        }
    }

    if (otherAnswers.length === 0 && fact.wrongAnswers.length === 0) {
        for (let otherIndex = 0; otherIndex < factsExercise.facts.length; otherIndex++) {
            const otherFact = factsExercise.facts[otherIndex];
            if (otherIndex !== factIndex && otherFact.wrongAnswers.length === 0) {
                addAnswer(otherAnswers, seenKeys, otherFact.answer.officialText);
            }
        }
    }

    return {
        wrongAnswers: wrongAnswers,
        otherAnswers: otherAnswers,
    };
}
