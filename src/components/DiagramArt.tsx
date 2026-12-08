// The pictures behind the diagram exercises, drawn in SVG. Label positions are in diagramLayouts.ts.

import { memo } from "react";
import {
    BRIDGE_COLUMN_CENTERS,
    BRIDGE_ROW_ICON_CENTERS,
    BRIDGE_ROW_STEP_LINES,
    COMMANDS_BADGE_CENTER_X,
    COMMANDS_ICON_CENTER_X,
    COMMANDS_ROW_HEIGHT,
    commandsPassageLineY,
    commandsRowTop,
    handFingerNumber,
    HAND_VIEW_BOX_WIDTH,
    IDENTITY_COLUMN_CENTERS,
    IDENTITY_ICON_CENTER_Y,
    THREE_CIRCLES_BROKEN_CENTER,
    THREE_CIRCLES_CROWN_HALF_WIDTH,
    THREE_CIRCLES_CROWN_HEIGHT,
    THREE_CIRCLES_DESIGN_CENTER,
    THREE_CIRCLES_JESUS_CENTER,
    THREE_CIRCLES_KNEELING_CENTER,
    THREE_CIRCLES_PRAISING_CENTER,
    THREE_CIRCLES_RADIUS,
    threeCirclesCrownBaseY,
    TRAFFIC_LABEL_LEFT_X,
    TRAFFIC_LAMP_CENTER_YS,
    TRAFFIC_LIGHT_CENTER_X,
    TRAFFIC_SIGN_CENTER_Y,
    type DrawingPoint,
} from "../diagrams/diagramLayouts";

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

    // Leadership development sits in the center, touching every field: a younger leader with a staff
    // beside an older one with a staff, a leader being developed. Its label sits above them.
    shapes.push(<circle key="center" cx={200} cy={200} r={68} className="diagram-center" />);
    shapes.push(<LeaderWithStaff key="younger-leader" centerX={182} feetY={256} height={44} staffSide={-1} />);
    shapes.push(<LeaderWithStaff key="older-leader" centerX={215} feetY={256} height={56} staffSide={1} />);
    return <g>{shapes}</g>;
}

interface LeaderWithStaffProps {
    centerX: number;
    feetY: number;
    height: number;
    // -1 holds the staff in the hand on the left, 1 in the hand on the right.
    staffSide: number;
}

// A stick figure holding a shepherd's staff, its crook turned away from the figure.
function LeaderWithStaff(props: LeaderWithStaffProps) {
    const scale = props.height / 56;
    const headRadius = 8 * scale;
    const headCenterY = props.feetY - props.height + headRadius;
    const neckY = headCenterY + headRadius;
    const hipY = props.feetY - 20 * scale;
    const shoulderY = neckY + 8 * scale;
    const legSpread = 10 * scale;
    const armReach = 14 * scale;
    const staffX = props.centerX + props.staffSide * (armReach + 4 * scale);
    const crookRadius = 5 * scale;
    const staffTopY = headCenterY;
    const crookEndX = staffX + props.staffSide * 2 * crookRadius;
    const crookSweep = props.staffSide > 0 ? 1 : 0;
    return (
        <g>
            <path
                d={`M ${staffX} ${props.feetY} L ${staffX} ${staffTopY} A ${crookRadius} ${crookRadius} 0 0 ${crookSweep} ${crookEndX} ${staffTopY} L ${crookEndX} ${staffTopY + crookRadius}`}
                className="diagram-staff"
            />
            <circle cx={props.centerX} cy={headCenterY} r={headRadius} className="diagram-figure-head" />
            <line x1={props.centerX} y1={neckY} x2={props.centerX} y2={hipY} className="diagram-figure" />
            <line x1={props.centerX - armReach} y1={shoulderY} x2={props.centerX + armReach} y2={shoulderY} className="diagram-figure" />
            <line x1={props.centerX + props.staffSide * armReach} y1={shoulderY} x2={staffX} y2={shoulderY} className="diagram-figure" />
            <polyline points={`${props.centerX - legSpread},${props.feetY} ${props.centerX},${hipY} ${props.centerX + legSpread},${props.feetY}`} className="diagram-figure" />
        </g>
    );
}

// A circle of people, drawn as dots: God's household, or a church.
function CircleOfDots(props: IconPlacementProps) {
    const dots = [];
    for (let rowIndex = 0; rowIndex < 3; rowIndex++) {
        for (let columnIndex = 0; columnIndex < 3; columnIndex++) {
            dots.push(<circle key={`dot-${rowIndex}-${columnIndex}`} cx={props.centerX - 11 + 11 * columnIndex} cy={props.centerY - 11 + 11 * rowIndex} r={3.4} className="diagram-ink-fill" />);
        }
    }
    return (
        <g>
            <circle cx={props.centerX} cy={props.centerY} r={30} className="diagram-outline" />
            {dots}
        </g>
    );
}

