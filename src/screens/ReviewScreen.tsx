import { useState } from "react";
import { isListCard, type Deck, type StudyCard } from "../cards/cardTypes";
import { ClozeCardReview } from "../components/ClozeCardReview";
import { DiagramCardReview } from "../components/DiagramCardReview";
import { DiagramDetailsCardReview } from "../components/DiagramDetailsCardReview";
import { ExactCardReview } from "../components/ExactCardReview";
import { FactsCardReview } from "../components/FactsCardReview";
import { GroupsCardReview } from "../components/GroupsCardReview";
import type { VerdictDetails } from "../components/GradeVerdict";
import { ListCardReview } from "../components/ListCardReview";
import { OrderCardReview } from "../components/OrderCardReview";
import { ReferenceCardReview } from "../components/ReferenceCardReview";
import { StudyView } from "../components/StudyView";
import { TypedDiagramDetailsCardReview } from "../components/TypedDiagramDetailsCardReview";
import { TypedGroupsCardReview } from "../components/TypedGroupsCardReview";
import { TypedOrderCardReview } from "../components/TypedOrderCardReview";
import type { CardCorrections } from "../matching/listMatcher";
import { becomesKnownWith, describeGrowth } from "../scheduling/cardStages";
import { applyGrade, describeInterval } from "../scheduling/fsrsScheduler";
import type { Grade } from "../scheduling/gradeTypes";
import { SPLIT_SUGGESTION_FAIL_COUNT, type ReviewOutcome } from "../scheduling/reviewRecorder";
import { reinsertAfterAgain, type SessionEntry } from "../scheduling/sessionBuilder";
import type { UserData } from "../storage/userDataStore";

interface ReviewScreenProps {
    deck: Deck;
    userData: UserData;
    initialEntries: SessionEntry[];
    onRecordReview: (outcome: ReviewOutcome) => void;
    onCorrectionsChange: (cardId: string, corrections: CardCorrections) => void;
    onFinish: (reviewedCount: number) => void;
}

function isToolConfirmed(deck: Deck, userData: UserData, toolName: string): boolean {
    const tool = deck.toolsByName[toolName];
    return userData.confirmedTools[toolName] === true || (tool !== undefined && tool.status === "verified");
}

function cardTypeLabel(card: StudyCard): string {
    if (card.kind === "order") {
        return card.typed ? "Type in order" : "Order";
    }
    if (card.kind === "groups") {
        return card.typed ? "Type and sort" : "Sort";
    }
    if (card.kind === "diagram") {
        return "Diagram";
    }
    if (card.kind === "cloze") {
        return "Fill in";
    }
    if (card.kind === "facts") {
        return card.typed ? "Fill in" : "Choose";
    }
    if (card.kind === "reference") {
        return "Reference";
    }
    if (card.kind === "exact") {
        return "Exact text";
    }
    if (card.kind === "keyed") {
        return "Question";
    }
    return "List";
}

function promptText(card: StudyCard): string {
    if (card.kind === "exact") {
        return `${card.prompt}: type the first letter of each word`;
    }
    if (card.kind === "cloze") {
        return `${card.prompt}: fill in the missing words`;
    }
    return card.prompt;
}

