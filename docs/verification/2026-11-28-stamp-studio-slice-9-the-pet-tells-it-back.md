# 2026-11-28 — Stamp Studio slice 9, The pet tells it back (PR #2389)

**Changed:** Stamp Studio (dive slice 9): after the green arrow at levels 5, 6, 12 and 13 (plan flag `tell`), the pet says what it sees, built by `tellBack` in `tell.ts` from the stamps ("I see two stars and a pink cow! The biggest is a pink cow!"). The round's finish waits until the sentence has been said. New slotted voice lines `stamp.tell` and `stamp.tellbig`, so device speech; new `tell.test.ts` and two cases in `finish.test.ts`.
**Ran:** `npx vitest run src/games/stamp-studio` (115 pass, including 2000 random pictures with every spoken fact parsed back and checked against the data); typecheck clean; scripted play of levels 5, 6, 12, 13 at phone size (390 x 844), each finished with a sticker and a tell-back sentence.
**Not run:** the full `npm test` suite (left to PR CI) and Kokoro voice clips (the lines are slotted, so device speech is the fallback); how composed sentences sound in device speech is unchecked.
