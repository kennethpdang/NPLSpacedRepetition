import { useCallback, useState } from "react";
import type { FactAnswer, FactsCard } from "../cards/cardTypes";
import { gradeFactBlanks, gradeFactChoices, listFactBlanks, type FactBlank, type FactChoicesResult } from "../matching/factsMatcher";
import { itemKeyOf } from "../matching/listMatcher";
import { CLOZE_HIDDEN_SHARES, describeLevelChange, hiddenShareFor, maximumLevelOf, nextExerciseLevel } from "../scheduling/exerciseLevels";
import type { Grade } from "../scheduling/gradeTypes";
import type { ReviewOutcome } from "../scheduling/reviewRecorder";
import { BlankWords, useBlankAnswers } from "./BlankWords";
import { chooseFactOptions } from "./factChoices";
import { GradeVerdict, type VerdictDetails } from "./GradeVerdict";
import { useEnterKey } from "./useEnterKey";

interface FactsCardReviewProps {
    card: FactsCard;
    exerciseLevel: number;
    verdictFor: (grade: Grade) => VerdictDetails;
    onContinue: (outcome: ReviewOutcome) => void;
}

// A fact's Bible reference and note, shown once the card is checked.
function FactNotes(props: { fact: FactAnswer }) {
    const item = props.fact.item;
    if (item.reference.length === 0 && item.note.length === 0) {
        return null;
    }
    return (
        <p className="item-note fact-note">
            {item.reference.length > 0 ? <span className="item-reference">{item.reference}</span> : null}
            {item.reference.length > 0 && item.note.length > 0 ? " · " : null}
            {item.note}
        </p>
    );
}

// The facts with their answers, label by label, as a new card shows them before it is tested.
export function FactAnswerTable(props: { facts: FactAnswer[] }) {
    const rows = [];
    for (let factIndex = 0; factIndex < props.facts.length; factIndex++) {
        const fact = props.facts[factIndex];
        rows.push(
            <div key={factIndex} className="fact-row">
                <div className="fact-label">{fact.label}</div>
                <div className="fact-answer">
                    <span>{fact.item.officialText}</span>
                    <FactNotes fact={fact} />
                </div>
            </div>,
        );
    }
    return <div className="fact-rows">{rows}</div>;
}

function CardNotes(props: { card: FactsCard }) {
    return (
        <>
            {props.card.reference.length > 0 ? <p className="item-note">{props.card.reference}</p> : null}
            {props.card.note.length > 0 ? <p className="item-note">{props.card.note}</p> : null}
        </>
    );
}

function createEmptyChoices(choiceCount: number): Array<string | null> {
    const choices: Array<string | null> = [];
    for (let choiceIndex = 0; choiceIndex < choiceCount; choiceIndex++) {
        choices.push(null);
    }
    return choices;
}

function describeOptionClass(isChosen: boolean, isRight: boolean, isChecked: boolean): string {
    if (!isChecked) {
        return isChosen ? "fact-option chosen" : "fact-option";
    }
    if (isRight) {
        return "fact-option right";
    }
    return isChosen ? "fact-option wrong" : "fact-option faded";
}

