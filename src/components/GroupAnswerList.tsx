import type { GroupAnswer } from "../cards/cardTypes";

interface GroupAnswerListProps {
    groups: GroupAnswer[];
    ordered: boolean;
    layout: "columns" | "stacked";
}

// The groups of a groups card with their items in the official wording, numbered when the order
// counts. Columns show the whole picture when a new card is studied; stacked fits beside a result.
export function GroupAnswerList(props: GroupAnswerListProps) {
    const groupElements = [];
    let itemNumber = 0;
    for (let groupIndex = 0; groupIndex < props.groups.length; groupIndex++) {
        const group = props.groups[groupIndex];
        const itemElements = [];
        for (let itemIndex = 0; itemIndex < group.items.length; itemIndex++) {
            const item = group.items[itemIndex];
            itemNumber += 1;
            itemElements.push(
                <li key={itemIndex} className="group-answer-item">
                    <div className="group-answer-text">
                        {props.ordered ? <span className="group-answer-number">{itemNumber}</span> : null}
                        <span>{item.officialText}</span>
                    </div>
                    {item.reference.length > 0 ? <div className="item-reference">{item.reference}</div> : null}
                    {item.note.length > 0 ? <div className="item-note">{item.note}</div> : null}
                </li>,
            );
        }
        groupElements.push(
            <section key={groupIndex} className="group-column">
                <h4 className="group-heading">{group.heading.officialText}</h4>
                {group.heading.note.length > 0 ? <p className="item-note group-heading-note">{group.heading.note}</p> : null}
                <ol className="group-answer-items">{itemElements}</ol>
            </section>,
        );
    }
    return <div className={props.layout === "columns" ? "groups-board" : "groups-board stacked"}>{groupElements}</div>;
}
