import { useCallback } from "react";
import { isListCard, type StudyCard } from "../cards/cardTypes";
import { correctAnswerText } from "./ReferenceCardReview";
import { useEnterKey } from "./useEnterKey";

interface StudyViewProps {
    card: StudyCard;
    onReady: () => void;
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
        const itemElements = [];
        for (let itemIndex = 0; itemIndex < card.items.length; itemIndex++) {
            const item = card.items[itemIndex];
            itemElements.push(
                <li key={itemIndex} className="study-item">
                    <span>{item.officialText}</span>
                    {item.note.length > 0 ? <div className="item-note">{item.note}</div> : null}
                </li>,
            );
        }
        answerElement = card.ordered ? <ol className="study-list">{itemElements}</ol> : <ul className="study-list">{itemElements}</ul>;
    } else if (card.kind === "reference") {
        answerElement = <p className="reference-answer">{correctAnswerText(card)}</p>;
    } else {
        answerElement = (
            <div>
                {card.contextBefore.length > 0 ? <p className="passage-context">{card.contextBefore}</p> : null}
                <p className="passage study-passage">{card.text}</p>
            </div>
        );
    }

    return (
        <div className="study-view">
            <p className="study-label">New card: read the answer, then you will be tested.</p>
            {answerElement}
            <button type="button" className="primary-button wide" autoFocus onClick={handleReady}>Test me</button>
        </div>
    );
}
