import type { Deck, StudyCard } from "../cards/cardTypes";
import { ReviewForecastChart } from "../components/ReviewForecastChart";
import { findStageStatus, isCardInPlay, type StageStatus } from "../scheduling/cardStages";
import { needsSplitSuggestion } from "../scheduling/reviewRecorder";
import { buildReviewForecast, FORECAST_DAY_COUNT, findNextReview, summarizeDeckProgress, type NextReview } from "../scheduling/reviewOutlook";
import { countCardsNotStarted, countIntroducedToday, isLearned, type SessionPlan } from "../scheduling/sessionBuilder";
import type { UserData } from "../storage/userDataStore";

const DAYS_BETWEEN_REHEARSALS = 7;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

interface TodayScreenProps {
    deck: Deck;
    userData: UserData;
    plan: SessionPlan;
    learnMoreCount: number;
    practiseEarlyCount: number;
    lastSessionCount: number | null;
    onStart: () => void;
    onLearnMore: () => void;
    onPractiseEarly: () => void;
    onRehearsalDone: () => void;
    onOpenLibrary: () => void;
    onOpenMap: () => void;
    onOpenSettings: () => void;
}

interface SessionCardProps {
    plan: SessionPlan;
    nextReview: NextReview | null;
    introducedToday: number;
    notStartedCount: number;
    newCardsPerDay: number;
    learnMoreCount: number;
    practiseEarlyCount: number;
    lastSessionCount: number | null;
    onStart: () => void;
    onLearnMore: () => void;
    onPractiseEarly: () => void;
    onOpenSettings: () => void;
}

interface MeterProps {
    label: string;
    count: number;
    total: number;
}

function countWithNoun(count: number, singular: string, plural: string): string {
    return `${count} ${count === 1 ? singular : plural}`;
}

function findFullyLearnedTools(deck: Deck, userData: UserData, stageStatus: StageStatus): string[] {
    const learnedTools: string[] = [];
    for (let toolIndex = 0; toolIndex < deck.tools.length; toolIndex++) {
        const toolName = deck.tools[toolIndex].name;
        const toolCards = deck.cardsByTool[toolName];
        let activeCount = 0;
        let allLearned = true;
        for (let cardIndex = 0; cardIndex < toolCards.length; cardIndex++) {
            const card = toolCards[cardIndex];
            if (!isCardInPlay(card, stageStatus, userData)) {
                continue;
            }
            activeCount += 1;
            if (!isLearned(userData.cardProgress[card.id])) {
                allLearned = false;
            }
        }
        if (activeCount > 0 && allLearned) {
            learnedTools.push(toolName);
        }
    }
    return learnedTools;
}

// The weekly, ungraded rehearsal: one fully learned tool to draw or teach.
function pickRehearsalTool(deck: Deck, userData: UserData, now: Date): string | null {
    if (userData.lastRehearsalAt.length > 0) {
        const daysSince = (now.getTime() - new Date(userData.lastRehearsalAt).getTime()) / MILLISECONDS_PER_DAY;
        if (daysSince < DAYS_BETWEEN_REHEARSALS) {
            return null;
        }
    }
    const learnedTools = findFullyLearnedTools(deck, userData, findStageStatus(deck, userData));
    if (learnedTools.length === 0) {
        return null;
    }
    const weekNumber = Math.floor(now.getTime() / (MILLISECONDS_PER_DAY * DAYS_BETWEEN_REHEARSALS));
    return learnedTools[weekNumber % learnedTools.length];
}

function findCardsToSplit(deck: Deck, userData: UserData): StudyCard[] {
    const stageStatus = findStageStatus(deck, userData);
    const flaggedCards: StudyCard[] = [];
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (isCardInPlay(card, stageStatus, userData) && needsSplitSuggestion(userData.cardProgress[card.id])) {
            flaggedCards.push(card);
        }
    }
    return flaggedCards;
}

function countUnverifiedTools(deck: Deck, userData: UserData): number {
    let unverifiedCount = 0;
    for (let toolIndex = 0; toolIndex < deck.tools.length; toolIndex++) {
        const tool = deck.tools[toolIndex];
        if (tool.status !== "verified" && userData.confirmedTools[tool.name] !== true) {
            unverifiedCount += 1;
        }
    }
    return unverifiedCount;
}

