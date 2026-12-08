// Where each label of a drawing goes. Positions are in the drawing's own units (its SVG viewBox),
// so the labels stay in place at any screen width. The pictures themselves are in DiagramArt.tsx.

// width is the text box while answering. labelWidth is the widest a shown label may grow, so a long
// label can use free space beside it without running into its neighbour or off the drawing.
// captionOffsetY places a label's Bible reference: below the label when positive, above when negative.
// Put it on the side the label does not grow toward, so a growing label never covers it.
// growthLimitY is for a label with something drawn close below it (above it, in a band that grows up):
// the box stops growing there and scrolls instead. Without it, the box grows freely and its band makes room.
// detailHeading names the place above its details on a grown card, such as "1 · Thumb", without giving
// its label away. Without it, the description is used.
export interface RegionAnchor {
    regionKey: string;
    description: string;
    centerX: number;
    centerY: number;
    width: number;
    labelWidth: number;
    captionOffsetY: number;
    growthLimitY?: number;
    detailHeading?: string;
}

// A drawing is cut into horizontal bands. A label that grows past the edge of its band pushes the
// bands below it down (or, in a band that grows up, opens space above it), so a growing label never
// covers another label, a Bible reference or the button under the drawing. Bands are listed from the
// top, and the bottom of one is the top of the next. Cut where nothing is drawn across the line.
export interface DrawingBand {
    top: number;
    bottom: number;
    growsUp: boolean;
}

export interface DiagramLayout {
    drawingName: string;
    title: string;
    viewBoxWidth: number;
    viewBoxHeight: number;
    bands: DrawingBand[];
    anchors: RegionAnchor[];
}

// The bands for a drawing whose labels at the top grow up and all others grow down.
function topAndRestBands(cutY: number, viewBoxHeight: number): DrawingBand[] {
    return [
        { top: 0, bottom: cutY, growsUp: true },
        { top: cutY, bottom: viewBoxHeight, growsUp: false },
    ];
}

// One band for the whole drawing: every label grows down.
function singleBand(viewBoxHeight: number): DrawingBand[] {
    return [{ top: 0, bottom: viewBoxHeight, growsUp: false }];
}

const FOUR_FIELDS_LAYOUT: DiagramLayout = {
    drawingName: "four-fields",
    title: "Four Fields",
    viewBoxWidth: 400,
    viewBoxHeight: 400,
    bands: singleBand(400),
    anchors: [
        { regionKey: "entry", description: "top left field, with furrows", centerX: 102, centerY: 38, width: 168, labelWidth: 184, captionOffsetY: 27, growthLimitY: 78 },
        { regionKey: "gospel", description: "top right field, with seeds", centerX: 298, centerY: 38, width: 168, labelWidth: 184, captionOffsetY: 27, growthLimitY: 78 },
        { regionKey: "discipleship", description: "bottom right field, with sprouts", centerX: 298, centerY: 362, width: 168, labelWidth: 184, captionOffsetY: -27 },
        { regionKey: "church", description: "bottom left field, with wheat", centerX: 102, centerY: 362, width: 168, labelWidth: 184, captionOffsetY: -27 },
        { regionKey: "center", description: "circle in the center, with two leaders holding staffs", centerX: 200, centerY: 162, width: 150, labelWidth: 166, captionOffsetY: -30, growthLimitY: 196 },
    ],
};

// A point of a drawing, in its own units.
export interface DrawingPoint {
    x: number;
    y: number;
}

// The 3 Circles, drawn the way they are taught: God's design (top left) and brokenness (top right), with
// the ways we try to escape stretching out of brokenness and snapping back; Jesus (bottom) with a crown,
// the cross and the arrows of how he came down and rose again; a man on his knees beside the arrow of
// repent and believe, and a man praising, made new, beside the arrow of recover and pursue.
export const THREE_CIRCLES_RADIUS = 64;
export const THREE_CIRCLES_DESIGN_CENTER: DrawingPoint = { x: 116, y: 182 };
export const THREE_CIRCLES_BROKEN_CENTER: DrawingPoint = { x: 324, y: 182 };
export const THREE_CIRCLES_JESUS_CENTER: DrawingPoint = { x: 220, y: 436 };
export const THREE_CIRCLES_KNEELING_CENTER: DrawingPoint = { x: 342, y: 375 };
export const THREE_CIRCLES_PRAISING_CENTER: DrawingPoint = { x: 76, y: 383 };
// The crown on Jesus' circle: half the width of its base, which rests on the circle, and its height.
export const THREE_CIRCLES_CROWN_HALF_WIDTH = 22;
export const THREE_CIRCLES_CROWN_HEIGHT = 26;
// The labels in the two top circles sit above the middle, with room to wrap onto a second line above the
// heart and the broken line.
const THREE_CIRCLES_TOP_LABEL_Y = THREE_CIRCLES_DESIGN_CENTER.y - 20;
const THREE_CIRCLES_TOP_LABEL_LIMIT_Y = THREE_CIRCLES_DESIGN_CENTER.y + 20;
const THREE_CIRCLES_BOTTOM_ROW_Y = 534;