// The first stage of a facts card: choose the answer under each label among a few, then Check.
function FactChoicesReview(props: FactsCardReviewProps) {
    const card = props.card;
    const [optionsByFact] = useState<string[][]>(() => {
        const options: string[][] = [];
        for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
            options.push(chooseFactOptions(card.facts[factIndex]));
        }
        return options;
    });
    const [chosenAnswers, setChosenAnswers] = useState<Array<string | null>>(() => {
        return createEmptyChoices(card.facts.length);
    });
    const [result, setResult] = useState<FactChoicesResult | null>(null);
    let allChosen = true;
    for (let factIndex = 0; factIndex < chosenAnswers.length; factIndex++) {
        if (chosenAnswers[factIndex] === null) {
            allChosen = false;
        }
    }

    const checkChoices = useCallback(() => {
        setResult(gradeFactChoices(card, chosenAnswers));
    }, [card, chosenAnswers]);

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
            itemOutcomes.push({
                itemKey: itemKeyOf(card.facts[factIndex].item),
                recalled: result.factCorrect[factIndex],
            });
        }
        props.onContinue({
            cardId: card.id,
            grade: result.grade,
            hintUsed: false,
            detail: `${result.correctCount} / ${result.totalCount} right`,
            itemOutcomes: itemOutcomes,
        });
    }, [result, card, props]);

    const handleEnter = useCallback(() => {
        if (result !== null) {
            handleContinue();
        } else if (allChosen) {
            checkChoices();
        }
    }, [result, allChosen, handleContinue, checkChoices]);

    useEnterKey(true, handleEnter);

    function choose(factIndex: number, answer: string): void {
        const updatedChoices = chosenAnswers.slice();
        updatedChoices[factIndex] = answer;
        setChosenAnswers(updatedChoices);
    }

    const isChecked = result !== null;
    const factRows = [];
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        const fact = card.facts[factIndex];
        const labelId = `fact-${card.id}-${factIndex}`;
        const optionButtons = [];
        for (let optionIndex = 0; optionIndex < optionsByFact[factIndex].length; optionIndex++) {
            const option = optionsByFact[factIndex][optionIndex];
            const isChosen = chosenAnswers[factIndex] === option;
            const isRight = option === fact.item.officialText;
            let mark = "";
            if (isChecked && isRight) {
                mark = "✓";
            } else if (isChecked && isChosen) {
                mark = "✗";
            }
            optionButtons.push(
                <button
                    key={optionIndex}
                    type="button"
                    role="radio"
                    aria-checked={isChosen}
                    className={describeOptionClass(isChosen, isRight, isChecked)}
                    disabled={isChecked}
                    onClick={() => {
                        choose(factIndex, option);
                    }}
                >
                    <span className="fact-option-text">{option}</span>
                    {mark.length > 0 ? <span className="fact-option-mark">{mark}</span> : null}
                </button>,
            );
        }
        factRows.push(
            <section key={factIndex} className="fact-row">
                <h3 className="fact-label" id={labelId}>{fact.label}</h3>
                <div className="fact-answer">
                    <div className="fact-options" role="radiogroup" aria-labelledby={labelId}>{optionButtons}</div>
                    {isChecked ? <FactNotes fact={fact} /> : null}
                </div>
            </section>,
        );
    }

    return (
        <div className="facts-card">
            <div className="fact-rows">{factRows}</div>
            {result === null ? (
                <div className="answer-form">
                    <button type="button" className="primary-button wide" disabled={!allChosen} onClick={checkChoices}>Check</button>
                    <p className="small-print">Choose the answer under each label.</p>
                </div>
            ) : (
                <div className="result">
                    <div className="score">{result.correctCount} / {result.totalCount} right</div>
                    <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} />
                    <CardNotes card={card} />
                    <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
                </div>
            )}
        </div>
    );
}

// For each fact, the card's blank number of each hidden word, by the word's place in its answer.
function mapBlanksByFact(card: FactsCard, blanks: FactBlank[]): Array<Record<number, number>> {
    const blankIndexesByFact: Array<Record<number, number>> = [];
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        blankIndexesByFact.push({});
    }
    for (let blankIndex = 0; blankIndex < blanks.length; blankIndex++) {
        blankIndexesByFact[blanks[blankIndex].factIndex][blanks[blankIndex].wordIndex] = blankIndex;
    }
    return blankIndexesByFact;
}

function countHideableWords(card: FactsCard): number {
    let wordCount = 0;
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        wordCount += card.facts[factIndex].hidingOrder.length;
    }
    return wordCount;
}

