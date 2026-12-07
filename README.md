# NPL Spaced Repetition

A spaced-repetition trainer for memorizing the disciple-making and church-planting tools taught by e3 Partners and No Place Left (NPL): the Four Fields, 3 Circles, 3/3rds, Commands of Christ, MAWL, FATR, the Elder Burger and more.

It is a static web app (Vite, React and TypeScript). Content lives in plain-text files under [`content/tools`](content/tools), review history lives in the browser, and FSRS schedules every card. [`PROMPT.md`](PROMPT.md) is the specification the first version was built from, and [`DESIGN.md`](DESIGN.md) explains why it works this way.

## How it works

Every card is one of four exercises, and the app grades each one itself:

- **Put in order** (ordered reconstruction). A list's items appear shuffled as chips. Tap them into the numbered slots, then press **Check**. Tap a filled slot to take its item back. Used for lists whose order matters, such as the SWORD questions, MAWL, FATR and the Commands of Christ.
- **Sort into groups**. The groups are given, such as Look back, Look up and Look forward, each with an empty slot for every item that belongs in it. Drag each item into a slot of its group, or tap the item and then the slot, then press **Check**. Tap a filled slot to take its item back. When the order within each group counts, the slots are numbered. Used for the 3/3rds gathering, which part of the Four Fields each tool belongs to, and the details under the labels of a drawing that has grown (see below). On a phone the items wait in one row at the bottom of the screen: swipe the row sideways to see them all, and hold a dragged item near the top or the bottom of the groups to scroll.
- **Label the drawing** (diagram reconstruction). A drawing has an empty box at each labelled place. Type each label, then press **Check diagram**. Used for the Four Fields, 3 Circles, the 15-second testimony, SWORD, the Bridge to Discipleship, the Commands of Christ, the Elder Burger, Identity (2 Corinthians 5:17-21), Church start (the left hand) and Mature church (the right hand). Each box keeps its width and grows taller as you type, so a long label wraps onto more lines, and the drawing makes room for it: what is below moves down, so a growing box never covers another label, a Bible reference or the **Check diagram** button. A box with part of the drawing just below it stops there and scrolls instead. Enter moves to the next box.
- **Fill in the missing words** (progressive cloze). A verse or short text with some words hidden. Type each missing word; Space or Enter moves to the next blank. Used for the Father's Heart passages, 2 Corinthians 5:17-21, the Four Responses and a few key facts.

A new card first shows the answer. Read it, then press **Test me**.

Some drawings are **cards that grow**. They start with the labels alone, and once you know them they come back with more to place:

- **Mature church** starts as the five fingers of the right hand. Then it adds what is under four of them, dragged into place: 1 Head (Jesus Christ), 2 Authorities (Scripture, Holy Spirit), 3 Servant roles (priesthood of every believer, elder, deacon) and 4 Selfs. Last it adds the 5 Parts (Go, Gospel, Grow, Gather, Guide) in order.
- **Church start** starts as the five questions on the left hand, then adds the passage for each question.
- **3 Circles** starts with its seven labels, then adds Jesus coming down and rising again, defeating sin and death.

A card is known once you answer it with no mistakes on two different days in a row; Hard or Again starts the count again. The grown card then comes as a new card, ahead of other new cards. It still asks for the labels, so they keep being practised, and from then on the smaller card stops coming up. Each card shows its stage, such as "Stage 2 of 3", and the result of a stage that is about to grow says what comes next.

The exercises get harder as a card gets stronger:

- A fill-in card starts with a quarter of its words hidden. Each Good review hides more (25%, 40%, 55%, 70%, 85%, then every word). Hard keeps the same amount, and Again shows more words again. Meaning words are hidden before small words such as "the" and "of", and each step hides the words of the step before plus some more.
- An order or sort card mixes in one item from another list after each Good review, up to three. Those items do not belong, and placing one counts as a mistake. Again takes one away.

Grading is the same for all four:

