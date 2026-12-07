import { DiagramArt } from "../components/DiagramArt";

// Small still pictures of the four exercises for the home page, drawn with the trainer's own
// colours and, for the drawing, its real Four Fields art.

const NO_REGIONS = new Set<string>();

export function OrderPreview() {
    return (
        <div className="preview preview-order" aria-hidden="true">
            <ol className="preview-slots">
                <li className="preview-slot"><span className="preview-number">1</span>Model</li>
                <li className="preview-slot"><span className="preview-number">2</span>Assist</li>
                <li className="preview-slot empty"><span className="preview-number">3</span></li>
                <li className="preview-slot empty"><span className="preview-number">4</span></li>
            </ol>
            <div className="preview-chips">
                <span className="preview-chip">Launch</span>
                <span className="preview-chip">Watch</span>
            </div>
        </div>
    );
}

export function GroupsPreview() {
    return (
        <div className="preview preview-groups" aria-hidden="true">
            <div className="preview-group">
                <span className="preview-group-title">Look back</span>
                <div className="preview-group-items">
                    <span className="preview-chip">Care</span>
                    <span className="preview-chip">Worship</span>
                </div>
            </div>
            <div className="preview-group">
                <span className="preview-group-title">Look up</span>
                <div className="preview-group-items">
                    <span className="preview-chip">New lesson</span>
                    <span className="preview-slot-empty" />
                </div>
            </div>
            <div className="preview-group">
                <span className="preview-group-title">Look forward</span>
                <div className="preview-group-items">
                    <span className="preview-slot-empty" />
                    <span className="preview-chip dragging">Set goals</span>
                </div>
            </div>
        </div>
    );
}

export function DrawingPreview() {
    return (
        <div className="preview preview-drawing" aria-hidden="true">
            <div className="preview-drawing-frame">
                <svg className="diagram-art" viewBox="0 0 400 400">
                    <DiagramArt drawingName="four-fields" usedRegionKeys={NO_REGIONS} />
                </svg>
                <span className="preview-label at-top-left">Entry</span>
                <span className="preview-label at-top-right">Gospel</span>
                <span className="preview-label at-bottom-right typing">Discip</span>
                <span className="preview-label at-bottom-left empty" />
                <span className="preview-label at-center empty" />
            </div>
        </div>
    );
}

export function ClozePreview() {
    return (
        <div className="preview preview-cloze" aria-hidden="true">
            <p className="preview-verse">
                And this <span className="preview-blank filled">gospel</span> of the kingdom will be preached in all
                the <span className="preview-blank" /> as a testimony to all <span className="preview-blank" />, and then the end will come.
            </p>
            <span className="preview-reference">Matthew 24:14</span>
        </div>
    );
}
