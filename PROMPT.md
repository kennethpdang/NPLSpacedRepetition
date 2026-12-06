# Build a spaced-repetition trainer for e3 / No Place Left tools

## Goal

Build an app that helps me memorize the disciple-making and church-planting tools taught by e3 Partners and No Place Left (NPL). Choose the technology yourself. What matters to me is how reviewing works, described below. If something is unclear, ask me up to five questions before you build; otherwise make a sensible choice and tell me what you chose.

## Rules that shape everything

- I have little time each day. A typical card should take about 10 seconds.
- The app grades every answer by itself. I never tick, rate or grade my own answer.
- Every card has one fixed answer, so I retrieve the same thing each time and it is scored the same way each time.
- Answers are short. I type key words, never sentences. The only exceptions are the exact-text and reference cards below.
- No multiple choice, true/false or any other format that shows me the answer before I produce it.
- Adding a tool must never make cards longer, only more numerous.

## Card type 1: list recall (most cards)

- A card is a prompt plus a fixed list of at most 7 answer items. Each item is a short phrase in its official wording, for example "Sin to avoid".
- I type what I remember into one ordinary text box, as key words in any form ("sin, promise, example, command"), and press Enter. Use a normal text field so that phone dictation works in it.
- The app shows the result at once: a score such as "2 / 4 recalled", then every item in its official wording with a tick or a cross, and for an ordered list whether my order was right.
- An item can carry a note, a longer explanation. Show it under the item in the result. Notes are never typed.

Matching rules (fixed rules, no AI):

- Ignore case, punctuation and these words: a, an, the, of, and, or, to, is, are, be, as, for, in, on, at, by, with, this, that, these, those, it. Keep up, off, no and not as real words, because items such as "Look Up" depend on them.
- Treat plural and verb endings as the same word. Allow one wrong letter in words of five letters or more.
- An item's key words are the words it does not share with the other items on the same card; if it has none, all of its remaining words are key words.
- Precision is set per card. "Keyword" (the default): an item is recalled when any one of its key words appears in my answer. "Phrase": all of its key words must appear.
- I can give any item extra accepted wordings.
- For an ordered list, the order in which I typed the recalled items must match the official order.
- Show the words that matched nothing as "not recognized". One tap on such a word lets me accept it as a wording for an item I pick; one tap on a tick lets me reject a wrong match. Either correction is saved for the future and re-grades the card.

## Card type 2: question with a keyed answer

For definitions, meanings and short scenarios. It works exactly like list recall: a question, and a fixed list of answer items matched by key words. Example: "He is interested but not ready to believe. Which response is this, and what do I do next?" with the items "Yellow light", "Go back", "Discovery Bible study".

## Card type 3: exact text (only where wording must be word-perfect)

For Bible verses, my 15-second testimony and anything else I mark as exact.

- I type only the first letter of each word. A correct letter reveals the word. A wrong letter marks the word as missed and reveals it.
- Split a long passage into cards of at most about 25 words, by verse or sentence, and add one whole-passage card once every part has been learned.

## Card type 4: Bible reference

- Every tool or item that carries a Bible reference, and every exact-text Bible passage, also gets a reference card: it shows the tool, the item or the passage's opening words, and I type the reference.
- Accept common abbreviations of Bible book names, ignore spacing, and treat any dash as a hyphen.
- When all of a tool's item references are in one chapter, each item's reference card names the chapter and I type only the verse number (for example "38" for Acts 2:38). References on tools and passages are always typed in full.
- Introduce a reference card after the card it belongs to.

## Grading (automatic, three grades)

List and keyed cards:

- Good: every item recalled, in the right order where order matters, without a hint.
- Hard: every item recalled, but out of order or with a hint.
- Again: any item missed.

Exact-text cards: Good at 95% of words or better, Hard at 85% or better, otherwise Again.

Reference cards: Good when right without a hint, Hard when right with a hint, otherwise Again.

