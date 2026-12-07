# Design notes

How the review method was chosen, the research behind it, and where the starter deck's content came from.

## The problem

Three common flashcard formats fail for this material:

- **Typing answers word for word** is too slow to keep up daily, and paragraph-length answers grow with every tool added.
- **Multiple choice** turns into recognizing an answer's look without being able to produce it.
- **Saying the answer aloud, then ticking a checklist** removes the typing but doubles the time per card, and self-grading is unreliable.

The first version answered with one format for everything: type a few key words of each list. In use, that made every tool the same kind of card, and it helped memory less than hoped. The second version matches the exercise to the material instead.

## Decisions

1. **Match the exercise to the material.** Lists whose order matters become order exercises: tap the items into numbered slots. Lists that fall into parts become sort exercises: the parts are given, and each item goes into its part. Tools that are drawn when taught become drawings to label: type each label in its place. Verses and set sentences become fill-in texts: type the missing words. The drawings follow the pictures drawn when teaching, so labelling them rehearses the picture you will actually use.
2. **Produce the answer where it counts.** Labels and missing words are typed from memory, and nothing offers answer options to choose from. Choosing from options takes less retrieval effort than producing an answer (Kang, McDermott & Roediger, 2007). Short-answer practice beat multiple-choice practice on later tests in several studies (Butler & Roediger, 2007; McDaniel, Roediger & McDermott, 2007), although others have found the two formats closer (Smith & Karpicke, 2014). For definition-like material, typing an answer beat retrieving it silently (Tauber et al., 2018). Order and sort exercises are the exception: they show the items and test their order or their groups.
3. **Fading cues for texts.** A fill-in card hides more words as it gets stronger (a quarter at first, then 40%, 55%, 70%, 85% and every word) and shows more again after a miss. Reducing the cues over successive attempts keeps early retrieval successful while making later retrieval harder, and in the lab it improved memory where plain testing did not (Fiechter & Benjamin, 2018). That study faded cues within one sitting; here each review is one step.
4. **Harder as it gets stronger.** An order or sort card mixes in one item from another list after each Good review, up to three, so a well-known list still takes thought: you must also decide which items belong. The extra items come from the same tool first, then from the same part of the Four Fields.
5. **Graded automatically.** Every exercise has a fixed answer key, so simple rules grade it: no mistakes is Good, one slip is Hard, more is Again. That removes self-grading, which is slow and generous: learners tend to give themselves credit for wrong or partial answers (Rawson & Dunlosky, 2007; Dunlosky et al., 2011).
6. **Small cards.** An order card holds at most 7 items, a sort card about 12 in small groups, and a fill-in card one line of text, so a big tool means more cards, never longer ones. Explanations are notes you read after answering and never type. A drawing that grows (decision 10) is the one card that gets bigger, and only in steps of at most 12 new labels and details, once the step before is known.
7. **The structure of a tool, not just its list.** A tool taught as parts is drilled as parts. Recited as one flat sequence, the 3/3rds gathering was too easy and did not say which third each step belongs to; as a sort card, Look back, Look up and Look forward are given and the eight steps go into them. The 15-second testimony is drilled as its shape (two words before Christ, one about meeting Jesus, two after) rather than four headings, and 3 Circles adds Jesus coming down and rising again, defeating sin and death. Words learned in their categories, laid out as a hierarchy, were recalled far better than the same words in a random order (Bower et al., 1969).
8. **Spacing and relearning.** Practice testing and distributed practice were the only two techniques rated high utility in Dunlosky et al.'s 2013 review. A missed card is relearned in the same session and again in later sessions, a pattern called successive relearning (Rawson & Dunlosky, 2022). FSRS schedules each card from its automatic grade, aiming at 90% retention by default.
9. **Content as plain text.** Tools live in files separate from review history, so they can be edited, reviewed and versioned like code. Outlines that have no exercise yet stay in the files as reference.
10. **Cards that grow.** A tool is learned in layers: first its shape, then what each part holds. A card that asks only for the shape soon becomes too easy to be worth its review, and one that asks for every layer at once is too much to start with. So a drawing can grow. Mature church starts as the five fingers of the right hand. Once they are known, it asks for the five fingers and what is under four of them (1 Head: Jesus Christ; 2 Authorities; 3 Servant roles; 4 Selfs), and once that is known, for the 5 Parts in order as well. Church start grows the passage for each question, and 3 Circles adds Jesus coming down and rising again. A stage counts as known after no mistakes on two different days in a row; a new card comes back about two days after its first review, so that means it held across a gap. Each stage is a card of its own: it starts with the short intervals of a new card, and the stage it grew from stops coming up, so new details are never scheduled as if they were as well known as the labels. Each stage asks again for the labels, which are quick once known, so they keep being practised. The details are dragged under their labels rather than typed, since typing a dozen or more answers on a phone would make the review too slow, and with them laid out under their labels the tool is practised as the hierarchy it is (Bower et al., 1969).

