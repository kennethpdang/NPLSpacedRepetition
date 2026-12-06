import { normalizeForKey } from "../matching/textNormalizer";

// A card's id is a hash of what it asks and of its set of answer items. Notes, alternative
// wordings, order and capitalization can change without touching the id, so review history
// survives those edits. Adding or removing an item changes the id, so the card starts as new.

// A fast, stable 53-bit hash of a text (cyrb53). Also used to pick which words a cloze card hides.
export function hashToNumber(text: string): number {
    let firstHash = 0xdeadbeef;
    let secondHash = 0x41c6ce57;
    for (let characterIndex = 0; characterIndex < text.length; characterIndex++) {
        const characterCode = text.charCodeAt(characterIndex);
        firstHash = Math.imul(firstHash ^ characterCode, 2654435761);
        secondHash = Math.imul(secondHash ^ characterCode, 1597334677);
    }
    firstHash = Math.imul(firstHash ^ (firstHash >>> 16), 2246822507);
    firstHash ^= Math.imul(secondHash ^ (secondHash >>> 13), 3266489909);
    secondHash = Math.imul(secondHash ^ (secondHash >>> 16), 2246822507);
    secondHash ^= Math.imul(firstHash ^ (firstHash >>> 13), 3266489909);
    return 4294967296 * (2097151 & secondHash) + (firstHash >>> 0);
}

function hashText(text: string): string {
    return hashToNumber(text).toString(36);
}

export function buildCardId(kindLabel: string, identityParts: string[]): string {
    const normalizedParts: string[] = [];
    for (let partIndex = 0; partIndex < identityParts.length; partIndex++) {
        normalizedParts.push(normalizeForKey(identityParts[partIndex]));
    }
    return kindLabel + "-" + hashText(kindLabel + "␟" + normalizedParts.join("␟"));
}

export function sortedItemKeys(itemTexts: string[]): string[] {
    const keys: string[] = [];
    for (let itemIndex = 0; itemIndex < itemTexts.length; itemIndex++) {
        keys.push(normalizeForKey(itemTexts[itemIndex]));
    }
    keys.sort();
    return keys;
}
