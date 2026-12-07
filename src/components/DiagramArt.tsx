// The pictures behind the diagram exercises, drawn in SVG. Label positions are in diagramLayouts.ts.

import { BRIDGE_COLUMN_CENTERS, BRIDGE_ROW_ICON_CENTERS, BRIDGE_ROW_STEP_LINES } from "../diagrams/diagramLayouts";

// Colours come from CSS classes (diagram-ink-fill, diagram-soil-stroke and so on), so the drawings follow the theme.

function FourFieldsArt() {
    const shapes = [];
    const fieldCorners = [
        [8, 8],
        [204, 8],
        [8, 204],
        [204, 204],
    ];
    for (let fieldIndex = 0; fieldIndex < fieldCorners.length; fieldIndex++) {
        shapes.push(
            <rect key={`field-${fieldIndex}`} x={fieldCorners[fieldIndex][0]} y={fieldCorners[fieldIndex][1]} width={188} height={188} rx={14} className="diagram-field" />,
        );
    }

    // Empty field: furrows, nothing planted yet.
    for (let furrowIndex = 0; furrowIndex < 4; furrowIndex++) {
        const startX = 50 + 26 * furrowIndex;
        shapes.push(
            <line key={`furrow-${furrowIndex}`} x1={startX} y1={150} x2={startX + 26} y2={82} className="diagram-soil-stroke" strokeWidth={6} strokeLinecap="round" />,
        );
    }

    // Seeded field: rows of seed.
    for (let rowIndex = 0; rowIndex < 3; rowIndex++) {
        for (let columnIndex = 0; columnIndex < 5; columnIndex++) {
            shapes.push(<circle key={`seed-${rowIndex}-${columnIndex}`} cx={248 + 26 * columnIndex} cy={88 + 26 * rowIndex} r={6.5} className="diagram-soil-fill" />);
        }
    }

    // Harvest field: ripe wheat.
    for (let stalkIndex = 0; stalkIndex < 5; stalkIndex++) {
        const stalkX = 46 + 26 * stalkIndex;
        shapes.push(<line key={`stalk-${stalkIndex}`} x1={stalkX} y1={322} x2={stalkX} y2={250} className="diagram-soil-stroke" strokeWidth={5} strokeLinecap="round" />);
        for (let grainIndex = 0; grainIndex < 3; grainIndex++) {
            const grainY = 260 + 16 * grainIndex;
            shapes.push(
                <polyline
                    key={`grain-${stalkIndex}-${grainIndex}`}
                    points={`${stalkX - 10},${grainY - 10} ${stalkX},${grainY} ${stalkX + 10},${grainY - 10}`}
                    className="diagram-soil-stroke"
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />,
            );
        }
    }

    // Growing field: young sprouts.
    for (let sproutIndex = 0; sproutIndex < 5; sproutIndex++) {
        const sproutX = 250 + 26 * sproutIndex;
        shapes.push(<line key={`stem-${sproutIndex}`} x1={sproutX} y1={322} x2={sproutX} y2={262} className="diagram-sprout-stroke" strokeWidth={5} strokeLinecap="round" />);
        shapes.push(
            <ellipse key={`leaf-right-${sproutIndex}`} cx={sproutX + 9} cy={268} rx={10} ry={5} className="diagram-sprout-stroke" strokeWidth={4} transform={`rotate(-35 ${sproutX + 9} 268)`} />,
        );
        shapes.push(
            <ellipse key={`leaf-left-${sproutIndex}`} cx={sproutX - 9} cy={288} rx={10} ry={5} className="diagram-sprout-stroke" strokeWidth={4} transform={`rotate(35 ${sproutX - 9} 288)`} />,
        );
    }

    // Leadership development sits in the center, touching every field.
    shapes.push(<circle key="center" cx={200} cy={200} r={58} className="diagram-center" />);
    return <g>{shapes}</g>;
}