function describeSession(plan: SessionPlan): string {
    const reviewText = countWithNoun(plan.dueIncluded, "review", "reviews");
    const newText = countWithNoun(plan.newIncluded, "new card", "new cards");
    if (plan.dueIncluded > 0 && plan.newIncluded > 0) {
        return `${reviewText} and ${newText}`;
    }
    if (plan.dueIncluded > 0) {
        return reviewText;
    }
    return `${newText} to learn`;
}

function describeNextReview(nextReview: NextReview): string {
    const cardText = countWithNoun(nextReview.cardCount, "card", "cards");
    if (nextReview.daysFromToday === 1) {
        return `Tomorrow · ${cardText}`;
    }
    const dateText = nextReview.date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
    return `${dateText} (in ${nextReview.daysFromToday} days) · ${cardText}`;
}

// Why nothing is left today, in plain words.
function explainDoneState(props: SessionCardProps): string {
    if (props.notStartedCount === 0) {
        return "Every card has been started, and no reviews are due today.";
    }
    const waitingText = `${countWithNoun(props.notStartedCount, "card is", "cards are")} still new`;
    const learnNowText = props.learnMoreCount > 0 ? ", or you can learn more now" : "";
    if (props.introducedToday === 0) {
        if (props.newCardsPerDay === 0) {
            return `No reviews are due, and new cards are set to 0 a day. ${waitingText}${learnNowText}.`;
        }
        return `No reviews are due. ${waitingText}${learnNowText}.`;
    }
    return `You learned ${countWithNoun(props.introducedToday, "new card", "new cards")} today, and no reviews are due. `
        + `${waitingText}: ${props.newCardsPerDay} more come each day${learnNowText}.`;
}

function SessionCard(props: SessionCardProps) {
    const plan = props.plan;
    const sessionNote = props.lastSessionCount !== null ? (
        <p className="session-flash">Session done: {countWithNoun(props.lastSessionCount, "answer", "answers")} graded.</p>
    ) : null;

    if (plan.entries.length > 0) {
        const estimatedMinutes = Math.max(1, Math.round(plan.estimatedSeconds / 60));
        const backlogLeft = plan.dueTotal - plan.dueIncluded;
        return (
            <section className="card session-card">
                {sessionNote}
                <p className="eyebrow">Today's session</p>
                <h2 className="session-title">{describeSession(plan)}</h2>
                <dl className="stat-row">
                    <div className="stat">
                        <dt className="stat-label">Reviews</dt>
                        <dd className="stat-value">{plan.dueIncluded}</dd>
                    </div>
                    <div className="stat">
                        <dt className="stat-label">New cards</dt>
                        <dd className="stat-value">{plan.newIncluded}</dd>
                    </div>
                    <div className="stat">
                        <dt className="stat-label">Minutes</dt>
                        <dd className="stat-value">{estimatedMinutes}</dd>
                    </div>
                </dl>
                {backlogLeft > 0 ? (
                    <p className="notice">
                        {plan.dueTotal} reviews are waiting. This session takes the {plan.dueIncluded} most likely to be forgotten; start another afterwards if you have time.
                    </p>
                ) : null}
                <button type="button" className="primary-button large wide" onClick={props.onStart} autoFocus>Start session</button>
            </section>
        );
    }

    return (
        <section className="card session-card is-done">
            {sessionNote}
            <div className="done-heading">
                <span className="done-mark" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-8.5" /></svg>
                </span>
                <h2 className="session-title">You're done for today</h2>
            </div>
            <p className="session-text">{explainDoneState(props)}</p>
            {props.nextReview !== null ? (
                <div className="next-review">
                    <span className="next-review-label">Next review</span>
                    <span className="next-review-value">{describeNextReview(props.nextReview)}</span>
                </div>
            ) : null}
            {props.learnMoreCount > 0 || props.practiseEarlyCount > 0 ? (
                <div className="button-row wrap">
                    {props.learnMoreCount > 0 ? (
                        <button type="button" className="primary-button" onClick={props.onLearnMore}>
                            Learn {countWithNoun(props.learnMoreCount, "more new card", "more new cards")}
                        </button>
                    ) : null}
                    {props.practiseEarlyCount > 0 ? (
                        <button type="button" className="secondary-button" onClick={props.onPractiseEarly}>
                            Practise early ({countWithNoun(props.practiseEarlyCount, "card", "cards")})
                        </button>
                    ) : null}
                </div>
            ) : null}
            <p className="small-print">
                New cards a day: {props.newCardsPerDay}.{" "}
                <button type="button" className="link-button" onClick={props.onOpenSettings}>Change</button>
            </p>
        </section>
    );
}

