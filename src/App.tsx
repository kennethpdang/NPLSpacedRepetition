import { useEffect, useMemo, useState } from "react";
import { buildDeck } from "./cards/cardGenerator";
import {
    contentFilesAsRecord,
    getContentFiles,
    getRepositoryFiles,
    NEW_TOOL_TEMPLATE,
    parseAllTools,
} from "./content/contentLibrary";
import type { CardCorrections } from "./matching/listMatcher";
import { recordReview, updateCardFlags, type ReviewOutcome } from "./scheduling/reviewRecorder";
import { buildSessionPlan, type SessionEntry } from "./scheduling/sessionBuilder";
import { CalculatorScreen } from "./screens/CalculatorScreen";
import { LibraryScreen } from "./screens/LibraryScreen";
import { ProgressMapScreen } from "./screens/ProgressMapScreen";
import { ReviewScreen } from "./screens/ReviewScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { TodayScreen } from "./screens/TodayScreen";
import { createEmptyUserData, loadUserData, saveUserData, type CardProgress, type Settings, type UserData } from "./storage/userDataStore";

type ScreenName = "today" | "map" | "library" | "calculator" | "settings";

interface NavigationItem {
    screen: ScreenName;
    label: string;
}

const NAVIGATION_ITEMS: NavigationItem[] = [
    { screen: "today", label: "Today" },
    { screen: "map", label: "Map" },
    { screen: "library", label: "Library" },
    { screen: "calculator", label: "WIGTake" },
    { screen: "settings", label: "Settings" },
];

export function App() {
    const [userData, setUserData] = useState<UserData>(loadUserData);
    const [screen, setScreen] = useState<ScreenName>("today");
    const [sessionEntries, setSessionEntries] = useState<SessionEntry[] | null>(null);
    const [lastSessionCount, setLastSessionCount] = useState<number | null>(null);

    const repositoryFiles = useMemo(() => {
        return getRepositoryFiles();
    }, []);
    const contentFiles = useMemo(() => {
        return getContentFiles(repositoryFiles, userData.contentOverrides);
    }, [repositoryFiles, userData.contentOverrides]);
    const deck = useMemo(() => {
        return buildDeck(parseAllTools(contentFiles));
    }, [contentFiles]);

    useEffect(() => {
        saveUserData(userData);
    }, [userData]);

    const plan = buildSessionPlan(deck, userData, new Date());

    function updateUserData(update: (current: UserData) => UserData): void {
        setUserData((current) => {
            return update(current);
        });
    }

    function handleRecordReview(outcome: ReviewOutcome): void {
        updateUserData((current) => {
            return recordReview(current, outcome, new Date());
        });
    }

    function handleCorrectionsChange(cardId: string, corrections: CardCorrections): void {
        updateUserData((current) => {
            const updatedCorrections = { ...current.corrections };
            updatedCorrections[cardId] = corrections;
            return {
                ...current,
                corrections: updatedCorrections,
            };
        });
    }

    function handleSaveText(fileName: string, text: string): void {
        updateUserData((current) => {
            const updatedOverrides = { ...current.contentOverrides };
            if (repositoryFiles[fileName] === text) {
                delete updatedOverrides[fileName];
            } else {
                updatedOverrides[fileName] = text;
            }
            return {
                ...current,
                contentOverrides: updatedOverrides,
            };
        });
    }

    function handleRemoveOverride(fileName: string): void {
        updateUserData((current) => {
            const updatedOverrides = { ...current.contentOverrides };
            delete updatedOverrides[fileName];
            return {
                ...current,
                contentOverrides: updatedOverrides,
            };
        });
    }

    function handleAddTool(): string {
        const fileName = `my-tool-${Date.now()}.txt`;
        handleSaveText(fileName, NEW_TOOL_TEMPLATE);
        return fileName;
    }

    function handleConfirmTool(toolName: string, isConfirmed: boolean): void {
        updateUserData((current) => {
            const updatedConfirmations = { ...current.confirmedTools };
            updatedConfirmations[toolName] = isConfirmed;
            return {
                ...current,
                confirmedTools: updatedConfirmations,
            };
        });
    }

    function handleCardFlags(cardId: string, changes: Partial<Pick<CardProgress, "suspended" | "deleted">>): void {
        updateUserData((current) => {
            return updateCardFlags(current, cardId, changes);
        });
    }

    function handleSettingsChange(settings: Settings): void {
        updateUserData((current) => {
            return {
                ...current,
                settings: settings,
            };
        });
    }

    function handleResetProgress(): void {
        updateUserData((current) => {
            const emptyData = createEmptyUserData();
            return {
                ...emptyData,
                settings: current.settings,
                contentOverrides: current.contentOverrides,
                confirmedTools: current.confirmedTools,
            };
        });
    }

    if (sessionEntries !== null) {
        return (
            <main className="app">
                <ReviewScreen
                    deck={deck}
                    userData={userData}
                    initialEntries={sessionEntries}
                    onRecordReview={handleRecordReview}
                    onCorrectionsChange={handleCorrectionsChange}
                    onFinish={(reviewedCount) => {
                        setSessionEntries(null);
                        setLastSessionCount(reviewedCount);
                    }}
                />
            </main>
        );
    }

    let screenElement = null;
    if (screen === "today") {
        screenElement = (
            <TodayScreen
                deck={deck}
                userData={userData}
                plan={plan}
                lastSessionCount={lastSessionCount}
                onStart={() => {
                    setLastSessionCount(null);
                    setSessionEntries(plan.entries);
                }}
                onRehearsalDone={() => {
                    updateUserData((current) => {
                        return {
                            ...current,
                            lastRehearsalAt: new Date().toISOString(),
                        };
                    });
                }}
                onOpenLibrary={() => {
                    setScreen("library");
                }}
            />
        );
    } else if (screen === "map") {
        screenElement = <ProgressMapScreen deck={deck} userData={userData} />;
    } else if (screen === "library") {
        screenElement = (
            <LibraryScreen
                deck={deck}
                contentFiles={contentFiles}
                repositoryFiles={repositoryFiles}
                userData={userData}
                onSaveText={handleSaveText}
                onResetText={handleRemoveOverride}
                onDeleteFile={handleRemoveOverride}
                onAddTool={handleAddTool}
                onConfirmTool={handleConfirmTool}
                onCardFlags={handleCardFlags}
                onCorrectionsChange={handleCorrectionsChange}
            />
        );
    } else if (screen === "calculator") {
        screenElement = <CalculatorScreen />;
    } else {
        screenElement = (
            <SettingsScreen
                userData={userData}
                contentFiles={contentFilesAsRecord(contentFiles)}
                onSettingsChange={handleSettingsChange}
                onRestore={(restoredData) => {
                    setUserData(restoredData);
                }}
                onResetProgress={handleResetProgress}
            />
        );
    }

    const navigationButtons = [];
    for (let itemIndex = 0; itemIndex < NAVIGATION_ITEMS.length; itemIndex++) {
        const item = NAVIGATION_ITEMS[itemIndex];
        navigationButtons.push(
            <button
                key={item.screen}
                type="button"
                className={screen === item.screen ? "nav-button active" : "nav-button"}
                onClick={() => {
                    setScreen(item.screen);
                }}
            >
                {item.label}
            </button>,
        );
    }

    return (
        <main className="app">
            {screenElement}
            <nav className="bottom-nav">{navigationButtons}</nav>
        </main>
    );
}
