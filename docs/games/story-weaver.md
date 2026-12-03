# Story Weaver

<!-- generated: from src/games/story-weaver; edit the text below the end mark (npm run game-docs) -->

**ID:** `story-weaver` · **Land:** Story Grove · **Ages:** school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** story-structure, composition, sequencing, feelings, listening

| Band | Levels, easiest first |
| --- | --- |
| school | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | Page by page: build a three-page story |
| 2 | The owl asks: answer the owl's question about a missing part |
| 3 | Because: join a feeling to an event with because |
| 4 | My favorite: pick a favorite and a reason that is true of it |

<!-- end generated -->

**Starts as:** build a little picture-book story out of tiles, hear the pet read it back with each word lighting, then answer an owl's question or choose a reason

**Grows into:** level 1 opens pages one at a time (who and where; a problem with an optional try; an ending) and reads the whole story, never a miss; level 2 lets her fill the pages in any order, the ear button reads the story to the owl, who cannot see pictures and asks about the first missing part (its tiles glow), and "That's my story" finishes, never a miss or hint; level 3 adds a fourth page, a feeling the story supports, and one of her own events as the *because* (the first unfitting reason is free, later ones count a miss, two counted misses or the star button glow the fitting tiles, one hint); level 4, *My favorite*, turns the three pages into a one-page opinion for the owl (a favorite place or friend, a reason that must be true of it, an optional *also*, a closing; the level 3 reason accounting); touch a tile once to hear it and again to place it; nothing is kept or filed

## Design notes

*Slice WC1 of the [writing-composition study](../deep-dives/subjects/writing-composition.md), [definition](../definitions/story-weaver.md).* She builds a little picture-book story out of tiles and a reader (the pet, then an owl) takes it in; school plays levels 1–3, default 1. Touch a tile once to hear it, again to place it; touching a placed tile takes it back; changing the problem clears its try and ending. Level 1, *Page by page*: pages open one at a time (who and where; a problem with an optional try and a page-turn arrow; an ending); placing the ending reads the whole story back with each word lighting and finishes; always 0 misses and 0 hints. Level 2, *The owl asks*: pages in any order; the ear button reads the story to the owl, who cannot see the pictures and asks about the first missing part (where, problem, ending) with that part's tiles glowing; adding it gets a reread, and a complete story or "That's my story" finishes; never a miss or hint. Level 3, *Because*: a complete story opens a fourth page (a feeling); only feelings with a supporting event among her own are offered; then she picks one of her events as the reason. The first unfitting reason is free; later ones count one miss each; two counted misses glow the fitting tiles (one hint), and the star button gives the same glow (counted once). The tower endings are worded so the friend is the subject, and no composed sentence uses a gendered pronoun. Music is the calm `STYLES.paint` (not `quiet`, which is for games where she makes the music). Home land Story Grove (its 15th). Nothing is kept or filed. Ghost finger demonstrates levels 1–3. Rule tests: [`logic.test.ts`](../../src/games/story-weaver/logic.test.ts) (layout against the corner and pet, the bot finishing every seed and level, no gendered pronouns).

**A page's reading never holds the next tile (U7 fix batch 22, 2026-11-12).** At levels 2–3 a placed tile's page is read back with input open, unless the tile answers the owl or ends the story (those still wait). Her next tile touch (the first, selecting touch says the tile and so cuts the reading) or slot touch stops the word lighting, and a placed tile starts its own page's reading. The ghost finger waits for an ask.

**What the guide repeats.** Level 3's `weaver.feel` and `weaver.because` are instructions, so the caption keeps the feeling or reason asked. When she takes a tile back after one was asked, the guide's line goes back to what is asked now (`weaver.feel` if the feeling was taken back, `weaver.three`, the level's instruction, if a story tile was), one spoken line on that removal. Level 1's page asks (`weaver.next.*`, with the nudge) and the owl's questions (`weaver.owl.*`) stay plain speech: each is answered by one tile and nothing is said when the next part opens, so an instruction would go stale while the level instruction stays true.

**Level 4, *My favorite* (WC4, built 2026-12-02, [definition](../definitions/story-weaver-4.md)).** The seed picks the topic (even a place, odd a friend); the three cards become *My favorite* (one slot, with a small heart), *Because* (the reason and an optional *also*) and *The end* (a closing: "That's why … is my favorite!" or "Come and see/meet …!"). Any favorite is fine; each thing's tray holds its two true reasons and two plainly untrue ones (`THING_REASONS` in `logic.ts`), and a reason is checked when placed: an untrue one stays in the tray while the owl asks ("Does the barn have lily pads?", "Do the woods …?"). The first untrue reason in a round is free, later ones count a miss each, two counted misses or the star glow the true reasons (one hint). Changing the favorite clears its reasons and closing; taking back the reason moves the *also* up. The ear button reads the page to the owl, who asks for a missing reason, then a missing closing (never the *also*), and rereads after each answer; a complete page or "That's my page" (once there is a reason) finishes. Rules live in `FavoriteRound` beside `WeaverRound`; the scene branches on it, and each plan carries its page `parts`, which `layout` and `slotBoxes` read. The level's lines use the definition's `weaver.*` names; the six without a slot (the two instructions, *First pick your favorite*, the owl's closing question, the cleared line and "That's my page!") play rendered clips (2026-12-02), the slotted ones device speech. Rule tests: [`favorite.test.ts`](../../src/games/story-weaver/favorite.test.ts) (every tray, every reachable page's agreement, no food or judging words, the accounting, the bot on 40 seeds); the browser suite's level 4 part plays a free untrue reason, both owl questions and a closing.
