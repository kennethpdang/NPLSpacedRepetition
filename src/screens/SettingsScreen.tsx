import { useState, type ChangeEvent, type ReactNode } from "react";
import { downloadTextFile } from "../components/fileDownload";
import {
    createBackupText,
    MAXIMUM_RETENTION,
    MINIMUM_RETENTION,
    readBackupText,
    type Settings,
    type UserData,
} from "../storage/userDataStore";

interface SettingsScreenProps {
    userData: UserData;
    contentFiles: Record<string, string>;
    // The account: who is signed in, sign out and delete. Empty when progress is kept in this browser only.
    accountCard: ReactNode;
    onSettingsChange: (settings: Settings) => void;
    onRestore: (userData: UserData) => void;
    onResetProgress: () => void;
}

function readWholeNumber(text: string, minimum: number, maximum: number, fallback: number): number {
    const parsed = Number.parseInt(text, 10);
    if (Number.isNaN(parsed)) {
        return fallback;
    }
    return Math.min(maximum, Math.max(minimum, parsed));
}

export function SettingsScreen(props: SettingsScreenProps) {
    const settings = props.userData.settings;
    const [restoreCandidate, setRestoreCandidate] = useState<UserData | null>(null);
    const [message, setMessage] = useState("");
    const [confirmingReset, setConfirmingReset] = useState(false);

    function handleBackupFile(changeEvent: ChangeEvent<HTMLInputElement>): void {
        const files = changeEvent.target.files;
        if (files === null || files.length === 0) {
            return;
        }
        files[0].text().then((backupText) => {
            try {
                setRestoreCandidate(readBackupText(backupText));
                setMessage("");
            } catch (readError) {
                setRestoreCandidate(null);
                setMessage(readError instanceof Error ? readError.message : "That file could not be read.");
            }
        });
    }

    const reviewCount = props.userData.reviewHistory.length;
    const today = new Date().toISOString().slice(0, 10);

    return (
        <div className="screen settings-screen">
            <header className="screen-header">
                <h1>Settings</h1>
            </header>

            <div className="settings-grid">
                {props.accountCard}

                <section className="card">
                    <h2 className="card-title">Study</h2>
                    <label className="setting">
                        <span className="setting-name">Desired retention: {Math.round(settings.desiredRetention * 100)}%</span>
                        <input
                            type="range"
                            min={MINIMUM_RETENTION * 100}
                            max={MAXIMUM_RETENTION * 100}
                            step={1}
                            value={Math.round(settings.desiredRetention * 100)}
                            onChange={(changeEvent) => {
                                props.onSettingsChange({
                                    ...settings,
                                    desiredRetention: Number(changeEvent.target.value) / 100,
                                });
                            }}
                        />
                        <span className="small-print">Higher means more reviews and fewer forgotten cards. FSRS schedules every card to this target.</span>
                    </label>
                    <label className="setting">
                        <span className="setting-name">New cards a day</span>
                        <input type="number" min={0} max={100} value={settings.newCardsPerDay} onChange={(changeEvent) => {
                            props.onSettingsChange({
                                ...settings,
                                newCardsPerDay: readWholeNumber(changeEvent.target.value, 0, 100, settings.newCardsPerDay),
                            });
                        }} />
                    </label>
                    <label className="setting">
                        <span className="setting-name">Session length (soft limit, minutes)</span>
                        <input type="number" min={1} max={120} value={settings.sessionMinutes} onChange={(changeEvent) => {
                            props.onSettingsChange({
                                ...settings,
                                sessionMinutes: readWholeNumber(changeEvent.target.value, 1, 120, settings.sessionMinutes),
                            });
                        }} />
                    </label>
                </section>

                <section className="card">
                    <h2 className="card-title">Backup and restore</h2>
                    <p className="small-print">
                        A backup file holds everything: review history ({reviewCount} answers so far), settings, accepted wordings,
                        Library edits and a copy of every content file.
                    </p>
                    <button type="button" className="secondary-button" onClick={() => {
                        downloadTextFile(`npl-trainer-backup-${today}.json`, createBackupText(props.userData, props.contentFiles), "application/json");
                    }}>Download backup</button>
                    <label className="setting">
                        <span className="setting-name">Restore from a backup file</span>
                        <input type="file" accept="application/json,.json" onChange={handleBackupFile} />
                    </label>
                    {restoreCandidate !== null ? (
                        <div className="notice">
                            <p>This backup has {restoreCandidate.reviewHistory.length} answers. Restoring replaces all your current progress with it.</p>
                            <button type="button" className="primary-button" onClick={() => {
                                props.onRestore(restoreCandidate);
                                setRestoreCandidate(null);
                                setMessage("Backup restored.");
                            }}>Restore it</button>
                        </div>
                    ) : null}
                    {message.length > 0 ? <p className="notice">{message}</p> : null}
                </section>

                <section className="card">
                    <h2 className="card-title">Start over</h2>
                    {confirmingReset ? (
                        <div className="button-row">
                            <button type="button" className="secondary-button danger" onClick={() => {
                                props.onResetProgress();
                                setConfirmingReset(false);
                                setMessage("Progress cleared.");
                            }}>Yes, clear all progress</button>
                            <button type="button" className="secondary-button" onClick={() => {
                                setConfirmingReset(false);
                            }}>Cancel</button>
                        </div>
                    ) : (
                        <button type="button" className="secondary-button danger" onClick={() => {
                            setConfirmingReset(true);
                        }}>Clear review history</button>
                    )}
                    <p className="small-print">Clears review history and corrections. Settings and Library edits stay. Download a backup first.</p>
                </section>
            </div>
        </div>
    );
}
