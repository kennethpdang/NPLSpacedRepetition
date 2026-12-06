# NPL Spaced Repetition

A spaced-repetition trainer for memorizing the disciple-making and church-planting tools taught by e3 Partners and No Place Left (NPL): the Four Fields, 3 Circles, 3/3rds, Commands of Christ, MAWL, FATR, the Bridge to Discipleship and more.

It is a static web app (Vite, React and TypeScript). Content lives in plain-text outline files under [`content/tools`](content/tools), review history lives in the browser, and FSRS schedules every card. [`PROMPT.md`](PROMPT.md) is the specification it was built from, and [`DESIGN.md`](DESIGN.md) explains why it works this way.

## How it works

- Each card asks for a short, fixed list of at most 7 items, such as the four SWORD questions.
- You type key words from memory into one box and press Enter. A typical card takes about 10 seconds.
- The app grades the answer itself by matching key words against the answer key. You never grade yourself, and nothing shows you answer options.
- Verses and scripts that must be word-perfect use first-letter typing: one keystroke per word.
- Bible references get their own cards. When all of a tool's item references sit in one chapter, you type only the verse.
- Tools are written as indented outlines, and every branch becomes its own card, so adding a tool adds cards instead of making cards longer.
- FSRS schedules each card. A missed card comes back in the same session until you get it right.

## Screens

- **Today**: reviews due, new cards and estimated minutes, then Start. It also shows the weekly rehearsal (draw or teach one fully learned tool, ungraded) and cards missed four or more times.
- **Review**: the prompt, one text box and the result. Enter submits and Enter continues.
- **Map**: the Four Fields diagram with every tool in its part and the vision tools around the edge. Each tool shows how many of its cards are strong; tap one to see its weakest items.
- **Library**: edit any tool's outline, add keyed questions and exact texts with short forms, see and remove accepted wordings, confirm a tool, and suspend or delete cards.
- **WIGTake**: a Brutal Facts and WIGTake calculator that walks someone from an area's population and lostness to what it takes to reach 2% and 10%.
- **Settings**: desired retention (80% to 95%), new cards a day, session length, and backup and restore.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
npm install
npm run dev      # opens the app at http://localhost:5173
npm test         # runs the checks from PROMPT.md
npm run build    # type-checks and builds the static site into dist/
```

## Deploy to Vercel

1. Merge the pull request into `main` on GitHub.
2. Sign in at [vercel.com](https://vercel.com) with your GitHub account.
3. Choose **Add New… → Project**, then **Import** next to `NPLSpacedRepetition`. If the repository is not listed, choose **Adjust GitHub App Permissions** and give Vercel access to it.
4. Leave the settings Vercel detects: Framework Preset **Vite**, Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`. No environment variables are needed.
5. Choose **Deploy**. After about a minute Vercel shows the site's address, such as `npl-spaced-repetition.vercel.app`.
6. On your phone, open that address and add it to the home screen (Share → Add to Home Screen on iPhone, or ⋮ → Add to Home screen on Android). It opens full screen like an app.

Every later push to `main` redeploys automatically, and every pull request gets its own preview address.

Progress is saved in the browser of each device separately. To move it to another device, use **Settings → Download backup** and then **Restore from a backup file** on the other device. Keep a backup now and then: clearing the browser's site data erases progress.

## Content files

Each tool is one file in [`content/tools`](content/tools). The app reads them when it is built, so edit a file, commit it and push, and Vercel redeploys with the new content. You can also edit a tool in the Library: the edit is saved in that browser at once, and **Download file** gives you the text to commit back into the repository.

```text
@tool FATR
@part Leadership development
@status unverified
@source Where the wording came from.

FATR (ordered) {ref: 2 Timothy 2:2}
    Faithful {note: does what they say they'll do}
    Available {note: makes time to be invested in}
    Teachable {note: takes correction}
    Reproducing | reproducible {note: passes on what they learn}

keyed: She wants to follow Jesus today. Which response is this, and what do I do next?
    Green light
    Baptize
    Short-term discipleship
    Train to share

exact: Matthew 24:14 {ref: Matthew 24:14}
    And this gospel of the kingdom will be preached in all the world as a testimony to all nations, and then the end will come.
```

