// Where each label of a drawing goes. Positions are in the drawing's own units (its SVG viewBox),
// so the labels stay in place at any screen width. The pictures themselves are in DiagramArt.tsx.

// width is the text box while answering. labelWidth is the widest a shown label may grow, so a long
// label can use free space beside it without running into its neighbour or off the drawing.
// captionOffsetY places a label's Bible reference: below the label when positive, above when negative.
export interface RegionAnchor {
    regionKey: string;
    description: string;
    centerX: number;
    centerY: number;
    width: number;
    labelWidth: number;
    captionOffsetY: number;
}

export interface DiagramLayout {
    drawingName: string;
    title: string;
    viewBoxWidth: number;
    viewBoxHeight: number;
    anchors: RegionAnchor[];
}

const FOUR_FIELDS_LAYOUT: DiagramLayout = {
    drawingName: "four-fields",
    title: "Four Fields",
    viewBoxWidth: 400,
    viewBoxHeight: 400,
    anchors: [
        { regionKey: "entry", description: "top left field, with furrows", centerX: 102, centerY: 38, width: 168, labelWidth: 190, captionOffsetY: 27 },
        { regionKey: "gospel", description: "top right field, with seeds", centerX: 298, centerY: 38, width: 168, labelWidth: 190, captionOffsetY: 27 },
        { regionKey: "discipleship", description: "bottom right field, with sprouts", centerX: 298, centerY: 362, width: 168, labelWidth: 190, captionOffsetY: -27 },
        { regionKey: "church", description: "bottom left field, with wheat", centerX: 102, centerY: 362, width: 168, labelWidth: 190, captionOffsetY: -27 },
        { regionKey: "center", description: "circle in the center", centerX: 200, centerY: 200, width: 104, labelWidth: 146, captionOffsetY: 27 },
    ],
};

const THREE_CIRCLES_LAYOUT: DiagramLayout = {
    drawingName: "three-circles",
    title: "3 Circles",
    viewBoxWidth: 400,
    viewBoxHeight: 440,
    anchors: [
        { regionKey: "design", description: "top left circle", centerX: 90, centerY: 120, width: 108, labelWidth: 150, captionOffsetY: 27 },
        { regionKey: "brokenness", description: "top right circle", centerX: 310, centerY: 120, width: 108, labelWidth: 150, captionOffsetY: 27 },
        { regionKey: "jesus", description: "bottom circle", centerX: 200, centerY: 360, width: 108, labelWidth: 150, captionOffsetY: 27 },
        { regionKey: "sin", description: "arrow from the top left circle to the top right circle", centerX: 200, centerY: 40, width: 92, labelWidth: 128, captionOffsetY: -27 },
        { regionKey: "repent", description: "arrow from the top right circle down to the bottom circle", centerX: 343, centerY: 262, width: 104, labelWidth: 112, captionOffsetY: 27 },
        { regionKey: "recover", description: "arrow from the bottom circle up to the top left circle", centerX: 57, centerY: 262, width: 104, labelWidth: 112, captionOffsetY: 27 },
        { regionKey: "go", description: "dashed arrow from the top left circle back to the top right circle", centerX: 200, centerY: 207, width: 84, labelWidth: 118, captionOffsetY: 27 },
        { regionKey: "down", description: "down arrow beside the cross: Jesus came down", centerX: 66, centerY: 396, width: 104, labelWidth: 124, captionOffsetY: 30 },
        { regionKey: "up", description: "up arrow beside the cross: Jesus rose again", centerX: 334, centerY: 396, width: 104, labelWidth: 124, captionOffsetY: 30 },
    ],
};

const ELDER_BURGER_LAYOUT: DiagramLayout = {
    drawingName: "elder-burger",
    title: "Elder Burger",
    viewBoxWidth: 400,
    viewBoxHeight: 430,
    anchors: [
        { regionKey: "head", description: "above the top bun", centerX: 200, centerY: 30, width: 200, labelWidth: 280, captionOffsetY: 27 },
        { regionKey: "household", description: "filling, left: circle of dots", centerX: 80, centerY: 226, width: 116, labelWidth: 116, captionOffsetY: 52 },
        { regionKey: "scripture", description: "filling, middle: open book", centerX: 200, centerY: 226, width: 116, labelWidth: 116, captionOffsetY: 52 },
        { regionKey: "obey", description: "filling, right: arrow", centerX: 320, centerY: 226, width: 116, labelWidth: 116, captionOffsetY: 52 },
        { regionKey: "elders", description: "below the bottom bun", centerX: 200, centerY: 388, width: 168, labelWidth: 235, captionOffsetY: 27 },
    ],
};