// Where the base of the crown rests on Jesus' circle.
export function threeCirclesCrownBaseY(): number {
    const halfWidth = THREE_CIRCLES_CROWN_HALF_WIDTH;
    return THREE_CIRCLES_JESUS_CENTER.y - Math.sqrt(THREE_CIRCLES_RADIUS * THREE_CIRCLES_RADIUS - halfWidth * halfWidth);
}

const THREE_CIRCLES_CROWN_TOP_Y = threeCirclesCrownBaseY() - THREE_CIRCLES_CROWN_HEIGHT;

const THREE_CIRCLES_LAYOUT: DiagramLayout = {
    drawingName: "three-circles",
    title: "3 Circles",
    viewBoxWidth: 440,
    viewBoxHeight: 570,
    bands: topAndRestBands(86, 570),
    anchors: [
        { regionKey: "design", description: "top left circle, with a heart", centerX: THREE_CIRCLES_DESIGN_CENTER.x, centerY: THREE_CIRCLES_TOP_LABEL_Y, width: 124, labelWidth: 128, captionOffsetY: -30, growthLimitY: THREE_CIRCLES_TOP_LABEL_LIMIT_Y },
        { regionKey: "brokenness", description: "top right circle, with a broken line", centerX: THREE_CIRCLES_BROKEN_CENTER.x, centerY: THREE_CIRCLES_TOP_LABEL_Y, width: 124, labelWidth: 128, captionOffsetY: -30, growthLimitY: THREE_CIRCLES_TOP_LABEL_LIMIT_Y },
        { regionKey: "escape", description: "squiggly lines that stretch out of the top right circle and snap back into it", centerX: 370, centerY: 48, width: 128, labelWidth: 136, captionOffsetY: 26 },
        { regionKey: "sin", description: "arrow over the top, from the top left circle to the top right circle", centerX: 220, centerY: 60, width: 92, labelWidth: 128, captionOffsetY: 24 },
        { regionKey: "jesus", description: "bottom circle, with a crown and a cross", centerX: THREE_CIRCLES_JESUS_CENTER.x, centerY: THREE_CIRCLES_JESUS_CENTER.y - 24, width: 104, labelWidth: 116, captionOffsetY: -30, growthLimitY: THREE_CIRCLES_JESUS_CENTER.y + 2 },
        { regionKey: "down", description: "arrow down, on the left of the cross", centerX: 70, centerY: THREE_CIRCLES_BOTTOM_ROW_Y, width: 112, labelWidth: 116, captionOffsetY: -32 },
        { regionKey: "cross", description: "cross in the bottom circle", centerX: THREE_CIRCLES_JESUS_CENTER.x, centerY: THREE_CIRCLES_BOTTOM_ROW_Y, width: 124, labelWidth: 140, captionOffsetY: -32 },
        { regionKey: "up", description: "arrow up, on the right of the cross", centerX: 370, centerY: THREE_CIRCLES_BOTTOM_ROW_Y, width: 112, labelWidth: 116, captionOffsetY: -32 },
        { regionKey: "repent", description: "arrow from the top right circle down to the bottom circle", centerX: 388, centerY: 268, width: 100, labelWidth: 104, captionOffsetY: -30, growthLimitY: 334 },
        { regionKey: "kneel", description: "man on his knees beside the arrow down to the bottom circle", centerX: 384, centerY: 434, width: 100, labelWidth: 104, captionOffsetY: -30, growthLimitY: 480 },
        { regionKey: "crown", description: "crown on the bottom circle", centerX: THREE_CIRCLES_JESUS_CENTER.x, centerY: 306, width: 120, labelWidth: 140, captionOffsetY: -30, growthLimitY: THREE_CIRCLES_CROWN_TOP_Y - 4 },
        { regionKey: "recover", description: "arrow from the bottom circle up to the top left circle", centerX: 52, centerY: 268, width: 100, labelWidth: 104, captionOffsetY: -30, growthLimitY: 334 },
        { regionKey: "praise", description: "man with his arms raised beside the arrow up to the top left circle", centerX: 60, centerY: 436, width: 100, labelWidth: 104, captionOffsetY: -30, growthLimitY: 480 },
        { regionKey: "go", description: "dashed arrow from the top left circle back to the top right circle", centerX: 220, centerY: 260, width: 92, labelWidth: 120, captionOffsetY: -30, growthLimitY: 282 },
    ],
};