export function ReviewScreen(props: ReviewScreenProps) {
    const [entries, setEntries] = useState<SessionEntry[]>(props.initialEntries);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [studyFinished, setStudyFinished] = useState(false);
    const [reviewedCount, setReviewedCount] = useState(0);

    let currentCard: StudyCard | undefined = undefined;
    if (currentIndex < entries.length) {
        currentCard = props.deck.cardsById[entries[currentIndex].cardId];
    }

    function moveToNext(updatedEntries: SessionEntry[], countAfterThis: number): void {
        let nextIndex = currentIndex + 1;
        while (nextIndex < updatedEntries.length && props.deck.cardsById[updatedEntries[nextIndex].cardId] === undefined) {
            nextIndex += 1;
        }
        setEntries(updatedEntries);
        setStudyFinished(false);
        if (nextIndex >= updatedEntries.length) {
            props.onFinish(countAfterThis);
            return;
        }
        setCurrentIndex(nextIndex);
    }

    function handleContinue(outcome: ReviewOutcome): void {
        props.onRecordReview(outcome);
        const countAfterThis = reviewedCount + 1;
        setReviewedCount(countAfterThis);
        const updatedEntries = outcome.grade === "again" ? reinsertAfterAgain(entries, currentIndex) : entries;
        moveToNext(updatedEntries, countAfterThis);
    }

    if (currentCard === undefined) {
        return (
            <div className="review-screen">
                <p>This card no longer exists in the content.</p>
                <button type="button" className="primary-button" onClick={() => {
                    moveToNext(entries, reviewedCount);
                }}>Next card</button>
            </div>
        );
    }

    const card = currentCard;
    const progress = props.userData.cardProgress[card.id];
    const isNewEntry = entries[currentIndex].isNew && (progress === undefined || progress.fsrsCard === null);
    const exerciseLevel = progress === undefined ? 0 : progress.exerciseLevel;
    const corrections = props.userData.corrections[card.id] === undefined ? {} : props.userData.corrections[card.id];

    function verdictFor(grade: Grade): VerdictDetails {
        const failCountAfter = (progress === undefined ? 0 : progress.failCount) + (grade === "again" ? 1 : 0);
        const now = new Date();
        let nextReviewText = "comes back in a few cards";
        if (becomesKnownWith(card, props.deck, props.userData, grade, now)) {
            nextReviewText = "comes back grown";
        } else if (grade !== "again") {
            const previewCard = applyGrade(progress === undefined ? null : progress.fsrsCard, grade, now, props.userData.settings.desiredRetention);
            nextReviewText = `next review ${describeInterval(previewCard, now)}`;
        }
        return {
            nextReviewText: nextReviewText,
            suggestSplit: failCountAfter >= SPLIT_SUGGESTION_FAIL_COUNT,
            failCount: failCountAfter,
            growthNote: describeGrowth(card, props.deck, props.userData, grade, now),
        };
    }

    let cardBody = null;
    if (isNewEntry && !studyFinished) {
        cardBody = <StudyView key={`study-${currentIndex}`} card={card} onReady={() => {
            setStudyFinished(true);
        }} />;
    } else if (card.kind === "order" && card.typed) {
        cardBody = <TypedOrderCardReview key={`review-${currentIndex}`} card={card} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else if (card.kind === "order") {
        cardBody = <OrderCardReview key={`review-${currentIndex}`} card={card} exerciseLevel={exerciseLevel} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else if (card.kind === "groups" && card.typed) {
        cardBody = <TypedGroupsCardReview key={`review-${currentIndex}`} card={card} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else if (card.kind === "groups") {
        cardBody = <GroupsCardReview key={`review-${currentIndex}`} card={card} exerciseLevel={exerciseLevel} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else if (card.kind === "diagram" && card.details.length > 0 && card.typed) {
        cardBody = (
            <TypedDiagramDetailsCardReview
                key={`review-${currentIndex}`}
                card={card}
                corrections={corrections}
                onCorrectionsChange={(updatedCorrections) => {
                    props.onCorrectionsChange(card.id, updatedCorrections);
                }}
                verdictFor={verdictFor}
                onContinue={handleContinue}
            />
        );
    } else if (card.kind === "diagram" && card.details.length > 0) {
        cardBody = (
            <DiagramDetailsCardReview
                key={`review-${currentIndex}`}
                card={card}
                exerciseLevel={exerciseLevel}
                corrections={corrections}
                onCorrectionsChange={(updatedCorrections) => {
                    props.onCorrectionsChange(card.id, updatedCorrections);
                }}
                verdictFor={verdictFor}
                onContinue={handleContinue}
            />
        );
    } else if (card.kind === "diagram") {
        cardBody = (
            <DiagramCardReview
                key={`review-${currentIndex}`}
                card={card}
                corrections={corrections}
                onCorrectionsChange={(updatedCorrections) => {
                    props.onCorrectionsChange(card.id, updatedCorrections);
                }}
                verdictFor={verdictFor}
                onContinue={handleContinue}
            />
        );
    } else if (card.kind === "cloze") {
        cardBody = <ClozeCardReview key={`review-${currentIndex}`} card={card} exerciseLevel={exerciseLevel} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else if (card.kind === "facts") {
        cardBody = <FactsCardReview key={`review-${currentIndex}`} card={card} exerciseLevel={exerciseLevel} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else if (isListCard(card)) {
        cardBody = (
            <ListCardReview
                key={`review-${currentIndex}`}
                card={card}
                corrections={corrections}
                onCorrectionsChange={(updatedCorrections) => {
                    props.onCorrectionsChange(card.id, updatedCorrections);
                }}
                verdictFor={verdictFor}
                onContinue={handleContinue}
            />
        );
    } else if (card.kind === "reference") {
        cardBody = <ReferenceCardReview key={`review-${currentIndex}`} card={card} verdictFor={verdictFor} onContinue={handleContinue} />;
    } else {
        cardBody = <ExactCardReview key={`review-${currentIndex}`} card={card} verdictFor={verdictFor} onContinue={handleContinue} />;
    }

    const remainingCount = entries.length - currentIndex;
    const progressPercent = Math.round((currentIndex / entries.length) * 100);
    return (
        <div className={`review-screen kind-${card.kind}`}>
            <header className="review-top">
                <button type="button" className="ghost-button" onClick={() => {
                    props.onFinish(reviewedCount);
                }}>End session</button>
                <div className="review-progress" role="progressbar" aria-label="Session progress" aria-valuemin={0} aria-valuemax={entries.length} aria-valuenow={currentIndex}>
                    <span className="review-progress-fill" style={{ width: `${progressPercent}%` }} />
                </div>
                <span className="review-count">{remainingCount} left</span>
            </header>
            <article className={`review-card review-${card.kind}`}>
                <div className="card-meta">
                    <span className="tool-name">{card.toolName}</span>
                    <span className="card-type">{cardTypeLabel(card)}</span>
                    {card.stage !== undefined ? <span className="badge stage">Stage {card.stage.stageNumber} of {card.stage.stageCount}</span> : null}
                    {isToolConfirmed(props.deck, props.userData, card.toolName) ? null : <span className="badge unverified">Unverified</span>}
                </div>
                <h2 className="card-prompt">{promptText(card)}</h2>
                {cardBody}
            </article>
        </div>
    );
}