function ElderBurgerArt() {
    return (
        <g>
            <path d="M24 112 Q200 52 376 112 Z" className="diagram-bun" />
            <path d="M24 318 Q200 378 376 318 Z" className="diagram-bun" />
            <CircleOfDots centerX={80} centerY={150} />
            <path d="M200 136 L170 128 L170 172 L200 180 Z" className="diagram-outline" />
            <path d="M200 136 L230 128 L230 172 L200 180 Z" className="diagram-outline" />
            <path d="M302 136 Q302 162 322 162 L348 162" className="diagram-line" />
            <polyline points="338,152 348,162 338,172" className="diagram-line" />
        </g>
    );
}

function pointOnCircle(center: DrawingPoint, radius: number, angleInDegrees: number): DrawingPoint {
    const angle = (angleInDegrees * Math.PI) / 180;
    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
}

// How far an arrow between two circles stays from their outlines.
const CIRCLE_ARROW_GAP = 4;

// A curved arrow from the edge of one circle to the edge of another, bending toward the control point.
// Angles are in degrees, clockwise from the right, as SVG measures them.
function arrowBetweenCircles(fromCenter: DrawingPoint, fromAngle: number, control: DrawingPoint, toCenter: DrawingPoint, toAngle: number): string {
    const start = pointOnCircle(fromCenter, THREE_CIRCLES_RADIUS + CIRCLE_ARROW_GAP, fromAngle);
    const end = pointOnCircle(toCenter, THREE_CIRCLES_RADIUS + CIRCLE_ARROW_GAP, toAngle);
    return `M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`;
}

// The ways we try to escape: lines that stretch out of brokenness and snap back into it, like rubber bands.
// Each is drawn pointing right from the circle's middle and turned to its angle.
const ESCAPE_LINE_ANGLES = [-52, -12, 24];

function escapeLinePath(): string {
    const startX = THREE_CIRCLES_RADIUS + CIRCLE_ARROW_GAP;
    return `M ${startX} -7 q 5.5 -8 11 0 t 11 0 t 11 0 a 7 7 0 0 1 0 14 L ${startX + 7} 7`;
}

function EscapeLines(props: IconPlacementProps) {
    const lines = [];
    for (let lineIndex = 0; lineIndex < ESCAPE_LINE_ANGLES.length; lineIndex++) {
        lines.push(
            <path
                key={`escape-${lineIndex}`}
                d={escapeLinePath()}
                transform={`translate(${props.centerX} ${props.centerY}) rotate(${ESCAPE_LINE_ANGLES[lineIndex]})`}
                className="diagram-escape"
                markerEnd="url(#three-circles-escape-arrowhead)"
            />,
        );
    }
    return <g>{lines}</g>;
}

// A man on his knees with his head bowed, facing left toward Jesus: repentance.
function KneelingFigure(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    return (
        <g>
            <circle cx={centerX - 14} cy={centerY - 28} r={8.5} className="diagram-figure-head" />
            <polyline points={`${centerX - 6},${centerY - 20} ${centerX + 4},${centerY + 2} ${centerX - 6},${centerY + 26} ${centerX + 20},${centerY + 26}`} className="diagram-figure" />
            <line x1={centerX - 4} y1={centerY - 15} x2={centerX - 19} y2={centerY - 3} className="diagram-figure" />
        </g>
    );
}

// A man with his arms raised, praising, with rays around him: made new.
function PraisingFigure(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    return (
        <g>
            {renderRays(centerX, centerY - 12, 26, 33, 7)}
            <circle cx={centerX} cy={centerY - 19} r={8} className="diagram-figure-head" />
            <line x1={centerX} y1={centerY - 11} x2={centerX} y2={centerY + 11} className="diagram-figure" />
            <polyline points={`${centerX - 17},${centerY - 28} ${centerX},${centerY - 5} ${centerX + 17},${centerY - 28}`} className="diagram-figure" />
            <polyline points={`${centerX - 11},${centerY + 32} ${centerX},${centerY + 11} ${centerX + 11},${centerY + 32}`} className="diagram-figure" />
        </g>
    );
}