const ELDER_BURGER_LAYOUT: DiagramLayout = {
    drawingName: "elder-burger",
    title: "Elder Burger",
    viewBoxWidth: 400,
    viewBoxHeight: 430,
    bands: topAndRestBands(66, 430),
    anchors: [
        { regionKey: "head", description: "above the top bun", centerX: 200, centerY: 26, width: 200, labelWidth: 280, captionOffsetY: 30 },
        { regionKey: "household", description: "filling, left: circle of dots", centerX: 80, centerY: 228, width: 120, labelWidth: 120, captionOffsetY: -30, growthLimitY: 314 },
        { regionKey: "scripture", description: "filling, middle: open book", centerX: 200, centerY: 228, width: 120, labelWidth: 120, captionOffsetY: -30, growthLimitY: 314 },
        { regionKey: "obey", description: "filling, right: arrow", centerX: 320, centerY: 228, width: 120, labelWidth: 120, captionOffsetY: -30, growthLimitY: 314 },
        { regionKey: "elders", description: "below the bottom bun", centerX: 200, centerY: 392, width: 168, labelWidth: 235, captionOffsetY: -30 },
    ],
};

// Identity from 2 Corinthians 5:17-21, as drawn on a whiteboard: the IDENTITY box with an arrow
// down to a new creation on the left and to an ambassador's globe on the right, and the crowned,
// restored world under the box between them. Each label sits under its drawing.
export const IDENTITY_COLUMN_CENTERS = [100, 300, 500];
export const IDENTITY_ICON_CENTER_Y = 236;
const IDENTITY_LABEL_CENTER_Y = 338;
const IDENTITY_PLACES = [
    { regionKey: "creation", description: "left: the person made new" },
    { regionKey: "restored", description: "middle: the world under a crown, with Jesus coming down, the cross and rising up" },
    { regionKey: "ambassador", description: "right: the globe" },
];

function buildIdentityAnchors(): RegionAnchor[] {
    const anchors: RegionAnchor[] = [];
    for (let placeIndex = 0; placeIndex < IDENTITY_PLACES.length; placeIndex++) {
        anchors.push({
            regionKey: IDENTITY_PLACES[placeIndex].regionKey,
            description: IDENTITY_PLACES[placeIndex].description,
            centerX: IDENTITY_COLUMN_CENTERS[placeIndex],
            centerY: IDENTITY_LABEL_CENTER_Y,
            width: 188,
            labelWidth: 192,
            captionOffsetY: -34,
        });
    }
    return anchors;
}

const IDENTITY_LAYOUT: DiagramLayout = {
    drawingName: "identity",
    title: "Identity (2 Corinthians 5:17-21)",
    viewBoxWidth: 600,
    viewBoxHeight: 364,
    bands: singleBand(364),
    anchors: buildIdentityAnchors(),
};

