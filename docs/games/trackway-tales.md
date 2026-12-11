# Trackway Tales

<!-- generated: from src/games/trackway-tales; edit the text below the end mark (npm run game-docs) -->

**ID:** `trackway-tales` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** evidence, inference, comparing, uncertainty

| Band | Levels, easiest first |
| --- | --- |
| school | 1–5 |
| grown-up | 2–5 |

| Level | Plays like |
| --- | --- |
| 1 | Walk or hop? Two replays; pick the one whose footprints match the mud |
| 2 | Which way? Three replays, two that differ only by the way the toes point |
| 3 | Can we tell? A puddle hides the middle; one card fits, or two leave the same marks and Can't tell is right |
| 4 | A turn: it walked out and came back; where did it turn round? A puddle can hide the turn |
| 5 | Two creatures: big and little prints mixed in the same mud; sort them by size, then say what each did |

<!-- end generated -->

**Starts as:** tap a movement card's round Play to watch an invented gray mud walker replay it on a clear practice strip (drag the strip to scrub), tap the card onto the study board and Check: its prints slide onto the dried-mud strip and light green column by column until a mismatch flashes orange

**Grows into:** level 1 walk or hop; level 2 which way the toes point (tap a mud mark to hear it); level 3 a puddle hides two columns, so two walkers can fit and Can't tell is right (or, when one is walk-then-hop, a miss); level 4 the walker went out along the upper lane and came back along the lower one, and the cards differ by where it turned round (shell, stick, fern or rock), so a puddle over the far end can hide the turn; level 5 two walkers, a big gray one and a little sandy one, cross the same mud, and the cards name what each did (a puddle over the far end can hide what the little one did). Grown-ups play levels 2–5 (band added 2026-11-29, with no new level: the hidden-middle *Can we tell?* case is the grown-up rung).

## Design notes

*After the AMNH .* Who Walked Here?* classroom activity and NPS trackway pages; [definition](../definitions/trackway-tales.md).* A strip of dried mud by the shore holds a line of footprints left by one invented gray creature nobody saw. Above it is a clear practice strip, and two or three movement cards below. A round Play button on a card replays that movement: a gray mud walker steps along the practice strip leaving ghost prints and soft thuds (drag the strip to scrub back and forth). Tapping a card puts it on the study board; Check slides its prints onto the mud and lights the columns green in the movement's order until the first mismatch flashes orange with a spoken kind (an extra mark, a missing mark, a toe the other way). Level 1 *Walk or hop* (4 columns, 2 cards). Level 2 *Which way* (6 columns, 3 cards): the magnifier opens on a mark, and tapping a mud mark moves it and says which way the toes point. Level 3 *The puddle* (8 columns, 3 cards plus Can't tell): a puddle covers columns 3 and 4, so two walkers can leave the same marks. In L3-pause (walk, walk-stand-walk) both fit and Can't tell is right; in L3-switch (walk-then-hop) one card is wrong and Can't tell is a miss. Level 4 *A turn* (8 columns, 3 cards plus Can't tell; [definition](../definitions/trackway-tales-4.md), built 2026-12-10): each strip splits into two 80-unit lanes, the way out above and the way back below, with 40-unit prints and a shell, stick, fern and rock on the strips' top edge above any puddle. A turn card walks lane 0 out to its landmark's column and lane 1 back to column 0, feet alternating across the turn (`turnAt` on the movement, `lane` on each mark); the replay swings the walker round at the turn, and scrubbing the strip's lower half walks the way back. Check lights marks in path order (`orderedSpots`: out, then back); the hint rings a spot, not a whole column (`informativeSpot`). In L4-near (puddle 3–4) the stick is in view and only the stick turn fits; in L4-far (puddle 5–7) the fern and rock turns leave the same ten visible marks, so Can't tell is right. Its six lines are under `trackturn.*` on device speech until a voice pass. Each level's first round per session is authored (L1-walk with hop then walk; L2-left with column 5 magnified; L3-pause; L4-near with walk, the shell and the stick, a way-back print magnified).

Misses: Check with a card whose prints do not fit, and a wrong Can't tell. Free: replays, scrubs, the magnifier, Check with an empty slot, and at levels 3–4 Checking a fitting card while another also fits (the teaching moment). The second miss glows the right card, rings the telling column on both strips, replays the answer slowly and counts one hint; "Show a hint" does the same once per round. Marks are stored by screen half (a left foot is on the upper half walking right, the lower half walking left), so walk and walk-back differ only by the toes; a single-gait movement carries on to the strip's end (the four-column picture is only the start). Nothing is saved, filed in the journal or shown as real; no couch play. Layout: one centred layout serves every view (portrait is 1024x1365 logical), cards 140x240, Play 104 round. Home land: Story Grove (12 games), not the definition's Bubble Beach, whose scenery fails at ten games (the [WAITING-ON-DEVELOPER](../WAITING-ON-DEVELOPER.md) row keeps the choice open). The ghost-finger bot plays all five levels. Co-play: one replays and chooses, the other says which footprints look alike; at the puddle, say what the mud cannot tell. Off-screen: press two hands or shoes into clay or sand walking and hopping, and ask which one made a given line.

**Level 5 design notes** (two creatures; [definition](../definitions/trackway-tales-5.md)). A `Mark` and a `Spot` carry a `maker` (0 the gray walker, 1 the little one); a pair card is a `PairId` naming one existing movement for each walker (`PAIRS`), so one code path serves levels 1–5. The two cases are `L5-cross` (the marks tell) and `L5-hidden` (a puddle hides where the little walker's gait could change, so Can't tell is right). Sorting look: tapping a print outlines every print of its size and dims the other size until the lens closes. Each column half holds a big and a little print, so tapping the same half again cycles big, little, big; a tap on a half with no print falls back to the nearest print. A pair card's caption is two short lines (the big walker's, then the little one's). In replays the little walker stands above the gray walker's head rather than at the center line, so the two never hide each other. The pet's lines are `trackway-tales.*` voice keys with rendered clips (PR #3184; built as `tracktwo.*` on device speech). The first round is authored (`L5-cross`), as at level 4.
