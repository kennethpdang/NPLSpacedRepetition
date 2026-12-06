import { BIBLE_BOOKS, type BibleBook } from "./bibleBooks";

export interface ParsedReference {
    bookName: string;
    locator: string;
}

const DASH_VARIANTS = /[‐‑‒–—―−﹘﹣－]/g;

function toBookKey(text: string): string {
    return text.toLowerCase().replace(/[\s.]+/g, "");
}

function findBookByKey(bookKey: string): BibleBook | null {
    for (let bookIndex = 0; bookIndex < BIBLE_BOOKS.length; bookIndex++) {
        const book = BIBLE_BOOKS[bookIndex];
        if (toBookKey(book.name) === bookKey) {
            return book;
        }
        for (let abbreviationIndex = 0; abbreviationIndex < book.abbreviations.length; abbreviationIndex++) {
            if (book.abbreviations[abbreviationIndex] === bookKey) {
                return book;
            }
        }
    }

    const letterCount = bookKey.replace(/\d/g, "").length;
    if (letterCount < 2) {
        return null;
    }
    let onlyMatch: BibleBook | null = null;
    let matchCount = 0;
    for (let bookIndex = 0; bookIndex < BIBLE_BOOKS.length; bookIndex++) {
        if (toBookKey(BIBLE_BOOKS[bookIndex].name).startsWith(bookKey)) {
            onlyMatch = BIBLE_BOOKS[bookIndex];
            matchCount += 1;
        }
    }
    return matchCount === 1 ? onlyMatch : null;
}

export function normalizeLocator(text: string): string {
    let locator = text.toLowerCase();
    locator = locator.replace(DASH_VARIANTS, "-");
    locator = locator.replace(/(\d)\s*\.\s*(\d)/g, "$1:$2");
    locator = locator.replace(/\s+/g, "");
    locator = locator.replace(/[.,;]+$/g, "");
    return locator;
}

// Reads a typed or stored reference such as "2 Tim 2:2", "Acts 2:36–42" or "jn15".
export function parseReference(text: string): ParsedReference | null {
    const compactText = normalizeLocator(text).replace(/\./g, "");
    const referenceMatch = compactText.match(/^([1-3]?)([a-z]+)(\d.*)?$/);
    if (referenceMatch === null) {
        return null;
    }
    const book = findBookByKey(referenceMatch[1] + referenceMatch[2]);
    if (book === null) {
        return null;
    }
    return {
        bookName: book.name,
        locator: referenceMatch[3] === undefined ? "" : referenceMatch[3],
    };
}

export function referencesMatch(typedText: string, expectedReference: string): boolean {
    const typedReference = parseReference(typedText);
    const expected = parseReference(expectedReference);
    if (typedReference === null || expected === null) {
        return normalizeLocator(typedText).replace(/\./g, "") === normalizeLocator(expectedReference).replace(/\./g, "");
    }
    return typedReference.bookName === expected.bookName && typedReference.locator === expected.locator;
}

export function verseMatches(typedText: string, expectedVerse: string, expectedReference: string): boolean {
    const typedVerse = normalizeLocator(typedText).replace(/^(verses|verse|vv|vs|v)/, "");
    if (typedVerse === normalizeLocator(expectedVerse)) {
        return true;
    }
    return referencesMatch(typedText, expectedReference);
}

export interface ChapterAndVerse {
    chapterLabel: string;
    verse: string;
}

// Splits "Acts 2:38" into "Acts 2" and "38". Returns null when there is no single chapter and verse.
export function splitChapterAndVerse(reference: string): ChapterAndVerse | null {
    const parsed = parseReference(reference);
    if (parsed === null) {
        return null;
    }
    const locatorMatch = parsed.locator.match(/^(\d+):(\d+(?:-\d+)?)$/);
    if (locatorMatch === null) {
        return null;
    }
    return {
        chapterLabel: parsed.bookName + " " + locatorMatch[1],
        verse: locatorMatch[2],
    };
}

export function bookNameOf(reference: string): string {
    const parsed = parseReference(reference);
    return parsed === null ? "" : parsed.bookName;
}