// The 15-second testimony as drawn on a whiteboard: Intro on the left, the cross in the middle,
// the question on the right. The headings (intro, before, met, after, question) are for learning
// the frame; the word lines (before-1, before-2, encounter, after-1, after-2) are for your own words.
// The Before and After headings may grow over the empty word lines under them, but stop above the
// line under the cross.
const TESTIMONY_LAYOUT: DiagramLayout = {
    drawingName: "testimony",
    title: "15-second testimony",
    viewBoxWidth: 560,
    viewBoxHeight: 324,
    bands: singleBand(324),
    anchors: [
        { regionKey: "intro", description: "under Intro, at the left: how it starts", centerX: 70, centerY: 114, width: 128, labelWidth: 128, captionOffsetY: -30 },
        { regionKey: "before", description: "above the two lines left of the cross", centerX: 198, centerY: 100, width: 120, labelWidth: 124, captionOffsetY: -24, growthLimitY: 228 },
        { regionKey: "before-1", description: "first line left of the cross: your first word for life before Christ", centerX: 195, centerY: 144, width: 98, labelWidth: 108, captionOffsetY: -24, growthLimitY: 184 },
        { regionKey: "before-2", description: "second line left of the cross: your second word for life before Christ", centerX: 195, centerY: 200, width: 98, labelWidth: 108, captionOffsetY: -24, growthLimitY: 246 },
        { regionKey: "encounter", description: "the line under the cross: your word for meeting Jesus", centerX: 280, centerY: 256, width: 106, labelWidth: 118, captionOffsetY: -24, growthLimitY: 284 },
        { regionKey: "met", description: "below the line under the cross", centerX: 280, centerY: 302, width: 124, labelWidth: 150, captionOffsetY: -24 },
        { regionKey: "after", description: "above the two lines right of the cross", centerX: 362, centerY: 100, width: 120, labelWidth: 124, captionOffsetY: -24, growthLimitY: 228 },
        { regionKey: "after-1", description: "first line right of the cross: your first word for life after", centerX: 365, centerY: 144, width: 98, labelWidth: 108, captionOffsetY: -24, growthLimitY: 184 },
        { regionKey: "after-2", description: "second line right of the cross: your second word for life after", centerX: 365, centerY: 200, width: 98, labelWidth: 108, captionOffsetY: -24, growthLimitY: 246 },
        { regionKey: "question", description: "under the question mark, at the right: how it ends", centerX: 490, centerY: 114, width: 128, labelWidth: 128, captionOffsetY: -30 },
    ],
};

// The SWORD questions on a sword: an arrow up from the tip, one down from the handle,
// and one out from each side of the crossguard.
const SWORD_LAYOUT: DiagramLayout = {
    drawingName: "sword",
    title: "SWORD",
    viewBoxWidth: 560,
    viewBoxHeight: 476,
    bands: topAndRestBands(54, 476),
    anchors: [
        { regionKey: "god", description: "above the arrow up from the tip", centerX: 280, centerY: 28, width: 220, labelWidth: 260, captionOffsetY: 0 },
        { regionKey: "mankind", description: "below the arrow down from the handle", centerX: 280, centerY: 446, width: 220, labelWidth: 260, captionOffsetY: 0 },
        { regionKey: "avoid", description: "beside the arrow out to the left", centerX: 90, centerY: 290, width: 156, labelWidth: 164, captionOffsetY: 0 },
        { regionKey: "follow", description: "beside the arrow out to the right", centerX: 470, centerY: 290, width: 156, labelWidth: 164, captionOffsetY: 0 },
    ],
};

// The six Bridge to Discipleship drawings: three across and two rows, read like a page. Each step
// has its number and Bible reference on one line, its drawing below that, and its label under the drawing.
export const BRIDGE_COLUMN_CENTERS = [100, 300, 500];
export const BRIDGE_ROW_STEP_LINES = [34, 304];
export const BRIDGE_ROW_ICON_CENTERS = [104, 374];
const BRIDGE_ROW_LABEL_CENTERS = [204, 474];
const BRIDGE_STEPS = [
    { regionKey: "lord", description: "step 1: the cross with a crown" },
    { regionKey: "repent", description: "step 2: the arrow that turns around" },
    { regionKey: "baptism", description: "step 3: the water" },
    { regionKey: "spirit", description: "step 4: the flame" },
    { regionKey: "promise", description: "step 5: one circle branching into many" },
    { regionKey: "church", description: "step 6: the church circle" },
];

function buildBridgeAnchors(): RegionAnchor[] {
    const anchors: RegionAnchor[] = [];
    for (let stepIndex = 0; stepIndex < BRIDGE_STEPS.length; stepIndex++) {
        const rowIndex = Math.floor(stepIndex / BRIDGE_COLUMN_CENTERS.length);
        const columnIndex = stepIndex % BRIDGE_COLUMN_CENTERS.length;
        const labelCenterY = BRIDGE_ROW_LABEL_CENTERS[rowIndex];
        anchors.push({
            regionKey: BRIDGE_STEPS[stepIndex].regionKey,
            description: BRIDGE_STEPS[stepIndex].description,
            centerX: BRIDGE_COLUMN_CENTERS[columnIndex],
            centerY: labelCenterY,
            width: 176,
            labelWidth: 190,
            captionOffsetY: BRIDGE_ROW_STEP_LINES[rowIndex] - labelCenterY,
        });
    }
    return anchors;
}

