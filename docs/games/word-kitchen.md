# Word Kitchen

<!-- generated: from src/games/word-kitchen; edit the text below the end mark (npm run game-docs) -->

**ID:** `word-kitchen` · **Land:** Story Grove · **Ages:** school · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** spelling food words from a shared rack of letters, putting the same letters in a new order to make a new word (MILE, LIME), choosing the order the letters can make by counting what both foods need

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |

| Level | Plays like |
| --- | --- |
| 1 | Pick an order and spell it |
| 2 | Which order can the letters make? |
| 3 | Same letters, new words |

<!-- end generated -->

**Starts as:** a bear friend at a café counter and two pictured orders above it, each two foods (tea and a bun, or a nut and a bean). She taps an order, then taps letter tiles from one shared rack: the letters go into the tray in any order (each is said and plays a rising note), and when they spell a food it pops onto the order card. The second food made serves the order, and the friend eats it.

**Grows into:** three levels at school, two counters each: either order can be made from the rack (1); only one order can be made, and each food of the other can still be spelled alone, so it runs out of a letter on its second food (2); and the same with foods whose letters make other words, LIME and MILE, PEAR and REAP, MELON and LEMON (3).

## Design notes

- The seventh of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)). The question for the phone playtest is whether players plan around the second ingredient: counting what both foods need before choosing an order.
- Letters go into the tray in any order, so spelling is putting the right letters in the right order. When the tray holds a whole food's letters out of order she taps one tray letter to lift it and another to swap them; a real word from the same letters (MILE for LIME) is said as a find ("Mile is a word too!"), not a miss.
- A letter that neither food still needs (as often) is one miss, with a boing and a spoken hint ("P is not in lime or ice."); every second miss lights the next step and counts a hint (`progress/coach.ts`). Show a hint counts one. A letter before an order is chosen, a letter while the tray already holds a whole food's letters, choosing the order that cannot be made, a find, a jumble, a swap and any undo are free.
- Choosing the order that cannot be made is a plan to revise, not a mistake: after its first food the friend says which letter is missing ("there is no P left for plum") and the hint lights the other order. Tapping the other order starts it fresh, with every letter back on the rack.
- The back arrow takes the last letter out of the tray; with the tray empty it takes the last made food apart, then undoes the choice of order.
- Rules, counters, the order check (`canServe`) and hints are in `logic.ts` (`KitchenRound`, `nextMove`). The hint and the ghost finger choose an order the rack can make, spell each food in order, and swap a jumbled tray back one pair at a time.
- Upright, the two cards sit across the top, the friend stands at the counter below them, then the tray with the back arrow and the rack (five tiles a row). Sideways, the friend stands right of the cards, and a rack row that would reach the guide's corner moves right of it.
- Lines use the unrendered `word-kitchen.*` prefix and stay on device speech. Food words are written in lower case in the lines so speech says the word rather than spelling it.
- Left for later: a grown-up rung that serves two orders from one rack, with useful substitutions ([proposal](../IDEAS.md#word-and-arcade-hybrids)). Claimed 2026-12-04 as level 4 (branch `claude/word-kitchen-grownup`).
