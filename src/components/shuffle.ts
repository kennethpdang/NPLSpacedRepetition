// A shuffled copy of a list (Fisher-Yates).
export function shuffleCopy<Value>(values: Value[]): Value[] {
    const shuffled = values.slice();
    for (let currentIndex = shuffled.length - 1; currentIndex > 0; currentIndex--) {
        const swapIndex = Math.floor(Math.random() * (currentIndex + 1));
        const heldValue = shuffled[currentIndex];
        shuffled[currentIndex] = shuffled[swapIndex];
        shuffled[swapIndex] = heldValue;
    }
    return shuffled;
}
