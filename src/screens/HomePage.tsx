import { useEffect, useMemo, useState } from "react";
import { wasSignedIn } from "../account/signedInHint";
import { buildDeck } from "../cards/cardGenerator";
import type { Deck, OrderCard } from "../cards/cardTypes";
import type { VerdictDetails } from "../components/GradeVerdict";
import { BrandMark } from "../components/Navigation";
import { OrderCardReview } from "../components/OrderCardReview";
import { getContentFiles, getRepositoryFiles, parseAllTools } from "../content/contentLibrary";
import { TOOL_PARTS, type ToolDefinition } from "../content/contentTypes";
import { InternalLink } from "../routing";
import { applyGrade, describeInterval } from "../scheduling/fsrsScheduler";
import type { Grade } from "../scheduling/gradeTypes";
import { createDefaultSettings } from "../storage/userDataStore";
import { ClozePreview, DrawingPreview, GroupsPreview, OrderPreview } from "./HomeExercisePreviews";

// The home page: what the trainer is, a real card to try, and the way in.

const DEMO_TOOL_NAME = "MAWL";

interface HomePageProps {
    search: string;
}

// The MAWL ordering card, or the first ordering card there is.
function findDemoCard(deck: Deck): OrderCard | null {
    let firstOrderCard: OrderCard | null = null;
    for (let cardIndex = 0; cardIndex < deck.cards.length; cardIndex++) {
        const card = deck.cards[cardIndex];
        if (card.kind !== "order" || card.typed) {
            continue;
        }
        if (card.toolName === DEMO_TOOL_NAME) {
            return card;
        }
        if (firstOrderCard === null) {
            firstOrderCard = card;
        }
    }
    return firstOrderCard;
}

interface StartLink {
    path: string;
    label: string;
}

interface DemoCardProps {
    card: OrderCard;
    start: StartLink;
}

// The card as the trainer shows it, graded the same way. Nothing is saved.
function DemoCard(props: DemoCardProps) {
    const [attemptNumber, setAttemptNumber] = useState(0);
    const [isFinished, setIsFinished] = useState(false);

    function verdictFor(grade: Grade): VerdictDetails {
        const now = new Date();
        let nextReviewText = "comes back in a few cards";
        if (grade !== "again") {
            const previewCard = applyGrade(null, grade, now, createDefaultSettings().desiredRetention);
            nextReviewText = `next review ${describeInterval(previewCard, now)}`;
        }
        return {
            nextReviewText: nextReviewText,
            suggestSplit: false,
            failCount: 0,
            growthNote: "",
        };
    }

    return (
        <article className="review-card review-order home-demo">
            <div className="card-meta">
                <span className="tool-name">{props.card.toolName}</span>
                <span className="card-type">Order</span>
            </div>
            <h3 className="card-prompt">{props.card.prompt}</h3>
            {isFinished ? (
                <div className="home-demo-done">
                    <p>
                        That is how every card works. The app checks your answer and brings the card back just before you
                        would forget it, and a missed card comes back until you get it right.
                    </p>
                    <div className="button-row wrap">
                        <InternalLink to={props.start.path} className="primary-button">{props.start.label}</InternalLink>
                        <button type="button" className="secondary-button" onClick={() => {
                            setIsFinished(false);
                            setAttemptNumber(attemptNumber + 1);
                        }}>Try it again</button>
                    </div>
                </div>
            ) : (
                <OrderCardReview key={attemptNumber} card={props.card} exerciseLevel={0} verdictFor={verdictFor} onContinue={() => {
                    setIsFinished(true);
                }} />
            )}
        </article>
    );
}

interface ToolsByPartProps {
    tools: ToolDefinition[];
}

function ToolsByPart(props: ToolsByPartProps) {
    const partElements = [];
    for (let partIndex = 0; partIndex < TOOL_PARTS.length; partIndex++) {
        const part = TOOL_PARTS[partIndex];
        const toolElements = [];
        for (let toolIndex = 0; toolIndex < props.tools.length; toolIndex++) {
            const tool = props.tools[toolIndex];
            if (tool.part === part) {
                toolElements.push(<li key={tool.name} className="home-tool">{tool.name}</li>);
            }
        }
        if (toolElements.length > 0) {
            partElements.push(
                <div key={part} className="home-part">
                    <h3 className="home-part-name">{part}</h3>
                    <ul className="home-tool-list">{toolElements}</ul>
                </div>,
            );
        }
    }
    return <div className="home-parts">{partElements}</div>;
}

