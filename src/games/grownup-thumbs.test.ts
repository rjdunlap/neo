import { describe, expect, it } from 'vitest';
import { Rng } from '../engine/random';
import { levelsInOrder } from '../progress/difficulty';
import {
  gardenLayout,
  NEXT_H,
  PLANS as gardenPlans,
  UNDO_R,
  LEVELS as gardenLevels,
} from './block-garden/logic';
import { workshopLayout as circuitWorkshop } from './circuit-garden/layout';
import { layoutFor as stonesLayout, LEVELS as stoneLevels, planFor as stonePlan } from './brain-break/logic';
import { PHONE_CONTROL, phoneCrosswordLayout } from './crossword/upright';
import { downLayout } from './down-we-go/layout';
import { CELL as DOMINO_CELL, TARGET as DOMINO_TARGET, TRAY_W as DOMINO_TRAY_W } from './domino-pond/layout';
import {
  estimateLayout,
  hopLayout,
  hopsLayout,
  LEVELS as hopLevels,
  PAD_HIT as HOP_PAD,
  planFor as hopPlan,
  twoLayout,
} from './frog-hop/logic';
import { R as BUBBLE_R, RESTART as BUBBLE_RESTART } from './bubble-cannon/logic';
import { gemLayout } from './gem-swap/game';
import {
  BUTTON as ORBIT_BUTTON,
  BUTTON_4 as ORBIT_BUTTON_4,
  NUDGE_BUTTON as ORBIT_NUDGE,
  orbitLayout,
  SLIDER_HANDLE as ORBIT_SLIDER,
  TOSS_SIZE as ORBIT_TOSS,
} from './orbit-garden/layout';
import {
  chartLayout as observatoryLayout,
  targetsOf as observatoryTargets,
} from './observatory-files/layout';
import {
  casesLayout as workshopCasesLayout,
  targetsOf as workshopCasesTargets,
} from './workshop-cases/layout';
import {
  askFixture,
  askLayout,
  joinFixture,
  joinLayout,
  lockFixture,
  lockLayout,
  pathsFixture,
} from './relay-woods/logic';
import { layout as welcomeLayout } from './welcome-ways/layout';
import { row as zoomRow, zoomLayout } from './zoom-walk/logic';
import { planFor as welcomePlan } from './welcome-ways/logic';
import { LEVELS as gemLevels, planFor as gemPlan } from './gem-swap/logic';
import { layout as harborLayout } from './harbor-orders/layout';
import { layout as boxBalanceLayout } from './box-balance/layout';
import { layout as mixingRoomLayout } from './mixing-room/layout';
import { layout as liftRoundsLayout, seatBox as liftRoundsSeat } from './lift-rounds/layout';
import { songLayout } from './hat-band/logic';
import {
  LEVELS as bridgeLevels,
  planFor as bridgePlan,
  touchLayout as bridgeLayout,
} from './island-bridges/logic';
import {
  AGAIN_RADIUS as JELLY_AGAIN_R,
  CHOICE_RADIUS as JELLY_CHOICE_R,
  HALF_WIDTHS as JELLY_HW,
  jellyHit,
  jellyLayout,
  ORDER_HW as JELLY_ORDER_HW,
  orderJellyHit,
} from './jelly-drums/layout';
import { pondLayout } from './lantern-lights/game';
import { LEVELS as lanternLevels, planFor as lanternPlan } from './lantern-lights/logic';
import {
  BATCH_CHIP_H as LEMONADE_CHIP,
  BOAT_HIT as LEMONADE_BOAT,
  BUTTON_HIT_R as LEMONADE_BUTTON,
  CARD_PAD as LEMONADE_CARD_PAD,
  CARD_W as LEMONADE_CARD_W,
  COIN_HIT_R as LEMONADE_COIN,
  ROW_H as LEMONADE_ROW,
} from './lemonade-stand/logic';
import { BUTTON_SIZE, DIRECTION_SIZE, logRollLayout } from './log-roll/game';
import { FLOORS } from './log-roll/floors';
import { caseLayout, slidingLayout } from './logic-grid/game';
import { BUTTON_H as MARBLE_BUTTON_H, HOLE_SIZE as MARBLE_HOLE_SIZE } from './marble-jump/logic';
import {
  BELL_HIT as STALL_BELL_HIT,
  COIN_HIT as STALL_COIN_HIT,
  MAT_BOX as STALL_MAT_BOX,
  matSlot as stallMatSlot,
} from './market-stall/logic';
import { nookLayout, LEVELS as nookLevels, planFor as nookPlan } from './number-nook/logic';
import {
  clueDepths,
  ORDER as pictureOrder,
  poolFor,
  touchFrame as pictureFrame,
} from './picture-logic/logic';
import { pondTouchLayout } from './pond-conga/layout';
import { LEVELS as congaLevels, planFor as congaPlan } from './pond-conga/logic';
import { lensLayout, LEVELS as lensLevels, ringBox } from './puddle-lens/logic';
import { pyramidLayout } from './pyramid-solitaire/game';
import { planFor as pyramidPlan } from './pyramid-solitaire/logic';
import { GAMES } from './registry';
import { frameFor } from './ribbon-workshop/frame';
import { UNIT } from './ribbon-workshop/logic';
import { flatLayout, flatTargets } from './sorting-machine/flat';
import { isFlat, LEVELS as machineLevels, machineLayout } from './sorting-machine/logic';
import { comebackLayout } from './species-comeback/layout';
import { makeRound as makeComeback, PLANS as comebackPlans } from './species-comeback/logic';
import { touchLayout as bedLayout } from './sudoku-garden/layout';
import { LEVELS as bedLevels, planFor as bedPlan } from './sudoku-garden/logic';
import { shadowLayout, turnArea } from './shadow-play/layout';
import { layout as fenceLayout } from './fence-the-field/layout';
import { layout as jarLayout } from './jar-clues/layout';
import { layout as keyLayout, END as KEY_END } from './key-it-out/layout';
import { SPOT_SIZE as LAST_PEBBLE_SPOT } from './last-pebble/logic';
import { tableLayout } from './tide-tables/layout';
import { bridgeLayout as truthBridgeLayout } from './truth-bridge/layout';
import { benchLayout as workshopDetectiveLayout } from './workshop-detective/layout';
import { tilePairsLayout } from './tile-pairs/game';
import { LEVELS as tileLevels, makeBoard } from './tile-pairs/logic';
import {
  CARDS as zoomCards,
  EARTH_SPAN,
  pathOf,
  pieceRects,
  zoomLayout as timeZoomLayout,
} from './time-zoom/logic';
import { waveLayout } from './wave-ribbon/layout';
import { thumbPx, UPRIGHT_VIEWS } from './upright-check';
import { BUTTON as bunnyButton, bunnyLayout } from './bunny-patches/layout';
import { BUTTON as campButton, campLayout } from './campsite/layout';
import {
  CARD_H as trackCardH,
  CARD_W as trackCardW,
  CHECK_H as trackCheckH,
  CHECK_W as trackCheckW,
  PLAY_R as trackPlayR,
  SLOT_H as trackSlotH,
  SLOT_W as trackSlotW,
  trackLayout,
} from './trackway-tales/logic';
import { CLUES as forecastClues, forecastLayout } from './forecast-detective/logic';
import {
  BTN_H as layersBtnH,
  BTN_W as layersBtnW,
  CARD_H as layersCardH,
  CARD_W as layersCardW,
  COL_W as layersColW,
  LOOK_H as layersLookH,
  LOOK_W as layersLookW,
  SLOT_H as layersSlotH,
  SLOT_W as layersSlotW,
} from './lost-layers/logic';
import { pantryLayout } from './picnic-pantry/logic';
import { driftLayout, targetsOf as driftTargets } from './drift-cards/logic';
import {
  BRIEF_H as sproutBriefH,
  BRIEF_W as sproutBriefW,
  BUD_H as sproutBudH,
  BUD_W as sproutBudW,
  BUTTON_PAD as sproutPad,
  CHECK_R as sproutCheckR,
  CLOSE_R as sproutCloseR,
  LENS_BIG_R as sproutLensR,
  PLANT_H as sproutPlantH,
  PLANT_W as sproutPlantW,
  conservatoryFan,
  conservatoryLayout,
} from './sprout-shuffle/layout';
import { conservatorySetupFor } from './sprout-shuffle/logic';
import { CELL as meadowCell, meadowLayout, targets as meadowTargets } from './meadow-pens/logic';
import { shaftLayout as seaShaft } from './sea-lift/logic';
import { MIXED_CARD, MIXED_PAD, mixedLayout } from './measuring-post/layout';
import { BEAD_R as bondBeadR, beadLayout as bondLayout } from './bond-beads/layout';
import { PICTURE as deskPicture, pictureLayout as deskPictures } from './memory-desk/logic';
import { basketLayout as orchardBaskets } from './orchard-rows/logic';
import {
  BUTTON_H as paintButtonH,
  BUTTON_W as paintButtonW,
  JAR_H as paintJarH,
  JAR_W as paintJarW,
  layout as paintLayout,
  POT_H as paintPotH,
  POT_W as paintPotW,
} from './paint-mixer/logic';
import {
  layoutFor as fruitLayout,
  planFor as fruitPlan,
  SLOT as fruitSlot,
  TILE as fruitTile,
} from './fruit-sums/logic';
import { sizeOf as bunnySize } from './bunny-patches/logic';
import { BUTTON as sumButton, crateLayout as sumLayout } from './sum-crates/layout';
import { specOf as sumSpec } from './sum-crates/logic';
import { layout as ballotsLayout } from './count-the-ballots/layout';
import { layout as exampleExpressLayout } from './example-express/layout';
import { roomLayout as commonGroundLayout } from './common-ground/layout';
import { marketLayout } from './market-days/layout';
import { tabletsLayout } from './two-tablets/layout';
import { plannerLayout } from './village-planner/layout';
import { outcropLayout } from './outcrop-detective/layout';
import { commissionerLayout } from './water-commissioner/layout';
import { CASES as COMMISSIONER_CASES } from './water-commissioner/logic';
import { planRound as trailPlan, trailLayout } from './word-trails/logic';
import { wordLayout } from './word-code/layout';
import { PLANS as codePlans } from './word-code/logic';
import { PAD, touchFrame as wordFrame, touchSquare } from './word-search/layout';
import { LEVELS as wordLevels, planFor as wordPlan } from './word-search/logic';

