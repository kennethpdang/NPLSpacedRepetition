import { GRADE_LABELS, type Grade } from "../scheduling/gradeTypes";

export interface VerdictDetails {
    nextReviewText: string;
    suggestSplit: boolean;
    failCount: number;
    // For a card that grows: what it grows into, and when. Empty otherwise.
    growthNote: string;
}

interface GradeVerdictProps {
    grade: Grade;
    details: VerdictDetails;
    levelNote?: string;
}

export function GradeVerdict(props: GradeVerdictProps) {
    return (
        <div className="verdict">
            <div className={`grade-badge grade-${props.grade}`}>
                {GRADE_LABELS[props.grade]}
                <span className="grade-next"> · {props.details.nextReviewText}</span>
            </div>
            {props.levelNote !== undefined && props.levelNote.length > 0 ? <p className="level-note">{props.levelNote}</p> : null}
            {props.details.growthNote.length > 0 ? <p className="level-note growth-note">{props.details.growthNote}</p> : null}
            {props.details.suggestSplit ? (
                <p className="split-warning">
                    You have missed this card {props.details.failCount} times. Consider splitting it into smaller cards in the Library.
                </p>
            ) : null}
        </div>
    );
}
