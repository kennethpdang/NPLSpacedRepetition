# NPL Spaced Repetition

A spaced-repetition trainer for memorizing the disciple-making and church-planting tools taught by e3 Partners and No Place Left (NPL): the Four Fields, 3 Circles, 3/3rds, Commands of Christ, MAWL, FATR, the Elder Burger and more.

It is a web app (Vite, React and TypeScript) with a home page, free accounts (Google or any email address) and one small server function on Vercel. Content lives in plain-text files under [`content/tools`](content/tools), each account's review history lives in a Postgres database, and FSRS schedules every card. [`PROMPT.md`](PROMPT.md) is the specification the first version was built from, and [`DESIGN.md`](DESIGN.md) explains why it works this way.

## How it works

Every card is one of five exercises, and the app grades each one itself:

- **Put in order** (ordered reconstruction). A list's items appear shuffled as chips. Tap them into the numbered slots, then press **Check**. Tap a filled slot to take its item back. Used for lists whose order matters, such as the SWORD questions, MAWL, FATR, the Oikos Map steps and the steps of the WIGTake math.
- **Sort into groups**. The groups are given, such as Look back, Look up and Look forward, each with an empty slot for every item that belongs in it. Drag each item into a slot of its group, or tap the item and then the slot, then press **Check**. Tap a filled slot to take its item back. When the order within each group counts, the slots are numbered. Used for the 3/3rds gathering, which part of the Four Fields each tool belongs to, and the details under the labels of a drawing that has grown (see below). On a phone the items wait in one row at the bottom of the screen: swipe the row sideways to see them all, and hold a dragged item near the top or the bottom of the groups to scroll.
- **Label the drawing** (diagram reconstruction). A drawing has an empty box at each labelled place. Type each label, then press **Check diagram**. Used for the Four Fields, 3 Circles, the 15-second testimony, the Four Responses (a traffic light), SWORD, the Bridge to Discipleship, the Commands of Christ, the Elder Burger, Identity (2 Corinthians 5:17-21), Church start (the left hand) and Mature church (the right hand). Each box keeps its width and grows taller as you type, so a long label wraps onto more lines, and the drawing makes room for it: what is below moves down, so a growing box never covers another label, a Bible reference or the **Check diagram** button. A box with part of the drawing just below it stops there and scrolls instead. Enter moves to the next box.
- **Choose the answers** (facts). A card of labelled facts in the order of the card, such as a command's Passage, What?, How? and Practice. Under each label, tap the right answer among up to four, then press **Check**. The wrong answers are the fact's own (written in the file) or the answers under the same label elsewhere in the tool, such as the other commands' passages. Used for each of the seven Commands of Christ, where the Four Responses come from (Acts 17:32-34), what WIGTake is and the numbers it aims for, the marks on a Church Circle and how to read a generational map.
- **Fill in the missing words** (progressive cloze). A verse or short text with some words hidden. Type each missing word; Space or Enter moves to the next blank. Used for the Father's Heart passages, 2 Corinthians 5:17-21, what elders must be, the 3 Circles closing questions, and every facts card once its choices are known (see below).

A new card first shows the answer. Read it, then press **Test me**.

Some drawings are **cards that grow**. They start with the labels alone, and once you know them they come back with more to place:

- **Mature church** starts as the five fingers of the right hand. Then it adds what is under four of them, dragged into place: 1 Head (Jesus Christ), 2 Authorities (Scripture, Holy Spirit), 3 Servant roles (priesthood of every believer, elder, deacon) and 4 Selfs. Last it adds the 5 Parts (Go, Gospel, Grow, Gather, Guide) in order.
- **Church start** starts as the five questions on the left hand, then adds the passage for each question.
- **3 Circles** starts with its seven labels, in the order you draw them. Then it adds the pictures drawn as you explain it: the lines that stretch out of brokenness and snap back like rubber bands (the ways we try to escape); how Jesus came down, died the death we deserve and rose again; the man on his knees (turn away) and the crown on Jesus' circle (make Jesus king); and the man praising, made new. What to say at each of the ten steps is three facts cards of its own.
- **Four Responses** starts with what each light means (not interested, interested but not ready, ready to believe) and the sign with the cross below it (already a believer). Then it adds what to do next, dragged under each: move on and keep praying; go back and start a Discovery Bible study; baptize them, begin short-term discipleship and train them to share; cast vision and train them to share. Last, you type them instead.