// The cross in Jesus' circle, with an arrow down on its left (he came down) and up on its right (he rose again).
function CrossWithArrows(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    return (
        <g>
            <line x1={centerX} y1={centerY + 8} x2={centerX} y2={centerY + 42} className="diagram-sign" />
            <line x1={centerX - 12} y1={centerY + 19} x2={centerX + 12} y2={centerY + 19} className="diagram-sign" />
            <line x1={centerX - 28} y1={centerY + 6} x2={centerX - 28} y2={centerY + 36} className="diagram-arrow" markerEnd="url(#three-circles-small-arrowhead)" />
            <line x1={centerX + 28} y1={centerY + 42} x2={centerX + 28} y2={centerY + 12} className="diagram-arrow" markerEnd="url(#three-circles-small-arrowhead)" />
        </g>
    );
}

// A broken line, drawn across the bottom of the brokenness circle.
function brokenLinePoints(center: DrawingPoint): string {
    const offsets = [
        [-28, 42],
        [-18, 32],
        [-8, 48],
        [2, 32],
        [12, 48],
        [22, 34],
        [28, 42],
    ];
    const pointTexts: string[] = [];
    for (let pointIndex = 0; pointIndex < offsets.length; pointIndex++) {
        pointTexts.push(`${center.x + offsets[pointIndex][0]},${center.y + offsets[pointIndex][1]}`);
    }
    return pointTexts.join(" ");
}