// Each row of drawings is a band, so a long label in the first row pushes the second row down.
const BRIDGE_TO_DISCIPLESHIP_LAYOUT: DiagramLayout = {
    drawingName: "bridge-to-discipleship",
    title: "Bridge to Discipleship",
    viewBoxWidth: 600,
    viewBoxHeight: 504,
    bands: [
        { top: 0, bottom: 236, growsUp: false },
        { top: 236, bottom: 504, growsUp: false },
    ],
    anchors: buildBridgeAnchors(),
};

// The Commands of Christ as on the card: one row for each command, in order, with its drawing on
// the left, its number and passage, and its name below them. Each row is a band.
export const COMMANDS_ROW_HEIGHT = 86;
export const COMMANDS_TOP_MARGIN = 6;
export const COMMANDS_ICON_CENTER_X = 62;
export const COMMANDS_BADGE_CENTER_X = 148;
export const COMMANDS_TEXT_CENTER_X = 306;
const COMMANDS_PASSAGE_OFFSET_Y = 20;
const COMMANDS_NAME_OFFSET_Y = 60;
const COMMANDS = [
    { regionKey: "surrender", description: "command 1: the arrow that turns back" },
    { regionKey: "pray", description: "command 2: a person with raised hands, a person kneeling, and an open book" },
    { regionKey: "follow", description: "command 3: a relationship map" },
    { regionKey: "baptize", description: "command 4: water" },
    { regionKey: "love", description: "command 5: a heart, a clock and a dollar sign" },
    { regionKey: "supper", description: "command 6: bread and a cup" },
    { regionKey: "church", description: "command 7: a circle of people" },
];

export function commandsRowTop(rowIndex: number): number {
    return COMMANDS_TOP_MARGIN + COMMANDS_ROW_HEIGHT * rowIndex;
}

export function commandsPassageLineY(rowIndex: number): number {
    return commandsRowTop(rowIndex) + COMMANDS_PASSAGE_OFFSET_Y;
}

function buildCommandsAnchors(): RegionAnchor[] {
    const anchors: RegionAnchor[] = [];
    for (let commandIndex = 0; commandIndex < COMMANDS.length; commandIndex++) {
        anchors.push({
            regionKey: COMMANDS[commandIndex].regionKey,
            description: COMMANDS[commandIndex].description,
            centerX: COMMANDS_TEXT_CENTER_X,
            centerY: commandsRowTop(commandIndex) + COMMANDS_NAME_OFFSET_Y,
            width: 260,
            labelWidth: 300,
            captionOffsetY: COMMANDS_PASSAGE_OFFSET_Y - COMMANDS_NAME_OFFSET_Y,
        });
    }
    return anchors;
}

function buildCommandsBands(): DrawingBand[] {
    const bands: DrawingBand[] = [];
    for (let commandIndex = 0; commandIndex < COMMANDS.length; commandIndex++) {
        bands.push({
            top: commandIndex === 0 ? 0 : commandsRowTop(commandIndex),
            bottom: commandsRowTop(commandIndex + 1),
            growsUp: false,
        });
    }
    return bands;
}

const COMMANDS_OF_CHRIST_LAYOUT: DiagramLayout = {
    drawingName: "commands-of-christ",
    title: "Commands of Christ",
    viewBoxWidth: 480,
    viewBoxHeight: commandsRowTop(COMMANDS.length),
    bands: buildCommandsBands(),
    anchors: buildCommandsAnchors(),
};