Many cards end by being typed. Once you know an order or sort card that has a typed stage, it comes back with a text box in each slot: type each item where it goes instead of placing it. A key word that sets the item apart from the others is enough ("assist" for Assist), and a typed item is graded like a placed one. Once you know a facts card's choices, it comes back with the answers to fill in, starting with a quarter of their words hidden. The lists that are drawn already, such as the 3 Circles, are not typed again, since their labels are typed from the start.

A card is known once you answer it with no mistakes on two different days in a row; Hard or Again starts the count again. The grown card then comes as a new card, ahead of other new cards. It still asks for the labels, so they keep being practised, and from then on the smaller card stops coming up. Each card shows its stage, such as "Stage 2 of 3", and the result of a stage that is about to grow says what comes next.

The exercises get harder as a card gets stronger:

- A fill-in card, and a facts card at its fill-in stage, starts with a quarter of its words hidden. Each Good review hides more (25%, 40%, 55%, 70%, 85%, then every word). Hard keeps the same amount, and Again shows more words again. Meaning words are hidden before small words such as "the" and "of", and each step hides the words of the step before plus some more.
- An order or sort card mixes in one item from another list after each Good review, up to three. Those items do not belong, and placing one counts as a mistake. Again takes one away.

Grading is the same for all five:

- No mistakes is **Good**. One slip on a card with three or more answers, or up to one word in ten on a long text, is **Hard**. More than that is **Again**. You never grade yourself.
- A mistake is an item out of place (counted as the fewest items that would have to move), an item in the wrong group, a wrong label, a wrong choice or a wrong word. A typed item that names no item, or names two, counts as a mistake too.
- Words of five letters or more may have one wrong, missing or extra letter. Capitals and punctuation do not matter, and numbers must match exactly.
- A diagram label needs all its key words ("God's design", not "design"). Small words such as "and", "of" and "to" can be left out, and `|` in the file adds other accepted wordings. If your label was right in other words, press **Count my wording as right** and it is accepted from then on.

FSRS schedules each card. A missed card comes back in the same session until you get it right.

The typed key-word flashcards of the first version are off by default. Their outlines and questions stay in the files as reference, and adding `@options flashcards` to a file brings them back for that tool.

## Screens

- **Home page** (`/`): what the trainer is, a real MAWL card to try, the four exercises, every tool by part, and **Get started**. Someone who has signed in on this device sees **Open the trainer** instead.
- **Sign in** (`/sign-in`): **Continue with Google**, or an email address and password. The same page creates an account, and sends a password reset email when email is set up (see below).
- **Privacy policy** (`/privacy`): what the site keeps about a learner and how to delete it. Google asks for this page's address before the Google button can be offered to everyone.
- **Today**: what today's session holds (reviews due, new cards and estimated minutes), then Start. When nothing is left, it says why and when the next review is, and offers **Learn 5 more new cards** and **Practise early**. It also shows the reviews coming up over the next 7 days, how many cards are started and strong, the weekly rehearsal (draw or teach one fully learned tool, ungraded) and cards missed four or more times.
- **Review**: one exercise at a time and its result, with the correct answer, notes and references. Enter checks the answer and Enter continues.
- **Map**: the Four Fields diagram with every tool in its part and the vision tools around the edge. Each tool shows how many of its cards are strong; tap one to see its weakest items. Tools without an exercise yet say so.
- **Library**: edit any tool's file, add order, groups, diagram, facts and fill-in exercises with short forms, see and remove accepted wordings, confirm a tool, and suspend or delete cards. A card that grows lists each stage and where it stands: in play, ready, waiting, or grown into the next stage.
- **Settings**: your account (sign out, add progress from before accounts, delete the account), desired retention (80% to 95%), new cards a day, session length, and backup and restore.

The trainer itself is at `/app`. A phone that added the app to its home screen opens straight into it.

