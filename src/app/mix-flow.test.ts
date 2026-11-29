import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaults } from '../progress/save';
import { store } from '../progress/store';
import { gameById } from '../games/registry';
import { GameScene } from './scenes/GameScene';
import type { GameMix } from './scenes/game-mix';
import { discoveryMemory, introMemory, mixMemory, type MixRound } from './discovery';
import { introKey } from '../content/howto';
import { keepMoving } from '../content/keep-moving';
import { MixHost } from './mix';
import { Container } from 'pixi.js';
import { Tweener } from '../engine/tween';
vi.mock('../audio/voice', () => ({ voice: { stop: vi.fn(), say: vi.fn(async () => {}) } }));
// The saved mix (D5b) asks the store for a debounced write: no IndexedDB here.
vi.mock('idb-keyval', () => ({ get: async () => undefined, set: async () => {}, del: async () => {} }));

// The real result callbacks of a mix round, without a renderer: a scene that has claimed stop `p`'s round.
function mixResult(p = 0, lead?: MixRound['lead']) {
  const round = mixMemory.launch(store.data, p, lead)!;
  const launched: unknown[][] = [];
  const places: unknown[] = [];
  const scene = Object.assign(Object.create(GameScene.prototype), {
    mod: gameById(['bubble-pop', 'sing-along-barn', 'fill-dump'][p]),
    band: 'lap',
    gone: false,
    navigating: false,
    resultReady: true,
    returningTouch: false,
    inputInUse: { kind: 'touch' },
    discoveryToken: discoveryMemory.token(store.data),
    speechSerial: 0,
    origin: { place: 'lap' },
    mixRound: mixMemory.claim(store.data),
    finished: true,
    resultSpeech: Promise.resolve(),
    introToken: introMemory.token(store.data),
    fingers: new Set<number>(),
    keepPending: false,
  });
  scene.app = {
    scene,
    paused: false,
    go: { game: (...args: unknown[]) => launched.push(args), place: (band: unknown) => places.push(band) },
  };
  return { scene, mix: scene.mix as GameMix, launched, places, round };
}
beforeEach(() => {
  store.data = defaults();
  store.data.profile.band = 'lap';
  discoveryMemory.clear();
  mixMemory.end();
  mixMemory.start(store.data, 'lap');
});

describe('Little surprises result callbacks', () => {
  it('suppresses D1b inside a mix and holds the mix only for the current round', () => {
    const { scene } = mixResult(0);
    expect(scene.candidates()).toEqual([]);
    expect(scene.holdsMix()).toBe(true);
    mixMemory.launch(store.data, 0); // Again made a newer round
    expect(scene.holdsMix()).toBe(false);
  });
  it('Next stop launches the next upcoming stop once at the home spot, resolving the band at the press', () => {
    const { mix, launched, round } = mixResult(0);
    mixMemory.finish(round, store.data, 5);
    mix.chooseMixNext();
    mix.chooseMixNext();
    expect(launched).toEqual([['sing-along-barn', 'lap', undefined, false, { place: 'lap' }]]);
    expect(mixMemory.claim(store.data)?.p).toBe(1);
  });
  it('Skip on the result hops over the shown next stop; All done goes to the ending on the home spot', () => {
    const { mix, places, round } = mixResult(0);
    mixMemory.finish(round, store.data, 5);
    mix.skipMixNext();
    expect(mixMemory.at(store.data, 'lap')!.items.map((i) => i.state)).toEqual([
      'played',
      'skipped',
      'upcoming',
    ]);
    mix.skipMixNext();
    mix.chooseMixNext();
    expect(places).toEqual(['lap']);
  });
  it('the pause sheet skip keeps a played stop played and opens the next stop', () => {
    const first = mixResult(0);
    mixMemory.finish(first.round, store.data, 5);
    const replay = mixResult(0); // Again, abandoned through the pause sheet
    replay.scene.finished = false;
    replay.mix.skipFromPause();
    expect(mixMemory.at(store.data, 'lap')!.items[0]).toEqual({ state: 'played', seed: 5 });
    expect(replay.launched[0][0]).toBe('sing-along-barn');
  });
  it('ignores late presses after the save is replaced or the mix has ended', () => {
    const { scene, launched } = mixResult(0);
    mixMemory.end();
    scene.mix.chooseMixNext();
    scene.mix.skipMixNext();
    store.data = defaults();
    scene.mix.skipFromPause();
    expect(launched).toEqual([]);
  });
});