function ElderBurgerArt() {
    const dots = [];
    for (let rowIndex = 0; rowIndex < 3; rowIndex++) {
        for (let columnIndex = 0; columnIndex < 3; columnIndex++) {
            dots.push(<circle key={`dot-${rowIndex}-${columnIndex}`} cx={69 + 11 * columnIndex} cy={139 + 11 * rowIndex} r={3.4} className="diagram-ink-fill" />);
        }
    }
    return (
        <g>
            <path d="M24 112 Q200 52 376 112 Z" className="diagram-bun" />
            <path d="M24 318 Q200 378 376 318 Z" className="diagram-bun" />
            <circle cx={80} cy={150} r={30} className="diagram-outline" />
            {dots}
            <path d="M200 136 L170 128 L170 172 L200 180 Z" className="diagram-outline" />
            <path d="M200 136 L230 128 L230 172 L200 180 Z" className="diagram-outline" />
            <path d="M302 136 Q302 162 322 162 L348 162" className="diagram-line" />
            <polyline points="338,152 348,162 338,172" className="diagram-line" />
        </g>
    );
}

function ThreeCirclesArt() {
    return (
        <g>
            <defs>
                <marker id="diagram-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
            </defs>
            <circle cx={90} cy={120} r={62} className="diagram-circle" />
            <circle cx={310} cy={120} r={62} className="diagram-circle broken" />
            <circle cx={200} cy={360} r={62} className="diagram-circle" />
            <path d="M90 172 C76 162 72 152 80 147 C85 144 89 147 90 151 C91 147 95 144 100 147 C108 152 104 162 90 172 Z" className="diagram-sign" />
            <polyline points="282,160 292,150 302,166 312,150 322,166 332,152 338,160" className="diagram-sign broken" />
            <line x1={200} y1={384} x2={200} y2={414} className="diagram-sign" />
            <line x1={189} y1={394} x2={211} y2={394} className="diagram-sign" />
            <path d="M150 98 Q200 62 250 98" className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <path d="M289 180 Q292 250 246 314" className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <path d="M156 316 Q108 250 111 182" className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <path d="M146 148 Q200 196 254 148" className="diagram-arrow dashed" markerEnd="url(#diagram-arrowhead)" />
            <line x1={172} y1={378} x2={172} y2={404} className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <line x1={228} y1={410} x2={228} y2={384} className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
        </g>
    );
}

interface TestimonyArtProps {
    usedRegionKeys: Set<string>;
}

// Two lines of text centered on a point, for the parts of the testimony a card does not ask for.
function renderTwoLines(centerX: number, firstLineY: number, firstLine: string, secondLine: string, className: string) {
    return (
        <text x={centerX} y={firstLineY} textAnchor="middle" className={className}>
            <tspan x={centerX} dy={0}>{firstLine}</tspan>
            <tspan x={centerX} dy={18}>{secondLine}</tspan>
        </text>
    );
}

// The whiteboard drawing of the 15-second testimony. A part the card does not ask for is written in,
// so a card of your own words still shows how the testimony starts and ends.
function TestimonyArt(props: TestimonyArtProps) {
    const wordLines = [];
    const wordLineSpans = [
        [151, 239, 158],
        [151, 239, 214],
        [321, 409, 158],
        [321, 409, 214],
        [230, 330, 270],
    ];
    for (let lineIndex = 0; lineIndex < wordLineSpans.length; lineIndex++) {
        const span = wordLineSpans[lineIndex];
        wordLines.push(<line key={`word-line-${lineIndex}`} x1={span[0]} y1={span[2]} x2={span[1]} y2={span[2]} className="diagram-word-line" />);
    }
    return (
        <g>
            <defs>
                <marker id="testimony-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
            </defs>
            <text x={70} y={70} textAnchor="middle" className="diagram-text">Intro</text>
            <line x1={244} y1={64} x2={150} y2={64} className="diagram-arrow" markerEnd="url(#testimony-arrowhead)" />
            <line x1={316} y1={64} x2={410} y2={64} className="diagram-arrow" markerEnd="url(#testimony-arrowhead)" />
            <text x={280} y={38} textAnchor="middle" className="diagram-text">Jesus</text>
            <line x1={280} y1={46} x2={280} y2={236} className="diagram-line" />
            <line x1={254} y1={68} x2={306} y2={68} className="diagram-line" />
            <text x={490} y={80} textAnchor="middle" className="diagram-question-mark">?</text>
            {wordLines}
            {props.usedRegionKeys.has("intro") ? null : renderTwoLines(70, 110, "There was a time", "in my life…", "diagram-written")}
            {props.usedRegionKeys.has("question") ? null : renderTwoLines(490, 110, "Do you have a", "story like that?", "diagram-written")}
            {props.usedRegionKeys.has("before") ? null : <text x={195} y={106} textAnchor="middle" className="diagram-caption-text">Before Christ</text>}
            {props.usedRegionKeys.has("after") ? null : <text x={365} y={106} textAnchor="middle" className="diagram-caption-text">After</text>}
            {props.usedRegionKeys.has("met") ? null : <text x={280} y={306} textAnchor="middle" className="diagram-caption-text">Met Jesus</text>}
        </g>
    );
}