- No mistakes is **Good**. One slip on a card with three or more answers, or up to one word in ten on a long text, is **Hard**. More than that is **Again**. You never grade yourself.
- A mistake is an item out of place (counted as the fewest items that would have to move), an item in the wrong group, a wrong label or a wrong word.
- Words of five letters or more may have one wrong, missing or extra letter. Capitals and punctuation do not matter, and numbers must match exactly.
- A diagram label needs all its key words ("God's design", not "design"). Small words such as "and", "of" and "to" can be left out, and `|` in the file adds other accepted wordings. If your label was right in other words, press **Count my wording as right** and it is accepted from then on.

FSRS schedules each card. A missed card comes back in the same session until you get it right.

The typed key-word flashcards of the first version are off by default. Their outlines and questions stay in the files as reference, and adding `@options flashcards` to a file brings them back for that tool.

## Screens

- **Today**: what today's session holds (reviews due, new cards and estimated minutes), then Start. When nothing is left, it says why and when the next review is, and offers **Learn 5 more new cards** and **Practise early**. It also shows the reviews coming up over the next 7 days, how many cards are started and strong, the weekly rehearsal (draw or teach one fully learned tool, ungraded) and cards missed four or more times.
- **Review**: one exercise at a time and its result, with the correct answer, notes and references. Enter checks the answer and Enter continues.
- **Map**: the Four Fields diagram with every tool in its part and the vision tools around the edge. Each tool shows how many of its cards are strong; tap one to see its weakest items. Tools without an exercise yet say so.
- **Library**: edit any tool's file, add order, groups, diagram and fill-in exercises with short forms, see and remove accepted wordings, confirm a tool, and suspend or delete cards. A card that grows lists each stage and where it stands: in play, ready, waiting, or grown into the next stage.
- **Settings**: desired retention (80% to 95%), new cards a day, session length, and backup and restore.

The app has two layouts. On a phone, the screens sit above a tab bar at the bottom. On a screen 900 pixels wide or more, a sidebar holds the navigation and the screens use the extra width: Today in two columns, the Map beside its detail panel, and the Library list beside the open tool. A review session fills the screen in both, with a bar showing how far along it is.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
npm install
npm run dev      # opens the app at http://localhost:5173
npm test         # runs the checks from PROMPT.md and the exercise checks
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
@tool Elder Burger
@part Leadership development
@status unverified
@source Where the wording came from.

order: Appoint Elders: put the four steps in order
    Pray and fast for the Holy Spirit to lead {ref: Acts 14:23}
    Go through this study with potential elders
    Go through this study with the church
    Apostolic leaders or other elders lead the church to affirm the new elders

diagram: Label the Elder Burger {drawing: elder-burger}
    head: Jesus is head | Jesus {ref: Colossians 1:18}
    household: Manage God's household {ref: Titus 1:7}
    scripture: Hold firmly to Scripture {ref: Titus 1:9}
    obey: Encourage people to obey {ref: Titus 1:9}
    elders: Elders {ref: John 12:24-26}

cloze: Appoint Elders: what elders must be {ref: 1 Peter 5:1-2}
    Elders must meet the character requirements. Elders must desire to lead.
