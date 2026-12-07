import { useMemo, type CSSProperties, type ReactNode } from "react";
import type { DiagramCard } from "../cards/cardTypes";
import { findBandIndex, findDiagramLayout, findRegionAnchor, type DiagramLayout, type DrawingBand, type RegionAnchor } from "../diagrams/diagramLayouts";
import type { RegionResult } from "../matching/diagramMatcher";
import { AutoGrowTextArea } from "./AutoGrowTextArea";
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

// A length along the drawing as a share of its width. Margins in percent are measured against the
// width, so this places things vertically too, and the places scale with the drawing.
function toWidthPercent(value: number, layout: DiagramLayout): string {
    return `${(value / layout.viewBoxWidth) * 100}%`;
}

function isRegionCorrect(regionResults: RegionResult[], regionKey: string): boolean {
    for (let resultIndex = 0; resultIndex < regionResults.length; resultIndex++) {
        if (regionResults[resultIndex].regionKey === regionKey) {
            return regionResults[resultIndex].correct;
        }
    }
    return false;
}

// Places a box or label on its anchor: centred across, with its first line centred on the anchor's height.
// In a band that grows down it is placed from the band's top and grows down; in a band that grows up,
// from the band's bottom, and it grows up.
function slotStyle(layout: DiagramLayout, band: DrawingBand, anchor: RegionAnchor): CSSProperties {
    const style: Record<string, string> = {
        marginLeft: toWidthPercent(anchor.centerX - anchor.width / 2, layout),
        width: toWidthPercent(anchor.width, layout),
    };
    if (band.growsUp) {
        style.marginBottom = `calc(${toWidthPercent(band.bottom - anchor.centerY, layout)} - var(--diagram-slot-half-height))`;
    } else {
        style.marginTop = `calc(${toWidthPercent(anchor.centerY - band.top, layout)} - var(--diagram-slot-half-height))`;
    }
    if (anchor.growthLimitY !== undefined) {
        // The CSS reads it as the tallest the box may grow: this many drawing units past the middle of its first line.
        const growthRoom = band.growsUp ? anchor.centerY - anchor.growthLimitY : anchor.growthLimitY - anchor.centerY;
        style["--diagram-growth-room"] = `${Math.max(0, growthRoom)}`;
    }
    return style as CSSProperties;
}

// Places the row that holds a Bible reference at the reference's height.
function captionRowStyle(layout: DiagramLayout, band: DrawingBand, captionY: number): CSSProperties {
    const style: Record<string, string> = {};
    if (band.growsUp) {
        style.marginBottom = toWidthPercent(band.bottom - captionY, layout);
    } else {
        style.marginTop = toWidthPercent(captionY - band.top, layout);
    }
    return style as CSSProperties;
}

// The space on one side of a Bible reference. Each side starts as wide as the drawing on that side of
// the reference's point, and both sides give up the same amount to make room for the reference, so it
// stays centred on its point. Near an edge, that side runs out first and the reference stops at the edge.
// A side gives up room in proportion to its width times its shrink factor, so the factor is the inverse
// of its width. It is scaled by the drawing's width so the factors add up to more than 1: below that,
// a flex row would leave part of the reference overflowing instead of making room for it.
function captionSpaceStyle(layout: DiagramLayout, spaceWidth: number): CSSProperties {
    const shrinkWidth = Math.max(spaceWidth, 1);
    return {
        flexBasis: toWidthPercent(spaceWidth, layout),
        flexShrink: layout.viewBoxWidth / shrinkWidth,
    };
}