describe('Little surprises stop cards (D3)', () => {
  const states = () => mixMemory.at(store.data, 'lap')!.items.map((i) => i.state);
  it("the result's Home opens the next-up stop's card with cards on, and the sheet's home spot with them off", () => {
    store.data.settings.howToCards = true;
    const on = mixResult(0);
    mixMemory.finish(on.round, store.data, 5);
    on.scene.leave();
    expect(on.launched).toEqual([['sing-along-barn', 'lap', undefined, false, { place: 'lap' }]]);
    expect(on.places).toEqual([]);
    mixMemory.start(store.data, 'lap');
    store.data.settings.howToCards = false;
    const off = mixResult(0);
    mixMemory.finish(off.round, store.data, 5);
    off.scene.leave();
    expect([off.launched, off.places]).toEqual([[], ['lap']]);
  });
  it("the corner Home mid-round returns to the same stop's card while it is upcoming, and the ending once none remain", () => {
    store.data.settings.howToCards = true;
    mixMemory.apply(store.data, { type: 'skip', p: 0 });
    const mid = mixResult(1);
    mid.scene.finished = false;
    mid.scene.leave();
    expect(mid.launched.map((a) => a[0])).toEqual(['sing-along-barn']);
    expect(mixMemory.claim(store.data)?.p).toBe(1);
    mixMemory.apply(store.data, { type: 'skip', p: 1 });
    const last = mixResult(2);
    mixMemory.finish(last.round, store.data, 5);
    last.scene.leave();
    expect([last.launched, last.places]).toEqual([[], ['lap']]);
  });
  it("Back on an upcoming stop's card ends the mix at the home spot, never the same card again", () => {
    store.data.settings.howToCards = true;
    const { scene, launched, places } = mixResult(0);
    scene.finished = false;
    scene.resultReady = false;
    scene.backFromIntro();
    expect([launched, places, mixMemory.live(store.data)]).toEqual([[], ['lap'], undefined]);
  });
  it("Skip on a card hops the shown stop once and opens the next stop's card, saying the hop first; on the last, the ending", () => {
    store.data.settings.howToCards = true;
    const first = mixResult(0);
    first.scene.finished = false;
    first.mix.skipFromCard();
    first.mix.skipFromCard();
    expect(states()).toEqual(['skipped', 'upcoming', 'upcoming']);
    expect(first.launched).toEqual([['sing-along-barn', 'lap', undefined, false, { place: 'lap' }]]);
    expect(mixMemory.claim(store.data)).toMatchObject({ p: 1, lead: 'mix.skip' });
    mixMemory.apply(store.data, { type: 'skip', p: 1 });
    const last = mixResult(2);
    last.scene.finished = false;
    last.mix.skipFromCard();
    expect([last.launched, last.places, states()]).toEqual([[], ['lap'], ['skipped', 'skipped', 'skipped']]);
  });
  it("a played stop's card (Again from a result) has no Skip to give", () => {
    store.data.settings.howToCards = true;
    const first = mixResult(0);
    mixMemory.finish(first.round, store.data, 5);
    const again = mixResult(0);
    again.scene.finished = false;
    again.mix.skipFromCard();
    expect([again.launched, states()]).toEqual([[], ['played', 'upcoming', 'upcoming']]);
  });
  it("the mix spot launches stop 0's card with cards on, and the home spot opens only the ending", () => {
    store.data.settings.howToCards = true;
    mixMemory.end();
    const launched: unknown[][] = [];
    const app = { go: { game: (...args: unknown[]) => launched.push(args) } };
    const view = () => ({ w: 1024, h: 768, scale: 1 });
    const host = new MixHost(app as never, 'lap', new Container(), view as never, new Tweener(), []);
    host.start();
    expect(launched).toEqual([['bubble-pop', 'lap', undefined, false, { place: 'lap' }]]);
    expect([host.sheet, mixMemory.claim(store.data)?.p]).toEqual([null, 0]);
    const back = new MixHost(app as never, 'lap', new Container(), view as never, new Tweener(), []);
    back.resume();
    expect(back.sheet).toBeNull();
  });
});