// The 3 Circles. Where each part is drawn, and where its label goes, is in diagramLayouts.ts.
function ThreeCirclesArt() {
    const design = THREE_CIRCLES_DESIGN_CENTER;
    const broken = THREE_CIRCLES_BROKEN_CENTER;
    const jesus = THREE_CIRCLES_JESUS_CENTER;
    const middleX = (design.x + broken.x) / 2;
    return (
        <g>
            <defs>
                <marker id="diagram-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
                <marker id="three-circles-small-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={4.5} markerHeight={4.5} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
                <marker id="three-circles-escape-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={5} markerHeight={5} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-escape-head" />
                </marker>
            </defs>
            <circle cx={design.x} cy={design.y} r={THREE_CIRCLES_RADIUS} className="diagram-circle" />
            <circle cx={broken.x} cy={broken.y} r={THREE_CIRCLES_RADIUS} className="diagram-circle broken" />
            <circle cx={jesus.x} cy={jesus.y} r={THREE_CIRCLES_RADIUS} className="diagram-circle" />
            <path d={heartPath(design.x, design.y + 40, 28)} className="diagram-sign" />
            <polyline points={brokenLinePoints(broken)} className="diagram-sign broken" />
            <EscapeLines centerX={broken.x} centerY={broken.y} />
            <polygon points={crownPoints(jesus.x, threeCirclesCrownBaseY(), THREE_CIRCLES_CROWN_HALF_WIDTH, THREE_CIRCLES_CROWN_HEIGHT)} className="diagram-crown" />
            <CrossWithArrows centerX={jesus.x} centerY={jesus.y} />
            <path d={arrowBetweenCircles(design, -45, { x: middleX, y: 78 }, broken, -135)} className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <path d={arrowBetweenCircles(broken, 100, { x: broken.x + 10, y: 340 }, jesus, -40)} className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <path d={arrowBetweenCircles(jesus, -140, { x: design.x - 10, y: 340 }, design, 80)} className="diagram-arrow" markerEnd="url(#diagram-arrowhead)" />
            <path d={arrowBetweenCircles(design, 40, { x: middleX, y: 240 }, broken, 140)} className="diagram-arrow dashed" markerEnd="url(#diagram-arrowhead)" />
            <KneelingFigure centerX={THREE_CIRCLES_KNEELING_CENTER.x} centerY={THREE_CIRCLES_KNEELING_CENTER.y} />
            <PraisingFigure centerX={THREE_CIRCLES_PRAISING_CENTER.x} centerY={THREE_CIRCLES_PRAISING_CENTER.y} />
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

// Identity from 2 Corinthians 5:17-21, after the whiteboard: the passage, the IDENTITY box, and an
// arrow down to each of three drawings: a person made new (new creation), the world under a crown with
// Jesus coming down, the cross and rising up (restored), and a globe (ambassador).
// Short rays fanned over the head and shoulders, around a point: made new.
function renderRays(centerX: number, centerY: number, innerRadius: number, outerRadius: number, rayCount: number) {
    const rays = [];
    for (let rayIndex = 0; rayIndex < rayCount; rayIndex++) {
        const angle = Math.PI * (0.9 + (1.2 * rayIndex) / (rayCount - 1));
        rays.push(
            <line
                key={`ray-${rayIndex}`}
                x1={centerX + innerRadius * Math.cos(angle)}
                y1={centerY + innerRadius * Math.sin(angle)}
                x2={centerX + outerRadius * Math.cos(angle)}
                y2={centerY + outerRadius * Math.sin(angle)}
                className="diagram-shine"
            />,
        );
    }
    return <g>{rays}</g>;
}

// A crown's outline, from the left end of its base, as shares of half its base width (across) and of its height (up).
const CROWN_SHAPE = [
    [-1, 0],
    [-1.22, -0.86],
    [-0.54, -0.39],
    [0, -1],
    [0.54, -0.39],
    [1.22, -0.86],
    [1, 0],
];

// The points of a crown standing on a base centred on centerX at baseY.
function crownPoints(centerX: number, baseY: number, halfWidth: number, height: number): string {
    const pointTexts: string[] = [];
    for (let pointIndex = 0; pointIndex < CROWN_SHAPE.length; pointIndex++) {
        pointTexts.push(`${centerX + CROWN_SHAPE[pointIndex][0] * halfWidth},${baseY + CROWN_SHAPE[pointIndex][1] * height}`);
    }
    return pointTexts.join(" ");
}

function NewCreationFigure(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    return (
        <g>
            {renderRays(centerX, centerY - 4, 38, 50, 7)}
            <circle cx={centerX} cy={centerY - 26} r={11} className="diagram-figure-head" />
            <line x1={centerX} y1={centerY - 15} x2={centerX} y2={centerY + 14} className="diagram-figure" />
            <line x1={centerX - 18} y1={centerY - 4} x2={centerX + 18} y2={centerY - 4} className="diagram-figure" />
            <polyline points={`${centerX - 13},${centerY + 38} ${centerX},${centerY + 14} ${centerX + 13},${centerY + 38}`} className="diagram-figure" />
        </g>
    );
}

function RestoredWorld(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const worldY = centerY + 6;
    const waveY = worldY - 20;
    return (
        <g>
            <polygon points={crownPoints(centerX, centerY - 34, 30, 40)} className="diagram-crown" />
            <ellipse cx={centerX} cy={worldY} rx={54} ry={40} className="diagram-world" />
            <path d={`M ${centerX - 66} ${waveY} q 9 -8 18 0 t 18 0 t 18 0 t 18 0 t 18 0 t 18 0 t 18 0 t 18 0`} className="diagram-thin-line" />
            <line x1={centerX - 24} y1={worldY - 12} x2={centerX - 24} y2={worldY + 24} className="diagram-small-arrow" markerEnd="url(#identity-arrowhead)" />
            <line x1={centerX} y1={worldY - 14} x2={centerX} y2={worldY + 32} className="diagram-small-cross" />
            <line x1={centerX - 11} y1={worldY - 2} x2={centerX + 11} y2={worldY - 2} className="diagram-small-cross" />
            <line x1={centerX + 24} y1={worldY + 24} x2={centerX + 24} y2={worldY - 12} className="diagram-small-arrow" markerEnd="url(#identity-arrowhead)" />
        </g>
    );
}

function Globe(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const radius = 44;
    const latitudeOffset = 22;
    const latitudeHalfWidth = Math.sqrt(radius * radius - latitudeOffset * latitudeOffset);
    return (
        <g>
            <circle cx={centerX} cy={centerY} r={radius} className="diagram-globe" />
            <ellipse cx={centerX} cy={centerY} rx={19} ry={radius} className="diagram-globe-line" />
            <line x1={centerX} y1={centerY - radius} x2={centerX} y2={centerY + radius} className="diagram-globe-line" />
            <line x1={centerX - radius} y1={centerY} x2={centerX + radius} y2={centerY} className="diagram-globe-line" />
            <line x1={centerX - latitudeHalfWidth} y1={centerY - latitudeOffset} x2={centerX + latitudeHalfWidth} y2={centerY - latitudeOffset} className="diagram-globe-line" />
            <line x1={centerX - latitudeHalfWidth} y1={centerY + latitudeOffset} x2={centerX + latitudeHalfWidth} y2={centerY + latitudeOffset} className="diagram-globe-line" />
        </g>
    );
}

function IdentityArt() {
    const boxTop = 52;
    const boxBottom = 102;
    const iconY = IDENTITY_ICON_CENTER_Y;
    return (
        <g>
            <defs>
                <marker id="identity-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={5} markerHeight={5} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
                <marker id="identity-big-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={6} markerHeight={6} orient="auto">
                    <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
                </marker>
            </defs>
            <text x={300} y={30} textAnchor="middle" className="diagram-heading">2 Corinthians 5:17-21</text>
            <rect x={206} y={boxTop} width={188} height={boxBottom - boxTop} rx={6} className="diagram-outline" />
            <text x={300} y={84} textAnchor="middle" className="diagram-box-text">IDENTITY</text>
            <line x1={232} y1={boxBottom + 6} x2={IDENTITY_COLUMN_CENTERS[0] + 18} y2={iconY - 52} className="diagram-arrow" markerEnd="url(#identity-big-arrowhead)" />
            <line x1={300} y1={boxBottom + 6} x2={300} y2={iconY - 80} className="diagram-arrow" markerEnd="url(#identity-big-arrowhead)" />
            <line x1={368} y1={boxBottom + 6} x2={IDENTITY_COLUMN_CENTERS[2] - 18} y2={iconY - 52} className="diagram-arrow" markerEnd="url(#identity-big-arrowhead)" />
            <NewCreationFigure centerX={IDENTITY_COLUMN_CENTERS[0]} centerY={iconY} />
            <RestoredWorld centerX={IDENTITY_COLUMN_CENTERS[1]} centerY={iconY} />
            <Globe centerX={IDENTITY_COLUMN_CENTERS[2]} centerY={iconY} />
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
    return (
        <g>
            <polygon points={crownPoints(centerX, centerY - 30, 22, 28)} className="diagram-crown" />
            <line x1={centerX} y1={centerY - 20} x2={centerX} y2={centerY + 46} className="diagram-cross" />
            <line x1={centerX - 24} y1={centerY - 2} x2={centerX + 24} y2={centerY - 2} className="diagram-cross" />
        </g>
    );
}

interface TurnAroundArrowProps extends IconPlacementProps {
    scale: number;
    markerId: string;
}

// Repent, or surrender: turn around and go the other way.
function TurnAroundArrow(props: TurnAroundArrowProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const scale = props.scale;
    return (
        <path
            d={`M ${centerX - 40 * scale} ${centerY - 22 * scale} H ${centerX + 10 * scale} A ${23 * scale} ${23 * scale} 0 0 1 ${centerX + 10 * scale} ${centerY + 24 * scale} H ${centerX - 32 * scale}`}
            className="diagram-arrow"
            markerEnd={`url(#${props.markerId})`}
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
    shapes.push(<TurnAroundArrow key="repent" centerX={BRIDGE_COLUMN_CENTERS[1]} centerY={firstRowY} scale={1} markerId="bridge-arrowhead" />);
    shapes.push(<Waters key="baptism" centerX={BRIDGE_COLUMN_CENTERS[2]} centerY={firstRowY} />);
    shapes.push(<Flame key="spirit" centerX={BRIDGE_COLUMN_CENTERS[0]} centerY={secondRowY} />);
    shapes.push(<PromiseWeb key="promise" centerX={BRIDGE_COLUMN_CENTERS[1]} centerY={secondRowY} />);
    shapes.push(<HealthyChurchCircle key="church" centerX={BRIDGE_COLUMN_CENTERS[2]} centerY={secondRowY} />);
    return <g>{shapes}</g>;
}


// The Commands of Christ, after the drawings on the card.

// Pray: a person with raised hands and a person kneeling (talk), over an open Bible (listen).
function PrayingPeople(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const standingX = centerX - 18;
    const kneelingX = centerX + 16;
    return (
        <g>
            <circle cx={standingX} cy={centerY - 22} r={5} className="diagram-small-outline" />
            <line x1={standingX} y1={centerY - 17} x2={standingX} y2={centerY} className="diagram-small-outline" />
            <polyline points={`${standingX - 10},${centerY - 30} ${standingX},${centerY - 12} ${standingX + 10},${centerY - 30}`} className="diagram-small-outline" />
            <polyline points={`${standingX - 6},${centerY + 8} ${standingX},${centerY} ${standingX + 6},${centerY + 8}`} className="diagram-small-outline" />
            <circle cx={kneelingX + 4} cy={centerY - 18} r={5} className="diagram-small-outline" />
            <polyline points={`${kneelingX + 3},${centerY - 13} ${kneelingX},${centerY - 2} ${kneelingX + 4},${centerY + 8} ${kneelingX - 8},${centerY + 8}`} className="diagram-small-outline" />
            <line x1={kneelingX + 1} y1={centerY - 9} x2={kneelingX + 10} y2={centerY - 12} className="diagram-small-outline" />
            <path d={`M ${centerX} ${centerY + 15} L ${centerX - 13} ${centerY + 12} L ${centerX - 13} ${centerY + 27} L ${centerX} ${centerY + 30} Z`} className="diagram-small-outline" />
            <path d={`M ${centerX} ${centerY + 15} L ${centerX + 13} ${centerY + 12} L ${centerX + 13} ${centerY + 27} L ${centerX} ${centerY + 30} Z`} className="diagram-small-outline" />
        </g>
    );
}

// Follow and fish: a relationship map, one person linked to the people around them.
function RelationshipMap(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const people = [
        { x: centerX + 4, y: centerY - 24 },
        { x: centerX - 10, y: centerY - 3 },
        { x: centerX + 18, y: centerY - 3 },
        { x: centerX - 25, y: centerY + 20 },
        { x: centerX - 1, y: centerY + 20 },
        { x: centerX + 30, y: centerY + 20 },
    ];
    const links = [
        [0, 1],
        [0, 2],
        [1, 3],
        [1, 4],
        [2, 5],
    ];
    const shapes = [];
    for (let linkIndex = 0; linkIndex < links.length; linkIndex++) {
        const fromPerson = people[links[linkIndex][0]];
        const toPerson = people[links[linkIndex][1]];
        shapes.push(<line key={`link-${linkIndex}`} x1={fromPerson.x} y1={fromPerson.y} x2={toPerson.x} y2={toPerson.y} className="diagram-small-outline" />);
    }
    for (let personIndex = 0; personIndex < people.length; personIndex++) {
        shapes.push(<circle key={`person-${personIndex}`} cx={people[personIndex].x} cy={people[personIndex].y} r={7} className="diagram-node" />);
    }
    return <g>{shapes}</g>;
}

function heartPath(centerX: number, centerY: number, size: number): string {
    const unit = size / 20;
    return (
        `M ${centerX} ${centerY + 9 * unit} ` +
        `C ${centerX - 13 * unit} ${centerY + 1 * unit} ${centerX - 11 * unit} ${centerY - 10 * unit} ${centerX - 5 * unit} ${centerY - 10 * unit} ` +
        `C ${centerX - 2 * unit} ${centerY - 10 * unit} ${centerX} ${centerY - 7 * unit} ${centerX} ${centerY - 5 * unit} ` +
        `C ${centerX} ${centerY - 7 * unit} ${centerX + 2 * unit} ${centerY - 10 * unit} ${centerX + 5 * unit} ${centerY - 10 * unit} ` +
        `C ${centerX + 11 * unit} ${centerY - 10 * unit} ${centerX + 13 * unit} ${centerY + 1 * unit} ${centerX} ${centerY + 9 * unit} Z`
    );
}

// Love: a heart, with time and money given generously.
function HeartTimeMoney(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const clockX = centerX + 8;
    const clockY = centerY + 12;
    return (
        <g>
            <path d={heartPath(centerX - 16, centerY - 6, 36)} className="diagram-heart" />
            <circle cx={clockX} cy={clockY} r={10} className="diagram-small-outline" />
            <polyline points={`${clockX},${clockY - 6} ${clockX},${clockY} ${clockX + 5},${clockY + 3}`} className="diagram-small-outline" />
            <text x={centerX + 30} y={centerY + 20} textAnchor="middle" className="diagram-money">$</text>
        </g>
    );
}

// The Lord's Supper: the bread and the cup.
function BreadAndCup(props: IconPlacementProps) {
    const centerX = props.centerX;
    const centerY = props.centerY;
    const breadX = centerX - 17;
    const cupX = centerX + 17;
    return (
        <g>
            <ellipse cx={breadX} cy={centerY} rx={11} ry={18} className="diagram-bread" />
            <line x1={breadX - 4} y1={centerY - 8} x2={breadX + 4} y2={centerY - 4} className="diagram-small-outline" />
            <line x1={breadX - 4} y1={centerY} x2={breadX + 4} y2={centerY + 4} className="diagram-small-outline" />
            <line x1={breadX - 4} y1={centerY + 8} x2={breadX + 4} y2={centerY + 12} className="diagram-small-outline" />
            <path d={`M ${cupX - 11} ${centerY - 18} L ${cupX + 11} ${centerY - 18} L ${cupX + 9} ${centerY - 4} Q ${cupX} ${centerY + 4} ${cupX - 9} ${centerY - 4} Z`} className="diagram-cup" />
            <line x1={cupX} y1={centerY + 1} x2={cupX} y2={centerY + 15} className="diagram-small-outline" />
            <line x1={cupX - 9} y1={centerY + 17} x2={cupX + 9} y2={centerY + 17} className="diagram-small-outline" />
        </g>
    );
}

// One row for each command, as on the card: the drawing, then the number.
function CommandsOfChristArt() {
    const shapes = [];
    shapes.push(
        <defs key="defs">
            <marker id="commands-arrowhead" viewBox="0 0 10 10" refX={8} refY={5} markerWidth={5} markerHeight={5} orient="auto">
                <path d="M0 0 L10 5 L0 10 Z" className="diagram-ink-fill" />
            </marker>
        </defs>,
    );
    const commandCount = 7;
    for (let rowIndex = 0; rowIndex < commandCount; rowIndex++) {
        const badgeY = commandsPassageLineY(rowIndex);
        shapes.push(<circle key={`badge-${rowIndex}`} cx={COMMANDS_BADGE_CENTER_X} cy={badgeY} r={11} className="diagram-step-badge" />);
        shapes.push(
            <text key={`number-${rowIndex}`} x={COMMANDS_BADGE_CENTER_X} y={badgeY + 4.5} textAnchor="middle" className="diagram-step-number">
                {rowIndex + 1}
            </text>,
        );
    }
    const iconX = COMMANDS_ICON_CENTER_X;
    function iconY(rowIndex: number): number {
        return commandsRowTop(rowIndex) + COMMANDS_ROW_HEIGHT / 2;
    }
    shapes.push(<TurnAroundArrow key="surrender" centerX={iconX + 6} centerY={iconY(0)} scale={0.62} markerId="commands-arrowhead" />);
    shapes.push(<PrayingPeople key="pray" centerX={iconX} centerY={iconY(1)} />);
    shapes.push(<RelationshipMap key="follow" centerX={iconX} centerY={iconY(2)} />);
    shapes.push(<Waters key="baptize" centerX={iconX} centerY={iconY(3)} />);
    shapes.push(<HeartTimeMoney key="love" centerX={iconX} centerY={iconY(4)} />);
    shapes.push(<BreadAndCup key="supper" centerX={iconX} centerY={iconY(5)} />);
    shapes.push(<CircleOfDots key="church" centerX={iconX} centerY={iconY(6)} />);
    return <g>{shapes}</g>;
}

// The Handy Guides' hands: a hand held up with its back to you, its fingers numbered, and the guide's
// name across the palm. Church start is the left hand, numbered from the little finger to the thumb;
// Mature church is the right hand, numbered from the thumb to the little finger.
interface FingerShape {
    baseX: number;
    baseY: number;
    tipX: number;
    tipY: number;
    width: number;
}

// The right hand, from the thumb to the little finger. The left hand is its mirror image.
const RIGHT_HAND_FINGERS: FingerShape[] = [
    { baseX: 196, baseY: 318, tipX: 126, tipY: 262, width: 40 },
    { baseX: 204, baseY: 226, tipX: 184, tipY: 136, width: 38 },
    { baseX: 242, baseY: 220, tipX: 242, tipY: 112, width: 38 },
    { baseX: 280, baseY: 226, tipX: 300, tipY: 138, width: 38 },
    { baseX: 302, baseY: 262, tipX: 346, tipY: 196, width: 32 },
];
const PALM_PATH = "M 192 400 L 188 338 C 172 302 172 248 196 214 L 292 214 C 314 248 316 302 302 338 L 298 400 Z";
const HAND_OUTLINE_WIDTH = 3.5;

interface HandArtProps {
    isLeftHand: boolean;
    palmWords: string[];
}

function HandArt(props: HandArtProps) {
    const outlines = [];
    const fills = [];
    for (let fingerIndex = 0; fingerIndex < RIGHT_HAND_FINGERS.length; fingerIndex++) {
        const finger = RIGHT_HAND_FINGERS[fingerIndex];
        outlines.push(
            <line key={`outline-${fingerIndex}`} x1={finger.baseX} y1={finger.baseY} x2={finger.tipX} y2={finger.tipY} strokeWidth={finger.width + 2 * HAND_OUTLINE_WIDTH} className="diagram-hand-outline" />,
        );
        fills.push(<line key={`fill-${fingerIndex}`} x1={finger.baseX} y1={finger.baseY} x2={finger.tipX} y2={finger.tipY} strokeWidth={finger.width} className="diagram-hand-fill" />);
    }
    const mirror = props.isLeftHand ? `translate(${HAND_VIEW_BOX_WIDTH} 0) scale(-1 1)` : undefined;

    const badges = [];
    for (let fingerIndex = 0; fingerIndex < RIGHT_HAND_FINGERS.length; fingerIndex++) {
        const finger = RIGHT_HAND_FINGERS[fingerIndex];
        const badgeX = props.isLeftHand ? HAND_VIEW_BOX_WIDTH - finger.tipX : finger.tipX;
        const badgeY = finger.tipY + 2;
        const fingerNumber = handFingerNumber(props.isLeftHand, fingerIndex);
        badges.push(<circle key={`badge-${fingerIndex}`} cx={badgeX} cy={badgeY} r={12} className="diagram-step-badge" />);
        badges.push(
            <text key={`number-${fingerIndex}`} x={badgeX} y={badgeY + 5} textAnchor="middle" className="diagram-step-number">
                {fingerNumber}
            </text>,
        );
    }

    const palmLines = [];
    for (let wordIndex = 0; wordIndex < props.palmWords.length; wordIndex++) {
        palmLines.push(
            <text key={`palm-${wordIndex}`} x={HAND_VIEW_BOX_WIDTH / 2 + (props.isLeftHand ? -4 : 4)} y={296 + 26 * wordIndex} textAnchor="middle" className="diagram-palm-text">
                {props.palmWords[wordIndex]}
            </text>,
        );
    }

    return (
        <g>
            <g transform={mirror}>
                {outlines}
                <path d={PALM_PATH} className="diagram-hand-palm-outline" strokeWidth={2 * HAND_OUTLINE_WIDTH} />
                {fills}
                <path d={PALM_PATH} className="diagram-hand-fill-shape" />
            </g>
            {badges}
            {palmLines}
        </g>
    );
}

const TRAFFIC_LAMP_RADIUS = 34;
const TRAFFIC_LAMP_CLASSES = ["diagram-lamp red", "diagram-lamp yellow", "diagram-lamp green"];

// The Four Responses: a traffic light with its red, yellow and green lights, and lower on its pole a sign
// with a cross for someone who already believes. A short line leads from each to its label.
function TrafficLightArt() {
    const centerX = TRAFFIC_LIGHT_CENTER_X;
    const shapes = [];
    shapes.push(<rect key="pole" x={centerX - 8} y={284} width={16} height={126} rx={3} className="diagram-traffic-pole" />);
    shapes.push(<rect key="base" x={centerX - 30} y={404} width={60} height={12} rx={4} className="diagram-traffic-pole" />);
    shapes.push(<rect key="housing" x={centerX - 52} y={12} width={104} height={276} rx={26} className="diagram-traffic-housing" />);
    const leaderStartX = centerX + TRAFFIC_LAMP_RADIUS + 8;
    for (let lampIndex = 0; lampIndex < TRAFFIC_LAMP_CENTER_YS.length; lampIndex++) {
        const lampY = TRAFFIC_LAMP_CENTER_YS[lampIndex];
        shapes.push(<circle key={`lamp-${lampIndex}`} cx={centerX} cy={lampY} r={TRAFFIC_LAMP_RADIUS} className={TRAFFIC_LAMP_CLASSES[lampIndex]} />);
        shapes.push(<line key={`leader-${lampIndex}`} x1={leaderStartX} y1={lampY} x2={TRAFFIC_LABEL_LEFT_X - 10} y2={lampY} className="diagram-leader" />);
    }
    const signY = TRAFFIC_SIGN_CENTER_Y;
    shapes.push(<circle key="sign" cx={centerX} cy={signY} r={TRAFFIC_LAMP_RADIUS} className="diagram-believer-sign" />);
    shapes.push(<line key="cross-upright" x1={centerX} y1={signY - 21} x2={centerX} y2={signY + 21} className="diagram-believer-cross" />);
    shapes.push(<line key="cross-beam" x1={centerX - 14} y1={signY - 8} x2={centerX + 14} y2={signY - 8} className="diagram-believer-cross" />);
    shapes.push(<line key="leader-sign" x1={leaderStartX} y1={signY} x2={TRAFFIC_LABEL_LEFT_X - 10} y2={signY} className="diagram-leader" />);
    return <g>{shapes}</g>;
}

interface DiagramArtProps {
    drawingName: string;
    usedRegionKeys: Set<string>;
}

// Drawn again only when the drawing or the places a card asks for change, not on every key press.
export const DiagramArt = memo(function DiagramArt(props: DiagramArtProps) {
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
    if (props.drawingName === "commands-of-christ") {
        return <CommandsOfChristArt />;
    }
    if (props.drawingName === "left-hand") {
        return <HandArt isLeftHand={true} palmWords={["CHURCH", "START"]} />;
    }
    if (props.drawingName === "right-hand") {
        return <HandArt isLeftHand={false} palmWords={["MATURE", "CHURCH"]} />;
    }
    if (props.drawingName === "traffic-light") {
        return <TrafficLightArt />;
    }
    return null;
});