## Considered and dropped

- **Typed key words for every list**, the first version's main card. Quick to grade, but it made every tool the same kind of card and helped memory less than hoped. It is now off by default; `@options flashcards` brings it back for one file.
- **Dragging items into order.** For one list, tapping each item into the next empty slot is quicker and easier on a phone. Sorting is different, since an item can go into any group: there you drag it, or tap it and then its slot.
- **Speaking or drawing answers and checking them off yourself.** Closer to real use, but too slow, and self-scores run high. A freehand drawing cannot be graded automatically; labels on a fixed drawing can.
- **Graded teach-backs.** Kept only as an optional, ungraded weekly reminder; fluency at teaching a tool comes from using it with people.
- **Separate cards for each layer from the start**, as Mature church had: a sort card of what is under each finger and an order card of the 5 Parts, beside the hand. They could come up before the hand was known, nothing tied them to the hand, and the hand card stayed as easy as ever.
- **One card that changes in place as it grows.** Simpler to show, but FSRS would carry the long interval the smaller card had earned over to details never practised, and its history would no longer say what was remembered.
- **Typing every detail.** Twenty typed answers on one card is too slow for a daily review on a phone.
- **Growing 3/3rds now.** It already went from three headings to its ten parts, as one sort card. Its next layer, the questions asked in Loving accountability and Set goals, should come in your team's own wording, so it waits for that.

## Content sources

Every seeded tool starts as "unverified". Entries the original prompt left blank ([MINE]) were filled in when the app was built: from your clarifications and the Church Start, Mature Church and Appoint Elders handouts where those exist, otherwise with a general version chosen by Claude and marked as such in the file's `@source` line. Only your own 15-second testimony is still blank: a template for your five words is at the end of its file.

"Kept as reference" means the lines are in the tool's file but make no cards unless the file has `@options flashcards`.

