import { useMemo, useState, type ReactNode } from "react";
import { buildDeck } from "./cards/cardGenerator";
import {
    contentFilesAsRecord,
    getContentFiles,
    getRepositoryFiles,
    NEW_TOOL_TEMPLATE,
    parseAllTools,
} from "./content/contentLibrary";
import type { CardCorrections } from "./matching/listMatcher";
import { BrandMark, Navigation, type ScreenName } from "./components/Navigation";
import { recordReview, updateCardFlags, type ReviewOutcome } from "./scheduling/reviewRecorder";
import { buildPractiseEarlyEntries, PRACTISE_EARLY_CARD_COUNT } from "./scheduling/reviewOutlook";
import { buildSessionPlan, LEARN_MORE_CARD_COUNT, type SessionEntry } from "./scheduling/sessionBuilder";
import { LibraryScreen } from "./screens/LibraryScreen";
import { ProgressMapScreen } from "./screens/ProgressMapScreen";
import { ReviewScreen } from "./screens/ReviewScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { TodayScreen } from "./screens/TodayScreen";
import { InternalLink } from "./routing";
import { createEmptyUserData, type CardProgress, type Settings, type UserData } from "./storage/userDataStore";

export type UserDataUpdate = (current: UserData) => UserData;

interface AppProps {
    userData: UserData;
    // The page around the trainer keeps the data: in the account, or in this browser only.
    onUpdate: (update: UserDataUpdate) => void;
    // What that page adds: notices above each screen, a status line beside the brand (such as
    // whether progress is saved) and the account card in Settings.
    notice: ReactNode;
    status: ReactNode;
    accountCard: ReactNode;
}

export function App(props: AppProps) {
    const userData = props.userData;
    const [screen, setScreen] = useState<ScreenName>("today");
    const [sessionEntries, setSessionEntries] = useState<SessionEntry[] | null>(null);
    const [lastSessionCount, setLastSessionCount] = useState<number | null>(null);
    const [extraNewCards, setExtraNewCards] = useState(0);

    const repositoryFiles = useMemo(() => {
        return getRepositoryFiles();
    }, []);
    const contentFiles = useMemo(() => {
        return getContentFiles(repositoryFiles, userData.contentOverrides);
    }, [repositoryFiles, userData.contentOverrides]);
    const deck = useMemo(() => {
        return buildDeck(parseAllTools(contentFiles));
    }, [contentFiles]);

    const now = new Date();
    const plan = buildSessionPlan(deck, userData, now, extraNewCards);
    // When today's session is empty, the Today screen offers more new cards and early practice.
    const learnMorePlan = plan.entries.length === 0 ? buildSessionPlan(deck, userData, now, extraNewCards + LEARN_MORE_CARD_COUNT) : plan;
    const practiseEarlyEntries = plan.entries.length === 0 ? buildPractiseEarlyEntries(deck, userData, now, PRACTISE_EARLY_CARD_COUNT) : [];

    function startSession(entries: SessionEntry[]): void {
        if (entries.length === 0) {
            return;
        }
        setLastSessionCount(null);
        setSessionEntries(entries);
    }

    function updateUserData(update: UserDataUpdate): void {
        props.onUpdate(update);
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
            <main className="review-shell">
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
                learnMoreCount={plan.entries.length === 0 ? learnMorePlan.newIncluded : 0}
                practiseEarlyCount={practiseEarlyEntries.length}
                lastSessionCount={lastSessionCount}
                onStart={() => {
                    startSession(plan.entries);
                }}
                onLearnMore={() => {
                    setExtraNewCards(extraNewCards + LEARN_MORE_CARD_COUNT);
                    startSession(learnMorePlan.entries);
                }}
                onPractiseEarly={() => {
                    startSession(practiseEarlyEntries);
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
                onOpenMap={() => {
                    setScreen("map");
                }}
                onOpenSettings={() => {
                    setScreen("settings");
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
    } else {
        screenElement = (
            <SettingsScreen
                userData={userData}
                contentFiles={contentFilesAsRecord(contentFiles)}
                accountCard={props.accountCard}
                onSettingsChange={handleSettingsChange}
                onRestore={(restoredData) => {
                    updateUserData(() => {
                        return restoredData;
                    });
                }}
                onResetProgress={handleResetProgress}
            />
        );
    }

    function navigateTo(nextScreen: ScreenName): void {
        setScreen(nextScreen);
        window.scrollTo(0, 0);
    }

    // Wide screens get a sidebar; phones get a top bar and a tab bar. The CSS shows one or the other.
    return (
        <div className="app-shell">
            <aside className="sidebar">
                <InternalLink to="/" className="brand">
                    <BrandMark />
                    <div className="brand-text">
                        <span className="brand-name">NPL Trainer</span>
                        <span className="brand-tagline">Spaced repetition</span>
                    </div>
                </InternalLink>
                <Navigation variant="sidebar" currentScreen={screen} onNavigate={navigateTo} />
                <div className="sidebar-footer">{props.status}</div>
            </aside>
            <div className="main-column">
                <header className="top-bar">
                    <InternalLink to="/" className="top-bar-brand">
                        <BrandMark />
                        <span className="top-bar-title">NPL Trainer</span>
                    </InternalLink>
                    {props.status}
                </header>
                <main className="main-content">
                    {props.notice}
                    {screenElement}
                </main>
            </div>
            <Navigation variant="tab-bar" currentScreen={screen} onNavigate={navigateTo} />
        </div>
    );
}