function IdentityArt() {
    const spokeEnds = [
        [200, 62],
        [322, 148],
        [322, 302],
        [200, 390],
        [78, 302],
        [78, 148],
    ];
    const spokes = [];
    for (let spokeIndex = 0; spokeIndex < spokeEnds.length; spokeIndex++) {
        spokes.push(<line key={`spoke-${spokeIndex}`} x1={200} y1={225} x2={spokeEnds[spokeIndex][0]} y2={spokeEnds[spokeIndex][1]} className="diagram-spoke" />);
    }
    return (
        <g>
            {spokes}
            <circle cx={200} cy={225} r={54} className="diagram-center" />
            <circle cx={200} cy={207} r={12} className="diagram-outline" />
            <path d="M178 248 Q178 225 200 225 Q222 225 222 248" className="diagram-outline" />
            <text x={200} y={266} textAnchor="middle" className="diagram-text">in Christ</text>
        </g>
    );
}

// The SWORD questions drawn as a sword: up to God, down to mankind, right to what to follow
// and left to what to avoid.
function SwordArt() {
    const gripWraps = [];
    for (let wrapIndex = 0; wrapIndex < 4; wrapIndex++) {
        const wrapY = 306 + 12 * wrapIndex;
        gripWraps.push(<line key={`grip-wrap-${wrapIndex}`} x1={271} y1={wrapY} x2={289} y2={wrapY + 7} className="diagram-thin-line" />);
    }
    return (
        <g>
            <defs>
                <marker id="sword-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={7} markerHeight={7} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
            </defs>
            <polygon points="280,110 297,140 297,282 263,282 263,140" className="diagram-blade" />
            <line x1={280} y1={142} x2={280} y2={272} className="diagram-thin-line" />
            <rect x={218} y={282} width={124} height={16} rx={6} className="diagram-outline" />
            <rect x={270} y={298} width={20} height={58} rx={5} className="diagram-outline" />
            {gripWraps}
            <circle cx={280} cy={368} r={12} className="diagram-outline" />
            <line x1={280} y1={98} x2={280} y2={62} className="diagram-arrow" markerEnd="url(#sword-arrowhead)" />
            <line x1={280} y1={386} x2={280} y2={418} className="diagram-arrow" markerEnd="url(#sword-arrowhead)" />
            <line x1={210} y1={290} x2={180} y2={290} className="diagram-arrow" markerEnd="url(#sword-arrowhead)" />
            <line x1={350} y1={290} x2={380} y2={290} className="diagram-arrow" markerEnd="url(#sword-arrowhead)" />
        </g>
    );
}

// Where one small drawing sits, by its center.
interface IconPlacementProps {
    centerX: number;
    centerY: number;
}

