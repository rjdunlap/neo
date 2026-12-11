# Harbor Orders

<!-- generated: from src/games/harbor-orders; edit the text below the end mark (npm run game-docs) -->

**ID:** `harbor-orders` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** Assign work to fill an order in the fewest mornings, Compare what each workshop gives up to make one good

| Band | Levels, easiest first |
| --- | --- |
| school | 5 |
| grown-up | 1, 2, 3, 4, 6, 7 |

| Level | Plays like |
| --- | --- |
| 1 | Two workshops: fill the order in the given number of mornings. |
| 2 | Better at both: give each workshop work that helps the order leave as soon as possible. |
| 3 | Three workshops: some may split their mornings between crates and boats. |
| 4 | Lanterns too: three workshops share crates, boats and lanterns. |
| 5 | Three mornings: two workshops with small numbers; give each one the work that fills the order. |
| 6 | Two boats: the early boat leaves after the first morning, so plan what each workshop makes first. |
| 7 | Four workshops: line them up by what each gives up, and give each the work it gives up least to do. |

<!-- end generated -->

**Starts as:** Give two workshops a few mornings to make crates and boats for a waiting order.

**Grows into:** Find the fewest mornings the order needs when one workshop is better at making both goods, then share an order among three workshops (level 3) and add lanterns as a third good (level 4). A school level 5, *Three mornings* ([definition](../definitions/harbor-orders-school.md)), tops `school`: two workshops with rates of 1–3, three fixed mornings, an order the best-maker plan never fills; it has no new voice lines and a 100-unit layout with three columns. Grown-ups then step from level 4 to level 6, *Two boats* ([definition](../definitions/harbor-orders-two-boats.md)): an early boat leaves after the first morning, so the one best plan gives a workshop a different first job. A level 7, *Four workshops* ([definition](../definitions/harbor-orders-four-workshops.md)), adds the Wheel as a fourth workshop on crates and boats: line the workshops up by what each gives up, and the one worse at crates may still be the one to make them.

## Design notes

- Tap a closed door to make crates, then tap again to switch to boats. Each sign shows its workshop's rates, and the order card tracks how many of each good the plan makes.
- Level 1 supplies the number of mornings. Level 2 starts with one morning and lets you add or take away columns. Trying a plan, rereading a sign and sending an order that is still short are free.
- A full order sent with spare mornings asks "Could it take fewer mornings?" on the first distinct plan (two rising notes, no miss, no fewest number), then counts once for each later distinct plan. Changing the order of jobs within a row keeps the same plan, and later feedback shows the surplus and the fewest mornings that would suffice ([definition](../definitions/harbor-orders-fewer-mornings.md)).
- Help lights a morning control, a workshop or Send it. A workshop hint stays visible while you set its row. It preserves matching rows when their plan is still reachable, since a filled square can change goods but cannot close again. The on-board note shows the precise quantities and reasoning while the pet speaks a short cue.
- Levels 3 and 4 add the Bell as a third workshop; at level 4 a square steps through crates, boats and lanterns. The generator rejects boards where every workshop can just make its best good, and at level 4 boards where each good has its own single best maker, so most boards need a workshop to split its mornings. A level 4 round start takes about 12 ms on a laptop (worst 147 ms in 1,000 seeds).
- Level 6 draws one of twelve authored boards, each with one best plan. The order card has two halves, Early boat and Last boat; the early half counts only the first morning, and a dashed line with a small flag marks the early boat's deadline after the first morning. Sending with the early boat short is free and names that shortfall first. A workshop hint names its first morning apart ("The Anchor: crates in the first morning, then two mornings of boats."). Two plans that differ only in which later morning does what count as one plan; swapping the first morning with a later one makes a different plan. No new voice lines: the on-board note carries the two-boat detail.
- Level 7 adds the Wheel as a fourth workshop on crates and boats in three mornings, with four distinct crate-to-boat ratios, *most-of* failing, at least one line-up plan (at most one splitting workshop, crate makers' ratios at least boat makers') and no new voice lines (a Wheel row hint speaks `harbor-orders.row`). The upright top clamp lowers from 106 to 96 so four rows clear the caption on a small captioned phone.
- The same order and plan stay on the board when the screen turns. Send a full order in the fewest mornings to see the cargo pass down the jetty and the boat leave.

[Definition and build batches](../definitions/harbor-orders.md#build-batches)