- **Headers.** `@tool` names the tool. `@part` places it on the map: Framework, Entry, Gospel, Discipleship, Church formation, Leadership development or Vision. `@status verified` marks it confirmed (the Library's Confirm button does the same on one device). `@options next, reverse` turns on the optional "what comes next?" and reverse cards. `@source` is shown in the Library.
- **Outline.** Each indented line is one answer item in its official wording. Every line with lines beneath it becomes one list card. On a line, `|` adds an accepted wording, `{note: …}` a note shown after answering, `{ref: …}` a Bible reference (which also makes a reference card), `{prompt: …}` a custom question, and `{precision: phrase}` requires every key word instead of any one. `(ordered)` marks a list whose order matters.
- **Keyed questions.** `keyed:` followed by the question, then one answer item per indented line. They are graded like lists.
- **Exact texts.** `exact:` followed by a title, then the text on indented lines. Each line becomes one card; a line over about 25 words is split by sentence. A passage with several lines also gets a whole-passage card once every line has been learned.
- Lines starting with `#` are comments.

Review history is kept by card. Changing a note, a wording, the order or the capitalization keeps a card's history; adding or removing an item makes it a new card.

## Choices made while building

- **Stack**: Vite, React and TypeScript, built as a static site. No server or account, so it deploys to Vercel as is.
- **Storage**: browser `localStorage`, with backup and restore as a JSON file that holds everything, including review history, settings, accepted wordings, Library edits and a copy of the content files.
- **Scheduling**: FSRS through the [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs) library in day-based mode, aiming at 90% retention by default. Same-session repeats of a card graded Again are handled by the session queue: it returns three cards later until it is graded Good or Hard.
- **Matching**: plural and verb endings are folded together (examples/example, baptized/baptize, gathering/gather). One wrong, missing or extra letter is allowed in words of five letters or more. Numbers must match exactly. "10,000" and "10000" are the same.
- **New cards**: tools take turns, and the tool with the fewest cards started goes first. So the first days introduce every tool's top-level card before any deeper card, and new cards stay mixed across tools. Within a tool, cards come from the top of the outline down, and reference cards come after the card they belong to.
- **Backlog**: due cards are sorted by how likely they are to be forgotten, and a session stops filling at its time limit. New cards wait until the reviews fit.
- **Exact text hint**: there is no hint on exact-text cards, since a hint would reveal the word.

## Content to confirm

Every seeded tool starts as "unverified". Confirm each one in the Library once it matches your team's wording, or edit it first. Where the starter deck had nothing, the content was filled in as follows:

- [ ] **Oikos Map**: a general version (not your own map): six steps to draw it, five circles of relationship, and what "oikos" means.
- [ ] **WIGTake**: a general version: the six steps of the math (population, lostness, 2% goal, 10% goal, gospel shares needed, years at today's pace), plus the WIGTake tab for showing it to others.
- [ ] **Brutal Facts**: the four facts to find for an area.
- [ ] **Father's Heart**: as you described it: Matthew 24:14, 2 Peter 3:8-10 and Romans 15:19-23 around the heart, John 15 at the bottom left and Matthew 6 at the bottom right. Verse text is the Berean Standard Bible (public domain); swap in your translation if it differs.
- [ ] **Four Responses**: red light, yellow light, green light and already a believer, with next steps and four scenario questions.
- [ ] **Church start**: the five questions and references from the Handy Guide to Church Start.
- [ ] **Mature church**: the five elements and references from the Handy Guide to Mature Church, with the five parts Go, Gospel, Grow, Gather and Guide.
- [ ] **Elder Burger and Appoint Elders**: from the Appoint Elders handout.
- [ ] **Commands of Christ**: the seven commands as commonly taught (George Patterson), with a verse and a story for each.
- [ ] **Church Circle**: nine elements with symbols, grouped as the four of Acts 2:42 and five others, and the four circle rules.
- [ ] **Generational mapping**: what each church circle records, and three questions on generations and movements.
- [ ] **5 T's**: a key question for each T, shown as notes.
- [ ] **Precision Harvesting**: the three leadership filters of Jesus (hard sayings, parables, lordship issues).
- [ ] **Four Phases of Multiplication**: not found under this name; seeded with the 4 Stages of a Movement.
- [ ] **3 Circles closing questions**: two common questions, as exact text.
- [ ] **Your 15-second testimony**: left empty for you to write in `content/tools/04-15-second-testimony.txt`.

## Files

- [`content/tools`](content/tools): one outline file per tool.
- [`src`](src): the app. `content` parses the outlines, `cards` turns them into cards, `matching` grades answers, `scheduling` runs FSRS and builds sessions, `storage` saves progress, and `screens` and `components` are the interface.
- [`tests`](tests): automated checks, including every check listed at the end of PROMPT.md.
- [`PROMPT.md`](PROMPT.md): the full build prompt.
- [`DESIGN.md`](DESIGN.md): why the app works this way, the research behind it, and where each tool's content came from.