function CrossWithCrown(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const crownPoints = [
        [centerX - 22, centerY - 30],
        [centerX - 27, centerY - 54],
        [centerX - 12, centerY - 41],
        [centerX, centerY - 58],
        [centerX + 12, centerY - 41],
        [centerX + 27, centerY - 54],
        [centerX + 22, centerY - 30],
    ];
    const crownPointText = [];
    for (let pointIndex = 0; pointIndex < crownPoints.length; pointIndex++) {
        crownPointText.push(`${crownPoints[pointIndex][0]},${crownPoints[pointIndex][1]}`);
    }
    return (
        <g>
            <polygon points={crownPointText.join(" ")} className="diagram-crown" />
            <line x1={centerX} y1={centerY - 20} x2={centerX} y2={centerY + 46} className="diagram-cross" />
            <line x1={centerX - 24} y1={centerY - 2} x2={centerX + 24} y2={centerY - 2} className="diagram-cross" />
        </g>
    );
}

// Repent: turn around and go the other way.
function TurnAroundArrow(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    return (
        <path
            d={`M ${centerX - 40} ${centerY - 22} H ${centerX + 10} A 23 23 0 0 1 ${centerX + 10} ${centerY + 24} H ${centerX - 32}`}
            className="diagram-arrow"
            markerEnd="url(#bridge-arrowhead)"
        />
    );
}

function Waters(props: IconPlacementProps) {
    const waves = [];
    for (let waveIndex = 0; waveIndex < 3; waveIndex++) {
        const waveY = props.centerY - 14 + 18 * waveIndex;
        waves.push(
            <path key={`wave-${waveIndex}`} d={`M ${props.centerX - 40} ${waveY} q 10 -12 20 0 t 20 0 t 20 0 t 20 0`} className="diagram-water" />,
        );
    }
    return <g>{waves}</g>;
}

// The Holy Spirit as the tongues of fire of Acts 2:3.
function Flame(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const outerFlame =
        `M ${centerX} ${centerY - 48} ` +
        `C ${centerX + 14} ${centerY - 24} ${centerX + 32} ${centerY - 10} ${centerX + 32} ${centerY + 14} ` +
        `C ${centerX + 32} ${centerY + 34} ${centerX + 17} ${centerY + 46} ${centerX} ${centerY + 46} ` +
        `C ${centerX - 17} ${centerY + 46} ${centerX - 32} ${centerY + 34} ${centerX - 32} ${centerY + 14} ` +
        `C ${centerX - 32} ${centerY - 10} ${centerX - 14} ${centerY - 24} ${centerX} ${centerY - 48} Z`;
    const innerFlame =
        `M ${centerX} ${centerY - 4} ` +
        `C ${centerX + 8} ${centerY + 8} ${centerX + 15} ${centerY + 17} ${centerX + 15} ${centerY + 26} ` +
        `C ${centerX + 15} ${centerY + 35} ${centerX + 8} ${centerY + 41} ${centerX} ${centerY + 41} ` +
        `C ${centerX - 8} ${centerY + 41} ${centerX - 15} ${centerY + 35} ${centerX - 15} ${centerY + 26} ` +
        `C ${centerX - 15} ${centerY + 17} ${centerX - 8} ${centerY + 8} ${centerX} ${centerY - 4} Z`;
    return (
        <g>
            <path d={outerFlame} className="diagram-flame" />
            <path d={innerFlame} className="diagram-flame-core" />
        </g>
    );
}