// A hand held up with its back to you, as in the Handy Guides: the right hand has its thumb on the
// left, and the left hand is its mirror image. Each finger has a number on it and a label beside its tip.
// Positions are for the right hand; the left hand's are mirrored across the middle.
export const HAND_VIEW_BOX_WIDTH = 480;
export const HAND_VIEW_BOX_HEIGHT = 400;
const HAND_TOP_BAND_BOTTOM = 66;
const HAND_FINGER_PLACES = [
    { regionKey: "thumb", finger: "thumb", centerX: 76, centerY: 330, growthLimitY: undefined },
    { regionKey: "index", finger: "index finger", centerX: 86, centerY: 104, growthLimitY: 236 },
    { regionKey: "middle", finger: "middle finger", centerX: 242, centerY: 34, growthLimitY: undefined },
    { regionKey: "ring", finger: "ring finger", centerX: 394, centerY: 104, growthLimitY: 174 },
    { regionKey: "pinky", finger: "little finger", centerX: 410, centerY: 270, growthLimitY: undefined },
];

// The number on a finger, as in the Handy Guides: the right hand counts from the thumb, the left hand
// from the little finger. placeIndex counts from the thumb.
export function handFingerNumber(isLeftHand: boolean, placeIndex: number): number {
    return isLeftHand ? HAND_FINGER_PLACES.length - placeIndex : placeIndex + 1;
}

function capitalize(text: string): string {
    return text.length === 0 ? text : text[0].toUpperCase() + text.slice(1);
}

function buildHandAnchors(isLeftHand: boolean): RegionAnchor[] {
    const anchors: RegionAnchor[] = [];
    for (let placeIndex = 0; placeIndex < HAND_FINGER_PLACES.length; placeIndex++) {
        const place = HAND_FINGER_PLACES[placeIndex];
        const anchor: RegionAnchor = {
            regionKey: place.regionKey,
            description: `beside the tip of the ${place.finger}`,
            detailHeading: `${handFingerNumber(isLeftHand, placeIndex)} · ${capitalize(place.finger)}`,
            centerX: isLeftHand ? HAND_VIEW_BOX_WIDTH - place.centerX : place.centerX,
            centerY: place.centerY,
            width: 140,
            labelWidth: 150,
            captionOffsetY: place.regionKey === "middle" ? 26 : -28,
        };
        if (place.growthLimitY !== undefined) {
            anchor.growthLimitY = place.growthLimitY;
        }
        anchors.push(anchor);
    }
    return anchors;
}

const LEFT_HAND_LAYOUT: DiagramLayout = {
    drawingName: "left-hand",
    title: "Left hand: Church start",
    viewBoxWidth: HAND_VIEW_BOX_WIDTH,
    viewBoxHeight: HAND_VIEW_BOX_HEIGHT,
    bands: topAndRestBands(HAND_TOP_BAND_BOTTOM, HAND_VIEW_BOX_HEIGHT),
    anchors: buildHandAnchors(true),
};

const RIGHT_HAND_LAYOUT: DiagramLayout = {
    drawingName: "right-hand",
    title: "Right hand: Mature church",
    viewBoxWidth: HAND_VIEW_BOX_WIDTH,
    viewBoxHeight: HAND_VIEW_BOX_HEIGHT,
    bands: topAndRestBands(HAND_TOP_BAND_BOTTOM, HAND_VIEW_BOX_HEIGHT),
    anchors: buildHandAnchors(false),
};

// The Four Responses as a traffic light: the red, yellow and green lights, and lower on its pole a sign
// with a cross for someone who already believes. Each label sits to the right of its light or sign, and
// stops growing above the next one.
export const TRAFFIC_LIGHT_CENTER_X = 88;
export const TRAFFIC_LAMP_CENTER_YS = [60, 150, 240];
export const TRAFFIC_SIGN_CENTER_Y = 350;
export const TRAFFIC_LABEL_LEFT_X = 184;
const TRAFFIC_LABEL_CENTER_X = 312;
const TRAFFIC_PLACES = [
    { regionKey: "red", description: "the red light, at the top", detailHeading: "Red light", centerY: TRAFFIC_LAMP_CENTER_YS[0], growthLimitY: 118 },
    { regionKey: "yellow", description: "the yellow light, in the middle", detailHeading: "Yellow light", centerY: TRAFFIC_LAMP_CENTER_YS[1], growthLimitY: 208 },
    { regionKey: "green", description: "the green light, at the bottom", detailHeading: "Green light", centerY: TRAFFIC_LAMP_CENTER_YS[2], growthLimitY: 312 },
    { regionKey: "believer", description: "the sign with a cross, on the pole", detailHeading: "The cross", centerY: TRAFFIC_SIGN_CENTER_Y, growthLimitY: undefined },
];