// A drawing with a text box in each labelled place (answer), or the official labels
// coloured right or wrong (result), or the official labels alone (study).
// The drawing is drawn in horizontal bands, each with the boxes and Bible references that fall in it.
// A box keeps its width and grows taller as you type. When it grows past the edge of its band,
// the band makes room for it, so it never covers another label or the button below.
export function DiagramBoard(props: DiagramBoardProps) {
    const layout = findDiagramLayout(props.card.drawingName);
    const usedRegionKeys = useMemo(() => {
        const regionKeys = new Set<string>();
        for (let regionIndex = 0; regionIndex < props.card.regions.length; regionIndex++) {
            regionKeys.add(props.card.regions[regionIndex].regionKey);
        }
        return regionKeys;
    }, [props.card]);

    if (layout === null) {
        return <p className="problem error">This card uses an unknown drawing, "{props.card.drawingName}".</p>;
    }

    const bandElements: ReactNode[][] = [];
    for (let bandIndex = 0; bandIndex < layout.bands.length; bandIndex++) {
        bandElements.push([]);
    }

    for (let regionIndex = 0; regionIndex < props.card.regions.length; regionIndex++) {
        const region = props.card.regions[regionIndex];
        const anchor = findRegionAnchor(layout, region.regionKey);
        if (anchor === null) {
            continue;
        }
        const slotBandIndex = findBandIndex(layout, anchor.centerY);
        const slotBand = layout.bands[slotBandIndex];
        let slotContent = null;
        if (props.mode === "answer") {
            const typedText = props.typedTexts[region.regionKey] === undefined ? "" : props.typedTexts[region.regionKey];
            const isLastRegion = regionIndex === props.card.regions.length - 1;
            slotContent = (
                <AutoGrowTextArea
                    id={diagramInputId(props.card.id, region.regionKey)}
                    className="diagram-input"
                    value={typedText}
                    onValueChange={(text) => {
                        props.onTypedTextChange(region.regionKey, text);
                    }}
                    onEnter={() => {
                        props.onRegionEnter(regionIndex);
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
            const labelStyle = { maxWidth: `${(anchor.labelWidth / anchor.width) * 100}%` };
            slotContent = (
                <div className={`diagram-label${statusClass}`} style={labelStyle}>
                    {region.item.officialText}
                </div>
            );
        }
        const slotClasses = ["diagram-slot", props.mode === "answer" ? "answering" : "labelled"];
        if (anchor.growthLimitY !== undefined) {
            slotClasses.push("limited");
        }
        bandElements[slotBandIndex].push(
            <div key={`slot-${region.regionKey}`} className={slotClasses.join(" ")} style={slotStyle(layout, slotBand, anchor)}>
                {slotContent}
            </div>,
        );

        if (region.item.reference.length > 0) {
            const captionY = anchor.centerY + anchor.captionOffsetY;
            const captionBandIndex = findBandIndex(layout, captionY);
            bandElements[captionBandIndex].push(
                <div key={`caption-${region.regionKey}`} className="diagram-caption-row" style={captionRowStyle(layout, layout.bands[captionBandIndex], captionY)}>
                    <span className="diagram-caption-space" style={captionSpaceStyle(layout, anchor.centerX)} />
                    <span className="diagram-caption">{region.item.reference}</span>
                    <span className="diagram-caption-space" style={captionSpaceStyle(layout, layout.viewBoxWidth - anchor.centerX)} />
                </div>,
            );
        }
    }

    const bands = [];
    for (let bandIndex = 0; bandIndex < layout.bands.length; bandIndex++) {
        const band = layout.bands[bandIndex];
        const isFirstBand = bandIndex === 0;
        bands.push(
            <div key={`band-${bandIndex}`} className={band.growsUp ? "diagram-band grows-up" : "diagram-band"}>
                <svg
                    viewBox={`0 ${band.top} ${layout.viewBoxWidth} ${band.bottom - band.top}`}
                    className="diagram-art"
                    role={isFirstBand ? "img" : undefined}
                    aria-label={isFirstBand ? `${layout.title} drawing` : undefined}
                    aria-hidden={isFirstBand ? undefined : true}
                >
                    <DiagramArt drawingName={layout.drawingName} usedRegionKeys={usedRegionKeys} />
                </svg>
                {bandElements[bandIndex]}
            </div>,
        );
    }

    const boardStyle = { "--diagram-view-box-width": `${layout.viewBoxWidth}` } as CSSProperties;
    return (
        <div className="diagram-board" style={boardStyle}>
            {bands}
        </div>
    );
}
