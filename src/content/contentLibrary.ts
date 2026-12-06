import type { ContentFile, ToolDefinition } from "./contentTypes";
import { parseToolFile } from "./outlineParser";

// The content files in content/tools are bundled into the app when it is built.
const repositoryModules = import.meta.glob("../../content/tools/*.txt", {
    query: "?raw",
    import: "default",
    eager: true,
}) as Record<string, string>;

function fileNameFromPath(modulePath: string): string {
    const pathParts = modulePath.split("/");
    return pathParts[pathParts.length - 1];
}

export function getRepositoryFiles(): Record<string, string> {
    const repositoryFiles: Record<string, string> = {};
    const modulePaths = Object.keys(repositoryModules);
    for (let pathIndex = 0; pathIndex < modulePaths.length; pathIndex++) {
        repositoryFiles[fileNameFromPath(modulePaths[pathIndex])] = repositoryModules[modulePaths[pathIndex]];
    }
    return repositoryFiles;
}

// Repository files, with any edits made in the Library on this device laid over them.
export function getContentFiles(repositoryFiles: Record<string, string>, contentOverrides: Record<string, string>): ContentFile[] {
    const fileNames = new Set<string>(Object.keys(repositoryFiles));
    const overrideNames = Object.keys(contentOverrides);
    for (let overrideIndex = 0; overrideIndex < overrideNames.length; overrideIndex++) {
        fileNames.add(overrideNames[overrideIndex]);
    }
    const sortedNames = Array.from(fileNames).sort();
    const contentFiles: ContentFile[] = [];
    for (let nameIndex = 0; nameIndex < sortedNames.length; nameIndex++) {
        const fileName = sortedNames[nameIndex];
        const isFromRepository = repositoryFiles[fileName] !== undefined;
        const isEditedHere = contentOverrides[fileName] !== undefined;
        contentFiles.push({
            fileName: fileName,
            text: isEditedHere ? contentOverrides[fileName] : repositoryFiles[fileName],
            isFromRepository: isFromRepository,
            isEditedHere: isEditedHere,
        });
    }
    return contentFiles;
}

export function parseAllTools(contentFiles: ContentFile[]): ToolDefinition[] {
    const tools: ToolDefinition[] = [];
    for (let fileIndex = 0; fileIndex < contentFiles.length; fileIndex++) {
        tools.push(parseToolFile(contentFiles[fileIndex].fileName, contentFiles[fileIndex].text));
    }
    return tools;
}

export function contentFilesAsRecord(contentFiles: ContentFile[]): Record<string, string> {
    const record: Record<string, string> = {};
    for (let fileIndex = 0; fileIndex < contentFiles.length; fileIndex++) {
        record[contentFiles[fileIndex].fileName] = contentFiles[fileIndex].text;
    }
    return record;
}

export const NEW_TOOL_TEMPLATE = `@tool New tool
@part Discipleship
@status unverified

# Each block is one exercise. Lines starting with # are comments.
# order: the items in their correct order. You put them back in order by tapping them.
order: New tool: put the steps in order
    First step
    Second step
    Third step

# cloze: each indented line is one card. A few words are hidden at first, and more as you get better.
cloze: New tool in one sentence
    Write a sentence or verse to learn word for word here.
`;