export function HomePage(props: HomePageProps) {
    const deck = useMemo(() => {
        return buildDeck(parseAllTools(getContentFiles(getRepositoryFiles(), {})));
    }, []);
    const demoCard = useMemo(() => {
        return findDemoCard(deck);
    }, [deck]);
    const isAccountDeleted = new URLSearchParams(props.search).get("account") === "deleted";
    const isReturning = wasSignedIn();
    const start: StartLink = isReturning
        ? { path: "/app", label: "Open the trainer" }
        : { path: "/sign-in?mode=sign-up", label: "Get started, it's free" };

    useEffect(() => {
        document.title = "NPL Trainer · Learn every No Place Left tool by heart";
    }, []);

    return (
        <div className="home-page">
            <header className="home-header">
                <div className="home-header-inner">
                    <InternalLink to="/" className="home-brand">
                        <BrandMark />
                        <span>NPL Trainer</span>
                    </InternalLink>
                    <nav className="home-header-actions" aria-label="Account">
                        {isReturning ? (
                            <InternalLink to="/app" className="primary-button small">Open the trainer</InternalLink>
                        ) : (
                            <>
                                <InternalLink to="/sign-in" className="home-header-link">Sign in</InternalLink>
                                <InternalLink to="/sign-in?mode=sign-up" className="primary-button small">Get started</InternalLink>
                            </>
                        )}
                    </nav>
                </div>
            </header>

            <main>
                {isAccountDeleted ? (
                    <div className="home-section">
                        <p className="notice notice-success" role="status">Your account and all its progress were deleted.</p>
                    </div>
                ) : null}

                <section className="home-hero">
                    <p className="home-eyebrow">Spaced repetition for disciple-makers</p>
                    <h1 className="home-title">Learn every No{"\u00a0"}Place{"\u00a0"}Left tool by heart</h1>
                    <p className="home-lead">
                        Put the steps in order, label the drawings and fill in the verses. NPL Trainer brings each tool back just
                        before you would forget it, so a few minutes a day is enough to know them all and pass them on.
                    </p>
                    <div className="home-actions">
                        <InternalLink to={start.path} className="primary-button large">{start.label}</InternalLink>
                        {demoCard !== null ? <a href="#try" className="secondary-button large">Try a card first</a> : null}
                    </div>
                    <p className="small-print">Sign in with Google or any email address. Works on your phone and your computer.</p>
                </section>

                {demoCard !== null ? (
                    <section id="try" className="home-section" aria-labelledby="try-title">
                        <div className="home-section-heading">
                            <h2 id="try-title">Try one now</h2>
                            <p>A real card from the trainer. Tap the steps in order, then press Check.</p>
                        </div>
                        <DemoCard card={demoCard} start={start} />
                    </section>
                ) : null}

                <section className="home-section" aria-labelledby="exercises-title">
                    <div className="home-section-heading">
                        <h2 id="exercises-title">Four ways to practise, all graded for you</h2>
                        <p>No flipping cards and grading yourself. You rebuild each tool, and the app checks every answer.</p>
                    </div>
                    <div className="home-exercise-grid">
                        <article className="card home-exercise">
                            <OrderPreview />
                            <h3>Put in order</h3>
                            <p>Tap a list's items into numbered slots: SWORD, MAWL, FATR and more. Once you know a list, you type it.</p>
                        </article>
                        <article className="card home-exercise">
                            <GroupsPreview />
                            <h3>Sort into groups</h3>
                            <p>Drop each item into its group, such as the three thirds of a 3/3rds gathering.</p>
                        </article>
                        <article className="card home-exercise">
                            <DrawingPreview />
                            <h3>Label the drawing</h3>
                            <p>Type each label onto the Four Fields, 3 Circles, the hands, the Elder Burger and more.</p>
                        </article>
                        <article className="card home-exercise">
                            <ClozePreview />
                            <h3>Fill in the words</h3>
                            <p>Type the missing words of a verse. A card of facts, such as a command's passage, what and how, first has you pick each answer among a few. More words go missing each time you get it right.</p>
                        </article>
                    </div>
                </section>

                <section className="home-section" aria-labelledby="benefits-title">
                    <div className="home-section-heading">
                        <h2 id="benefits-title">Built to stick</h2>
                    </div>
                    <div className="home-benefits">
                        <div className="home-benefit">
                            <h3>Comes back just in time</h3>
                            <p>FSRS, a modern scheduler, brings each card back right before you would forget it, aiming for 90% recall.</p>
                        </div>
                        <div className="home-benefit">
                            <h3>Grows harder as you learn</h3>
                            <p>More words go missing, items from other lists sneak in, drawings add detail once you know their labels, and what you placed or chose comes back to type.</p>
                        </div>
                        <div className="home-benefit">
                            <h3>Keeps you honest</h3>
                            <p>The app grades every answer Good, Hard or Again. A missed card comes back in the same session until you get it right.</p>
                        </div>
                    </div>
                </section>

                <section className="home-section" aria-labelledby="tools-title">
                    <div className="home-section-heading">
                        <h2 id="tools-title">Every tool in the trainer</h2>
                        <p>Grouped by the part of the Four Fields each one serves.</p>
                    </div>
                    <ToolsByPart tools={deck.tools} />
                </section>

                <section className="home-section" aria-labelledby="account-title">
                    <div className="card home-account-band">
                        <div>
                            <h2 id="account-title">Your progress follows you</h2>
                            <p>
                                Create a free account with Google or any email address. Every answer is saved to your account, so you
                                can practise on your phone and pick up on your computer.
                            </p>
                        </div>
                        <ul className="home-checks">
                            <li>Saved after every answer</li>
                            <li>Download a backup any time</li>
                            <li>Delete your account and its progress whenever you like</li>
                        </ul>
                    </div>
                </section>

                <section className="home-final">
                    <h2>A few minutes a day. Every tool, by heart.</h2>
                    <InternalLink to={start.path} className="primary-button large">{start.label}</InternalLink>
                </section>
            </main>

            <footer className="home-footer">
                <div className="home-footer-inner">
                    <span className="home-footer-brand">
                        <BrandMark />
                        NPL Trainer
                    </span>
                    <span>An independent study aid for the tools taught by No Place Left and e3 Partners.</span>
                    <InternalLink to="/privacy" className="home-footer-link">Privacy</InternalLink>
                </div>
            </footer>
        </div>
    );
}