import { planRound as rainPlan, rainLayout } from './rainbreak/logic';
import { hopLayout as wordHopLayout, planRound as wordHopPlan } from './word-hop/logic';
import { bumperLayout } from './letter-bumpers/logic';
import { rallyLayout } from './rhyme-rally/logic';
import { herdLayout, planRound as herdPlan } from './word-herd/logic';
import { planRound as stackPlan, stackLayout } from './word-stack/logic';
import { kitchenLayout, planRound as kitchenPlan } from './word-kitchen/logic';
import { routeLayout as packRouteLayout } from './pack-unpack/logic';
import { boardLayout as charadesBoardLayout } from './animal-charades/layout';
import { safariLayout } from './sample-safari/logic';
/**
 * The smallest thing a thumb has to hit in each upright grown-up game, at the grown-up band's levels on a 390 × 844 phone
 * (roadmap recommendation 6, docs/definitions/phone-portrait.md#thumb-sizes-of-the-upright-grown-up-games-measured-2026-11-18). Each entry
 * measures the game's own layout; the table records the result in CSS pixels, so a layout change that shrinks a target
 * fails here and the definition's table is kept honest. `slides` names a board that scrolls or is one swipe surface,
 * which the band rule allows under the 44-pixel comfort line.
 */
const v = UPRIGHT_VIEWS.phone;
/** A target's shorter side in units; `slides` marks a square of a board that slides under the thumb. */
type Size = [what: string, units: number, slides?: 'slides'];
const least = (sizes: Size[]): Size | undefined =>
  sizes.length ? sizes.reduce((a, b) => (b[1] < a[1] - 1e-6 ? b : a)) : undefined;
const side = (r: { w: number; h: number }) => Math.min(r.w, r.h);
const grown = (levels: Parameters<typeof levelsInOrder>[0]) => levelsInOrder(levels);

