import { acceptWordingForRegion, type RegionResult } from "../matching/diagramMatcher";
import type { CardCorrections } from "../matching/listMatcher";

interface DiagramLabelResultsProps {
    regionResults: RegionResult[];
    corrections: CardCorrections;
    onCorrectionsChange: (corrections: CardCorrections) => void;
}

// Each label of a checked drawing: right or wrong, what was typed, and its note. A wrong label typed
// in other words can be accepted from then on with one tap.
export function DiagramLabelResults(props: DiagramLabelResultsProps) {
    const labelRows = [];
    for (let resultIndex = 0; resultIndex < props.regionResults.length; resultIndex++) {
        const regionResult = props.regionResults[resultIndex];
        const canAcceptWording = !regionResult.correct && !regionResult.matchedAnyLabel && regionResult.typedText.trim().length > 0;
        labelRows.push(
            <li key={regionResult.regionKey} className={regionResult.correct ? "item-row recalled" : "item-row missed"}>
                <span className="item-mark">{regionResult.correct ? "✓" : "✗"}</span>
                <div className="item-text">
                    <span>{regionResult.item.officialText}</span>
                    {regionResult.item.reference.length > 0 ? <span className="item-reference"> · {regionResult.item.reference}</span> : null}
                    {!regionResult.correct ? (
                        <div className="item-note">
                            You typed: {regionResult.typedText.trim().length > 0 ? regionResult.typedText : "(nothing)"}
                            {canAcceptWording ? (
                                <button type="button" className="link-button" onClick={() => {
                                    props.onCorrectionsChange(acceptWordingForRegion(props.corrections, regionResult.itemKey, regionResult.typedText));
                                }}>Count my wording as right</button>
                            ) : null}
                        </div>
                    ) : null}
                    {regionResult.item.note.length > 0 ? <div className="item-note">{regionResult.item.note}</div> : null}
                </div>
            </li>,
        );
    }
    return <ul className="item-list">{labelRows}</ul>;
}