function Meter(props: MeterProps) {
    const percent = props.total === 0 ? 0 : Math.round((props.count / props.total) * 100);
    return (
        <li className="meter-item">
            <div className="meter-row">
                <span className="meter-name">{props.label}</span>
                <span className="meter-figure">{props.count} of {props.total}</span>
            </div>
            <div className="meter" role="img" aria-label={`${props.label}: ${props.count} of ${props.total}`}>
                <span className="meter-fill" style={{ width: `${percent}%` }} />
            </div>
        </li>
    );
}

function formatLongDate(date: Date): string {
    return date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

export function TodayScreen(props: TodayScreenProps) {
    const now = new Date();
    const rehearsalTool = pickRehearsalTool(props.deck, props.userData, now);
    const cardsToSplit = findCardsToSplit(props.deck, props.userData);
    const unverifiedCount = countUnverifiedTools(props.deck, props.userData);
    const forecast = buildReviewForecast(props.deck, props.userData, now, FORECAST_DAY_COUNT);
    const deckProgress = summarizeDeckProgress(props.deck, props.userData, now);
    const retentionPercent = Math.round(props.userData.settings.desiredRetention * 100);

    const splitItems = [];
    for (let cardIndex = 0; cardIndex < cardsToSplit.length; cardIndex++) {
        splitItems.push(
            <li key={cardsToSplit[cardIndex].id}>
                <strong>{cardsToSplit[cardIndex].toolName}:</strong> {cardsToSplit[cardIndex].prompt}
            </li>,
        );
    }

    return (
        <div className="screen today-screen">
            <header className="screen-header">
                <p className="eyebrow">{formatLongDate(now)}</p>
                <h1>Today</h1>
            </header>
            <div className="today-grid">
                <div className="today-column">
                    <SessionCard
                        plan={props.plan}
                        nextReview={findNextReview(props.deck, props.userData, now)}
                        introducedToday={countIntroducedToday(props.deck, props.userData, now)}
                        notStartedCount={countCardsNotStarted(props.deck, props.userData)}
                        newCardsPerDay={props.userData.settings.newCardsPerDay}
                        learnMoreCount={props.learnMoreCount}
                        practiseEarlyCount={props.practiseEarlyCount}
                        lastSessionCount={props.lastSessionCount}
                        onStart={props.onStart}
                        onLearnMore={props.onLearnMore}
                        onPractiseEarly={props.onPractiseEarly}
                        onOpenSettings={props.onOpenSettings}
                    />
                    <section className="card">
                        <div className="card-heading">
                            <h2 className="card-title">Reviews coming up</h2>
                        </div>
                        <ReviewForecastChart forecast={forecast} />
                    </section>
                </div>
                <div className="today-column">
                    <section className="card">
                        <div className="card-heading">
                            <h2 className="card-title">Progress</h2>
                            <button type="button" className="link-button" onClick={props.onOpenMap}>Open the map</button>
                        </div>
                        <ul className="meter-list">
                            <Meter label="Cards started" count={deckProgress.startedCount} total={deckProgress.activeCount} />
                            <Meter label="Cards strong" count={deckProgress.strongCount} total={deckProgress.activeCount} />
                        </ul>
                        <p className="small-print">A card is strong when you are at least {retentionPercent}% likely to recall it today.</p>
                    </section>

                    {rehearsalTool !== null ? (
                        <section className="card">
                            <h2 className="card-title">This week's rehearsal</h2>
                            <p>Draw <strong>{rehearsalTool}</strong> from memory, or teach it to someone. Nothing is graded.</p>
                            <button type="button" className="secondary-button" onClick={props.onRehearsalDone}>Done</button>
                        </section>
                    ) : null}

                    {cardsToSplit.length > 0 ? (
                        <section className="card">
                            <h2 className="card-title">Cards to consider splitting</h2>
                            <p>These cards have been missed four or more times. Smaller cards are easier to learn.</p>
                            <ul className="plain-list">{splitItems}</ul>
                            <button type="button" className="secondary-button" onClick={props.onOpenLibrary}>Open the Library</button>
                        </section>
                    ) : null}

                    {unverifiedCount > 0 ? (
                        <section className="card card-quiet">
                            <p className="small-print">
                                {countWithNoun(unverifiedCount, "tool is", "tools are")} still marked unverified. Confirm each one in the Library once it matches your team's wording.
                            </p>
                            <button type="button" className="link-button" onClick={props.onOpenLibrary}>Open the Library</button>
                        </section>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