| Tool | What the starter deck uses | Source | Status |
|---|---|---|---|
| Four Fields | Two drawings: the five parts, and the four field names | Shank, *Four Fields of Kingdom Growth*; NPL training glossary; layout from your mockup | Seeded |
| Tools by part | Two sort cards: each tool into its part of the Four Fields (Entry, Gospel and Discipleship; then Church formation, Leadership development and Vision); the outline kept as reference | PROMPT.md starter deck | Seeded |
| Oikos Map | Six steps to draw it, in order; five circles of relationship and what "oikos" means, kept as reference | General version chosen by Claude | Seeded, to confirm |
| 15-second testimony | Its shape as a drawing to label: the intro (There was a time in my life), life before Christ, meeting Jesus, life after and the closing question (Do you have a story like that?); the frame as fill-in; a template for your own five words | Your whiteboard; East-West example | Frame seeded; your five words still blank |
| 3 Circles | Drawing with seven labels that grows to add Jesus coming down and rising again, defeating sin and death; the drawing order; two closing questions as fill-in | NPL adaptation in *Mission Frontiers*; your feedback; layout and questions chosen by Claude | Seeded, to confirm |
| Four Responses | Red, yellow and green light and already a believer, each with its next steps, as fill-in; scenario questions kept as reference | Everywhere2Everywhere article; your clarification; next steps chosen by Claude | Seeded, to confirm |
| 3/3rds | One sort card: Look back (Care, Worship, Loving accountability, Vision), Look up (New lesson, Close Bible and retell, Practice, Communion when the group is a church) and Look forward (Set goals, Commission and pray), numbered 1 to 10 | Your whiteboard and feedback; T4T Three Thirds process; communion's place and the notes chosen by Claude | Seeded, to confirm |
| SWORD | A sword drawing with an arrow for each question (God, or the Father's heart; mankind; examples or commands to follow; to avoid), and the four questions in order | Your four questions; arrows chosen by Claude | Seeded, to confirm |
| Commands of Christ | The seven commands in the card's order (Surrender, Pray, Follow and fish, Baptize, Love, Lord's Supper, Live as church), each with its passage; a drawing of the card's seven pictures to name; each command's passage, What, How and Practice as fill-in | Your Commands of Christ card | Seeded, to confirm |
| Identity | Drawing to label: IDENTITY with an arrow down to a new creation, restored and ambassador; the passage as fill-in | Your whiteboard; Berean Standard Bible (public domain); the middle arrow added by Claude | Seeded, to confirm |
| Bridge to Discipleship | Six numbered drawings to label, in order: cross with a crown, repent, baptism, Holy Spirit, the promise for you and your children, the healthy church circle | Your wording and whiteboard; drawings by Claude | Seeded, to confirm |
| Church Circle | No exercise yet; dotted vs solid circle, symbols inside vs outside, nine elements with symbols and Acts 2 verses, kept as reference | Steve Smith, "The Bare Essentials of Helping Groups Become Churches"; elements chosen by Claude | Seeded, to confirm |
| Church start (left hand) | A left hand to label, from 1 Who? on the little finger to 5 What? on the thumb, that grows to add each question's passage | Handy Guide to Church Start (your handout); hand drawn by Claude; the passage for Where? (Romans 16:1-5) chosen by Claude | Seeded, to confirm |
| Mature church (right hand) | A right hand to label, from 1 Head on the thumb to 5 Parts on the little finger, that grows twice: first what is under 1 Head, 2 Authorities, 3 Servant roles and 4 Selfs, then the 5 Parts (Go, Gospel, Grow, Gather, Guide) in order; the full outline with references, kept as reference | Handy Guide to Mature Church (your handout); hand drawn by Claude | Seeded |
| MAWL | Model, Assist, Watch, Launch, in order | NPL training glossary | Seeded |
| Generational mapping | No exercise yet; what each church circle records and three questions on generations and movements, kept as reference | General version chosen by Claude from GenMapper practice | Seeded, to confirm |
| 5 T's | No exercise yet; Target, Tools, Teaming, Training, Tracking with a key question each, kept as reference | Multiplying Disciples; questions chosen by Claude | Seeded, to confirm |
| Precision Harvesting | No exercise yet; hard sayings, parables, lordship issues, kept as reference | "Leadership filters of Jesus", as summarized by Movements in America | Seeded, to confirm |
| FATR | Faithful, Available, Teachable, Reproducing, in order; 2 Timothy 2:2 | Multiplying Disciples; one sermon uses "Reproducible" | Seeded |
| Elder Burger | Drawing: Jesus is head; manage God's household, hold firmly to Scripture, encourage people to obey; elders. Appoint Elders: what elders must be, as fill-in, and the four steps, in order | Appoint Elders handout (yours); drawing by Claude | Seeded |
| Father's Heart | Matthew 24:14, 2 Peter 3:8-10 and Romans 15:19-23 as fill-in; John 15 and Matthew 6 beneath the heart, kept as reference | Your description; Berean Standard Bible (public domain) | Seeded |
| Brutal Facts | Four facts to find for an area, in order | General version chosen by Claude | Seeded, to confirm |
| WIGTake | "What's it going to take?": the six steps of the math in order, and three key facts as fill-in | WIGTake Resources; your clarification | Seeded |
| Four Phases of Multiplication | Unreached, movement, formalizing, institutional, in order | Not found under this name; nearest match below | Seeded, to confirm |

The nearest matches for "Four Phases of Multiplication" are the **4 Stages of a Movement** (unreached, movement, formalizing, institutional; Smith, Mims & Stevens, 2015) and the **3 Phases of Movement** in the e3 and NPL materials (multiplication of churches, pastoral development, doctrinal development).

## References

### Research

