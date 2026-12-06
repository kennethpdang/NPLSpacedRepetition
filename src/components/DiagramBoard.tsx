import type { DiagramCard } from "../cards/cardTypes";
import { findDiagramLayout, findRegionAnchor } from "../diagrams/diagramLayouts";
import type { RegionResult } from "../matching/diagramMatcher";
import { DiagramArt } from "./DiagramArt";

export type DiagramBoardMode = "answer" | "result" | "study";

interface DiagramBoardProps {
    card: DiagramCard;
    mode: DiagramBoardMode;
    typedTexts: Record<string, string>;
    regionResults: RegionResult[];
    onTypedTextChange: (regionKey: string, text: string) => void;
    onRegionEnter: (regionIndex: number) => void;
}

export function diagramInputId(cardId: string, regionKey: string): string {
    return `diagram-${cardId}-${regionKey}`;
}

function toPercent(value: number, total: number): string {
    return `${(value / total) * 100}%`;
}

function isRegionCorrect(regionResults: RegionResult[], regionKey: string): boolean {
    for (let resultIndex = 0; resultIndex < regionResults.length; resultIndex++) {
        if (regionResults[resultIndex].regionKey === regionKey) {
            return regionResults[resultIndex].correct;
        }
    }
    return false;
}

// A drawing with a text box in each labelled place (answer), or the official labels
// coloured right or wrong (result), or the official labels alone (study).
export function DiagramBoard(props: DiagramBoardProps) {
    const layout = findDiagramLayout(props.card.drawingName);
    if (layout === null) {
        return <p className="problem error">This card uses an unknown drawing, "{props.card.drawingName}".</p>;
    }

    const usedRegionKeys = new Set<string>();
    for (let regionIndex = 0; regionIndex < props.card.regions.length; regionIndex++) {
        usedRegionKeys.add(props.card.regions[regionIndex].regionKey);
    }

    const placedElements = [];
    for (let regionIndex = 0; regionIndex < props.card.regions.length; regionIndex++) {
        const region = props.card.regions[regionIndex];
        const anchor = findRegionAnchor(layout, region.regionKey);
        if (anchor === null) {
            continue;
        }
        const slotStyle = {
            left: toPercent(anchor.centerX, layout.viewBoxWidth),
            top: toPercent(anchor.centerY, layout.viewBoxHeight),
            width: toPercent(anchor.width, layout.viewBoxWidth),
        };
        let slotContent = null;
        if (props.mode === "answer") {
            const typedText = props.typedTexts[region.regionKey] === undefined ? "" : props.typedTexts[region.regionKey];
            const isLastRegion = regionIndex === props.card.regions.length - 1;
            slotContent = (
                <input
                    id={diagramInputId(props.card.id, region.regionKey)}
                    className="diagram-input"
                    type="text"
                    value={typedText}
                    onChange={(changeEvent) => {
                        props.onTypedTextChange(region.regionKey, changeEvent.target.value);
                    }}
                    onKeyDown={(keyboardEvent) => {
                        if (keyboardEvent.key === "Enter") {
                            keyboardEvent.preventDefault();
                            props.onRegionEnter(regionIndex);
                        }
                    }}
                    autoFocus={regionIndex === 0}
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint={isLastRegion ? "done" : "next"}
                    aria-label={`Label for the ${anchor.description}`}
                />
            );
        } else {
            let statusClass = "";
            if (props.mode === "result") {
                statusClass = isRegionCorrect(props.regionResults, region.regionKey) ? " correct" : " wrong";
            }
            const labelStyle = { maxWidth: toPercent(anchor.labelWidth, anchor.width) };
            slotContent = (
                <div className={`diagram-label${statusClass}`} style={labelStyle}>
                    {region.item.officialText}
                </div>
            );
        }
        placedElements.push(
            <div key={`slot-${region.regionKey}`} className="diagram-slot" style={slotStyle}>
                {slotContent}
            </div>,
        );

        if (region.item.reference.length > 0) {
            const captionY = anchor.centerY + anchor.captionOffsetY;
            placedElements.push(
                <div
                    key={`caption-${region.regionKey}`}
                    className="diagram-caption"
                    style={{
                        left: toPercent(anchor.centerX, layout.viewBoxWidth),
                        top: toPercent(captionY, layout.viewBoxHeight),
                    }}
                >
                    {region.item.reference}
                </div>,
            );
        }
    }

    return (
        <div className="diagram-board">
            <svg viewBox={`0 0 ${layout.viewBoxWidth} ${layout.viewBoxHeight}`} className="diagram-art" role="img" aria-label={`${layout.title} drawing`}>
                <DiagramArt drawingName={layout.drawingName} usedRegionKeys={usedRegionKeys} />
            </svg>
            {placedElements}
        </div>
    );
}
