# Block Tower

<!-- generated: from src/games/block-tower; edit the text below the end mark (npm run game-docs) -->

**ID:** `block-tower` · **Land:** Tinker Lab · **Ages:** lap–school · **Challenge:** space · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** stacking, measuring height, comparing, balance

| Band | Levels, easiest first |
| --- | --- |
| lap | 1–2 |
| toddler | 2–3 |
| preschool | 3–4 |
| pre-K | 4–5 |
| school | 5, 7, 6, 8, 9 |

| Level | Plays like |
| --- | --- |
| 1 | Tap to stack blocks, then knock the tower down |
| 2 | Stack until the tower is as tall as a friend, then knock it down |
| 3 | Build up to the flag (3 to 6 blocks), then ring the bell |
| 4 | Compare with Duck's tower: just as tall, one block taller, or one shorter |
| 5 | Which tower will stand? Guess, then let go and see (a guess is never wrong) |
| 6 | Stack blocks out past the table edge to touch the star without tipping |
| 7 | Mend the leaning tower: move the top block so it stands, then let the ropes go |
| 8 | A block behind helps: put the last block on top so the tower touching the star stands, then let the ropes go |
| 9 | Take one away: pull out a spare block so the tower still stands and still touches the star, then let the ropes go |

<!-- end generated -->

**Starts as:** tap anywhere to stack six blocks, then knock down two towers

**Grows into:** tap anywhere for three friend-height towers, up to the numbered kite flag, three distinct reference heights, as tall as Duck's (or one taller or shorter), three unscored predictions of which leaning tower will stand, freely replayable observations and explicit Continue, then two standing stacks reaching a star past opposite table edges in seeded order, one settled block at a time, then two leaning towers held by ropes that she mends by moving only the top block, then two towers on the table that touch the star but would tip off, held by ropes, which she holds down with one more block put behind the edge, then two towers where she takes out a spare block and lets the ropes go

## Design notes

*After stacking blocks, Jenga and Art of Balance.* Stacking and knocking down, with one explicit balance rule: a block stays up when the middle of it and everything on top is over the block below, and not on its edge (`topples` in `logic.ts`; positions are in eighths of a block, so checks are exact). Levels: tap anywhere to stack six and tap to tumble (lap); tap anywhere to stack as tall as a friend, then tap again to knock it down (no basket or removal here); build up to a kite flag with a matching numeral and countable dots from a basket, tap the tower to take the top off, and ring the bell (too short or too tall is a miss, two bring counting together; a too-tall top block glows only from the second miss, since 2026-11-24 per the 2026-10-23 decision); compare with Duck's tower (as tall, one taller, one shorter); tap which of two leaning towers will stand; the ropes release automatically (either prediction is unscored; fallen outlines show the unsupported group's middle at or past its supporting edge, and the survivor's green line shows support. At result, the round arrow watches the identical release again and the forward arrow continues; the third Continue finishes once); and reach: drag blocks onto a table so one touches a star line past its edge without toppling (two blocks to half a block out, then three to five eighths; one task reaches left and the other right, in seeded order). A topple, or a full stack short of the star, is an unscored experiment (since 2026-11-23, per the 2026-10-23 decision), explained with the middle line; two bring a glowing place for the next block (found by searching every slot) or a glow on the top block to take off. The stars were chosen by counting solutions: one block alone can never reach either. Levels 3–4 draw three distinct reference heights from a seeded shuffled 3–6 deck, without reroll exhaustion; level 4 includes all three relations (targets 2–7). The comparison is to the tower, not Duck’s body. Each sticker round contains two knockdowns at 1, three friend-height knockdowns at 2, three bell-checked tasks at 3–4, three explicitly continued prediction/observation pairs at 5, or two standing star-reaching stacks at 6. At 5 a seeded authored seven-pair pool supplies three distinct clear contrasts for pre-K, or two distinct clear pairs then one equal-reach/different-support pair for school. Mirroring and survivor sides each use a balanced three-value bag; both towers share colors, and every presentation choice is frozen on replay. Replays write no progress. At 6 the top block can be moved or returned to the tray. Drop previews, hints and the demonstration share the -12..8 canonical outward eighth-width slots, reflected about the active table edge before snapping; another pickup waits for landing and its result. A cancelled drag returns to the tray without a miss, and lifting clears the old help position. Off-screen play uses blocks or cups on the floor.


**The friend's cheer never holds the knock (U7 fix batch 23, 2026-11-12).** Level 2's `tower.as-tall` starts as the friend cheers and the knock opens at once; `tower.knock` waits for it or the guide, or is dropped when she knocks (its crash cuts the cheer). Level 1 is unchanged.

**Level 7, Mend the leaning tower (2026-11-22).** School order is `[5, 7, 6]`. Two authored tasks (one three-block, one four-block, leaning opposite ways, seeded) hang from a beam by ropes; she drags only the top block along the one below (`mendDomain`), then taps let go. A tumble or a stand is an experiment: misses are always 0, undo and watch again are free, Try again keeps her slot, and the hint glows one valid slot (`mendHint`) after two tumbles, counted once per task. Departure from the definition: T3 is `[0,3,9]` (window 0 to 4, hint 2), because `[0,4,5]` has a base that falls on its own. A repeat let go at the same failed slot after Try again counts as another trial, and moving back to the dealt slot clears the undo history. Level 6 follows the same experiment rule since 2026-11-23.

**Level 8, A block behind helps (2026-11-28).** School order is `[5, 7, 6, 8]`. Two authored held towers on level 6's table, always W4 (`[2,0,-1]`, star 6) then W3 (`[1,0]`, star 5), one reaching each way in seeded order; the bottom block alone touches the star, and the held blocks tip off the table on their own. She drags the last block from the tray onto the top (a drop outside level 6's forgiving region, or a cancelled drag, returns it), slides it, and lets go. Only places behind the edge stand (W4 −4 to −2, W3 −3 to −2); farther out tips the tower off the table, too far back slides blocks off the jutting block. Level 7's trial, buttons and accounting carry over through a shared `RopeTrial` (no misses; one counted hint after two tumbles, glowing `weightHint`); `weightSlots` searches final arrangements within a budget and throws past it. The buttons sit 530 above the floor for this mode (`weightButtons`), and the star sits just above the held blocks rather than above all four (a departure from the definition) so it clears their captions. The three new lines use the unrendered `towerweight` prefix, so they play with device speech until a session renders them under `tower`.

**Level 9, Take one away (2026-11-29).** School order is `[5, 7, 6, 8, 9]`. Tap a colored side tab to lift its block to the tray and close the gap. A second tab swaps the removal, and Undo restores the previous choice or the full tower. Tasks S3 and S4 reach opposite ways in seeded order and each accept two removals. The shared rope trial checks the shortened tower's support and reach. Watch again repeats a release for free, Try again restores the held tower with the same block out, and two unsuccessful releases earn one counted hint on that task. The hint is spoken when Try again shows the glowing tab and block. Two standing towers that still touch the star finish one sticker round with zero misses. The table, tabs and controls sit higher in portrait to clear the caption bubble. The shortfall marker, failed support edge and standing middle line follow rotation. New `towerspare` lines use device speech like level 8.
