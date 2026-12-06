// The pictures behind the diagram exercises, drawn in SVG. Label positions are in diagramLayouts.ts.

const SOIL_COLOR = "#b08d57";
const SPROUT_COLOR = "#5f8f4e";
const LINE_COLOR = "#1f4e3d";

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
            <line key={`furrow-${furrowIndex}`} x1={startX} y1={150} x2={startX + 26} y2={82} stroke={SOIL_COLOR} strokeWidth={6} strokeLinecap="round" />,
        );
    }

    // Seeded field: rows of seed.
    for (let rowIndex = 0; rowIndex < 3; rowIndex++) {
        for (let columnIndex = 0; columnIndex < 5; columnIndex++) {
            shapes.push(<circle key={`seed-${rowIndex}-${columnIndex}`} cx={248 + 26 * columnIndex} cy={88 + 26 * rowIndex} r={6.5} fill={SOIL_COLOR} />);
        }
    }

    // Harvest field: ripe wheat.
    for (let stalkIndex = 0; stalkIndex < 5; stalkIndex++) {
        const stalkX = 46 + 26 * stalkIndex;
        shapes.push(<line key={`stalk-${stalkIndex}`} x1={stalkX} y1={322} x2={stalkX} y2={250} stroke={SOIL_COLOR} strokeWidth={5} strokeLinecap="round" />);
        for (let grainIndex = 0; grainIndex < 3; grainIndex++) {
            const grainY = 260 + 16 * grainIndex;
            shapes.push(
                <polyline
                    key={`grain-${stalkIndex}-${grainIndex}`}
                    points={`${stalkX - 10},${grainY - 10} ${stalkX},${grainY} ${stalkX + 10},${grainY - 10}`}
                    fill="none"
                    stroke={SOIL_COLOR}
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
        shapes.push(<line key={`stem-${sproutIndex}`} x1={sproutX} y1={322} x2={sproutX} y2={262} stroke={SPROUT_COLOR} strokeWidth={5} strokeLinecap="round" />);
        shapes.push(
            <ellipse key={`leaf-right-${sproutIndex}`} cx={sproutX + 9} cy={268} rx={10} ry={5} fill="none" stroke={SPROUT_COLOR} strokeWidth={4} transform={`rotate(-35 ${sproutX + 9} 268)`} />,
        );
        shapes.push(
            <ellipse key={`leaf-left-${sproutIndex}`} cx={sproutX - 9} cy={288} rx={10} ry={5} fill="none" stroke={SPROUT_COLOR} strokeWidth={4} transform={`rotate(35 ${sproutX - 9} 288)`} />,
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
            dots.push(<circle key={`dot-${rowIndex}-${columnIndex}`} cx={69 + 11 * columnIndex} cy={139 + 11 * rowIndex} r={3.4} fill={LINE_COLOR} />);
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
                    <path d="M0 0 L10 5 L0 10 Z" fill={LINE_COLOR} />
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
                    <path d="M0 0 L10 5 L0 10 Z" fill={LINE_COLOR} />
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
    return null;
}
