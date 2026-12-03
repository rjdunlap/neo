# Rhyme Rally

<!-- generated: from src/games/rhyme-rally; edit the text below the end mark (npm run game-docs) -->

**ID:** `rhyme-rally` · **Land:** Story Grove · **Ages:** school–grown-up · **Challenge:** words · **Plays by:** touch, upright on a phone · **Ghost finger:** yes

**Skills:** hearing words that rhyme, telling a rhyme from words that only start the same, finishing a line of a song with a rhyme, choosing a line that rhymes and keeps the beat

| Band | Levels, easiest first |
| --- | --- |
| school | 1–3 |
| grown-up | 4 |

| Level | Plays like |
| --- | --- |
| 1 | Finish the song: one of three pictures rhymes |
| 2 | Two of four pictures rhyme, and one starts like the line ends |
| 3 | Your verse: choose how the first line ends, then find its rhyme |
| 4 | Choose a whole second line that rhymes and keeps the beat |

<!-- end generated -->

**Starts as:** a song sheet on cream paper with a little band (a bear, a cat and a bunny) waiting along the top. The first line ends in a picture, like "We drove to town inside a car"; the second line ends in a blank. She taps one of three picture cards to hear it at the end of the line, as often as she likes, then taps Play. When the ends sound the same, the band plays its phrase, hopping on the beat, while the couplet is sung; she can bang the drum along with it.

**Grows into:** three levels at school, two verses each: one of three pictures rhymes (1); two of four pictures rhyme, both accepted, and one other card starts like the line's ending or one of its rhymes (car with cat, bee with bat), so she listens to the ends of words rather than the starts (2); and her verse, where she first chooses one of two endings for the first line, then finds the card that rhymes with the one she chose (3). Grown-ups get level 4, where the blank takes a whole second line: of three lines, one rhymes and keeps the first line's eight beats, one rhymes but has at least four beats more or fewer, and one keeps the beat but does not rhyme (in three of the eight couplets it ends in a word spelled like a rhyme, such as stove and glove).

## Design notes

- The fifth of the [word and arcade playtest builds](../READY.md#word-and-arcade-playtest-builds) ([proposal](../IDEAS.md#word-and-arcade-hybrids)), after Letter Bumpers. The question for the phone playtest is whether players replay to hear a different rhyme they found: after a verse is sung, she can put another card in the blank and Play again before tapping the arrow, and the state records every ending heard and every rhyme sung per verse.
- Words, rhyme families and pictures come from [Rhyme Time](rhyme-time.md) (`FAMILIES`, `rhymes`, `picture`); only its three-word families are used, so the blank always has two rhymes besides the line's own ending. First lines are authored for every word; second lines are open (any picture can end them), which keeps silly songs grammatical.
- Listening is free: tapping a card or a first-line ending never counts. Play with an ending that does not rhyme is one miss, with a boing and a spoken note of the two endings; every second miss lights the next helpful touch and counts a hint (`progress/coach.ts`). Once a verse is sung, a non-rhyme is played for fun with no miss. Show a hint counts one.
- The drum is never judged: a tap near one of the band's beats adds a sparkle, and the drum taps and on-beat taps are only read by the scripted play. The band's phrase is eight pentatonic steps timed by the round's own frame clock; the finale plays the whole song with the phrase twice, then the round ends. The game sets `silenced(STYLES.paint)`, since she makes the music.
- Tests check that every board has exactly the intended rhymes, that the level 2 card that starts alike exists wherever one can and never rhymes, that both first-line endings at level 3 have their own rhyme, that the hint path finishes with no misses, the miss and hint accounting, and that the cards and buttons fit and stay clear of Home and the guide on upright phones, an upright iPad and sideways screens.
- Lines use the unrendered `rhyme-rally.*` prefix and stay on device speech; the couplets are spoken whole, so a voice session would need them rendered as phrases.
- The grown-up rung (level 4, 2026-12-03) is for the grown-ups' phone play ([proposal](../IDEAS.md#word-and-arcade-hybrids)). Its eight couplets (`COUPLETS`) are written with their syllables apart, so beats are counted, not declared; rhymes are judged by an authored sound for each ending (`SOUNDS`), so a rhyme spelled differently (bread, instead) counts and a look-alike (mat, what) does not. Words whose syllable count varies by speaker, and rhymes that depend on accent, are left out. The sheet shows each line's beats as dots: the first line's eight, and the chosen line's beside hollow dots for the ones it lacks, or red past the pattern for extra ones. A miss says which part does not fit, naming both beat counts or the look-alike ending. Tap timing never gates: the drum stays unjudged.
- On a tall phone the grown-up line cards sit higher, clear of the caption bubble above the guide.