describe('Make my mix (D5a) on the home spot', () => {
  const make = () => {
    vi.stubGlobal('window', new EventTarget());
    const launched: unknown[][] = [];
    const app = { go: { game: (...args: unknown[]) => launched.push(args) } };
    const view = () => ({ w: 1024, h: 768, scale: 1 });
    const host = new MixHost(app as never, 'lap', new Container(), view as never, new Tweener(), [
      'bubble-pop',
      'peekaboo-barn',
      'sing-along-barn',
      'fill-dump',
    ]);
    return { host, launched };
  };
  beforeEach(() => {
    store.data.settings.howToCards = true;
    mixMemory.forget();
    store.data.mix = { lineups: {}, session: null }; // the outer start saved a session (D5b): these taps start fresh
  });

  it('a hold of 0.6 s opens the table with no session, and its lift is consumed; a shorter press is an ordinary tap', () => {
    const { host } = make();
    const node = new Container();
    host.holdStart(node, 0, 0, 40);
    host.update(0.4);
    expect([host.table, host.consumeHold()]).toEqual([null, false]);
    host.holdStart(node, 0, 0, 40);
    host.update(0.35);
    host.update(0.3);
    expect(host.table).not.toBeNull();
    expect(mixMemory.live(store.data)).toBeUndefined();
    expect(host.consumeHold()).toBe(true);
    expect(host.consumeHold()).toBe(false);
  });
  it("a shuffle (D7b) holds its lineup and shows it on the table without starting anything; only the spot's own games count", () => {
    const { host, launched } = make();
    expect(host.shufflePool(['fill-dump', 'not-a-game', 'bubble-pop'])).toEqual(['fill-dump', 'bubble-pop']);
    expect(host.shuffleInto([])).toBe(false);
    expect(host.shuffleInto(['fill-dump', 'bubble-pop'])).toBe(true);
    expect(host.table!.lineup).toEqual(['fill-dump', 'bubble-pop']);
    expect(mixMemory.lineup(store.data, 'lap')).toEqual(['fill-dump', 'bubble-pop']);
    expect([mixMemory.live(store.data), launched]).toEqual([undefined, []]);
    // A table is already open: a second shuffle changes nothing.
    expect(host.shuffleInto(['sing-along-barn'])).toBe(false);
  });
  it('a swipe or cancel before 0.6 s opens nothing', () => {
    const { host } = make();
    host.holdStart(new Container(), 0, 0, 40);
    host.update(0.5);
    host.holdCancel();
    host.update(0.5);
    expect(host.table).toBeNull();
  });
  it('edits change the held lineup at once and speak; Play starts that lineup, and the spot replays it after the session ends', async () => {
    const { voice } = await import('../audio/voice');
    const { host, launched } = make();
    host.openTable();
    const actions = (host.table as unknown as { actions: Record<string, (...a: unknown[]) => unknown> })
      .actions;
    actions.add('peekaboo-barn');
    actions.add('bubble-pop');
    expect(vi.mocked(voice.say)).toHaveBeenLastCalledWith('mix.in', { title: expect.any(String) });
    actions.add('fill-dump');
    expect(vi.mocked(voice.say)).toHaveBeenLastCalledWith('mix.full');
    expect(host.table!.lineup).toEqual([
      'bubble-pop',
      'sing-along-barn',
      'fill-dump',
      'peekaboo-barn',
      'bubble-pop',
    ]);
    actions.move(4, 0);
    expect(actions.remove(2)).toBe(true);
    expect(host.table!.lineup).toEqual(['bubble-pop', 'bubble-pop', 'fill-dump', 'peekaboo-barn']);
    actions.play();
    expect(host.table).toBeNull();
    expect(mixMemory.live(store.data)!.ids).toEqual([
      'bubble-pop',
      'bubble-pop',
      'fill-dump',
      'peekaboo-barn',
    ]);
    expect(launched).toEqual([['bubble-pop', 'lap', undefined, false, { place: 'lap' }]]);
    mixMemory.end();
    make().host.start();
    expect(mixMemory.live(store.data)!.ids).toEqual([
      'bubble-pop',
      'bubble-pop',
      'fill-dump',
      'peekaboo-barn',
    ]);
  });
  it('the last stop cannot leave, Reset brings back Little surprises, the same player coming back finds their saved lineup, a new save starts from the default', async () => {
    const { voice } = await import('../audio/voice');
    const { host } = make();
    host.openTable();
    const actions = (host.table as unknown as { actions: Record<string, (...a: unknown[]) => unknown> })
      .actions;
    actions.remove(0);
    actions.remove(0);
    expect(actions.remove(0)).toBe(false);
    expect(vi.mocked(voice.say)).toHaveBeenLastCalledWith('mix.one');
    expect(host.table!.lineup).toEqual(['fill-dump']);
    actions.reset();
    expect(host.table!.lineup).toEqual(['bubble-pop', 'sing-along-barn', 'fill-dump']);
    actions.remove(1);
    actions.back();
    expect([host.table, mixMemory.live(store.data)]).toEqual([null, undefined]);
    expect(store.data.mix.lineups).toEqual({ lap: ['bubble-pop', 'fill-dump'] });
    mixMemory.forget();
    make().host.start();
    expect(mixMemory.live(store.data)!.ids).toEqual(['bubble-pop', 'fill-dump']);
    mixMemory.forget();
    store.data = { ...defaults(), profile: { name: '', band: 'lap' } };
    make().host.start();
    expect(mixMemory.live(store.data)!.ids).toEqual(['bubble-pop', 'sing-along-barn', 'fill-dump']);
  });
  it('a held game that left the pool is dropped when the spot starts a mix', () => {
    mixMemory.hold(store.data, 'lap', ['teddy-doctor-not-here', 'fill-dump']);
    make().host.start();
    expect(mixMemory.live(store.data)!.ids).toEqual(['fill-dump']);
  });
});

