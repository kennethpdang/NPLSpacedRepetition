# NPL Spaced Repetition

A spaced-repetition trainer for memorizing the disciple-making and church-planting tools taught by e3 Partners and No Place Left (NPL): the Four Fields, 3 Circles, 3/3rds, Commands of Christ, MAWL, FATR, the Bridge to Discipleship and more.

**Status:** specification only; there is no code yet. [`PROMPT.md`](PROMPT.md) is the complete build prompt.

## Using the prompt

Paste [`PROMPT.md`](PROMPT.md) into an AI coding assistant, or point one at this repository, and answer the questions it asks before building. A developer can work from the same file. It describes how the app should behave and leaves the choice of technology open.

## How the app will work

- Each card asks for a short, fixed list of at most 7 items, such as the four SWORD questions.
- You type key words from memory into one box and press Enter. A typical card takes about 10 seconds.
- The app grades the answer itself by matching key words against the answer key. You never grade yourself, and there is no multiple choice.
- Verses and scripts that must be word-perfect use first-letter typing: one keystroke per word.
- Tools are written as indented outlines, and every branch becomes its own card, so adding a tool adds cards instead of making cards longer.
- Content lives in plain-text files, so tools can be edited and versioned in this repository.
- FSRS schedules each card. A missed card comes back in the same session until you get it right.

## Files

- [`PROMPT.md`](PROMPT.md): the full build prompt, including the starter deck.
- [`DESIGN.md`](DESIGN.md): why the app works this way, the research behind it, and where each tool's content came from.

## Content still to fill in

The starter deck was assembled from public e3 and NPL training material, so every seeded tool starts as "unverified" until you confirm it against your team's wording. These entries are blank on purpose and need your version:

- [ ] Oikos Map
- [ ] Your 15-second testimony
- [ ] 3 Circles closing questions
- [ ] Commands of Christ, with each command's verse and story passage
- [ ] Church Circle elements
- [ ] Mature church: the five functions
- [ ] Church start (left hand)
- [ ] Generational mapping
- [ ] Father's Heart verse text in your translation
- [ ] Brutal Facts
- [ ] Your end-vision statement (WIGTake)
- [ ] 5 T's: the key question for each
- [ ] Precision Harvesting
- [ ] Four Phases of Multiplication
- [ ] Elder Burger