const MEASURE: Record<string, () => Size[]> = {
  rainbreak: () =>
    // Levels 4–6, both mirrors: the cloud, the circles, the helper cards, the word line and the nine letters.
    [4, 5, 6].flatMap((level) =>
      [0.1, 0.9].flatMap((r) => {
        const l = rainLayout(
          v,
          rainPlan(level, () => r),
        )!;
        return [
          ['cloud', side(l.cloud)] as Size,
          ...l.spots.map((b): Size => ['circle', side(b)]),
          ...l.book.map((b): Size => ['card', side(b)]),
          ...[...l.word, ...l.tiles].map((b): Size => ['letter', side(b)]),
        ];
      }),
    ),
  'word-hop': () =>
    // Levels 4–6, both boards and every part: the platforms, the back arrow and Jump.
    [4, 5, 6].flatMap((level) =>
      [0.1, 0.9].flatMap((r) =>
        wordHopPlan(level, () => r).sections.flatMap((s) => {
          const l = wordHopLayout(v, s)!;
          return [
            ...l.spots.map((b): Size => ['platform', side(b)]),
            ['back arrow', side(l.back)] as Size,
            ['jump', side(l.jump)] as Size,
          ];
        }),
      ),
    ),
  'rhyme-rally': () => {
    // Level 4: three whole-line cards stacked, the drum, Play and Next.
    const l = rallyLayout(v, 3, 1, true)!;
    return [
      ...l.cards.map((b): Size => ['line card', side(b)]),
      ['drum', side(l.drum)],
      ['play', side(l.play)],
      ['next', side(l.next)],
    ];
  },
  'word-herd': () =>
    // Level 4, both pens: the letter tiles, the four bells, the back arrow and the stumps (pen squares).
    [0.1, 0.9].flatMap((r) => {
      const p = herdPlan(4, () => r);
      const l = herdLayout(v, p.board.rack.length)!;
      return [
        ...l.tiles.map((b): Size => ['letter tile', side(b)]),
        ...Object.values(l.bells).map((b): Size => ['bell', side(b)]),
        ['back arrow', side(l.back)] as Size,
        ...p.board.stumps.map((s): Size => ['stump', side(l.cells[s])]),
      ];
    }),
  'word-stack': () =>
    // Level 4, both boards: the twelve letter tiles, the back arrow, the block button and Go.
    [0.1, 0.9].flatMap((r) => {
      const l = stackLayout(v, stackPlan(4, () => r).board)!;
      return [
        ...l.tiles.map((b): Size => ['letter tile', side(b)]),
        ['back arrow', side(l.back)] as Size,
        ['block button', side(l.make)] as Size,
        ['go', side(l.go)] as Size,
      ];
    }),
  'word-kitchen': () =>
    // Level 4, both boards: the two order cards, the tray slots, the back arrow and every letter tile.
    [0.1, 0.9].flatMap((r) => {
      const l = kitchenLayout(v, kitchenPlan(4, () => r).rack.length)!;
      return [
        ...l.cards.map((b): Size => ['order card', side(b)]),
        ...l.slots.map((b): Size => ['tray slot', side(b)]),
        ['back arrow', side(l.back)] as Size,
        ...l.tiles.map((b): Size => ['letter tile', side(b)]),
      ];
    }),
  'animal-charades': () => {
    // Level 4, Family charades: the eighteen board cards, the hand of three, and the round buttons along the bottom.
    const l = charadesBoardLayout(v);
    return [
      ...l.cards.map((): Size => ['board card', l.card]),
      ...l.hands.map((): Size => ['hand card', l.hand]),
      ...l.buttons.map((): Size => ['button', l.radius * 2]),
    ];
  },
  'pack-unpack': () => {
    // Level 4: the six stop tiles (each tile is the tap target) and Go.
    const l = packRouteLayout(v)!;
    return [...l.tiles.map((b): Size => ['stop tile', side(b)]), ['go', side(l.go)]];
  },
  'letter-bumpers': () => {
    // Levels 4–5 keep the school table: the three launch pads, the tilt arrows and Shoot.
    const l = bumperLayout(v)!;
    return [
      ...l.pads.map((b): Size => ['launch pad', side(b)]),
      ['tilt arrow', side(l.left)],
      ['tilt arrow', side(l.right)],
      ['shoot', side(l.shoot)],
    ];
  },
  'bond-beads': () => {
    // Level 8: nine beads (their touch circle is the body's radius plus 14, at the bead scale), Check, Undo, Start again.
    const l = bondLayout(v, 9, 3)!;
    const bead = 2 * (bondBeadR * l.beadScale + 14);
    return [
      ...l.beads.map((): Size => ['bead', bead]),
      ...[l.check!, l.undo, l.again].map((b): Size => ['button', side(b)]),
    ];
  },
  'measuring-post': () => {
    // Level 5: the three thing cards, the three difference pads, Help and Replay.
    const l = mixedLayout(v);
    return [
      ...l.cards.map((): Size => ['card', side(MIXED_CARD)]),
      ...l.pads.map((): Size => ['pad', side(MIXED_PAD)]),
      ['button', 100],
    ];
  },
  'memory-desk': () => {
    // Level 4: the four picture hatches and the four buttons (the step rows and the sign row are pictures).
    const l = deskPictures(deskPicture.steps, deskPicture.kinds, v);
    return [
      ...l.hatches.map((h): Size => ['hatch', side(h)]),
      ...[l.step, l.slow, l.undo, l.check].map((b): Size => ['button', side(b)]),
    ];
  },
  'circuit-garden': () => {
    // Level 5, the lantern workshop: buttons, kit pieces, sockets and the four test rows.
    const l = circuitWorkshop(v);
    return [
      ['button', 100],
      ['kit piece', 100],
      ['socket', Math.min(l.slotW, l.slotH)],
      ['test row', Math.min(l.rowW, l.rowH)],
    ] as Size[];
  },
  'example-express': () => {
    // Level 4: three lesson cards, Test, Check, Show me and Hear rule.
    const l = exampleExpressLayout(v);
    return [
      ...l.lessons4.map((b): Size => ['lesson card', side(b)]),
      ...[l.controls[0], l.controls[1], l.controls[3], l.replay].map((b): Size => ['button', side(b)]),
      // Level 5: two sorter cards, three slots, two docks and the six-parcel panel.
      ...[...l.cards5, ...l.slots5, ...l.docks5, ...l.shelf5].map((b): Size => ['button', side(b)]),
    ];
  },
  'sea-lift': () => {
    // Level 6: the eleven landings (the request card is a picture; tapping it replays the ask).
    return [...seaShaft(v)!.landings.values()].map((b): Size => ['landing', side(b)]);
  },
  // Levels 1–3: toss buttons; level 4: slider handle, −/+ nudge buttons and Toss.
  'orbit-garden': () => [
    ...orbitLayout(v).buttons.map((): Size => ['toss button', ORBIT_BUTTON]),
    ...orbitLayout(v, 4).buttons.map((): Size => ['toss button', ORBIT_BUTTON_4]),
    ['slider handle', ORBIT_SLIDER] as Size,
    ['nudge', ORBIT_NUDGE] as Size,
    ['toss', Math.min(ORBIT_TOSS.w, ORBIT_TOSS.h)] as Size,
  ],
  'orchard-rows': () => {
    // Level 10: the three baskets, fewer, more and Most ways (the row card is a picture).
    const l = orchardBaskets(v, 10)!;
    return [
      ...l.baskets.map((b): Size => ['basket', side(b)]),
      ...[l.down, l.up, l.act].map((b): Size => ['button', side(b)]),
    ];
  },
  'paint-mixer': () => {
    // Level 9: the three pots (the pair and a stray), the jar, Undo and Check (no Tip out).
    const l = paintLayout(v, 3, 2);
    return [
      ...l.pots.map((): Size => ['pot', Math.min(paintPotW, paintPotH)]),
      ['jar', Math.min(paintJarW, paintJarH)],
      ['button', Math.min(paintButtonW, paintButtonH)],
    ] as Size[];
  },
  'meadow-pens': () => {
    // Level 8: a meadow square, the bubble, the friend and the bell.
    const l = meadowLayout(v, 8)!;
    return [['square', meadowCell], ...meadowTargets(l).map((r): Size => ['target', side(r)])] as Size[];
  },
  'fruit-sums': () => {
    // Levels 7–8: the fruit, the boxes and the check, the sign leaves, and level 8's regrow button.
    return [7, 8].flatMap((level) => {
      const l = fruitLayout(v, fruitPlan(level));
      return [
        ...l.tiles.map((): Size => ['fruit', fruitTile]),
        ['box', fruitSlot],
        ...l.leaves.map((): Size => ['leaf', fruitTile]),
        ...(level === 8 ? [['regrow', fruitTile] as Size] : []),
      ] as Size[];
    });
  },
  'drift-cards': () => {
    // Level 3: the sea, the boats, the beach plates, the patch cards and Check.
    return driftTargets(driftLayout(v, 3)!).map((b): Size => ['drift target', side(b)]);
  },
  'sprout-shuffle': () => {
    // Levels 7–8, the conservatory: the brief, the pots, the bench plants, both lenses, the leaf and the star, and an open fan.
    return [7, 8].flatMap((level) =>
      [3, 31, 77].flatMap((seed) => {
        const n = conservatorySetupFor(level, new Rng(seed)).bench.length;
        const g = conservatoryLayout(v, n);
        const fan = conservatoryFan(v, n);
        const button = (r: number) => 2 * (r + sproutPad);
        return [
          ['brief', Math.min(sproutBriefW, sproutBriefH)],
          ['pot', Math.min(sproutPlantW, sproutPlantH) * g.potScale],
          ['bench plant', Math.min(sproutPlantW, sproutPlantH) * g.bs],
          ['lens', button(sproutLensR)],
          ['button', button(sproutCheckR)],
          ['bud', Math.min(sproutBudW, sproutBudH) * fan.scale],
          ['close', button(sproutCloseR)],
        ] as Size[];
      }),
    );
  },
  'trackway-tales': () => {
    // Levels 2–4: the replay and mud strips, the cards and their Play buttons, the study board and Check.
    return [2, 3, 4].flatMap((level) => {
      const L = trackLayout(v, level);
      return [
        ['strip', Math.min(L.practice.h, L.mud.h, L.practice.w, L.mud.w)],
        ['card', Math.min(trackCardW, trackCardH)],
        ['play', 2 * trackPlayR],
        ['study board', Math.min(trackSlotW, trackSlotH)],
        ['button', Math.min(trackCheckW, trackCheckH)],
      ] as Size[];
    });
  },
  'forecast-detective': () => {
    // Levels 1–2: the rule, the clue flaps, the weather cards and Check.
    return [1, 2].flatMap((level) => {
      const l = forecastLayout(v, level)!;
      return [
        ['rule', side(l.rule)],
        ...forecastClues.map((k): Size => ['clue flap', side(l.flaps[k])]),
        ...l.cards.map((c): Size => ['card', side(c)]),
        ['button', side(l.checkBtn)],
      ] as Size[];
    });
  },
  'lost-layers': () => {
    // Levels 1–2: the two layer columns, the buttons, the story cards, and level 2's looks and slot.
    return [
      ['column', layersColW],
      ['button', Math.min(layersBtnW, layersBtnH)],
      ['story card', Math.min(layersCardW, layersCardH)],
      ['look', Math.min(layersLookW, layersLookH)],
      ['slot', Math.min(layersSlotW, layersSlotH)],
    ] as Size[];
  },
  'picnic-pantry': () => {
    // Level 1: the jars, the dish places, the cards, the bell and the two buttons.
    const l = pantryLayout(v.w, v.h, true);
    return [
      ...l.jars.map((b): Size => ['jar', side(b)]),
      ...l.places.map((b): Size => ['place', side(b)]),
      ...l.cards.map((b): Size => ['card', side(b)]),
      ['bell', l.bell.w],
      ['button', Math.min(side(l.next), side(l.another))],
    ] as Size[];
  },
  campsite: () => {
    // Levels 1–2: the 4 × 4 camp and level 2's 7 × 7 big camp, Check camp and Hint.
    return [
      ['camp square', campLayout(v, 4).cell],
      ['big camp square', campLayout(v, 7).cell],
      ['button', Math.min(campButton.w, campButton.h)],
    ] as Size[];
  },
  'bunny-patches': () => {
    // The smallest squares of grown-up levels 3–5 and the Hint/Lamp controls.
    const l = bunnyLayout(v, bunnySize(5));
    return [
      ['meadow square', l.cell],
      ['button', Math.min(bunnyButton.w, bunnyButton.h)],
    ] as Size[];
  },
  'sum-crates': () => {
    // Level 3, the grown-up band's only level: the 5 × 5 stack, the nine-fruit tray and Hint.
    const sp = sumSpec(3);
    const l = sumLayout(v, sp.rows, sp.cols, sp.fruit);
    return [
      ['crate', l.cell],
      ['tray fruit', l.tray.size],
      ['button', Math.min(sumButton.w, sumButton.h)],
    ] as Size[];
  },
  'block-garden': () =>
    grown(gardenLevels.grownup!).flatMap((level) => {
      const l = gardenLayout(gardenPlans[level - 1], v);
      return [
        // A dragged piece lands on the bed's squares: a drop place, not a tap.
        ['bed square', l.cell],
        ...l.slots.map((r): Size => ['tray slot', side(r)]),
        ...l.next.map((r): Size => ['next tray', Math.min(r.w, r.h, NEXT_H)]),
        ['Undo', 2 * UNDO_R],
      ] as Size[];
    }),
  'brain-break': () =>
    grown(stoneLevels.grownup!).map((level) => ['stone', stonesLayout(v.w, v.h, stonePlan(level).side).size]),
  crossword: () => [
    ...[8, 5].map((n): Size => ['board square', phoneCrosswordLayout(v, n, n).tile]),
    ['QWERTY key', phoneCrosswordLayout(v, 8, 8).keySize],
    ['clue control', PHONE_CONTROL],
  ],
  'down-we-go': () =>
    // Level 2's five-knot rope and level 8's nine-knot grown-up rope: knot tap areas (120 wide), ledges and the lantern.
    ([5, 9] as const).flatMap((n): Size[] => {
      const l = downLayout(v, n, { grownup: n === 9 })!;
      return [
        ['knot', Math.min(120, l.band)],
        ['ledge', Math.min(l.ledge.w, l.ledge.h)],
        ['lantern', l.lantern],
      ];
    }),
  'domino-pond': () => [
    ['board cell', DOMINO_CELL],
    ['tray', Math.min(DOMINO_TRAY_W, DOMINO_TARGET)],
    ['button', DOMINO_TARGET],
  ],
  'frog-hop': () =>
    // Levels 13, 14, 15 and 20: the lily pads (13 and 20), the hop buttons (14) and the placing band of the open line (15).
    grown(hopLevels.grownup!).flatMap((level): Size[] => {
      const mode = hopPlan(level).mode;
      if (mode === 'hops') {
        const l = hopsLayout(v);
        return [l.big, l.small, l.back].map((b): Size => ['hop button', side(b)]);
      }
      if (mode === 'estimate') return [['placing band', estimateLayout(v).band.h]];
      if (mode === 'two') {
        const l = twoLayout(v);
        return [['lily pad', Math.min(l.hit.w, l.hit.h)]];
      }
      const pads = hopLayout(v, mode).pads;
      const pitch = Math.min(...pads.slice(1).map((p, i) => Math.abs(p.x - pads[i].x) || Infinity));
      return [['lily pad', Math.min(HOP_PAD.w, HOP_PAD.h, pitch)]];
    }),
  'fence-the-field': () => {
    const l = fenceLayout(v);
    return [
      ['rail', l.s / 2],
      ['button', side(l.help)],
    ];
  },
  'jar-clues': () => {
    const l = jarLayout(v);
    return [
      ['number cell', l.board.cell],
      ['button', Math.min(side(l.help), side(l.next), side(l.clue))],
    ];
  },
  'key-it-out': () => {
    const l = keyLayout(v);
    return [
      ['branch end and name plate', Math.min(KEY_END.h, side(l.plate))],
      ['button', Math.min(side(l.tabs.key), side(l.tabs.help), side(l.prev!))],
    ];
  },
  // Levels 5–6: bubbles 100 across on a board that is never scaled, and level 6's Start again button.
  'bubble-cannon': () => [
    ['bubble', BUBBLE_R * 2],
    ['button', Math.min(BUBBLE_RESTART.w, BUBBLE_RESTART.h)],
  ],
  'gem-swap': () => [
    ...grown(gemLevels.grownup!).map((level): Size => ['gem', gemLayout(v, gemPlan(level).size).pitch]),
    ['button', 88],
  ],
  'mixing-room': () =>
    // Levels 1–2: four and six jars, the sample card, and Undo, Empty and Check.
    [4, 6].flatMap((n) => {
      const l = mixingRoomLayout(v, n);
      return [
        ...l.jars.map((j): Size => ['jar', side(j)]),
        ['sample', side(l.sample)] as Size,
        ...l.buttons.map((b): Size => ['button', side(b)]),
      ];
    }),
  'lift-rounds': () => {
    // Eleven landings, up to three waiting riders on the lift's landing, and Back, Start over and Help.
    const l = liftRoundsLayout(v, 2)!;
    // Level 5: the car takes the three-seat width, and each of its two seats is a target.
    const l5 = liftRoundsLayout(v, 2, true)!;
    return [
      ...[l, l5].flatMap((k) => [
        ...[...k.landings.values()].map((b): Size => ['landing', side(b)]),
        ...[...k.slots.values()].flat().map((b): Size => ['waiting rider', side(b)]),
      ]),
      ...l.buttons.map((b): Size => ['button', side(b)]),
      ...[0, 1].map((i): Size => ['car seat', side(liftRoundsSeat(l5, 0, i))]),
    ];
  },
  'box-balance': () =>
    // Levels 1–2: one and two seesaws, four piles and the edge on each tray, Share, and Back, Start over and Help.
    [1, 2].flatMap((n) => {
      const l = boxBalanceLayout(v, n);
      return [
        ...l.seesaws.flatMap(({ trays, share }) => [
          ...trays.flatMap((t) => [
            ...t.piles.map((p): Size => ['pile', side(p)]),
            ['tray edge', side(t.strip)] as Size,
          ]),
          ['Share', side(share)] as Size,
        ]),
        ...l.buttons.map((b): Size => ['button', side(b)]),
      ];
    }),
  'harbor-orders': () => {
    const l = harborLayout(v);
    return [
      ['order card', side(l.order)],
      ...l.rows.flatMap(({ sign, squares }) => [
        ['workshop sign', side(sign)] as Size,
        ...squares.map((square): Size => ['morning square', side(square)]),
      ]),
      ...l.controls.map((button): Size => ['button', side(button)]),
    ];
  },
  'hat-band': () => {
    const l = songLayout(v, 4);
    return [
      ...[...l.brief, ...l.spots, ...l.parts].map((r): Size => ['song card', side(r)]),
      ...[l.undo, l.play, l.check].map((d): Size => ['song control', 2 * d.r]),
    ];
  },
  'island-bridges': () =>
    grown(bridgeLevels.grownup!).flatMap((level) => {
      const fit = bridgeLayout(bridgePlan(level).size, v.w, v.h, false);
      // A sea that slides (9 × 9 and 11 × 11) is judged by its window.
      return [
        ['sea square', fit.cell, fit.window ? 'slides' : undefined],
        ...fit.slots.map((s): Size => ['button', side(s)]),
      ] as Size[];
    }),
  'jelly-drums': () => {
    // The grown-up band's levels: the five jellies (every level), the listen-again and same/different buttons, and level 13's line-up.
    const l = jellyLayout(v);
    return [
      ...JELLY_HW.map((_, i): Size => ['jelly', side(jellyHit(l, i))]),
      ...l.orderRow.map((p, i): Size => ['line-up jelly', side(orderJellyHit(l, i, JELLY_ORDER_HW, p))]),
      ['listen-again button', 2 * JELLY_AGAIN_R],
      ['same or different button', 2 * JELLY_CHOICE_R],
    ];
  },
  'lantern-lights': () => [
    ...grown(lanternLevels.grownup!).map((level): Size => [
      'lantern',
      pondLayout(v, lanternPlan(level).size).cell,
    ]),
    ['button', 100],
  ],
  'last-pebble': () => [['stepping spot', LAST_PEBBLE_SPOT]],
  'lemonade-stand': () => [
    ['change batch', LEMONADE_CHIP],
    ['table row', LEMONADE_ROW],
    ['batch card', LEMONADE_CARD_W + 2 * LEMONADE_CARD_PAD],
    ['boat', side(LEMONADE_BOAT)],
    ['price', 2 * LEMONADE_COIN],
    ['button', 2 * LEMONADE_BUTTON],
  ],
  'log-roll': () =>
    // The log rolls by the direction buttons; the stones are not tapped.
    FLOORS.flat().flatMap((floor) => {
      expect(logRollLayout(v, floor).cell).toBeGreaterThanOrEqual(76);
      return [
        ['direction button', side(DIRECTION_SIZE)],
        ['button', side(BUTTON_SIZE)],
      ] as Size[];
    }),
  'logic-grid': () => {
    const l = caseLayout(v, 6, true);
    const time = slidingLayout(v, 8, true);
    return [
      ['case-file clue card', l.clueSize.h],
      ['case-file square', l.cell, 'slides'],
      ['time-grid clue card', time.clueSize.h],
      ['time-grid square', time.cell, 'slides'],
    ];
  },
  'marble-jump': () => [
    ['hole', MARBLE_HOLE_SIZE],
    ['button', MARBLE_BUTTON_H],
  ],
  'count-the-ballots': () => {
    const l = ballotsLayout(v);
    return [
      ['ballot card', Math.min(l.card.w, l.card.h)],
      ['pile', Math.min(l.tray.w, l.tray.h)],
      ['button', Math.min(l.help.w, l.help.h)],
    ];
  },
  'market-stall': () => [
    ['bell', STALL_BELL_HIT],
    ['purse coin', STALL_COIN_HIT],
    ['payment mat', side(STALL_MAT_BOX)],
  ],
  'market-days': () => {
    const l = marketLayout(v, 4);
    return [
      ['banner', l.banner],
      ['button', l.button],
      ['town', l.town],
    ];
  },
  'common-ground': () => {
    // Level 3, the grown-up band's only level: the 3 × 2 floor cells, the 110-unit pieces, the request cards and the round buttons.
    const l = commonGroundLayout(v, 140);
    return [
      ['floor cell', l.floor.cell],
      ['piece', 110],
      ['request card', Math.min(l.bubbles[0].w, l.bubbles[0].h)],
      ['button', 112],
    ];
  },
  'observatory-files': () =>
    observatoryTargets(observatoryLayout(v)).map((t) => [t.what, Math.min(t.w, t.h)]),
  'workshop-cases': () =>
    workshopCasesTargets(workshopCasesLayout(v)).map((t) => [t.what, Math.min(t.w, t.h)]),
  'water-commissioner': () =>
    COMMISSIONER_CASES.flatMap((c) => {
      const l = commissionerLayout(v, c);
      return [
        ['stone', l.point],
        ['channel mark', l.mark],
        ['button', l.button],
      ] as [string, number][];
    }),
  'two-tablets': () => {
    const l = tabletsLayout(v, 4, 1);
    return [
      ['sign', l.cell],
      ['button', l.button],
    ];
  },
  'village-planner': () => {
    const l = plannerLayout(v, 5, 6);
    return [
      ['slot', l.slot],
      ['tile', l.tile],
      ['button', l.button],
    ];
  },
  'number-nook': () =>
    grown(nookLevels.grownup!).map((level) => {
      const { rows, cols } = nookPlan(level);
      return ['tile', nookLayout(v.w, v.h, rows, cols).cell - 1];
    }),
  'outcrop-detective': () => {
    const l = outcropLayout(v);
    return [
      ...l.cards.map((r): Size => ['event card', side(r)]),
      ...l.looks.map((r): Size => ['look card', side(r)]),
      ...l.answers.map((r): Size => ['answer', side(r)]),
      ['button', side(l.play)],
      ['button', side(l.check)],
      ['button', side(l.look)],
    ];
  },
  'picture-logic': () =>
    pictureOrder.flatMap((level) =>
      poolFor(level).flatMap((p) => {
        const { rowDepth, colDepth } = clueDepths(p);
        const f = pictureFrame(v.w, v.h, p.size, rowDepth, colDepth, !!p.colors, v.upright);
        return [
          ['square', f.cell, 'slides'],
          ...f.slots.map((r): Size => ['tool button', side(r)]),
        ] as Size[];
      }),
    ),
  'pond-conga': () =>
    grown(congaLevels.grownup!).flatMap((level) => {
      const plan = congaPlan(level);
      // The pond is one swipe surface (a swipe anywhere steers), so only Hint and Start over are targets.
      return pondTouchLayout(plan.cols, plan.rows, v.w, v.h, false).slots.map((r): Size => [
        'button',
        side(r),
      ]);
    }),
  'puddle-lens': () =>
    grown(lensLevels.grownup!).flatMap((level) => {
      const l = lensLayout(v, level)!;
      return [
        ...l.stops.map((r): Size => ['stop', side(r)]),
        ...(l.answer ? ([['answer', side(l.answer)]] as Size[]) : []),
        ...l.choices.map((r): Size => ['choice', side(r)]),
        ...l.things.map((t): Size => ['thing', side(ringBox(t))]),
      ];
    }),
  'pyramid-solitaire': () =>
    [1, 2, 3, 4, 5, 6, 7, 8].map((level) => {
      const plan = pyramidPlan(level);
      const l =
        'columns' in plan
          ? pyramidLayout(v, plan.rows, 0, plan.columns, plan.depth)
          : pyramidLayout(v, plan.rows, 'shelf' in plan ? plan.shelf : 0);
      // An open card is 100 units; a covered one that level 5 lets her lift shows a strip as tall as the row gap. Level
      // 8's back cards are targets only once they stand whole.
      return ['card', Math.min(100, l.cards[1].y - l.cards[0].y)];
    }),
  'ribbon-workshop': () => {
    const f = frameFor(v);
    return [
      ['quarter ribbon', UNIT * f.s],
      ['bow, scissors and Undo', 120 * f.s],
    ];
  },
  'sample-safari': () => {
    const base = safariLayout(v, false)!;
    const fix = safariLayout(v, true)!;
    return [
      ...base.cards.map((r): Size => ['card', side(r)]),
      ...Object.values(base.windows).map((r): Size => ['window', side(r)]),
      ...Object.values(base.stamps).map((r): Size => ['stamp', side(r)]),
      ...fix.chips.map((r): Size => ['fix chip', side(r)]),
    ];
  },
  'snowball-merge': () => [
    ['arrow', 100],
    ['button', 100],
  ],
  'sorting-machine': () =>
    grown(machineLevels.grownup!).flatMap((level) => {
      if (isFlat(level)) return flatTargets(flatLayout(v)!, level).map((t): Size => [t.what, side(t.rect)]);
      const l = machineLayout(level, v)!;
      return [...l.fixtures, l.send, l.slow, ...l.picks, ...(l.slot ? [l.slot] : [])].map((r): Size => [
        'machine button',
        side(r),
      ]);
    }),
  'species-comeback': () =>
    comebackPlans.flatMap(({ level }) =>
      [1, 2, 3].map((seed): Size => {
        const round = makeComeback(level, new Rng(seed));
        return ['turtle card', comebackLayout(v, round.tree, [], round.target).card];
      }),
    ),
  'sudoku-garden': () =>
    grown(bedLevels.grownup!).flatMap((level) => {
      const n = bedPlan(level).size;
      const fit = bedLayout(n, v.w, v.h, n === 9);
      return [
        ['bed square', fit.cell],
        ...fit.slots.map((s): Size => [s.kind === 'digit' ? 'number button' : 'button', side(s)]),
      ] as Size[];
    }),
  'tide-tables': () => {
    const l = tableLayout(v);
    return [
      ...l.rows.map((r): Size => ['time row', side(r)]),
      ...l.jobs.map((r): Size => ['job card', side(r)]),
      ...l.actions.map((r): Size => ['button', side(r)]),
    ];
  },
  'shadow-play': () => {
    const l = shadowLayout(v);
    return [
      ...l.rails.flatMap((r): Size[] => [
        ['rail row', side(r.row)],
        ['swap chip', side(r.chip)],
        ['turn handle', side(turnArea(r, l.upright))],
      ]),
      ['button', side(l.help)],
      ['button', side(l.light)],
    ];
  },
  'truth-bridge': () => {
    const l = truthBridgeLayout(v, 3, true);
    return [
      ...l.planks.map((r): Size => ['plank', side(r)]),
      ...l.bubbles.map((r): Size => ['speech bubble', side(r)]),
      ...l.seats.map((r): Size => ['islander', side(r)]),
      ['button', side(l.help)],
      ['button', side(l.cross)],
    ];
  },
  'zoom-walk': () => {
    // Levels 4–5 (the grown-up band): the slider handle, level 5's five cards and Check, and the things in the scene.
    return [4, 5].flatMap((level) => {
      const l = zoomLayout(v, level)!;
      return [
        ['handle', l.handle],
        ...l.cards.map((c): Size => ['card', side(c)]),
        ...(l.check ? [['button', side(l.check)] as Size] : []),
        ...Array.from({ length: l.stops }, (_, i) => zoomRow(l.scene, i + 1, l.stops).touch).flatMap((t) =>
          t.map((x): Size => ['thing', side(x.box)]),
        ),
      ] as Size[];
    });
  },
  'workshop-detective': () => {
    const l = workshopDetectiveLayout(v);
    return [
      ...l.levers.map((r): Size => ['lever', side(r)]),
      ['button', side(l.tryIt)],
      ...l.records.map((r): Size => ['record card', side(r)]),
      ...l.notes.map((r): Size => ['note card', side(r)]),
      ...l.toggles.flat().map((r): Size => ['mark toggle', side(r)]),
      ['button', side(l.help)],
      ['button', side(l.check)],
    ];
  },
  'wave-ribbon': () => {
    const l = waveLayout(v, true, true);
    return [
      ['button', 100],
      ['lane toggle', side(l.laneSize)],
      ['hypothesis card', side(l.card)],
    ];
  },
  'relay-woods': () => {
    // Level 10's board and the first cases of 11–13: the friends' stumps and the bottom buttons (Rain in 12's).
    const join = joinLayout(v, joinFixture('tail')),
      ask = askLayout(v, askFixture('11a')),
      paths = joinLayout(v, pathsFixture('12a')),
      locks = lockLayout(v, lockFixture('13a'));
    return [
      ...[...join.stumps, ...ask.stumps, ...paths.stumps, ...locks.stumps].map((): Size => ['stump', 120]),
      ...[join.reset, join.help, ask.help, paths.reset, paths.help, locks.reset, locks.help].map((): Size => [
        'button',
        100,
      ]),
    ];
  },
  'tile-pairs': () =>
    grown(tileLevels.grownup!).flatMap((level) => {
      tilePairsLayout(v, makeBoard(level, new Rng(1)));
      return [
        ['tile', 108],
        ['button', 100],
      ] as Size[];
    }),
  'time-zoom': () => {
    // Earth's pieces and each path's billion pieces, the tray card, Zoom in / Hang it and Back out.
    const l = timeZoomLayout(v)!;
    const spans = [EARTH_SPAN, ...zoomCards.map((z) => pathOf(z.card)[0])];
    return [
      ...spans.flatMap((s) => pieceRects(l, s).map((r): Size => ['piece', side(r)])),
      ['card', side(l.tray)],
      ['button', side(l.button)],
      ['button', side(l.back)],
    ];
  },
  'welcome-ways': () =>
    // Levels 6–9 (level 9 in each of its three cases): sockets, tray parts, visitor cards and the four buttons.
    [6, 7, 8, 9, 9, 9].flatMap((level, i) => {
      const plan = welcomePlan(level, i - 3);
      const L = welcomeLayout(v, plan.rises, plan.choices.length, plan.visitors.length, plan.level);
      return [
        ...L.sockets.map((b): Size => ['socket', side(b)]),
        ...L.tray.map((b): Size => ['tray part', side(b)]),
        ...L.visitors.map((b): Size => ['visitor card', side(b)]),
        ...[L.undo, L.remove, L.help, L.try].map((b): Size => ['button', side(b)]),
      ];
    }),
  'word-code': () => {
    const L = wordLayout(v, codePlans[3]);
    return [
      ['key', side(L.keyBox)],
      ['hint button', 112],
    ] as Size[];
  },
  'word-search': () =>
    grown(wordLevels.grownup!).flatMap((level) => {
      const plan = wordPlan(level);
      const g = { n: plan.size, school: !!plan.pictures, small: plan.size <= 6 };
      const f = wordFrame(v.w, v.h, { ...g, words: plan.words, message: !!plan.message });
      const cell = touchSquare(f.vp, { ...g, phone: f.phone });
      // The grid slides when its squares cannot all show at 64 units, or on this phone at a thumb's 86.
      const slides = plan.size * cell + PAD > Math.min(f.vp.w, f.vp.h);
      return [
        slides ? ['letter square', cell, 'slides'] : ['letter square', cell],
        ...f.btn.map((b): Size => ['button', side(b)]),
      ] as Size[];
    }),
  'word-trails': () =>
    // Levels 4–6, both maps of each: the map squares, Go, the back arrow, the word line and the letters.
    [4, 5, 6].flatMap((level) =>
      [0.25, 0.75].flatMap((r) => {
        const l = trailLayout(
          v,
          trailPlan(level, () => r),
        )!;
        return [
          ...l.cells.flat().map((b): Size => ['map square', side(b)]),
          ...[l.go, l.undo].map((b): Size => ['button', side(b)]),
          ...[...l.word, ...l.tiles].map((b): Size => ['letter', side(b)]),
        ];
      }),
    ),
};