describe('Keep moving in a mix (D6)', () => {
  const MODS = ['bubble-pop', 'sing-along-barn', 'fill-dump'];
  /** Play pressed on a stop's full card this visit, at the level its scene would build. */
  const introduce = (p: number, level = 1) =>
    introMemory.introduced(
      introMemory.token(store.data),
      store.data,
      introKey({ id: MODS[p], band: 'lap', level, input: 'mouse' }),
    );
  beforeEach(() => {
    introMemory.clear();
    store.data.settings.howToCards = true;
    store.data.settings.keepMoving = true;
  });
  const finished = () => {
    const r = mixResult(0);
    mixMemory.finish(r.round, store.data, 5);
    return r;
  };

  it('after the result speech, hands off to the next stop with a keep lead; the next card waits when it is new', () => {
    const { scene, launched } = finished();
    expect(keepMovingAnswer(scene)).toBe('card');
    scene.mix.endOfResultSpeech();
    expect(launched).toEqual([['sing-along-barn', 'lap', undefined, false, { place: 'lap' }]]);
    expect(mixMemory.claim(store.data)?.lead).toBe('keep');
  });
  it('answers go for a stop introduced at the level it would build at, and card once a pin moves that level', () => {
    introduce(1);
    expect(keepMovingAnswer(finished().scene)).toBe('go');
    // Sing-Along Barn's lap levels are 1 and 2: a pin on 2 resolves to a level she has not been shown.
    store.pin('sing-along-barn', 2);
    const { scene } = finished();
    expect(scene.mix.keepMovingCase().introduced).toBe(false);
    expect(keepMovingAnswer(scene)).toBe('card');
    introduce(1, 2);
    expect(keepMovingAnswer(scene)).toBe('go');
  });
  it('waits with the switch off, with cards off, on a pending Keep, after a press, and after Pause', () => {
    const cases: ((scene: Record<string, unknown>) => void)[] = [
      () => (store.data.settings.keepMoving = false),
      () => (store.data.settings.howToCards = false),
      (scene) => (scene.keepPending = true),
      (scene) => (scene.speechSerial = 7), // pressed after the queue ended
      () => mixMemory.pause(store.data),
    ];
    for (const change of cases) {
      store.data.settings.keepMoving = true;
      store.data.settings.howToCards = true;
      mixMemory.start(store.data, 'lap');
      const { scene, launched } = finished();
      scene.mix.handoffSerial = scene.speechSerial;
      change(scene);
      scene.mix.askKeepMoving();
      expect(launched).toEqual([]);
    }
  });
  it('waits on All done after the last stop', () => {
    mixMemory.apply(store.data, { type: 'skip', p: 1 });
    mixMemory.apply(store.data, { type: 'skip', p: 2 });
    const { scene, launched, places } = finished();
    scene.mix.endOfResultSpeech();
    expect([launched, places]).toEqual([[], []]);
  });
  it('waits for a finger to lift, then asks again', () => {
    const { scene, launched } = finished();
    scene.fingers.add(3);
    scene.mix.endOfResultSpeech();
    expect([launched, scene.mix.handoffPending]).toEqual([[], true]);
    scene.fingers.delete(3); // the scene's pointerup; its next frame asks again
    scene.mix.updateResult();
    expect(launched.map((a) => a[0])).toEqual(['sing-along-barn']);
  });
  it('a keep lead goes straight in only at the introduced level: a stepped-up level gets the card', () => {
    introduce(1);
    const go = mixResult(1, 'keep').scene;
    go.level = 1;
    expect(go.mix.keepMovingIn()).toBe(true);
    mixMemory.start(store.data, 'lap');
    store.data.games['sing-along-barn'] = { ...store.data.games['sing-along-barn'], level: 2 } as never;
    const stepped = mixResult(1, 'keep');
    stepped.scene.level = 2;
    expect(stepped.scene.introKeyFor('mouse')).toContain('|2|');
    expect(stepped.mix.keepMovingIn()).toBe(false);
    // An ordinary lead never skips the card.
    mixMemory.start(store.data, 'lap');
    const plain = mixResult(1).scene;
    plain.level = 1;
    expect(plain.mix.keepMovingIn()).toBe(false);
  });
});

function keepMovingAnswer(scene: {
  speechSerial: number;
  mix: { keepMovingCase(): Parameters<typeof keepMoving>[0]; handoffSerial: number };
}) {
  scene.mix.handoffSerial = scene.speechSerial;
  return keepMoving(scene.mix.keepMovingCase());
}
