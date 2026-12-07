import { useCallback } from "react";
import { isListCard, type AnswerItem, type StudyCard } from "../cards/cardTypes";
import { AnswerItemList } from "./AnswerItemList";
import { DiagramBoard } from "./DiagramBoard";
import { detailAnswerGroups } from "./diagramDetailHeadings";
import { FactAnswerTable } from "./FactsCardReview";
import { GroupAnswerList } from "./GroupAnswerList";
import { correctAnswerText } from "./ReferenceCardReview";
import { useEnterKey } from "./useEnterKey";

interface StudyViewProps {
    card: StudyCard;
    onReady: () => void;
}

function doNothing(): void {
    // The study view shows a drawing without text boxes, so its callbacks are never used.
}

function itemsWithNotes(items: AnswerItem[]): AnswerItem[] {
    const notedItems: AnswerItem[] = [];
    for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
        if (items[itemIndex].note.length > 0) {
            notedItems.push(items[itemIndex]);
        }
    }
    return notedItems;
}

function renderPassage(contextBefore: string, text: string, reference: string) {
    return (
        <div>
            {contextBefore.length > 0 ? <p className="passage-context">{contextBefore}</p> : null}
            <p className="passage study-passage">{text}</p>
            {reference.length > 0 ? <p className="item-note">{reference}</p> : null}
        </div>
    );
}

// A grown card says what it has gained, since the stage before it is already known.
function describeStudyLabel(card: StudyCard): string {
    if (card.stage !== undefined && card.stage.stageNumber > 1 && card.stage.addedDescription.length > 0) {
        return `This card has grown: it now has ${card.stage.addedDescription}. Read it, then you will be tested.`;
    }
    return "New card: read the answer, then you will be tested.";
}

// A new card is shown once with its answer, then tested straight away.
export function StudyView(props: StudyViewProps) {
    const handleReady = useCallback(() => {
        props.onReady();
    }, [props]);

    useEnterKey(true, handleReady);

    let answerElement = null;
    const card = props.card;
    if (isListCard(card)) {
        answerElement = <AnswerItemList items={card.items} ordered={card.ordered} />;
    } else if (card.kind === "order") {
        answerElement = <AnswerItemList items={card.items} ordered={true} />;
    } else if (card.kind === "groups") {
        answerElement = <GroupAnswerList groups={card.groups} ordered={card.ordered} layout="columns" />;
    } else if (card.kind === "diagram") {
        const labelItems: AnswerItem[] = [];
        for (let regionIndex = 0; regionIndex < card.regions.length; regionIndex++) {
            labelItems.push(card.regions[regionIndex].item);
        }
        const notedItems = itemsWithNotes(labelItems);
        let sidePane = null;
        if (card.details.length > 0) {
            sidePane = <GroupAnswerList groups={detailAnswerGroups(card)} ordered={false} layout="stacked" />;
        } else if (notedItems.length > 0) {
            sidePane = <AnswerItemList items={notedItems} ordered={false} />;
        }
        answerElement = (
            <div className={sidePane !== null ? "exercise-split" : ""}>
                <div className="exercise-pane">
                    <DiagramBoard card={card} mode="study" typedTexts={{}} regionResults={[]} onTypedTextChange={doNothing} onRegionEnter={doNothing} />
                </div>
                {sidePane !== null ? <div className="exercise-pane">{sidePane}</div> : null}
            </div>
        );
    } else if (card.kind === "reference") {
        answerElement = <p className="reference-answer">{correctAnswerText(card)}</p>;
    } else if (card.kind === "cloze") {
        answerElement = renderPassage(card.contextBefore, card.text, card.passageReference);
    } else if (card.kind === "facts") {
        answerElement = (
            <div className="facts-card">
                <FactAnswerTable facts={card.facts} />
                {card.reference.length > 0 ? <p className="item-note">{card.reference}</p> : null}
                {card.note.length > 0 ? <p className="item-note">{card.note}</p> : null}
            </div>
        );
    } else {
        answerElement = renderPassage(card.contextBefore, card.text, "");
    }

    return (
        <div className="study-view">
            <p className="study-label">{describeStudyLabel(card)}</p>
            {answerElement}
            <button type="button" className="primary-button wide" autoFocus onClick={handleReady}>Test me</button>
        </div>
    );
}