// The promise spreading: you, your children, and all whom the Lord calls.
function PromiseWeb(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const youNode = { x: centerX, y: centerY - 34, radius: 11 };
    const childNodes = [
        { x: centerX - 28, y: centerY + 2, radius: 9 },
        { x: centerX + 28, y: centerY + 2, radius: 9 },
    ];
    const farNodes = [
        { x: centerX - 43, y: centerY + 37, radius: 7 },
        { x: centerX - 15, y: centerY + 37, radius: 7 },
        { x: centerX + 15, y: centerY + 37, radius: 7 },
        { x: centerX + 43, y: centerY + 37, radius: 7 },
    ];
    const links = [];
    const nodes = [<circle key="you" cx={youNode.x} cy={youNode.y} r={youNode.radius} className="diagram-node" />];
    for (let childIndex = 0; childIndex < childNodes.length; childIndex++) {
        const childNode = childNodes[childIndex];
        links.push(<line key={`link-you-${childIndex}`} x1={youNode.x} y1={youNode.y} x2={childNode.x} y2={childNode.y} className="diagram-thin-line" />);
        nodes.push(<circle key={`child-${childIndex}`} cx={childNode.x} cy={childNode.y} r={childNode.radius} className="diagram-node" />);
        for (let farIndex = 2 * childIndex; farIndex < 2 * childIndex + 2; farIndex++) {
            const farNode = farNodes[farIndex];
            links.push(<line key={`link-far-${farIndex}`} x1={childNode.x} y1={childNode.y} x2={farNode.x} y2={farNode.y} className="diagram-thin-line" />);
            nodes.push(<circle key={`far-${farIndex}`} cx={farNode.x} cy={farNode.y} r={farNode.radius} className="diagram-node" />);
        }
    }
    return (
        <g>
            {links}
            {nodes}
        </g>
    );
}

// The healthy church circle of Acts 2:42: the apostles' teaching, fellowship, the breaking of bread and prayer.
function HealthyChurchCircle(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const bookX = centerX - 19;
    const bookY = centerY - 17;
    const heartX = centerX + 19;
    const heartY = centerY - 17;
    const breadX = centerX - 19;
    const breadY = centerY + 20;
    const prayerX = centerX + 19;
    const prayerY = centerY + 20;
    return (
        <g>
            <circle cx={centerX} cy={centerY} r={50} className="diagram-church" />
            <path d={`M ${bookX} ${bookY - 6} L ${bookX - 11} ${bookY - 9} L ${bookX - 11} ${bookY + 7} L ${bookX} ${bookY + 10} Z`} className="diagram-small-outline" />
            <path d={`M ${bookX} ${bookY - 6} L ${bookX + 11} ${bookY - 9} L ${bookX + 11} ${bookY + 7} L ${bookX} ${bookY + 10} Z`} className="diagram-small-outline" />
            <path
                d={
                    `M ${heartX} ${heartY + 9} ` +
                    `C ${heartX - 13} ${heartY + 1} ${heartX - 11} ${heartY - 10} ${heartX - 5} ${heartY - 10} ` +
                    `C ${heartX - 2} ${heartY - 10} ${heartX} ${heartY - 7} ${heartX} ${heartY - 5} ` +
                    `C ${heartX} ${heartY - 7} ${heartX + 2} ${heartY - 10} ${heartX + 5} ${heartY - 10} ` +
                    `C ${heartX + 11} ${heartY - 10} ${heartX + 13} ${heartY + 1} ${heartX} ${heartY + 9} Z`
                }
                className="diagram-heart"
            />
            <ellipse cx={breadX} cy={breadY} rx={13} ry={7.5} transform={`rotate(-25 ${breadX} ${breadY})`} className="diagram-bread" />
            <line x1={breadX - 5} y1={breadY - 4} x2={breadX - 2} y2={breadY + 4} className="diagram-small-outline" />
            <line x1={breadX + 1} y1={breadY - 6} x2={breadX + 4} y2={breadY + 2} className="diagram-small-outline" />
            <circle cx={prayerX} cy={prayerY - 9} r={3.5} className="diagram-small-outline" />
            <line x1={prayerX} y1={prayerY - 5} x2={prayerX} y2={prayerY + 5} className="diagram-small-outline" />
            <polyline points={`${prayerX - 8},${prayerY - 12} ${prayerX},${prayerY - 2} ${prayerX + 8},${prayerY - 12}`} className="diagram-small-outline" />
            <polyline points={`${prayerX - 6},${prayerY + 12} ${prayerX},${prayerY + 5} ${prayerX + 6},${prayerY + 12}`} className="diagram-small-outline" />
        </g>
    );
}

