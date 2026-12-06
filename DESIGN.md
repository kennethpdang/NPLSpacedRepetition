# Design notes

How the review method was chosen, the research behind it, and where the starter deck's content came from.

## The problem

Three common flashcard formats fail for this material:

- **Typing answers word for word** is too slow to keep up daily, and paragraph-length answers grow with every tool added.
- **Multiple choice** turns into recognizing an answer's look without being able to produce it.
- **Saying the answer aloud, then ticking a checklist** removes the typing but doubles the time per card, and self-grading is unreliable.

## Decisions

1. **Recall, never recognition.** Every card makes you produce the answer, and nothing shows answer options. Choosing from options takes less retrieval effort than producing an answer (Kang, McDermott & Roediger, 2007). Short-answer practice beat multiple-choice practice on later tests in several studies (Butler & Roediger, 2007; McDaniel, Roediger & McDermott, 2007), although others have found the two formats closer (Smith & Karpicke, 2014).
2. **Typed key words, graded automatically.** For definition-like material, typing an answer beat retrieving it silently (Tauber et al., 2018). Typing only key words keeps a card to about 10 seconds, and a fixed answer key lets simple rules do the grading. That also removes self-grading, which is slow and generous: learners tend to give themselves credit for wrong or partial answers (Rawson & Dunlosky, 2007; Dunlosky et al., 2011).
3. **One fixed answer per card.** Each answer is a short list in its official wording, so what you retrieve and how it is scored are the same every time.
4. **Small cards from outlines.** Each branch of a tool's outline becomes one card of at most 7 items, so a big tool means more cards, never longer ones. Explanations are notes you read after answering and never type.
5. **Verbatim only where wording matters.** Verses and the 15-second testimony use first-letter typing, a common Scripture-memory method that costs one keystroke per word and can be checked exactly. Bible references get their own short cards.
6. **Spacing and relearning.** Practice testing and distributed practice were the only two techniques rated high utility in Dunlosky et al.'s 2013 review. A missed card is relearned in the same session and again in later sessions, a pattern called successive relearning (Rawson & Dunlosky, 2022). FSRS schedules each card from its automatic grade, aiming at 90% retention by default.
7. **Content as plain text.** Tools live in outline files separate from review history, so they can be edited, reviewed and versioned like code.

## Considered and dropped

- **Speaking or drawing answers and checking them off yourself.** Closer to real use, but too slow, and self-scores run high.
- **Fading cues** (text that loses words each round). They help when material is hard to learn (Fiechter & Benjamin, 2018), but first-letter typing does the job faster and can be graded automatically. A trace survives in the hint button.
- **Graded teach-backs and drawings.** Kept only as an optional, ungraded weekly reminder; fluency at teaching a tool comes from using it with people.

## Content sources

Every seeded tool starts as "unverified". Entries the original prompt left blank ([MINE]) were filled in when the app was built: from your clarifications and the Church Start, Mature Church and Appoint Elders handouts where those exist, otherwise with a general version chosen by Claude and marked as such in the file's `@source` line. Only your own 15-second testimony is still blank.

| Tool | What the starter deck uses | Source | Status |
|---|---|---|---|
| Four Fields | Empty, seeded, growing and harvest fields; the five parts | Shank, *Four Fields of Kingdom Growth*; NPL training glossary | Seeded |
| Oikos Map | Six steps to draw it, five circles of relationship, what "oikos" means | General version chosen by Claude | Seeded, to confirm |
| 15-second testimony | Before, how I met Jesus, now, closing question | East-West example | Frame seeded; your testimony still blank |
| 3 Circles | Drawing order and arrow labels; two closing questions | NPL adaptation in *Mission Frontiers*; questions chosen by Claude | Seeded, to confirm |
| Four Responses | Red, yellow and green light, already a believer, with follow-ups and scenario questions | Everywhere2Everywhere article; your clarification | Seeded |
| 3/3rds | Look Back, Look Up, Look Forward and their parts | T4T Three Thirds process | Seeded |
| SWORD | Sin, promise, example, command | NPL training glossary | Seeded |
| Commands of Christ | Seven commands with a verse and a story each | George Patterson's seven commands, chosen by Claude (lists differ: 7 in one booklet, 9 in the glossary) | Seeded, to confirm |
| Church Circle | Dotted vs solid circle; symbols inside vs outside; nine elements with symbols and Acts 2 verses | Steve Smith, "The Bare Essentials of Helping Groups Become Churches"; elements chosen by Claude | Seeded, to confirm |
| Mature church (right hand) | 1 Head, 2 Authorities, 3 Servant Roles, 4 Selfs, 5 Parts of Kingdom Multiplication (Go, Gospel, Grow, Gather, Guide), with references | Handy Guide to Mature Church (your handout) | Seeded |
| Church start (left hand) | Who, When, Where, Why and What, with references | Handy Guide to Church Start (your handout) | Seeded |
| MAWL | Model, Assist, Watch, Launch | NPL training glossary | Seeded |
| Generational mapping | What each church circle records; generations and movement questions | General version chosen by Claude from GenMapper practice | Seeded, to confirm |
| Father's Heart | Matthew 24:14, 2 Peter 3:8-10 and Romans 15:19-23 around the heart; John 15 and Matthew 6 beneath; verse text | Your description; Berean Standard Bible (public domain) | Seeded |
| Brutal Facts | Four facts to find for an area | General version chosen by Claude | Seeded, to confirm |
| WIGTake | "What's it going to take?"; the math from lostness to the 2% and 10% goals; a calculator for showing others | WIGTake Resources; your clarification | Seeded |
| 5 T's | Target, Tools, Teaming, Training, Tracking, with a key question each as notes | Multiplying Disciples; questions chosen by Claude | Seeded, to confirm |
| Precision Harvesting | Hard sayings, parables, lordship issues | "Leadership filters of Jesus", as summarized by Movements in America | Seeded, to confirm |
| Four Phases of Multiplication | Unreached, movement, formalizing, institutional | Not found under this name; nearest match below | Seeded, to confirm |
| Bridge to Discipleship | Six next steps from Acts 2:36-42 | Your wording | Seeded |
| FATR | Faithful, Available, Teachable, Reproducing; 2 Timothy 2:2 | Multiplying Disciples; one sermon uses "Reproducible" | Seeded |
| Elder Burger | Jesus is head; manage God's household, hold firmly to Scripture, encourage people to obey; elders; plus Appoint Elders requirements and steps | Appoint Elders handout (yours) | Seeded |

The nearest matches for "Four Phases of Multiplication" are the **4 Stages of a Movement** (unreached, movement, formalizing, institutional; Smith, Mims & Stevens, 2015) and the **3 Phases of Movement** in the e3 and NPL materials (multiplication of churches, pastoral development, doctrinal development).

## References

### Research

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
