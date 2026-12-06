import type { Grade } from "../scheduling/gradeTypes";

// Up to this share of the parts may be wrong and still count as a small slip (Hard).
export const SMALL_SLIP_SHARE = 0.1;

// The grade for the exercises that are checked part by part: slots in an order, labels on a
// diagram, blanks in a cloze. All right is Good. One slip among three or more parts, or slips in
// at most a tenth of the parts, is Hard. Anything more is Again.
export function gradeByMistakes(mistakeCount: number, totalCount: number): Grade {
    if (mistakeCount <= 0) {
        return "good";
    }
    const isSingleSlip = mistakeCount === 1 && totalCount >= 3;
    const isSmallShare = mistakeCount <= Math.floor(totalCount * SMALL_SLIP_SHARE);
    if (isSingleSlip || isSmallShare) {
        return "hard";
    }
    return "again";
}