A Hint button shows the number of items and their first letters; on a reference card it shows the book name, or the first digit when only the verse is asked. Do not use an Easy grade.

## Entering content: one outline per tool

I add a tool by typing or pasting an indented outline. Each line is one answer item in its official wording. On the same line, `|` adds an accepted alternative wording, `{note: ...}` adds a note and `{ref: ...}` adds a Bible reference. A line with lines beneath it is marked `(ordered)` when order matters. Two examples:

```text
3/3rds (ordered)
    Look Back (ordered)
        Care
        Worship
        Accountability
        Vision
    Look Up
        New lesson
    Look Forward (ordered)
        Practice
        Set goals and pray
```

```text
FATR (ordered) {ref: 2 Timothy 2:2}
    Faithful {note: does what they say they'll do}
    Available {note: makes time to be invested in}
    Teachable {note: takes correction}
    Reproducing | reproducible {note: passes on what they learn}
```

From an outline the app generates:

- One list card for every line that has lines beneath it: "3/3rds: name the three parts in order", "3/3rds, Look Back: name the four parts in order", and so on.
- One reference card for every line that carries a reference (card type 4).
- Optional per tool, off by default: "what comes next?" cards for ordered lists, and reverse cards such as "Accountability belongs to which part of 3/3rds?".
- If a line has more than 7 lines beneath it, ask me to group them; until I do, split them into consecutive cards.

Keyed questions and exact texts are added through their own short forms.

Keep all content (tools, items, notes, references, keyed questions and exact texts) in plain-text files in this outline format, extended as needed for keyed questions and exact texts, and separate from my review history, so that I can edit the content and keep it under version control. When content changes, keep the review history of every card that still exists, and treat a card whose items were added or removed as new. I can edit, suspend or delete any card, and export and import everything, review history included, as a backup file.

## Scheduling

- Schedule each card separately with FSRS (Free Spaced Repetition Scheduler) from the automatic grade, with desired retention at 90% by default and adjustable from 80% to 95%. If FSRS is not practical, use SM-2 and tell me.
- A new card is shown once with its answer, then tested straight away.
- A card graded Again comes back later in the same session until it is graded Good or Hard. Only then is it scheduled for another day.
- Introduce a tool from the top: its top-level card first, then the cards beneath it.
- A session shows due reviews first, then new cards, with tools mixed. Defaults: 5 new cards a day and a soft limit of 10 minutes, both adjustable. Show the card count and estimated minutes before I start.
- If I miss days, cap the session and show the cards most at risk first. Never present the whole backlog at once.
- Flag any card failed four or more times and suggest splitting it.

## Starter deck

Seed the content files with the tools below so that the app works on the first day. Mark every seeded tool "unverified" until I confirm it or replace it with my team's wording.

Notation, compressed onto one line per tool: items are separated by semicolons; square brackets hold the items beneath the item before them; `|`, `{ref: ...}` and `{note: ...}` work as in the outline format; [MINE] means create it empty for me to fill in, and do not invent content.

