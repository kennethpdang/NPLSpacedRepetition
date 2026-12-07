import type { FactAnswer } from "../cards/cardTypes";
import { shuffleCopy } from "./shuffle";

// At most this many wrong answers are offered beside the right one.
export const MAXIMUM_WRONG_CHOICES = 3;

// The answers offered for one fact: its own and up to three wrong ones, its own {wrong: …} answers
// first and then answers of other facts, in a new order each time it comes up.
export function chooseFactOptions(fact: FactAnswer): string[] {
    const wrongChoices = shuffleCopy(fact.wrongAnswers).slice(0, MAXIMUM_WRONG_CHOICES);
    const otherAnswers = shuffleCopy(fact.otherAnswers);
    for (let otherIndex = 0; otherIndex < otherAnswers.length && wrongChoices.length < MAXIMUM_WRONG_CHOICES; otherIndex++) {
        wrongChoices.push(otherAnswers[otherIndex]);
    }
    return shuffleCopy([fact.item.officialText].concat(wrongChoices));
}