function buildTrafficLightAnchors(): RegionAnchor[] {
    const anchors: RegionAnchor[] = [];
    for (let placeIndex = 0; placeIndex < TRAFFIC_PLACES.length; placeIndex++) {
        const place = TRAFFIC_PLACES[placeIndex];
        const anchor: RegionAnchor = {
            regionKey: place.regionKey,
            description: place.description,
            detailHeading: place.detailHeading,
            centerX: TRAFFIC_LABEL_CENTER_X,
            centerY: place.centerY,
            width: 2 * (TRAFFIC_LABEL_CENTER_X - TRAFFIC_LABEL_LEFT_X),
            labelWidth: 2 * (TRAFFIC_LABEL_CENTER_X - TRAFFIC_LABEL_LEFT_X),
            captionOffsetY: -30,
        };
        if (place.growthLimitY !== undefined) {
            anchor.growthLimitY = place.growthLimitY;
        }
        anchors.push(anchor);
    }
    return anchors;
}

const TRAFFIC_LIGHT_LAYOUT: DiagramLayout = {
    drawingName: "traffic-light",
    title: "Four Responses",
    viewBoxWidth: 480,
    viewBoxHeight: 420,
    bands: singleBand(420),
    anchors: buildTrafficLightAnchors(),
};

const DIAGRAM_LAYOUTS: DiagramLayout[] = [
    FOUR_FIELDS_LAYOUT,
    THREE_CIRCLES_LAYOUT,
    ELDER_BURGER_LAYOUT,
    IDENTITY_LAYOUT,
    TESTIMONY_LAYOUT,
    SWORD_LAYOUT,
    BRIDGE_TO_DISCIPLESHIP_LAYOUT,
    COMMANDS_OF_CHRIST_LAYOUT,
    LEFT_HAND_LAYOUT,
    RIGHT_HAND_LAYOUT,
    TRAFFIC_LIGHT_LAYOUT,
];

export function listDiagramLayouts(): DiagramLayout[] {
    return DIAGRAM_LAYOUTS;
}

export function listDrawingNames(): string[] {
    const drawingNames: string[] = [];
    for (let layoutIndex = 0; layoutIndex < DIAGRAM_LAYOUTS.length; layoutIndex++) {
        drawingNames.push(DIAGRAM_LAYOUTS[layoutIndex].drawingName);
    }
    return drawingNames;
}

export function findDiagramLayout(drawingName: string): DiagramLayout | null {
    const wantedName = drawingName.trim().toLowerCase();
    for (let layoutIndex = 0; layoutIndex < DIAGRAM_LAYOUTS.length; layoutIndex++) {
        if (DIAGRAM_LAYOUTS[layoutIndex].drawingName === wantedName) {
            return DIAGRAM_LAYOUTS[layoutIndex];
        }
    }
    return null;
}

export function findRegionAnchor(layout: DiagramLayout, regionKey: string): RegionAnchor | null {
    for (let anchorIndex = 0; anchorIndex < layout.anchors.length; anchorIndex++) {
        if (layout.anchors[anchorIndex].regionKey === regionKey) {
            return layout.anchors[anchorIndex];
        }
    }
    return null;
}

export function listRegionKeys(layout: DiagramLayout): string[] {
    const regionKeys: string[] = [];
    for (let anchorIndex = 0; anchorIndex < layout.anchors.length; anchorIndex++) {
        regionKeys.push(layout.anchors[anchorIndex].regionKey);
    }
    return regionKeys;
}

// The band a point of the drawing falls in. A point on a cut belongs to the band below it.
export function findBandIndex(layout: DiagramLayout, pointY: number): number {
    for (let bandIndex = 0; bandIndex < layout.bands.length; bandIndex++) {
        if (pointY < layout.bands[bandIndex].bottom) {
            return bandIndex;
        }
    }
    return layout.bands.length - 1;
}

// The name of a place above its details on a grown card.
export function detailHeadingOf(drawingName: string, regionKey: string): string {
    const layout = findDiagramLayout(drawingName);
    const anchor = layout === null ? null : findRegionAnchor(layout, regionKey);
    if (anchor === null) {
        return regionKey;
    }
    return anchor.detailHeading === undefined ? capitalize(anchor.description) : anchor.detailHeading;
}