```

- **Headers.** `@tool` names the tool. `@part` places it on the map: Framework, Entry, Gospel, Discipleship, Church formation, Leadership development or Vision. `@status verified` marks it confirmed (the Library's Confirm button does the same on one device). `@source` is shown in the Library. `@options flashcards` turns on typed flashcards for the file (see below).
- **Order.** `order:` followed by the question, then the items in their correct order, one per indented line. Each block is one card. Use 2 to 7 items; a longer list is split into parts of at most 7.
- **Groups.** `groups:` followed by the question, then each group's heading on an indented line and its items indented further beneath it. Each block is one sort card, and needs at least two groups. Add `(ordered)` at the end of the `groups:` line when the order within each group counts; the slots are then numbered on through the groups, as in [`07-3-3rds.txt`](content/tools/07-3-3rds.txt). Keep a card to 12 items or fewer (the Library warns past that), and split a longer one into parts, as in [`02-tools-by-part.txt`](content/tools/02-tools-by-part.txt).
- **Diagram.** `diagram:` followed by the question and `{drawing: …}`, then one indented line per label: the place, a colon and the label. Each block is one card, and a place you leave out gets no box. A label needs all its key words; add `{precision: keyword}` to the block to accept any one of them instead. The drawings and their places are:
  - `four-fields`: entry, gospel, discipleship, church, center
  - `three-circles`: design, brokenness, jesus, sin, repent, recover, go, down (Jesus came down), up (Jesus rose again)
  - `elder-burger`: head, household, scripture, obey, elders
  - `identity`: creation (left, a person made new), restored (middle, the world under a crown), ambassador (right, the globe)
  - `testimony`: intro, before, before-1, before-2, encounter, met, after, after-1, after-2, question. The drawing writes in the intro, the closing question and the captions a card leaves out, so a card of your own five words (before-1, before-2, encounter, after-1, after-2) still shows the whole testimony.
  - `sword`: god (the arrow up from the tip), mankind (the arrow down from the handle), follow (the arrow to the right), avoid (the arrow to the left)
  - `bridge-to-discipleship`: lord (1, the cross with a crown), repent (2, the arrow that turns around), baptism (3, water), spirit (4, a flame), promise (5, one circle branching into many), church (6, the church circle of Acts 2:42)
  - `commands-of-christ`: surrender (1, the arrow that turns back), pray (2), follow (3, a relationship map), baptize (4, water), love (5, a heart, a clock and a dollar sign), supper (6, bread and a cup), church (7, a circle of people). Each place's `{ref: …}` shows on its row, above the box.
  - `left-hand` and `right-hand`: thumb, index, middle, ring, pinky. The fingers are numbered as in the Handy Guides: the left hand (Church start) from the little finger to the thumb, the right hand (Mature church) from the thumb to the little finger.

  A new drawing needs code: its label positions in [`src/diagrams/diagramLayouts.ts`](src/diagrams/diagramLayouts.ts) and its picture in [`src/components/DiagramArt.tsx`](src/components/DiagramArt.tsx).

  **A drawing that grows.** Indent lines under a label to make the card grow, as in [`13-mature-church.txt`](content/tools/13-mature-church.txt):

  ```text
  diagram: Mature church: label each finger of the right hand {drawing: right-hand}
      thumb: Head
          Jesus Christ {ref: Ephesians 1:22-23}
      index: Authorities
          Scripture {ref: 2 Timothy 3:16-17}
          Holy Spirit {ref: John 14:26}
      pinky: Parts (ordered)
          Go
          Gospel
  ```

  A line with a place of the drawing and a colon, such as `down: Came down` under `jesus:`, is one more label to type. Any other line is a detail of the label above it, dragged under that label. Add `(ordered)` to a label when its details go in order. Details have one level, and a label should have at most 7. The card starts with the labels alone; each later stage asks for everything before it and adds what is indented under the next labels, at most 12 labels and details at a time, so a card with more grows more than once.
- **Fill in.** `cloze:` followed by a title, then the text on indented lines. Each line becomes one card; a line over 30 words is split by sentence.
- **On an item or label line**, `|` adds an accepted wording, `{note: …}` a note shown after answering, and `{ref: …}` a Bible reference shown with it.
- **Typed flashcards**, off unless the file has `@options flashcards`. An outline (a line with indented lines beneath it) makes one list card per branch, and `keyed:` followed by a question and indented answers makes a question card. `@options flashcards, next, reverse` adds the optional "what comes next?" and reverse cards. Without the option these lines make no cards and stay in the file as reference.
- **First-letter texts.** `exact:` followed by a title and indented lines still works: you type the first letter of each word.
- Lines starting with `#` are comments.

Review history is kept by card, and a card is known by its tool and the official wording of its answers. Changing a note, a reference, an accepted wording, capitals or punctuation keeps a card's history. Changing an answer's official wording, adding or removing an item, reordering an order exercise, or moving an item to another group makes it a new card. Indenting details under a drawing's labels keeps the drawing's history, since its first stage is the same card as before; changing the details makes its later stages new cards.

## Choices made while building