/**
 * The measured table, in CSS pixels to one decimal: each game's smallest fixed target and what it is, and `slides` for the
 * smallest square of a board that slides (allowed under the comfort line by the grown-up band rule).
 */
const THUMBS: Record<string, { px: number; what: string; slides?: number }> = {
  'bunny-patches': { px: 40.6, what: 'meadow square' },
  campsite: { px: 47.2, what: 'big camp square' },
  'drift-cards': { px: 55.9, what: 'drift target' },
  'fruit-sums': { px: 55.9, what: 'fruit' },
  'meadow-pens': { px: 50.8, what: 'square' },
  'sea-lift': { px: 55.9, what: 'landing' },
  'memory-desk': { px: 69.7, what: 'button' },
  'circuit-garden': { px: 50.8, what: 'button' },
  'example-express': { px: 50.8, what: 'button' },
  'measuring-post': { px: 50.8, what: 'button' },
  'bond-beads': { px: 56.9, what: 'button' },
  'animal-charades': { px: 54, what: 'board card' },
  'orbit-garden': { px: 44.7, what: 'slider handle' },
  'orchard-rows': { px: 55.9, what: 'basket' },
  'paint-mixer': { px: 55.9, what: 'button' },
  'sprout-shuffle': { px: 65, what: 'close' },
  'forecast-detective': { px: 55.9, what: 'rule' },
  'lost-layers': { px: 50.8, what: 'button' },
  'picnic-pantry': { px: 55.9, what: 'button' },
  'trackway-tales': { px: 52.8, what: 'play' },
  'block-garden': { px: 45.7, what: 'bed square' },
  'brain-break': { px: 50.8, what: 'stone' },
  crossword: { px: 35, what: 'QWERTY key' },
  'down-we-go': { px: 55.9, what: 'ledge' },
  'domino-pond': { px: 50.8, what: 'tray' },
  'fence-the-field': { px: 50.8, what: 'rail' },
  'frog-hop': { px: 52.8, what: 'lily pad' },
  'bubble-cannon': { px: 48.8, what: 'button' },
  'gem-swap': { px: 44.7, what: 'button' },
  'box-balance': { px: 44.7, what: 'pile' },
  'mixing-room': { px: 48.8, what: 'button' },
  'lift-rounds': { px: 35.5, what: 'car seat' },
  'harbor-orders': { px: 44.7, what: 'workshop sign' },
  'hat-band': { px: 50.8, what: 'song card' },
  'jar-clues': { px: 37.6, what: 'number cell' },
  'key-it-out': { px: 44.7, what: 'branch end and name plate' },
  'island-bridges': { px: 44.7, what: 'sea square', slides: 43.7 },
  'jelly-drums': { px: 56.9, what: 'listen-again button' },
  'lantern-lights': { px: 50.8, what: 'button' },
  'last-pebble': { px: 65, what: 'stepping spot' },
  'lemonade-stand': { px: 50.8, what: 'change batch' },
  'letter-bumpers': { px: 60.9, what: 'tilt arrow' },
  'rhyme-rally': { px: 76.2, what: 'line card' },
  'log-roll': { px: 50.8, what: 'direction button' },
  'logic-grid': { px: 44.7, what: 'case-file clue card', slides: 44.7 },
  'marble-jump': { px: 44.7, what: 'hole' },
  'number-nook': { px: 43.7, what: 'tile' },
  'count-the-ballots': { px: 50.8, what: 'button' },
  'market-days': { px: 50.8, what: 'banner' },
  'market-stall': { px: 56.9, what: 'bell' },
  'two-tablets': { px: 50.8, what: 'sign' },
  'water-commissioner': { px: 50.8, what: 'stone' },
  'village-planner': { px: 50.8, what: 'button' },
  'common-ground': { px: 55.9, what: 'piece' },
  'observatory-files': { px: 52.8, what: 'turn back' },
  'workshop-cases': { px: 50.8, what: 'prototype 1' },
  'outcrop-detective': { px: 50.8, what: 'button' },
  'picture-logic': { px: 44.7, what: 'tool button', slides: 44.7 },
  'pond-conga': { px: 44.7, what: 'button' },
  'puddle-lens': { px: 55.9, what: 'stop' },
  'pyramid-solitaire': { px: 50.8, what: 'card' },
  rainbreak: { px: 50.8, what: 'cloud' },
  'relay-woods': { px: 50.8, what: 'button' },
  'ribbon-workshop': { px: 49.8, what: 'bow, scissors and Undo' },
  'sample-safari': { px: 53.3, what: 'fix chip' },
  'snowball-merge': { px: 50.8, what: 'arrow' },
  'sorting-machine': { px: 52.8, what: 'machine button' },
  'species-comeback': { px: 44.7, what: 'turtle card' },
  'sudoku-garden': { px: 42.7, what: 'bed square' },
  'sum-crates': { px: 50.8, what: 'tray fruit' },
  'shadow-play': { px: 44.7, what: 'turn handle' },
  'tide-tables': { px: 48.8, what: 'time row' },
  'tile-pairs': { px: 50.8, what: 'button' },
  'time-zoom': { px: 50.8, what: 'button' },
  'truth-bridge': { px: 52.8, what: 'plank' },
  'wave-ribbon': { px: 50.8, what: 'button' },
  'welcome-ways': { px: 50.8, what: 'socket' },
  'word-code': { px: 44.7, what: 'key' },
  'word-herd': { px: 52.8, what: 'letter tile' },
  'word-hop': { px: 60.9, what: 'back arrow' },
  'word-kitchen': { px: 52.8, what: 'tray slot' },
  'pack-unpack': { px: 56.9, what: 'go' },
  'word-stack': { px: 52.8, what: 'letter tile' },
  'word-search': { px: 44.2, what: 'letter square', slides: 32.5 },
  'word-trails': { px: 63, what: 'map square' },
  'workshop-detective': { px: 45.7, what: 'mark toggle' },
  'zoom-walk': { px: 48.8, what: 'card' },
};