// The Bridge to Discipleship from Acts 2:36-42, one numbered drawing per step: the cross with a crown
// (Jesus is Lord), repent, baptism, the Holy Spirit, the promise for you and your children, and the healthy church.
function BridgeToDiscipleshipArt() {
    const shapes = [];
    shapes.push(
        <defs key="defs">
            <marker id="bridge-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
                <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
            </marker>
            <marker id="bridge-step-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
                <path d="M0 0 L10 5 L0 10 Z" className="diagram-step-arrowhead" />
            </marker>
        </defs>,
    );
    for (let rowIndex = 0; rowIndex < BRIDGE_ROW_ICON_CENTERS.length; rowIndex++) {
        const iconY = BRIDGE_ROW_ICON_CENTERS[rowIndex];
        const stepLineY = BRIDGE_ROW_STEP_LINES[rowIndex];
        for (let columnIndex = 0; columnIndex < BRIDGE_COLUMN_CENTERS.length; columnIndex++) {
            const columnX = BRIDGE_COLUMN_CENTERS[columnIndex];
            const stepNumber = rowIndex * BRIDGE_COLUMN_CENTERS.length + columnIndex + 1;
            shapes.push(<circle key={`step-badge-${stepNumber}`} cx={columnX - 78} cy={stepLineY} r={11} className="diagram-step-badge" />);
            shapes.push(
                <text key={`step-number-${stepNumber}`} x={columnX - 78} y={stepLineY + 4.5} textAnchor="middle" className="diagram-step-number">
                    {stepNumber}
                </text>,
            );
            if (columnIndex + 1 < BRIDGE_COLUMN_CENTERS.length) {
                shapes.push(
                    <line
                        key={`step-arrow-${stepNumber}`}
                        x1={columnX + 64}
                        y1={iconY}
                        x2={columnX + 134}
                        y2={iconY}
                        className="diagram-step-arrow"
                        markerEnd="url(#bridge-step-arrowhead)"
                    />,
                );
            }
        }
    }
    const firstRowY = BRIDGE_ROW_ICON_CENTERS[0];
    const secondRowY = BRIDGE_ROW_ICON_CENTERS[1];
    shapes.push(<CrossWithCrown key="cross" centerX={BRIDGE_COLUMN_CENTERS[0]} centerY={firstRowY} />);
    shapes.push(<TurnAroundArrow key="repent" centerX={BRIDGE_COLUMN_CENTERS[1]} centerY={firstRowY} />);
    shapes.push(<Waters key="baptism" centerX={BRIDGE_COLUMN_CENTERS[2]} centerY={firstRowY} />);
    shapes.push(<Flame key="spirit" centerX={BRIDGE_COLUMN_CENTERS[0]} centerY={secondRowY} />);
    shapes.push(<PromiseWeb key="promise" centerX={BRIDGE_COLUMN_CENTERS[1]} centerY={secondRowY} />);
    shapes.push(<HealthyChurchCircle key="church" centerX={BRIDGE_COLUMN_CENTERS[2]} centerY={secondRowY} />);
    return <g>{shapes}</g>;
}

interface DiagramArtProps {
    drawingName: string;
    usedRegionKeys: Set<string>;
}

export function DiagramArt(props: DiagramArtProps) {
    if (props.drawingName === "four-fields") {
        return <FourFieldsArt />;
    }
    if (props.drawingName === "elder-burger") {
        return <ElderBurgerArt />;
    }
    if (props.drawingName === "three-circles") {
        return <ThreeCirclesArt />;
    }
    if (props.drawingName === "identity") {
        return <IdentityArt />;
    }
    if (props.drawingName === "testimony") {
        return <TestimonyArt usedRegionKeys={props.usedRegionKeys} />;
    }
    if (props.drawingName === "sword") {
        return <SwordArt />;
    }
    if (props.drawingName === "bridge-to-discipleship") {
        return <BridgeToDiscipleshipArt />;
    }
    return null;
}