- **Stack**: Vite, React and TypeScript, built as a static site. No server or account, so it deploys to Vercel as is.
- **Storage**: browser `localStorage`, with backup and restore as a JSON file that holds everything, including review history, settings, accepted wordings, Library edits and a copy of the content files.
- **Scheduling**: FSRS through the [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs) library in day-based mode, aiming at 90% retention by default. Same-session repeats of a card graded Again are handled by the session queue: it returns three cards later until it is graded Good or Hard.
- **Exercise levels**: each card keeps its level (how many words are hidden, how many items are mixed in) with its review history, so a backup carries it too. The items mixed into an order or sort card come first from the same tool, then from tools in the same part of the Four Fields, then from any tool, and never repeat an item of the card's own list.
- **Sorting**: an item counts when it is in its own group. When the order within each group counts, it must also be in order there, counted for each group as on an order card. Items with the same wording can trade places. On a touch screen a placed item is moved by tapping it, so a swipe across the groups still scrolls the page.
- **Matching**: plural and verb endings are folded together (examples/example, baptized/baptize, gathering/gather). One wrong, missing or extra letter is allowed in words of five letters or more. Numbers must match exactly. "10,000" and "10000" are the same.
- **New cards**: tools take turns, and the tool with the fewest cards started goes first, so new cards stay mixed across tools. Within a tool, cards come in the order of its file.
- **Backlog**: due cards are sorted by how likely they are to be forgotten, and a session stops filling at its time limit. New cards wait until the reviews fit.
- **Learn more and practise early**: when nothing is left today, **Learn 5 more new cards** raises the new-card limit for that day only. **Practise early** reviews up to 10 started cards that are not due yet, soonest due first, leaving out cards already reviewed that day. FSRS takes the early review into account when it schedules the next one.
- **Cards that grow**: each stage is a card of its own with its own FSRS schedule, so the new details start at short intervals instead of taking on the long interval the smaller card had earned. After the first review a new card comes back in about two days, so "no mistakes on two different days in a row" means it held across a gap. A grown card counts toward the day's new cards. Suspending or deleting a later stage brings back the stage before it, where it left off.
- **Hints**: only typed flashcards have a hint button. The exercises have none, since a hint would give the answer away; the fill-in levels already fade the help step by step.

## Content to confirm

Every seeded tool starts as "unverified". Confirm each one in the Library once it matches your team's wording, or edit it first. Where the starter deck had nothing, the content was filled in as follows:

- [ ] **Four Fields**: two drawings laid out as in your mockup (empty field top left, seeded top right, growing bottom right, harvest bottom left, leadership development in the center): one for the five parts, one for the four field names.
- [ ] **3 Circles**: the drawing's layout, the arrow labels (Sin, Repent and believe, Recover and pursue, Go) and the two closing questions were chosen by Claude. Once its seven labels are known, the drawing grows to add how Jesus came down (Philippians 2:6-8) and how he rose again, defeating sin and death (1 Corinthians 15:3-4), from your feedback. This takes the place of the separate card for them.
- [ ] **3/3rds**: one sort card from your whiteboard: Look back (Care, Worship, Loving accountability, Vision), Look up (New lesson, Close Bible and retell, Practice, and Communion when the group is a church rather than a Commands of Christ group or a DBS) and Look forward (Set goals, Commission and pray), numbered 1 to 10. Communion's place at the end of Look up and the notes on each part were chosen by Claude.
- [ ] **SWORD**: your four questions (what we learn about God, or the Father's heart; about mankind; examples or commands to follow; examples or commands to avoid), as a sword drawing to label and as an order card. The drawing's arrows (up to God, down to mankind, right to follow, left to avoid) were chosen by Claude.
- [ ] **Bridge to Discipleship**: six numbered drawings from Acts 2:36-42, in order: the cross with a crown, repent, baptism, the Holy Spirit, the promise for you, your children and all whom the Lord calls, and the healthy church circle. The drawings were made by Claude from your sketch: a turn-around arrow for repent, water for baptism, a flame for the Holy Spirit (Acts 2:3) and one circle branching into many for the promise.
- [ ] **Tools by part**: two sort cards, one for Entry, Gospel and Discipleship and one for Church formation, Leadership development and Vision, following the starter deck.
- [ ] **Elder Burger and Appoint Elders**: from the Appoint Elders handout. The drawing (a circle of dots, an open book and an arrow in the filling) was drawn by Claude.
- [ ] **Identity**: from your whiteboard: IDENTITY with an arrow down to a new creation (a stick figure with rays), restored (a crowned world with Jesus coming down, the cross and rising up) and ambassador (a globe), under 2 Corinthians 5:17-21. The arrow down to the middle drawing was added by Claude, and each label's verses are in its note rather than on the drawing, so they fit on a phone.
- [ ] **Oikos Map**: a general version (not your own map): six steps to draw it.
- [ ] **WIGTake**: a general version: the six steps of the math (population, lostness, 2% goal, 10% goal, gospel shares needed, years at today's pace) and three key facts.
- [ ] **Brutal Facts**: the four facts to find for an area.
- [ ] **Father's Heart**: Matthew 24:14, 2 Peter 3:8-10 and Romans 15:19-23 as fill-in passages, from the Berean Standard Bible (public domain); swap in your translation if it differs. John 15 and Matthew 6 are in the file as notes but have no card yet.
- [ ] **Four Responses**: red light, yellow light, green light and already a believer, each with its next steps as one fill-in sentence. The next steps were chosen by Claude.
- [ ] **Church start** and **Mature church**: from the Handy Guides to Church Start and Mature Church, as hands that grow. Church start is the left hand (1 Who? on the little finger to 5 What? on the thumb), and then each question's passage: the first one your image gives (Who? 1 Corinthians 12:12-31, When? Acts 2:46, Why? 1 Corinthians 10:31, What? Acts 2:36-47), except Where?, whose first passage is also When?'s, so Romans 16:1-5 was chosen by Claude. Mature church is the right hand (1 Head on the thumb to 5 Parts on the little finger), then what is under 1 to 4 (Jesus Christ; Scripture and the Holy Spirit; the priesthood of every believer, elder and deacon; the four Selfs), then the 5 Parts in order. These take the place of Mature church's sort card and 5 Parts order card, and of Church start's order card of the five questions. The hand drawings were made by Claude.
- [ ] **Commands of Christ**: from your card, in its order: Surrender (Mark 8:31-38), Pray (Luke 11:1-13), Follow and fish (Mark 1:14-20), Baptize (Acts 8:26-40; Matthew 28:18-20), Love (Luke 10:25-37; John 14:15), Lord's Supper (1 Corinthians 11:23-34) and Live as church (Acts 2:36-47). An order card, a drawing of the card's seven pictures to name, and one fill-in card per command with its passage, What, How and Practice (the Lord's Supper is two cards, since a card holds at most 30 words).
- [ ] **Four Phases of Multiplication**: not found under this name; seeded with the 4 Stages of a Movement.
- [ ] **15-second testimony**: from your whiteboard. The cards drill its shape: the intro (There was a time in my life…), two words for life before Christ, one about meeting Jesus, two words for life after, and the closing question (Do you have a story like that?). Your own five words are still to add: take the `#` marks off the template at the end of `content/tools/04-15-second-testimony.txt` and put in your words, or in the Library add a diagram with the 15-second testimony drawing.
- [ ] **No exercise yet**: Church Circle, Generational mapping, 5 T's and Precision Harvesting keep their outlines but make no cards. Add an order, groups, diagram or fill-in block, or `@options flashcards`, to practise them.

## Files

- [`content/tools`](content/tools): one file per tool.
- [`src`](src): the app. `content` parses the files, `cards` turns them into cards, `matching` grades answers, `scheduling` runs FSRS, the exercise levels, sessions and the Today outlook, `storage` saves progress, `diagrams` places the labels on each drawing, and `screens` and `components` are the interface.
- [`tests`](tests): automated checks, including every check listed at the end of PROMPT.md and the order, sort, diagram and fill-in grading.
- [`PROMPT.md`](PROMPT.md): the full build prompt for the first version.
- [`DESIGN.md`](DESIGN.md): why the app works this way, the research behind it, and where each tool's content came from.