1. Four Fields, the fields (ordered) {ref: Mark 4:26-29}: Empty field; Seeded field; Growing field; Harvest field.
2. Four Fields, the five parts (ordered): Entry; Gospel; Discipleship; Church formation; Leadership development.
3. Tools by part, one list card each: Entry [Oikos Map]; Gospel [15-second testimony; 3 Circles; Four Responses]; Discipleship [Bridge to Discipleship; 3/3rds; Commands of Christ; SWORD]; Church formation [Church Circle; Church start; Mature church]; Leadership development [MAWL; Generational mapping; 5 T's; Precision Harvesting; FATR; Elder Burger]; Vision [Father's Heart; Brutal Facts; WIGTake].
4. Oikos Map: [MINE].
5. 15-second testimony, the frame (ordered): Life before Jesus; How I met Jesus; Life now; Closing question. My own testimony (exact text): [MINE].
6. 3 Circles (ordered, in drawing order): Brokenness; God's design; Sin; Jesus; Repent and believe; Recover and pursue | grow; Go. Closing questions (exact text): [MINE].
7. Four Responses: Red light [move on; keep praying]; Yellow light [go back; discovery Bible study | DBS]; Green light [baptize; short-term discipleship; train to share]; Already a believer [cast vision; train to share].
8. 3/3rds: as in the first outline example above.
9. SWORD, the four questions (ordered): Sin to avoid; Promise to claim; Example to follow; Command to obey.
10. Commands of Christ (ordered): [MINE]. Give each command its command verse as a reference and its story passage as a note.
11. Church Circle {ref: Acts 2:36-47}, keyed questions: a dotted circle means a group that is not yet a church; a solid circle means it has committed to being a church; a symbol inside the circle means the group practises that element; a symbol outside means it does not. The elements: [MINE].
12. Mature church, the right hand (ordered): 1 head [Jesus]; 2 authorities [Word; Spirit]; 3 servants [elder; deacon; every believer | priest]; 4 marks of maturity [self-governing; self-supporting; self-reproducing; self-correcting]; 5 functions [MINE].
13. Church start, the left hand: [MINE].
14. MAWL (ordered): Model; Assist; Watch; Launch | leave.
15. Generational mapping: [MINE].
16. Father's Heart (exact text): Matthew 24:14; 2 Peter 3:8-10; the verse text in my translation: [MINE].
17. Brutal Facts: [MINE].
18. WIGTake, keyed question: what the letters stand for is "What's it going to take". My end-vision statement (exact text): [MINE].
19. The Strategy Coordinator's 5 T's: Target; Tools; Teaming; Training; Tracking. The key question for each: [MINE].
20. Precision Harvesting: [MINE].
21. Four Phases of Multiplication: [MINE].
22. Bridge to Discipleship, next steps for new believers (ordered) {ref: Acts 2:36-42}: Jesus is King and Messiah | Lord and Christ {ref: Acts 2:36}; Repentance | repent {ref: Acts 2:38}; Baptism | baptize {ref: Acts 2:38}; Holy Spirit {ref: Acts 2:38}; This promise is for you and all those far off {ref: Acts 2:39}; Gathering as church {ref: Acts 2:42}.
23. FATR: as in the second outline example above.
24. Elder Burger: [MINE].

## Screens

- Today: reviews due, new cards, estimated minutes, Start.
- Review: prompt, text box, result. Large text, usable with one hand on a phone, Enter to submit and to continue.
- Progress map drawn as the Four Fields diagram: each tool sits in its part, with the vision tools around the edge, and shows how many of its cards are currently strong. Selecting a tool lists its weakest items.
- Library: add and edit outlines, keyed questions, exact texts and accepted wordings.
- Settings: desired retention, daily limits, session length, backup and restore.

Progress must be saved between sessions.

## Optional, only after everything above works

- A reference picture per tool, shown in the result.
- A weekly, ungraded rehearsal reminder: pick one fully learned tool and ask me to draw it or teach it to someone; I tap Done.
- A daily reminder.

## How I'll judge the result

- On the SWORD card, typing "Avoid sin and examples to" scores 2 / 4, with "Sin to avoid" and "Example to follow" ticked.
- On the top 3/3rds card, typing "up back forward" recalls all three, reports the order as wrong and grades Hard.
- On the Bridge to Discipleship card, typing "king repent baptism spirit promise church" scores 6 / 6 in the right order.
- On the Bridge to Discipleship reference card for Baptism, typing "38" is accepted.
- The word "as" never ticks "Gathering as church".
- I am never asked to tick, rate or grade anything. The only manual actions are the two one-tap corrections.
- No card asks for more than 7 items or about 25 words.
- Pasting an outline creates its cards with no further steps.
- Editing a content file keeps the review history of every card that still exists.
- A card graded Again returns in the same session.
- Nothing ever shows me answer options to pick from.
- Seeded tools show as unverified until I confirm them.