The app has two layouts. On a phone, the screens sit above a tab bar at the bottom. On a screen 900 pixels wide or more, a sidebar holds the navigation and the screens use the extra width: Today in two columns, the Map beside its detail panel, and the Library list beside the open tool. A review session fills the screen in both, with a bar showing how far along it is.

## Accounts and saving progress

- Every account has its own progress: review history, card schedules, settings, accepted wordings, confirmed tools and Library edits. Nobody can see or change anyone else's.
- Each answer is saved to the account about a second after you give it. The sidebar (or the top bar on a phone) shows **All progress saved**, **Saving…** or **Offline. Will keep trying**. Answers given offline are kept in the browser and sent once the connection is back, or the next time the trainer opens if the tab was closed.
- Coming back to the tab after a minute or more loads the account again, so a phone and a computer stay in step.
- The first time you sign in on a browser that has progress from before accounts, the trainer offers to add it to your account. Adding it keeps every answer from both, and each card keeps its most recent review. It is offered once; **Settings → Account** has it too.
- Signing in lasts 30 days from the last visit. If you are signed out while answering, a notice asks you to sign in again, and nothing is lost.
- **Settings → Delete account** deletes the account and all its progress at once. It asks for the password, or a sign-in within the last day for a Google account.
- On a site without a database yet, the trainer still works: progress is kept in that browser only, as before accounts.

## Run it on your computer

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
npm install
npm run dev      # opens the app at http://localhost:5173
npm test         # runs the checks from PROMPT.md, the exercise checks and the account checks
npm run build    # type-checks and builds the site into dist/
```

Without a database, `npm run dev` runs the trainer with progress kept in the browser. To try accounts on your computer, put the database address in a file named `.env.local` in the project folder (Git ignores it). The quickest way is to copy the Vercel project's settings with the [Vercel CLI](https://vercel.com/docs/cli): `vercel link`, then `vercel env pull .env.local`. Any Postgres database works too:

```text
DATABASE_URL=postgres://user:password@localhost:5432/npl_trainer
```

The tables are created the first time someone signs up. To run the database checks as well, point `TEST_DATABASE_URL` at an empty database you don't need (they delete this app's tables in it first): `TEST_DATABASE_URL=postgres://… npm test`.

## Deploy to Vercel