// The typed stage of a facts card: the labels stay, and the missing words of each answer are filled in.
// The stronger the card, the more words are missing.
function FactBlanksReview(props: FactsCardReviewProps) {
    const card = props.card;
    const [blanks] = useState<FactBlank[]>(() => {
        return listFactBlanks(card, hiddenShareFor(props.exerciseLevel));
    });
    const [isChecked, setIsChecked] = useState(blanks.length === 0);
    const blankAnswers = useBlankAnswers(blanks.length, () => {
        setIsChecked(true);
    });
    const result = isChecked ? gradeFactBlanks(card, blanks, blankAnswers.typedWords) : null;
    const levelAfter = result === null ? props.exerciseLevel : nextExerciseLevel(props.exerciseLevel, result.grade, maximumLevelOf(card));

    const handleContinue = useCallback(() => {
        if (result === null) {
            return;
        }
        const factRecalled: boolean[] = [];
        for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
            factRecalled.push(true);
        }
        for (let blankIndex = 0; blankIndex < blanks.length; blankIndex++) {
            if (!result.blankCorrect[blankIndex]) {
                factRecalled[blanks[blankIndex].factIndex] = false;
            }
        }
        const itemOutcomes: ReviewOutcome["itemOutcomes"] = [];
        for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
            itemOutcomes.push({
                itemKey: itemKeyOf(card.facts[factIndex].item),
                recalled: factRecalled[factIndex],
            });
        }
        props.onContinue({
            cardId: card.id,
            grade: result.grade,
            hintUsed: false,
            detail: `${result.correctCount} / ${result.totalCount} words`,
            itemOutcomes: itemOutcomes,
            exerciseLevelAfter: levelAfter,
        });
    }, [result, card, blanks, levelAfter, props]);

    useEnterKey(isChecked, handleContinue);

    const blankIndexesByFact = mapBlanksByFact(card, blanks);
    const factRows = [];
    for (let factIndex = 0; factIndex < card.facts.length; factIndex++) {
        const fact = card.facts[factIndex];
        factRows.push(
            <section key={factIndex} className="fact-row">
                <h3 className="fact-label">{fact.label}</h3>
                <div className="fact-answer">
                    <p className="fact-answer-text cloze-passage">
                        <BlankWords
                            words={fact.words}
                            blankIndexByWord={blankIndexesByFact[factIndex]}
                            blanks={blankAnswers}
                            isChecked={isChecked}
                            blankCorrect={result === null ? [] : result.blankCorrect}
                        />
                    </p>
                    {isChecked ? <FactNotes fact={fact} /> : null}
                </div>
            </section>,
        );
    }

    const levelNumber = Math.min(props.exerciseLevel, CLOZE_HIDDEN_SHARES.length - 1) + 1;
    return (
        <div className="facts-card">
            <div className="fact-rows">{factRows}</div>
            {result === null ? (
                <div className="answer-form">
                    <button type="button" className="primary-button wide" onClick={() => {
                        setIsChecked(true);
                    }}>Check</button>
                    <p className="small-print">
                        Level {levelNumber} of {CLOZE_HIDDEN_SHARES.length}: {blanks.length} of {countHideableWords(card)} words hidden.
                        Space or Enter moves to the next blank.
                    </p>
                </div>
            ) : (
                <div className="result">
                    <div className="score">{result.correctCount} / {result.totalCount} words</div>
                    <GradeVerdict grade={result.grade} details={props.verdictFor(result.grade)} levelNote={describeLevelChange(card, props.exerciseLevel, levelAfter)} />
                    <CardNotes card={card} />
                    <button type="button" className="primary-button wide" autoFocus onClick={handleContinue}>Continue</button>
                </div>
            )}
        </div>
    );
}

// Facts under fixed labels, in their order: chosen among a few at first, filled in on the typed stage.
export function FactsCardReview(props: FactsCardReviewProps) {
    if (props.card.typed) {
        return <FactBlanksReview {...props} />;
    }
    return <FactChoicesReview {...props} />;
}
