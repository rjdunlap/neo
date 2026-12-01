# Observatory Files

<!-- generated: from src/games/observatory-files; edit the text below the end mark (npm run game-docs) -->

**ID:** `observatory-files` · **Land:** Lantern Lake · **Ages:** school–grown-up · **Challenge:** logic · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** evidence, reference frames, models

| Band | Levels, easiest first |
| --- | --- |
| school | 1 |
| grown-up | 1–4 |

| Level | Plays like |
| --- | --- |
| 1 | The worked case: turn an invented sky and switch between the dock and the hilltop until one of three settings fits two watchers’ drawings |
| 2 | The open case: two settings fit both drawings, so say you can’t tell yet, then pick the question that decides it |
| 3 | The season file: the same hour on different season steps; say you can’t tell while two fit, then find the one question of three that tells them apart |
| 4 | The cluster file: set an invented cluster’s age until the model matches two snapshots; say you can’t tell while two ages fit, then look closer at the star that tells them apart |

<!-- end generated -->

**Starts as:** turn an invented sky chart and switch between the dock and the hilltop until one lettered setting fits two watchers' drawings; say Can't tell while two still fit (the worked case, school's top and grown-ups)

**Grows into:** the open case for grown-ups, where two settings fit both drawings and she picks the question whose answer tells them apart, then the season file, where only one of three questions helps, and the cluster file, where the dial sets an invented star cluster's age and she looks closer at the star whose look tells two ages apart; a Two-view file is planned on the same control, to be defined on its own

## Design notes

*Space slice 5 of the [space study](../deep-dives/subjects/space.md#build-slices-in-order), [definition](../definitions/observatory-files.md). Levels 1–2 built 2026-12-01, levels 3 and 4 the same day.* A round night chart turns about a still star behind a fixed horizon. Three invented patterns sit on it: the Zigzag, the Ring and the Ladder. Each of eight dial settings turns the chart 45°. From the dock a tree hides the left of the sky and a hill hides the bottom three-eighths; from the hilltop only the bottom eighth is under the hill. A watcher's drawing lists only which patterns showed (a tick) or did not (a cross). Level 1's second drawing adds "the Ladder was straight above the still star" (an up arrow), and level 2's deciding answer can be "behind the tree" (a tree mark). Drawings never show other positions or where the watcher stood, so the definition's survivor tables hold.

**Levels.** Level 1 *The worked case* (school's only level, about 11–12, and grown-ups): candidates A, B and C. Record 1 leaves A and B, and record 2 lies face down. Can't tell opens it, as do two misses, and it leaves A. Level 2 *The open case* (grown-ups): D, E and F with both records open. D and E fit both, so Can't tell is right. Three questions then take the lettered buttons' places. "Was the Ladder showing?" and "Was the Ring behind the tree?" each decide E. "Was the Zigzag showing?" is answered "Yes. Both still fit." and is free. Level 3 *The season file* (grown-ups): the same watch-hour on different season steps, each still a 45° turn, with G (5, dock), H (7, hilltop) and I (5, hilltop) and both records open. "The Ring showed" keeps all three; "the Ladder did not show" rules out I, which shares G's season but stands where no tree hides the Ladder. Of the three questions only "Was the Zigzag showing?" helps (its answer, under the hill, decides G). The Ring question is answered "Yes. Both still fit." and the Ladder question "No. Both still fit." (`observatory.useless.no`), both free. Level 4 *The cluster file* (grown-ups) swaps what the dial sets: the age of an invented cluster of big, middle and small stars that formed together, from young to old, labelled on the window "A model: millions of years squeezed into a slide." Each mass is steady, swollen or finished at each age by an invented table that claims only orders (steady is each mass's longest stage; bigger masses swell and finish sooner), checked by the defining session against NASA's stars page. Candidates J (age 2), K (3) and L (4); both snapshots are open. "The small stars were steady" keeps all three; "the big stars had finished" rules out J. K and L both fit, so Can't tell brings three Look-closer cards, one per mass. Only the middle star helps (steady at K, swollen at L), and its answer decides K; the big and small stars reply "Finished in both" and "Steady in both", free. The rules, the four authored cases and `CaseRound` (one round class for both kinds of case) are in `logic.ts`, and the rule tests check the definition's 16-setting and 8-age tables literally.

**Controls.** Two curved arrows turn the chart one setting either way, and two buttons pick the dock or the hilltop. Three lettered buttons jump to a candidate, turning the short way round. At level 4 the arrows set the age and stop at the youngest and oldest notches (age does not wrap), a lettered button jumps straight to its age, the tree and hill are not drawn, and the two viewpoint slots hold a fixed mass legend (three rings, big to small, not a button); the dial's ends say young and old. The tick claims the setting the model is on, and Can't tell sits beside it. The dial row under the sky rings the current setting and letters the candidates' settings. Building chose step arrows and lettered jumps rather than a dragged dial (the definition allows either). The layout (`layout.ts`) holds every target at 100 units, so school's level 1 and the grown-ups share it. On a 390 × 844 phone the smallest target is 104 units, about 53 CSS pixels.

**Misses and help.** Turning, switching, jumping, a candidate that might fit while another still does ("It might be. So might another."), an unhelpful question and tapping a drawing (to hear what it means) are free. Claiming a candidate an open drawing rules out is one miss, with that drawing outlined in red. Can't tell once only one fits is one miss. Two misses on one step glow the next helpful button, and Show a hint does the same; either counts one hint, at most one per case. Start again restores the case's opening drawings and keeps the counts. The ghost finger jumps to each candidate once, then follows the next helpful action.

**Words.** Lines are under `observatory.` (the title is `observatory.title`), outside the voice-clip `PREFIXES`, so device speech carries them and no clip is rendered. Nothing names a real star, constellation, cluster, culture, date or place; the cluster's words avoid *main sequence*, *red giant*, *white dwarf* and the other real end-state names, and every finished star is drawn alike, because the model does not show how each kind finishes (the how-to note at level 4 says so). The how-to card says only that the arrows turn the sky one step and that the land stays put, not which way the northern sky turns, until a building session cites a source for that. Music is the quiet style. Home Lantern Lake (region `tinker-lab`), challenge logic.