1. Merge the pull request into `main` on GitHub.
2. Sign in at [vercel.com](https://vercel.com) with your GitHub account.
3. Choose **Add New… → Project**, then **Import** next to `NPLSpacedRepetition`. If the repository is not listed, choose **Adjust GitHub App Permissions** and give Vercel access to it.
4. Leave the settings Vercel detects: Framework Preset **Vite**, Build Command `npm run build`, Output Directory `dist`, Install Command `npm install`.
5. Choose **Deploy**. After about a minute Vercel shows the site's address, such as `npl-spaced-repetition.vercel.app`.
6. On your phone, open that address and add it to the home screen (Share → Add to Home Screen on iPhone, or ⋮ → Add to Home screen on Android). It opens full screen like an app.

Every later push to `main` redeploys automatically, and every pull request gets its own preview address.

### Turn on accounts

Accounts need a database. Google sign-in and password reset emails are optional extras.

1. **Database (needed).** In the Vercel project, open **Storage → Create Database → Neon**, and choose **Continue**. Pick the region Washington, D.C. (`iad1`), where Vercel runs the server by default, and the **Free** plan, and switch **Auth** off: the app has its own sign-in. Choose **Create**, then **Connect** it to the project with **Production**, **Preview** and **Development** all ticked. This adds `DATABASE_URL` to the project's settings.
2. **Google sign-in (optional).** In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a project if asked, fill in the app name and your email when it asks you to set up Google Auth, and choose **External**. Then **Clients → Create client → Web application**, and under **Authorized redirect URIs** add your site's address followed by `/api/auth/callback/google`, such as `https://npl-spaced-repetition.vercel.app/api/auth/callback/google` (add a preview address the same way to try Google there). Choose **Create** and copy the client ID and client secret: the secret is shown only once. Last, on **Branding**, fill in **Application home page** (your site's address), **Application privacy policy link** (your site's address followed by `/privacy`) and **Authorized domains** (your site's address without `https://`), leave the logo empty so Google doesn't ask for a review, and save. Then open **Audience** and choose **Publish app**, so anyone can sign in, not only test users.
3. In Vercel, open **Settings → Environment Variables** and add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` with those two values, for all environments.
4. **Password reset emails (optional).** Without them, someone who forgets their password has to ask you. To send them from a Gmail address: turn on 2-Step Verification for that Google account, create an [app password](https://myaccount.google.com/apppasswords), and add `SMTP_USER` (the Gmail address) and `SMTP_PASSWORD` (the app password) in Vercel.
5. Open **Deployments**, choose **⋯ → Redeploy** on the latest one, and wait about a minute. Settings only reach deployments made after they were added.

| Setting | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Yes | The Postgres database. Neon adds it; `POSTGRES_URL` also works. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | For Google sign-in | From the Google Cloud console. Without them, the Google button is hidden. |
| `SMTP_USER`, `SMTP_PASSWORD` | For password reset emails | A mail account to send from. Gmail by default; `SMTP_HOST` and `SMTP_PORT` change the server, and `EMAIL_FROM` the sender's name. |
| `BETTER_AUTH_SECRET` | No | The key that signs sign-in cookies. Without it, one is made from the database address; changing either signs everyone out. |
| `APP_HOSTS` | No | Extra domains for the site, separated by commas, if you add your own domain in Vercel. |

Neon's free plan includes 1 GB of storage and 100 compute hours a month (about 400 hours of the smallest database). The database sleeps after 5 minutes without requests, so the first request after a quiet spell takes a moment longer. That covers a group studying daily; if the hours run out, the database pauses until the next month, so if the app gets busy all day, move to Neon's Launch plan (pay for what you use, no monthly minimum).

## Content files

Each tool is one file in [`content/tools`](content/tools). The app reads them when it is built, so edit a file, commit it and push, and Vercel redeploys with the new content. You can also edit a tool in the Library: the edit is saved to your account at once, and **Download file** gives you the text to commit back into the repository.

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

facts: Commands of Christ 2: Pray
    Passage: Luke 11:1-13
    What? Conversation with God.
    How? Listen (Bible and the Spirit) and talk.
    Practice: Handy guide to prayer and My Story.
then type
```

