import type { AnswerItem } from "../cards/cardTypes";

interface AnswerItemListProps {
    items: AnswerItem[];
    ordered: boolean;
}

// The answer items of a card in their official wording, with their references and notes.
export function AnswerItemList(props: AnswerItemListProps) {
    const itemElements = [];
    for (let itemIndex = 0; itemIndex < props.items.length; itemIndex++) {
        const item = props.items[itemIndex];
        itemElements.push(
            <li key={itemIndex} className="study-item">
                <span>{item.officialText}</span>
                {item.reference.length > 0 ? <span className="item-reference"> · {item.reference}</span> : null}
                {item.note.length > 0 ? <div className="item-note">{item.note}</div> : null}
            </li>,
        );
    }
    if (props.ordered) {
        return <ol className="study-list">{itemElements}</ol>;
    }
    return <ul className="study-list">{itemElements}</ul>;
}