- Bower, G. H., Clark, M. C., Lesgold, A. M., & Winzenz, D. (1969). Hierarchical retrieval schemes in recall of categorized word lists. *Journal of Verbal Learning and Verbal Behavior, 8*(3), 323–343. https://doi.org/10.1016/S0022-5371(69)80124-6
- Butler, A. C., & Roediger, H. L. (2007). Testing improves long-term retention in a simulated classroom setting. *European Journal of Cognitive Psychology, 19*(4–5), 514–527.
- Dunlosky, J., Hartwig, M. K., Rawson, K. A., & Lipko, A. R. (2011). Improving college students' evaluation of text learning using idea-unit standards. *Quarterly Journal of Experimental Psychology, 64*(3), 467–484. https://doi.org/10.1080/17470218.2010.502239
- Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest, 14*(1), 4–58. https://doi.org/10.1177/1529100612453266
- Fiechter, J. L., & Benjamin, A. S. (2018). Diminishing-cues retrieval practice: A memory-enhancing technique that works when regular testing doesn't. *Psychonomic Bulletin & Review, 25*(5), 1868–1876. https://doi.org/10.3758/s13423-017-1366-9
- Kang, S. H. K., McDermott, K. B., & Roediger, H. L. (2007). Test format and corrective feedback modify the effect of testing on long-term retention. *European Journal of Cognitive Psychology, 19*(4–5), 528–558.
- McDaniel, M. A., Roediger, H. L., & McDermott, K. B. (2007). Generalizing test-enhanced learning from the laboratory to the classroom. *Psychonomic Bulletin & Review, 14*(2), 200–206.
- Rawson, K. A., & Dunlosky, J. (2007). Improving students' self-evaluation of learning for key concepts in textbook materials. *European Journal of Cognitive Psychology, 19*(4–5), 559–579.
- Rawson, K. A., & Dunlosky, J. (2022). Successive relearning: An underexplored but potent technique for obtaining and maintaining knowledge. *Current Directions in Psychological Science*. https://doi.org/10.1177/09637214221100484
- Smith, M. A., & Karpicke, J. D. (2014). Retrieval practice with short-answer, multiple-choice, and hybrid tests. *Memory, 22*(7), 784–802.
- Tauber, S. K., Witherby, A. E., Dunlosky, J., Rawson, K. A., Putnam, A. L., & Roediger, H. L. (2018). Does covert retrieval benefit learning of key-term definitions? *Journal of Applied Research in Memory and Cognition, 7*(1), 106–115.
- FSRS (Free Spaced Repetition Scheduler): https://github.com/open-spaced-repetition/fsrs4anki

### Tools

- e3 Partners training resources: https://e3partners.org/training-resources/
- No Place Left tools: https://noplaceleft.net/tools/
- No Place Left leadership toolbox: https://noplaceleft.net/north-american-toolbox/
- NPL training glossary: https://docs.google.com/spreadsheets/d/1JTAXZZwLGF10ImcOJ2VcZDvsrdMf0iio-gBFk_mSuVY/edit
- Nathan and Kari Shank, *Four Fields of Kingdom Growth* (manual): https://steve-addison.squarespace.com/s/4-Fields-Manual-Shank-2015.pdf
- 3 Circles as adapted by NPL practitioners (*Mission Frontiers*): https://www.missionfrontiers.org/issue/article/gospel-tool
- Four responses to the gospel (Everywhere2Everywhere): https://www.everywhere2everywhere.org/articles/four-responses-to-the-gospel
- The Three Thirds process (T4T): https://t4tglobal.squarespace.com/three-thirds-process
- How to share your testimony in 15 seconds (East-West): https://www.eastwest.org/blog/how-to-share-your-testimony-in-15-seconds/
- Commands of Christ booklet (NC Baptists): https://media.ncbaptist.org/wp-content/uploads/commands-of-christ-1.pdf
- Steve Smith, "The Bare Essentials of Helping Groups Become Churches": https://beyond.org/wp-content/uploads/2021/02/The-Bare-Essentials-of-Helping-Groups-Become-Churches-Smith.pdf
- Right Hand Guide to a Mature / Healthy Church (answers): https://docs.google.com/document/d/1O-_Pn2uM2Gmm0Cg3jZPo-APisL0rPjz7/export?format=pdf
- David Garrison, *A Handy Guide to Healthy Churches*: https://churchplantingmovements.com/?p=181
- WIGTake philosophy: https://churchplantingmovements.com/philosophy
- The 5 T's of a Strategy Coordinator: https://multiplyingdisciples.us/what-is-a-strategy-coordinator-their-role-framework-and-impact-in-modern-missions/
- FATR: https://multiplyingdisciples.us/the-leadership-phase-everyone-skips-why-investment-matters/
- Precision Harvesting (NPL document): https://docs.google.com/document/d/1zwa6JDXdA_zBx98zBM8HeLs40EP7GbO237EzF9OO2BY/
- Movements in America, "If You Want To Be A Movement Catalyst, Stop Investing In Non-Multipliers" (precision harvesting filters): https://movementsinamerica.substack.com/p/if-you-want-to-be-a-movement-catalyst
- Berean Standard Bible (public domain): https://bereanbible.com
- Smith, Mims & Stevens, "4 Stages of a Movement" (*Mission Frontiers*, 2015): https://www.missionfrontiers.org/issue/article/4-stages-of-a-movement
- NPL Strategy Coordinator Training, including the Father's Heart sessions: https://noplaceleft.net/strategy-coordinator-training/