- **Headers.** `@tool` names the tool. `@part` places it on the map: Framework, Entry, Gospel, Discipleship, Church formation, Leadership development or Vision. `@status verified` marks it confirmed (the Library's Confirm button does the same on one device). `@source` is shown in the Library. `@options flashcards` turns on typed flashcards for the file (see below).
- **Order.** `order:` followed by the question, then the items in their correct order, one per indented line. Each block is one card. Use 2 to 7 items; a longer list is split into parts of at most 7.
- **Groups.** `groups:` followed by the question, then each group's heading on an indented line and its items indented further beneath it. Each block is one sort card, and needs at least two groups. Add `(ordered)` at the end of the `groups:` line when the order within each group counts; the slots are then numbered on through the groups, as in [`07-3-3rds.txt`](content/tools/07-3-3rds.txt). Keep a card to 12 items or fewer (the Library warns past that), and split a longer one into parts, as in [`02-tools-by-part.txt`](content/tools/02-tools-by-part.txt).
- **Diagram.** `diagram:` followed by the question and `{drawing: …}`, then one indented line per label: the place, a colon and the label. Each block is one card, and a place you leave out gets no box. A label needs all its key words; add `{precision: keyword}` to the block to accept any one of them instead. The drawings and their places are:
  - `four-fields`: entry, gospel, discipleship, church, center
  - `three-circles`: brokenness, design, sin, escape (the lines that stretch out of brokenness and snap back), jesus, down (the arrow down beside the cross), cross, up (the arrow up beside the cross), repent, kneel (the man on his knees), crown (the crown on Jesus' circle), recover, praise (the man praising), go
  - `elder-burger`: head, household, scripture, obey, elders
  - `identity`: creation (left, a person made new), restored (middle, the world under a crown), ambassador (right, the globe)
  - `testimony`: intro, before, before-1, before-2, encounter, met, after, after-1, after-2, question. The drawing writes in the intro, the closing question and the captions a card leaves out, so a card of your own five words (before-1, before-2, encounter, after-1, after-2) still shows the whole testimony.
  - `sword`: god (the arrow up from the tip), mankind (the arrow down from the handle), follow (the arrow to the right), avoid (the arrow to the left)
  - `bridge-to-discipleship`: lord (1, the cross with a crown), repent (2, the arrow that turns around), baptism (3, water), spirit (4, a flame), promise (5, one circle branching into many), church (6, the church circle of Acts 2:42)
  - `commands-of-christ`: surrender (1, the arrow that turns back), pray (2), follow (3, a relationship map), baptize (4, water), love (5, a heart, a clock and a dollar sign), supper (6, bread and a cup), church (7, a circle of people). Each place's `{ref: …}` shows on its row, above the box.
  - `traffic-light`: red, yellow and green (the three lights, top to bottom) and believer (the sign with a cross below them). The details under them are headed Red light, Yellow light, Green light and The cross, so the headings never give a label away.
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
- **Facts.** `facts:` followed by the question, then one fact per indented line: its label, a colon and its answer (`Passage: Mark 8:31-38`). A label may end in a question mark instead of a colon (`What? Conversation with God.`). Each block is one card, with its facts in the order you write them; use at most 7. Each fact is chosen among up to four answers. `{wrong: Luke 10:1-13 | Mark 11:1-13}` gives a fact wrong answers of its own, shown first. Without them, the answers under the same label in the tool's other `facts:` blocks fill the choices, as the other commands' passages do in [`09-commands-of-christ.txt`](content/tools/09-commands-of-christ.txt); and when there are none, the other facts of the block that have no wrong answers of their own take turns as each other's choices, as the three lights do in [`06-four-responses.txt`](content/tools/06-four-responses.txt). The Library warns about a fact with nothing to choose between.
- **Then type.** A `then type` line, unindented, right after an `order:`, `groups:`, `diagram:` or `facts:` block makes its card grow once more when it is known: the items of an order or sort card are typed into their slots, the details of a drawing that grows are typed under their labels, and a facts card's answers are filled in. `then type: MAWL: type the four steps in order` gives the typed card its own question. Adding or removing the line keeps the history of the card above it.
- **On an item, label or fact line**, `|` adds an accepted wording, `{note: …}` a note shown after answering, and `{ref: …}` a Bible reference shown with it.
- **Typed flashcards**, off unless the file has `@options flashcards`. An outline (a line with indented lines beneath it) makes one list card per branch, and `keyed:` followed by a question and indented answers makes a question card. `@options flashcards, next, reverse` adds the optional "what comes next?" and reverse cards. Without the option these lines make no cards and stay in the file as reference.
- **First-letter texts.** `exact:` followed by a title and indented lines still works: you type the first letter of each word.
- Lines starting with `#` are comments.

Review history is kept by card, and a card is known by its tool and the official wording of its answers. Changing a note, a reference, an accepted wording, capitals or punctuation keeps a card's history. Changing an answer's official wording, adding or removing an item, reordering an order exercise, or moving an item to another group makes it a new card. Indenting details under a drawing's labels keeps the drawing's history, since its first stage is the same card as before; changing the details makes its later stages new cards. A facts card is known by its labels and answers, so a new question, note or wrong answer keeps its history.

## Choices made while building

- **Stack**: Vite, React and TypeScript, built as a static site, plus one Vercel Function ([`api/index.ts`](api/index.ts)) that answers every `/api` path: `/api/auth/…` for signing in, `/api/progress` for the signed-in account's progress and `/api/status` for what the site offers. [`vercel.json`](vercel.json) sends every `/api` path to that function and every other path to the app. The pages (`/`, `/sign-in`, `/app`) are one app with a small router, so links can be shared and the back button works.
- **Accounts**: [Better Auth](https://www.better-auth.com), self-hosted in that function, with its tables in the same database as progress. Passwords are hashed with scrypt. Email addresses are not verified, so a Google sign-in is not joined to an email account with the same address: it says to sign in with the password instead. Sign-in, sign-up and reset emails are rate-limited per visitor, counted in the database so every server instance shares the count.
- **Storage**: Postgres (Neon). Each account has a profile row (settings, accepted wordings, confirmed tools, Library edits), one row per studied card and one row per answer, and deleting the account deletes them all. Saving sends only what changed: the answered card and the new answer. Restoring a backup, **Start over** and adding earlier progress replace the account's progress instead. The same answer sent twice is stored once, so a retry never counts an answer twice. The tables are created by the server the first time it runs, and later changes go in as numbered migrations in [`server/databaseSchema.ts`](server/databaseSchema.ts).
- **Safety**: the sign-in cookie is HttpOnly, Secure and SameSite=Lax, and the server accepts a save only from a page on the same site. Only the site's own Vercel addresses (and `APP_HOSTS`) are trusted as places to return to after signing in.
- **Scale**: each server instance keeps a pool of at most five database connections through Neon's connection pooler, and the browser waits a moment and sends a burst of changes in one request. A hundred people studying at once are a few requests a second.
- **Backups**: backup and restore as a JSON file that holds everything, including review history, settings, accepted wordings, Library edits and a copy of the content files.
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
- [ ] **3 Circles**: the drawing's layout, the arrow labels (Sin, Repent and believe, Recover and pursue, Go) and the two closing questions were chosen by Claude. From your ten-step walkthrough, once its seven labels are known the drawing grows to add the escape lines (Ways we try to escape), how Jesus came down (Philippians 2:6-8), died the death we deserve and rose again, defeating sin and death (1 Corinthians 15:3-4), the man on his knees (Turn away), the crown on Jesus' circle (Make Jesus king) and the man praising (New creation). What to say is three facts cards, chosen and then filled in: steps 1 to 3 (brokenness, God's design, sin), 4 to 6 (the ways we try to escape, the rubber bands, what God made us for) and 7 to 10 (Jesus, repent and believe, the new creation, go). The labels of the pictures and the short forms of what to say were worded by Claude from your walkthrough.
- [ ] **3/3rds**: one sort card from your whiteboard: Look back (Care, Worship, Loving accountability, Vision), Look up (New lesson, Close Bible and retell, Practice, and Communion when the group is a church rather than a Commands of Christ group or a DBS) and Look forward (Set goals, Commission and pray), numbered 1 to 10. Communion's place at the end of Look up and the notes on each part were chosen by Claude.
- [ ] **SWORD**: your four questions (what we learn about God, or the Father's heart; about mankind; examples or commands to follow; examples or commands to avoid), as a sword drawing to label and as an order card. The drawing's arrows (up to God, down to mankind, right to follow, left to avoid) were chosen by Claude.
- [ ] **Bridge to Discipleship**: six numbered drawings from Acts 2:36-42, in order: the cross with a crown, repent, baptism, the Holy Spirit, the promise for you, your children and all whom the Lord calls, and the healthy church circle. The drawings were made by Claude from your sketch: a turn-around arrow for repent, water for baptism, a flame for the Holy Spirit (Acts 2:3) and one circle branching into many for the promise.
- [ ] **Tools by part**: two sort cards, one for Entry, Gospel and Discipleship and one for Church formation, Leadership development and Vision, following the starter deck.
- [ ] **Elder Burger and Appoint Elders**: from the Appoint Elders handout. The drawing (a circle of dots, an open book and an arrow in the filling) was drawn by Claude.
- [ ] **Identity**: from your whiteboard: IDENTITY with an arrow down to a new creation (a stick figure with rays), restored (a crowned world with Jesus coming down, the cross and rising up) and ambassador (a globe), under 2 Corinthians 5:17-21. The arrow down to the middle drawing was added by Claude, and each label's verses are in its note rather than on the drawing, so they fit on a phone.
- [ ] **Oikos Map**: a general version (not your own map): six steps to draw it.
- [ ] **WIGTake**: a general version. What it is ("What's it going to take?": what it will take to reach everyone in an area with the gospel, starting from the brutal facts of lostness, and showing that only multiplication will do it), the two numbers to aim for (below 2% a people group is unreached; at about 10% a belief spreads through a whole society), and the six steps of the math (population, lostness, 2% goal, 10% goal, gospel shares needed, years at today's pace). The wrong answers to choose from were written by Claude.
- [ ] **Brutal Facts**: the four facts to find for an area.
- [ ] **Father's Heart**: Matthew 24:14, 2 Peter 3:8-10 and Romans 15:19-23 as fill-in passages, from the Berean Standard Bible (public domain); swap in your translation if it differs. John 15 and Matthew 6 are in the file as notes but have no card yet.
- [ ] **Four Responses**: a traffic light that grows, from your clarification: what each light means (red, not interested; yellow, interested but not ready; green, ready to believe; the cross, already a believer), then what to do next under each, dragged and then typed. A second card asks where the responses come from, Acts 17:32-34 (BSB): some began to mock him, others said "We want to hear you again on this topic", and some joined him and believed. The meanings' wording, the next steps and the three wrong passages to choose from were chosen by Claude.
- [ ] **Church start** and **Mature church**: from the Handy Guides to Church Start and Mature Church, as hands that grow. Church start is the left hand (1 Who? on the little finger to 5 What? on the thumb), and then each question's passage: the first one your image gives (Who? 1 Corinthians 12:12-31, When? Acts 2:46, Why? 1 Corinthians 10:31, What? Acts 2:36-47), except Where?, whose first passage is also When?'s, so Romans 16:1-5 was chosen by Claude. Mature church is the right hand (1 Head on the thumb to 5 Parts on the little finger), then what is under 1 to 4 (Jesus Christ; Scripture and the Holy Spirit; the priesthood of every believer, elder and deacon; the four Selfs), then the 5 Parts in order. These take the place of Mature church's sort card and 5 Parts order card, and of Church start's order card of the five questions. The hand drawings were made by Claude.
- [ ] **Commands of Christ**: from your card, in its order: Surrender (Mark 8:31-38), Pray (Luke 11:1-13), Follow and fish (Mark 1:14-20), Baptize (Acts 8:26-40; Matthew 28:18-20), Love (Luke 10:25-37; John 14:15), Lord's Supper (1 Corinthians 11:23-34) and Live as church (Acts 2:36-47). A drawing of the card's seven pictures to name, numbered in order, and one facts card per command with its Passage, What?, How? and Practice in the card's order: chosen among the other commands' answers first, then filled in. The order card was dropped, since the numbered drawing already asks the order.
- [ ] **Four Phases of Multiplication**: not found under this name; seeded with the 4 Stages of a Movement.
- [ ] **15-second testimony**: from your whiteboard. The drawing drills its shape: the intro (There was a time in my life…), two words for life before Christ, one about meeting Jesus, two words for life after, and the closing question (Do you have a story like that?). Your own five words are still to add: take the `#` marks off the template at the end of `content/tools/04-15-second-testimony.txt` and put in your words, or in the Library add a diagram with the 15-second testimony drawing.
- [ ] **Church Circle**: a facts card for what its marks mean (a dotted circle, not yet a church; a solid circle, committed to being a church; a symbol inside, the group practises that element; a symbol outside, not yet). Its elements and their symbols stay in the file as an outline with no card yet.
- [ ] **Generational mapping**: a facts card for reading the map: a church started by a G1 church is G2, a line between two circles means one church started the other, and a church planting movement is 100 churches, 4 generations and multiple streams. The wrong answers were written by Claude. What each circle records stays in the file with no card yet.
- [ ] **No exercise yet**: 5 T's and Precision Harvesting keep their outlines but make no cards. Add an order, groups, diagram, facts or fill-in block, or `@options flashcards`, to practise them.

## Files

- [`content/tools`](content/tools): one file per tool.
- [`src`](src): the app. `content` parses the files, `cards` turns them into cards, `matching` grades answers, `scheduling` runs FSRS, the exercise levels, sessions and the Today outlook, `storage` holds the progress format and backups, `account` signs in and saves progress to the account, `diagrams` places the labels on each drawing, and `screens` and `components` are the interface.
- [`server`](server) and [`api`](api): the server function: sign-in, the database tables and reading and writing progress.
- [`tests`](tests): automated checks, including every check listed at the end of PROMPT.md, the order, sort, diagram, facts and fill-in grading, the typed stages, saving progress and the server's checks.
- [`PROMPT.md`](PROMPT.md): the full build prompt for the first version.
- [`DESIGN.md`](DESIGN.md): why the app works this way, the research behind it, and where each tool's content came from.