const IDENTITY_LAYOUT: DiagramLayout = {
    drawingName: "identity",
    title: "Identity in Christ",
    viewBoxWidth: 400,
    viewBoxHeight: 450,
    anchors: [
        { regionKey: "creation", description: "top", centerX: 200, centerY: 62, width: 150, labelWidth: 210, captionOffsetY: -34 },
        { regionKey: "reconciled", description: "upper right", centerX: 322, centerY: 148, width: 140, labelWidth: 150, captionOffsetY: -34 },
        { regionKey: "ministry", description: "lower right", centerX: 322, centerY: 302, width: 140, labelWidth: 150, captionOffsetY: -34 },
        { regionKey: "message", description: "bottom", centerX: 200, centerY: 390, width: 150, labelWidth: 210, captionOffsetY: -34 },
        { regionKey: "ambassadors", description: "lower left", centerX: 78, centerY: 302, width: 140, labelWidth: 150, captionOffsetY: -34 },
        { regionKey: "righteousness", description: "upper left", centerX: 78, centerY: 148, width: 140, labelWidth: 150, captionOffsetY: -34 },
    ],
};

// The 15-second testimony as drawn on a whiteboard: Intro on the left, the cross in the middle,
// the question on the right. The headings (intro, before, met, after, question) are for learning
// the frame; the word lines (before-1, before-2, encounter, after-1, after-2) are for your own words.
const TESTIMONY_LAYOUT: DiagramLayout = {
    drawingName: "testimony",
    title: "15-second testimony",
    viewBoxWidth: 560,
    viewBoxHeight: 324,
    anchors: [
        { regionKey: "intro", description: "under Intro, at the left: how it starts", centerX: 70, centerY: 114, width: 128, labelWidth: 128, captionOffsetY: 30 },
        { regionKey: "before", description: "above the two lines left of the cross", centerX: 195, centerY: 100, width: 106, labelWidth: 118, captionOffsetY: -24 },
        { regionKey: "before-1", description: "first line left of the cross: your first word for life before Christ", centerX: 195, centerY: 144, width: 98, labelWidth: 108, captionOffsetY: 0 },
        { regionKey: "before-2", description: "second line left of the cross: your second word for life before Christ", centerX: 195, centerY: 200, width: 98, labelWidth: 108, captionOffsetY: 0 },
        { regionKey: "encounter", description: "the line under the cross: your word for meeting Jesus", centerX: 280, centerY: 256, width: 106, labelWidth: 118, captionOffsetY: 0 },
        { regionKey: "met", description: "below the line under the cross", centerX: 280, centerY: 302, width: 124, labelWidth: 150, captionOffsetY: 0 },
        { regionKey: "after", description: "above the two lines right of the cross", centerX: 365, centerY: 100, width: 106, labelWidth: 118, captionOffsetY: -24 },
        { regionKey: "after-1", description: "first line right of the cross: your first word for life after", centerX: 365, centerY: 144, width: 98, labelWidth: 108, captionOffsetY: 0 },
        { regionKey: "after-2", description: "second line right of the cross: your second word for life after", centerX: 365, centerY: 200, width: 98, labelWidth: 108, captionOffsetY: 0 },
        { regionKey: "question", description: "under the question mark, at the right: how it ends", centerX: 490, centerY: 114, width: 128, labelWidth: 128, captionOffsetY: 30 },
    ],
};

const DIAGRAM_LAYOUTS: DiagramLayout[] = [FOUR_FIELDS_LAYOUT, THREE_CIRCLES_LAYOUT, ELDER_BURGER_LAYOUT, IDENTITY_LAYOUT, TESTIMONY_LAYOUT];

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