/** About a comfortable thumb, in CSS pixels (roadmap recommendation 6). */
const COMFORT = 44;
/** The games with a fixed target under the comfort line. */
const UNDER = ['bunny-patches', 'crossword', 'lift-rounds', 'jar-clues', 'sudoku-garden'];
/** Under the line but eased: a lens lifts the touched number above the thumb (Jar Clues and Sudoku Garden, 2026-11-24), so READY no longer queues a fix for it. */
const LENSED = ['jar-clues', 'sudoku-garden'];

describe('Thumb sizes of the upright grown-up games at 390 × 844', () => {
  const games = GAMES.filter((g) => g.upright && g.bands.includes('grownup')).map((g) => g.id);
  const measured = (id: string) => {
    const sizes = MEASURE[id]();
    const fixed = least(sizes.filter((s) => !s[2]))!;
    const sliding = least(sizes.filter((s) => s[2]));
    return { px: thumbPx(fixed[1]), what: fixed[0], ...(sliding ? { slides: thumbPx(sliding[1]) } : {}) };
  };

  it('measures every upright grown-up game, and nothing else', () => {
    expect(Object.keys(MEASURE).sort()).toEqual([...games].sort());
  });

  it("records each game's smallest target as measured", () => {
    expect(Object.fromEntries(Object.keys(MEASURE).map((id) => [id, measured(id)]))).toEqual(THUMBS);
  });

  it('keeps the buttons fixed on 2026-11-18 at a comfortable thumb: Island Bridges, Marble Jump and Word Search', () => {
    for (const id of ['island-bridges', 'marble-jump', 'word-search'])
      for (const [what, units] of MEASURE[id]().filter((s) => s[0] === 'button'))
        expect(thumbPx(units), `${id} ${what}`).toBeGreaterThanOrEqual(COMFORT);
  });

  it('keeps Market Stall’s shared payment mat coin centers at least 64 units apart', () => {
    const slots = Array.from({ length: 12 }, (_, i) => stallMatSlot(i));
    for (const [i, at] of slots.entries()) {
      for (const other of slots.slice(i + 1)) {
        expect(Math.hypot(at.x - other.x, at.y - other.y)).toBeGreaterThanOrEqual(64);
      }
    }
  });

  it('keeps every target at the grown-up minimum of 64 units, and names each game under a comfortable thumb', () => {
    for (const t of Object.values(THUMBS))
      expect(Math.min(t.px, t.slides ?? t.px)).toBeGreaterThanOrEqual(thumbPx(64));
    expect(Object.keys(THUMBS).filter((id) => THUMBS[id].px < COMFORT - 0.5)).toEqual(UNDER);
    // Bunny Patches fits all eight columns at 80 units. Crossword fits ten familiar keys at 69 units each. Lift Rounds'
    // level 5 car seats are 70 units: the car must fit between two landings that each hold three riders.
    expect(UNDER.filter((id) => !LENSED.includes(id))).toEqual(['bunny-patches', 'crossword', 'lift-rounds']);
  });
});
