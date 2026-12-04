import type { Language2 } from '../progress/save';
import { playerChanged, selectPlayer } from '../app/players';
import { applySettings } from '../app/settings';
import { voice } from '../audio/voice';
import { GAMES, playsByTouch } from '../games/registry';
import type { GameModule } from '../games/types';
import { BANDS, playBand, type Band } from '../progress/bands';
import { levelsInOrder } from '../progress/difficulty';
import {
  bandForYears,
  cardName,
  checkBirthInput,
  completedYears,
  isBlankProfile,
} from '../progress/profiles';
import { store } from '../progress/store';
import { LANDS, visibleGames } from '../content/lands';
import { atHomeCard } from '../content/athome';
import { ribbonDiagramSvg, talkCards } from '../content/talk';
import { puzzlePageCard } from '../content/puzzle-page';
import { projectRecap } from './recap';
import { colorChoices, isMixedColor, type PetColor } from '../content/world';
import { SPECIES } from '../creatures/species';
import {
  ageCopy,
  bandSmall,
  bandWhere,
  friendHeading,
  startCopy,
  playingCopy,
  weekCopy,
  type PanelApp,
} from './copy';
import { matchesSearch, weekKinds, weekRows, type WeekRow } from './week';
import { parseMyWords } from '../learning/words/my-words';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const DAY = 24 * 60 * 60 * 1000;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

let current: HTMLElement | null = null;

/** Whether the grown-ups' page is on screen. It closes itself on Esc, so the app's Esc and keys like C leave it alone. */
export const isParentPanelOpen = () => current !== null;

const clock = (at: number) =>
  new Date(at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });

/**
 * The grown-up zone: plain HTML over the game, reached by holding the grown-ups gear.
 * Settings apply when it closes.
 *
 * It edits one player at a time, whoever is picked at the top, and closing it puts back whoever was playing when it opened
 * (`onClose`), or, if that player was removed here, goes to `onGone` (the chooser).
 *
 * `app` is the app that opened it: the root's page never mentions the island map (U8a); classic keeps its words.
 */
export function openParentPanel(
  onClose: () => void,
  onGone: () => void = onClose,
  { app = 'classic' }: { app?: PanelApp } = {},
) {
  if (current) return;
  const playing = playingCopy(app);
  const start = startCopy(app);
  const openedFor = store.activeId;
  const root = document.createElement('div');
  current = root;
  root.className = 'parent';
  root.innerHTML = `
    <div class="parent__sheet" role="dialog" aria-modal="true" aria-labelledby="parent-title">
      <div class="parent__head">
        <h1 id="parent-title">Grown-ups</h1>
        <button class="btn btn--primary" data-done>Done</button>
      </div>
      <p class="muted">Settings for Puddle Island. Nothing here ever leaves this device.</p>

      <h2>Who's playing</h2>
      <div class="parent__row">
        <label for="p-who">Settings for</label>
        <select id="p-who"></select>
      </div>
      <p class="muted">Everything down to Backup is for the player chosen here. New players are added on the "Who's playing?" page.</p>
      <div class="parent__row">
        <label for="p-name">Name, as the voice should say it</label>
        <input id="p-name" type="text" autocomplete="off" maxlength="40" placeholder="e.g. Mia" />
      </div>

      <h2>Age and where they start</h2>
      <div class="parent__row">
        <label for="p-month">Birth month</label>
        <select id="p-month"><option value="">Not set</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select>
      </div>
      <div class="parent__row">
        <label for="p-year">Birth year</label>
        <input id="p-year" type="number" inputmode="numeric" placeholder="e.g. ${new Date().getFullYear() - 3}" />
      </div>
      <p class="muted" data-age></p>
      <p class="muted">${esc(ageCopy(app))}</p>
      <div class="parent__bands" data-bands>
        ${BANDS.map((b) => `<button type="button" data-band="${b.id}">${b.label}<small>${esc(bandSmall(app, b.id))}</small></button>`).join('')}
      </div>
      <div class="parent__actions" style="margin-top:10px"><button class="btn" data-follow hidden>Follow their age again</button></div>

      <h2>${esc(friendHeading(app))}</h2>
      <div class="parent__row">
        <label for="p-pet-name">Your friend's name</label>
        <input id="p-pet-name" type="text" autocomplete="off" maxlength="40" />
      </div>
      <div class="parent__row">
        <label for="p-pet-color">Your friend's color</label>
        <select id="p-pet-color"></select>
      </div>
      <p class="muted" data-no-friend hidden>No friend yet: they meet one when their egg hatches.</p>

      <h2>Words that matter</h2>
      <p class="muted">Letter Trails (level 18, ages 6 and up) has them trace a word that is theirs: their friend's name, or one of these. Up to ten words of up to eight letters, with commas or spaces between them; each is written with a capital first. They stay on this device.</p>
      <div class="parent__row">
        <label for="p-my-words">Words to trace</label>
        <input id="p-my-words" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="120" placeholder="e.g. Mum, Nana, Biscuit" />
      </div>

      <h2>Playing</h2>
      ${playing.before.map((line) => `<p class="muted">${esc(line)}</p>`).join('')}
      <div class="parent__row">
        <label for="p-tips">Show grown-up tips during games</label>
        <input id="p-tips" type="checkbox" />
      </div>
      <div class="parent__row">
        <label for="p-howto">Show how to play before each game</label>
        <input id="p-howto" type="checkbox" />
      </div>
      <div class="parent__row">
        <label for="p-intro">Show a shorter reminder for a game she has just been shown (needs the how-to cards)</label>
        <input id="p-intro" type="checkbox" />
      </div>
      <div class="parent__row">
        <label for="p-keep">Keep moving in a mix: after each result in a mix, go on to the next game by itself; it stops for anything new and at the end of the mix (needs the how-to cards)</label>
        <input id="p-keep" type="checkbox" />
      </div>
      <div class="parent__row">
        <label for="p-brief">Show a shorter result after a round (Bubble Pop and Jar Sort)</label>
        <input id="p-brief" type="checkbox" />
      </div>
      <div class="parent__row">
        <label for="p-words">Show the words (ages 6 and up)</label>
        <input id="p-words" type="checkbox" />
      </div>
      <p class="muted">The guide's question is written beside the round, for a phone on silent. A grown-up's own games always show it; younger games never do.</p>
      ${playing.after.map((line) => `<p class="muted">${esc(line)}</p>`).join('')}

      <h2>Finding games</h2>
      <div class="parent__row">
        <label for="p-start">${esc(start.label)}</label>
        <select id="p-start"><option value="explore">${esc(start.explore)}</option><option value="six">${esc(start.six)}</option></select>
      </div>
      <p class="muted">${esc(start.note)}</p>

      <h2>Sound</h2>
      <p class="muted">Kept for each player.</p>
      <div class="parent__row">
        <label for="p-volume">Volume</label>
        <input id="p-volume" type="range" min="0" max="1" step="0.05" />
      </div>
      <div class="parent__row">
        <label for="p-speech">Spoken voice</label>
        <input id="p-speech" type="checkbox" />
      </div>
      <div class="parent__row">
        <label for="p-music">Background music</label>
        <input id="p-music" type="checkbox" />
      </div>
      <div class="parent__row">
        <span>Hear the voice say the name</span>
        <button class="btn" data-test-voice>Play</button>
      </div>
      <p class="muted" data-voice-note></p>
      <div class="parent__row">
        <label for="p-language2">A word in another language</label>
        <select id="p-language2">
          <option value="none">None</option>
          <option value="pt-PT">European Portuguese</option>
        </select>
      </div>
      <p class="muted" data-language2-note></p>

      <h2>This week</h2>
      <div data-week></div>

      <h2>At home</h2>
      <div data-at-home></div>

      <h2>Backup</h2>
      <p class="muted">Saves everyone's progress, stickers and birth month and year to one file you can keep or move to another iPad or computer. Restoring puts people back and never removes anyone.</p>
      <div class="parent__actions" style="margin-top:10px">
        <button class="btn" data-export>Save a backup of everyone</button>
        <button class="btn" data-import>Restore from a backup</button>
        <input type="file" accept="application/json,.json" data-file hidden />
      </div>

      <h2>This player's progress</h2>
      <div class="parent__actions" style="margin-top:10px">
        <button class="btn btn--danger" data-reset>Reset progress</button>
        <button class="btn btn--danger" data-remove>Remove this player</button>
      </div>
      <p class="muted">Reset starts their progress over and keeps their name and friend. Removing deletes the player, their friend and everything saved for them from this device; a backup file can bring them back.</p>
      <p class="muted" data-undo-note hidden></p>
      <div class="parent__actions" style="margin-top:10px">
        <button class="btn" data-undo hidden>Undo the last reset or restore</button>
      </div>
    </div>`;

  const $ = <T extends Element>(sel: string) => root.querySelector(sel) as T;
  const who = $<HTMLSelectElement>('#p-who');
  const name = $<HTMLInputElement>('#p-name');
  const month = $<HTMLSelectElement>('#p-month');
  const year = $<HTMLInputElement>('#p-year');
  const petName = $<HTMLInputElement>('#p-pet-name');
  const petColor = $<HTMLSelectElement>('#p-pet-color');
  const myWords = $<HTMLInputElement>('#p-my-words');
  const tips = $<HTMLInputElement>('#p-tips');
  const howto = $<HTMLInputElement>('#p-howto');
  const brief = $<HTMLInputElement>('#p-brief');
  const intro = $<HTMLInputElement>('#p-intro');
  const keepMoving = $<HTMLInputElement>('#p-keep');
  const words = $<HTMLInputElement>('#p-words');
  const startView = $<HTMLSelectElement>('#p-start');
  const volume = $<HTMLInputElement>('#p-volume');
  const speechBox = $<HTMLInputElement>('#p-speech');
  const language2 = $<HTMLSelectElement>('#p-language2');
  const musicBox = $<HTMLInputElement>('#p-music');
  let closing = false;
  let gone = false;

  /** Everyone on the device, by the name on their card; the one being edited is selected. */
  const fillWho = async () => {
    const items = await Promise.all(store.profiles.map(async (e) => ({ e, save: await store.peek(e.id) })));
    if (closing) return;
    who.innerHTML = items
      .map(
        ({ e, save }) =>
          `<option value="${e.id}">${esc(e.guest ? 'Played as a guest (not set up)' : save && !isBlankProfile(save, e) ? cardName(save) : 'New player (not set up)')}</option>`,
      )
      .join('');
    who.value = store.activeId;
  };

  /** One line on where their age (or a chosen start) puts them. */
  const ageNote = () => {
    const { birth, startBand } = store.entry;
    const age = birth ? `Age ${completedYears(birth, new Date())}. ` : '';
    const why = startBand
      ? 'Starting where you chose'
      : birth
        ? 'Starting where their age puts them'
        : 'No birth month and year yet, so they start in the band chosen below';
    return `${age}${why}: ${bandWhere(app, store.data.profile.band)}.`;
  };

  const render = () => {
    const d = store.data;
    const { birth, startBand } = store.entry;
    const friend = store.companion;
    petName.value = friend?.name ?? '';
    // This player's colours: the eight, the paint-shelf colours they have mixed in Paint Mixer, and the friend's own.
    petColor.innerHTML = colorChoices(store.petColors, friend?.look.color)
      .map((c) => `<option value="${c}">${isMixedColor(c) ? `${c} (mixed in Paint Mixer)` : c}</option>`)
      .join('');
    petColor.value = friend?.look.color ?? 'teal';
    petName.disabled = petColor.disabled = !friend;
    $('[data-no-friend]').toggleAttribute('hidden', !!friend);
    name.value = d.profile.name;
    myWords.value = d.myWords.join(', ');
    month.value = birth ? String(birth.month) : '';
    year.value = birth ? String(birth.year) : '';
    $('[data-age]').textContent = ageNote();
    $('[data-follow]').toggleAttribute('hidden', startBand === null);
    startView.value = d.settings.startView;
    tips.checked = d.settings.coplayHints;
    howto.checked = d.settings.howToCards;
    brief.checked = d.settings.briefResults;
    intro.checked = d.settings.briefIntros;
    keepMoving.checked = d.settings.keepMoving;
    words.checked = d.settings.showWords;
    volume.value = String(d.settings.volume);
    speechBox.checked = d.settings.speech;
    language2.value = d.settings.language2;
    $('[data-language2-note]').textContent = language2Note(d.settings.language2);
    musicBox.checked = d.settings.music;
    const undoAt = store.undoAt;
    $('[data-undo]').toggleAttribute('hidden', undoAt === null);
    $('[data-undo-note]').toggleAttribute('hidden', undoAt === null);
    if (undoAt !== null)
      $('[data-undo-note]').textContent =
        `Their progress from before ${clock(undoAt)} is kept, so a reset or restore can be undone. Undoing twice puts it back the way it is now.`;
    root
      .querySelectorAll<HTMLButtonElement>('[data-band]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.band === store.data.profile.band)));
    // A pin re-renders the week, which keeps Every game open and its search as they were.
    const week = $('[data-week]');
    const wasOpen = week.querySelector<HTMLDetailsElement>('[data-week-every]')?.open ?? false;
    const query = week.querySelector<HTMLInputElement>('#p-search')?.value ?? '';
    week.innerHTML = weekSummary(app);
    $('[data-at-home]').innerHTML = atHomeSection();
    const every = week.querySelector<HTMLDetailsElement>('[data-week-every]')!;
    const search = week.querySelector<HTMLInputElement>('#p-search')!;
    every.open = wasOpen;
    search.value = query;
    const filter = () => {
      let shown = 0;
      every.querySelectorAll<HTMLTableRowElement>('tr[data-name]').forEach((tr) => {
        const match = matchesSearch(tr.dataset.name!, search.value);
        tr.hidden = !match;
        if (match) shown++;
      });
      const none = every.querySelector<HTMLElement>('[data-no-match]')!;
      none.hidden = shown > 0;
      none.textContent = `No game called “${search.value.trim()}”.`;
    };
    search.addEventListener('input', filter);
    filter();
    $('[data-voice-note]').textContent = voiceNote();
    root.querySelectorAll<HTMLSelectElement>('[data-pin]').forEach((sel) =>
      sel.addEventListener('change', () => {
        store.pin(sel.dataset.pin!, sel.value ? Number(sel.value) : null);
        render();
      }),
    );
  };
  void fillWho();
  render();

  who.addEventListener('change', async () => {
    who.disabled = true;
    await selectPlayer(who.value);
    who.disabled = false;
    render();
  });

  // These edit the companion: whichever friend travels with her now.
  petName.addEventListener('input', () => {
    const friend = store.companion;
    if (!friend) return;
    friend.name = petName.value.trim().slice(0, 40) || SPECIES[friend.species].names[0];
    applySettings();
    store.save();
  });
  petColor.addEventListener('change', () => {
    const friend = store.companion;
    if (!friend) return;
    store.recolor(friend.id, petColor.value as PetColor);
  });

  name.addEventListener('input', () => {
    store.data.profile.name = name.value.slice(0, 40);
    applySettings();
    store.save();
  });
  name.addEventListener('change', () => void fillWho());

  /** A birth month and year typed here is held to the clock; one that is not both, or has not happened, is not kept. */
  const saveBirth = () => {
    if (!month.value && !year.value.trim()) {
      store.setBirth(store.activeId, null);
      render();
      return;
    }
    const birth = checkBirthInput(Number(month.value || NaN), Number(year.value.trim() || NaN), new Date());
    if (!birth) {
      $('[data-age]').textContent =
        month.value && year.value.trim()
          ? 'That month and year have not happened yet, or are too long ago, so it was not kept.'
          : 'Choose both the month and the year.';
      return;
    }
    store.setBirth(store.activeId, birth);
    render();
  };
  month.addEventListener('change', saveBirth);
  year.addEventListener('change', saveBirth);

  root.querySelectorAll<HTMLButtonElement>('[data-band]').forEach((b) =>
    b.addEventListener('click', () => {
      const band = b.dataset.band as Band;
      const { birth } = store.entry;
      // With a birth, a band is a start chosen instead of the age's; the age's own band is no choice at all.
      if (birth)
        store.setStartBand(
          store.activeId,
          band === bandForYears(completedYears(birth, new Date())) ? null : band,
        );
      else store.setBand(band);
      render();
    }),
  );
  $('[data-follow]').addEventListener('click', () => {
    store.setStartBand(store.activeId, null);
    render();
  });
  tips.addEventListener('change', () => {
    store.data.settings.coplayHints = tips.checked;
    store.save();
  });
  // Kept as Letter Trails traces them; the box then shows what was kept (a long word cut, a symbol dropped).
  myWords.addEventListener('change', () => {
    store.data.myWords = parseMyWords(myWords.value);
    myWords.value = store.data.myWords.join(', ');
    store.save();
  });
  howto.addEventListener('change', () => {
    store.data.settings.howToCards = howto.checked;
    store.save();
  });
  intro.addEventListener('change', () => {
    store.data.settings.briefIntros = intro.checked;
    store.save();
  });
  keepMoving.addEventListener('change', () => {
    store.data.settings.keepMoving = keepMoving.checked;
    store.save();
  });
  brief.addEventListener('change', () => {
    store.data.settings.briefResults = brief.checked;
    store.save();
  });
  words.addEventListener('change', () => {
    store.data.settings.showWords = words.checked;
    store.save();
  });
  startView.addEventListener('change', () => {
    store.data.settings.startView = startView.value === 'six' ? 'six' : 'explore';
    store.save();
  });
  volume.addEventListener('input', () => {
    store.data.settings.volume = Number(volume.value);
    applySettings();
    store.save();
  });
  speechBox.addEventListener('change', () => {
    store.data.settings.speech = speechBox.checked;
    applySettings();
    store.save();
  });
  language2.addEventListener('change', () => {
    // A word still waiting on its line belongs to the old setting.
    voice.dropTail();
    store.data.settings.language2 = language2.value === 'pt-PT' ? 'pt-PT' : 'none';
    $('[data-language2-note]').textContent = language2Note(store.data.settings.language2);
    store.save();
  });
  musicBox.addEventListener('change', () => {
    store.data.settings.music = musicBox.checked;
    applySettings();
    store.save();
  });
  $('[data-test-voice]').addEventListener('click', () => void voice.say('start.hi'));

  $('[data-export]').addEventListener('click', () => void exportBackup());
  const file = $<HTMLInputElement>('[data-file]');
  $('[data-import]').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    const result = await store.restoreAll(await f.text());
    file.value = '';
    if (!result) {
      alert("That file doesn't look like a Puddle Island backup.");
      return;
    }
    const plural = (n: number) => `${n} player${n === 1 ? '' : 's'}`;
    alert(
      `Backup restored: ${plural(result.replaced)} put back${result.added ? `, ${plural(result.added)} added` : ''}${result.skipped ? `. ${plural(result.skipped)} did not fit and were left out` : ''}. If that was a mistake, choose the player at the top and press "Undo the last reset or restore".`,
    );
    playerChanged();
    await fillWho();
    render();
  });
  $('[data-reset]').addEventListener('click', () => {
    if (
      !confirm(
        `Clear all game progress and stickers for ${cardName(store.data)}? Their name and settings are kept. You can undo this from this page.`,
      )
    )
      return;
    store.reset();
    render();
  });
  $('[data-remove]').addEventListener('click', async () => {
    const label = cardName(store.data);
    if (
      !confirm(
        `Remove ${label} and everything saved for them from this device? A backup file can bring them back; nothing else can.`,
      )
    )
      return;
    if (!(await store.removeProfile(store.activeId))) return;
    playerChanged();
    await fillWho();
    render();
  });
  $('[data-undo]').addEventListener('click', () => {
    if (!store.undo()) return;
    applySettings();
    render();
  });

  const close = async () => {
    if (closing) return;
    closing = true;
    current = null;
    root.remove();
    window.removeEventListener('keydown', onKey);
    // Whoever was playing when the page opened is playing when it closes, unless they were removed here.
    if (store.activeId !== openedFor) {
      if (store.profiles.some((p) => p.id === openedFor)) await selectPlayer(openedFor);
      else gone = true;
    }
    applySettings();
    (gone ? onGone : onClose)();
  };
  const onKey = (e: KeyboardEvent) => e.key === 'Escape' && void close();
  $('[data-done]').addEventListener('click', () => void close());
  window.addEventListener('keydown', onKey);
  document.body.appendChild(root);
}

/** Which device voice speaks, and how to get a clearer one; the voice belongs to the device, not to a player. */
function voiceNote(): string {
  if (typeof window === 'undefined' || !('speechSynthesis' in window))
    return 'This browser has no speech, so the voice stays quiet here.';
  const now = voice.current();
  const shared = 'The voice comes from this device, so it is the same for every player.';
  if (now && now.quality !== 'standard')
    return `Speaking: ${now.name}, a downloaded ${now.quality === 'premium' ? 'Premium' : 'Enhanced'} voice. ${shared}`;
  const who = now
    ? `Speaking: ${now.name}, the device's standard voice.`
    : "Speaking: the device's default voice.";
  return `${who} ${shared} For a clearer voice on an iPad, open Settings → Accessibility → Spoken Content → Voices → English, download a voice marked Enhanced or Premium (Ava, Zoe or Samantha), then close and reopen Puddle Island.`;
}

/**
 * WL2's status: off, or which exact European Portuguese voice says the words, or that this device has none. A found voice
 * is named, never praised; and the words are said to be the assistant's choice, not a family member's.
 */
function language2Note(setting: Language2): string {
  const what =
    'In Peekaboo Barn, Animal Snack and Bubble Pop the pet adds one word after naming an animal, a snack or a colour. Kept for each player.';
  if (setting === 'none') return `Off. ${what}`;
  const who =
    'The Portuguese words were chosen and checked by an AI assistant against European Portuguese dictionaries, not by a family member; tell us if one is wrong.';
  const found = voice.wordVoice(setting);
  const speaking = found
    ? `Speaking the words: ${found}.`
    : 'No European Portuguese voice on this device; words stay in English.';
  return `${speaking} ${what} ${who}`;
}

/** One game's row: its name and level, with a picker to keep it on a level, then rounds and minutes this week. */
function weekRow(row: WeekRow<GameModule>, band: Band, older: string): string {
  const g = row.game;
  if (row.older)
    return `<tr data-game="${g.id}" data-name="${esc(g.name)}"><td><strong>${esc(g.name)}</strong><br><span class="muted">${esc(older)}</span></td><td>${row.rounds}</td><td>${row.minutes}</td></tr>`;
  const range = g.levels(playBand(g.bands, band));
  const now = store.levelFor(g.id, range, g.entryLevels);
  const options = [`<option value="">Automatic</option>`];
  for (const l of levelsInOrder(range)) {
    options.push(
      `<option value="${l}" ${row.pinned === l ? 'selected' : ''}>Stay on ${l}: ${esc(g.describeLevel(l))}</option>`,
    );
  }
  // A game that takes only a controller opens its couch puzzle-shelf course, which sets its own level: a pin would never apply.
  const byTouch = playsByTouch(g);
  const picker =
    byTouch && range.max > range.min
      ? `<select data-pin="${g.id}" aria-label="Level for ${esc(g.name)}">${options.join('')}</select>`
      : '';
  return `<tr data-game="${g.id}" data-name="${esc(g.name)}">
        <td><strong>${esc(g.name)}</strong><br>${
          byTouch
            ? `<span class="muted">Level ${now}: ${esc(g.describeLevel(now))}</span>${picker ? `<br>${picker}` : ''}`
            : `<span class="muted">Needs a keyboard or controller: it opens on the couch puzzle shelf, which sets its own levels.</span>`
        }</td>
        <td>${row.rounds}</td><td>${row.minutes}</td>
      </tr>`;
}

function weekSummary(app: PanelApp): string {
  const since = Date.now() - 7 * DAY;
  const band = store.data.profile.band;
  const words = weekCopy(app);
  // What the lands show her: every game for her age and younger, each with the levels it plays for her.
  const games = visibleGames(band, GAMES);
  const { first, all } = weekRows(games, GAMES, (g) => store.stats(g.id), since);
  const head = '<tr><th>Game and level</th><th>Rounds</th><th>Minutes</th></tr>';
  const table = (rows: WeekRow<GameModule>[], attr: string) =>
    `<table ${attr}>${head}${rows.map((r) => weekRow(r, band, words.older)).join('')}</table>`;
  const stickers = store.data.stickers.filter((s) => s.at >= since).length;
  // What the games asked this week, and one kind she played nothing of (R6, TotoLogic P4).
  const kinds = weekKinds(
    all,
    (g) => ({
      name: g.name,
      kind: g.challenge,
      forBand: g.bands.includes(band),
      touch: playsByTouch(g),
      everPlayed: store.stats(g.id).plays > 0 || store.stats(g.id).history.length > 0,
    }),
    Math.floor(Date.now() / (7 * DAY)),
  );
  return `
    <p class="muted">${esc(words.intro)}</p>
    ${kinds.sentence ? `<p data-week-kinds>${esc(kinds.sentence)}</p>` : ''}
    ${kinds.untried ? `<p class="muted" data-week-untried>${esc(kinds.untried.line)}</p>` : ''}
    ${first.length ? table(first, 'data-week-played') : '<p data-week-played>Nothing played this week yet.</p>'}
    <details class="parent__every" data-week-every>
      <summary>Every game for their age (${games.length})</summary>
      <input id="p-search" class="parent__search" type="search" autocomplete="off" placeholder="Search by name" aria-label="Search games by name" />
      <p class="muted" data-no-match hidden></p>
      ${table(all, 'data-week-all')}
    </details>
    <p class="muted" style="margin-top:8px">${stickers} sticker${stickers === 1 ? '' : 's'} this week, ${store.data.stickers.length} in all. Rounds counts only the most recent ten per game.</p>
    ${words.picnic ? `<p><strong>The Windy Picnic</strong> (a story on the island map): ${picnicSummary()}</p>` : ''}
    <div data-recap-welcome>${projectRecap(store.data, store.data.profile.name)}</div>`;
}

/**
 * At home: three things to try away from the screen (`atHomeCard`), each a game's off-screen line and, where one is
 * written, something to notice and something to say. The kit line, conversation cards and the puzzle page card (PP8)
 * follow the three ideas.
 */
function atHomeSection(): string {
  const { band, name } = store.data.profile;
  const grown = band === 'grownup';
  const input = {
    games: visibleGames(band, GAMES),
    band,
    childName: name,
    lastPlayed: (game: GameModule) =>
      store.data.games[game.id]?.history.reduce<number | undefined>(
        (latest, round) => (latest === undefined || round.at > latest ? round.at : latest),
        undefined,
      ),
  };
  const card = atHomeCard({ ...input, lands: LANDS, now: Date.now() });
  const conversations = talkCards(input);
  const intro = grown
    ? 'Paper versions of puzzles played this week or waiting on the shelf. Nothing here is tracked, counted or due.'
    : 'Three things to try away from the screen, from games played this week and games for their age. Nothing here is tracked, counted or due.';
  const ideas = card.ideas.map(
    (i) => `<div class="parent__idea" data-at-home-idea="${esc(i.game.id)}">
      <p><strong>Try:</strong> ${esc(i.try)}</p>
      ${i.note ? `<p><strong>Notice:</strong> ${esc(i.note.notice)}</p><p><strong>Say:</strong> “${esc(i.note.say)}”</p>` : ''}
      ${i.challenge ? `<p data-at-home-challenge><strong>Going further:</strong> ${esc(i.challenge)}</p>` : ''}
      <p class="muted">From ${esc(i.game.name)}${i.played ? ', played this week' : ''}.</p>
    </div>`,
  );
  const talk = conversations.map(
    ({ game, title, lines, diagrams, source }) => `<div class="parent__idea" data-talk-card="${esc(game.id)}">
      <p><strong>${esc(title)}</strong></p>
      ${diagrams?.length ? ribbonDiagramSvg(diagrams) : ''}
      ${lines.map((line) => `<p>${esc(line)}</p>`).join('')}
      <p class="muted">From ${esc(game.name)}.${source ? ` ${esc(source)}` : ''}</p>
    </div>`,
  );
  const puzzles = puzzlePageCard(band);
  const puzzlePage = puzzles
    ? `<div class="parent__idea" data-puzzle-page>
      <p><strong>${esc(puzzles.title)}</strong></p>
      <p class="muted">${esc(puzzles.intro)}</p>
      ${puzzles.ideas
        .map((i) => {
          const game = i.game ? GAMES.find((g) => g.id === i.game) : undefined;
          return `<p data-puzzle-idea="${esc(i.id)}">${esc(i.line)}${game ? ` <span class="muted">(Like ${esc(game.name)}.)</span>` : ''}</p>`;
        })
        .join('')}
    </div>`
    : '';
  return `
    <p class="muted">${esc(intro)}</p>
    ${ideas.join('')}
    ${card.kit.length ? `<p data-at-home-kit><strong>Things from around the house:</strong> ${esc(card.kit.join(', '))}.</p>` : ''}
    ${talk.length ? `<div data-talk-cards><p><strong>Something to talk about</strong></p>${talk.join('')}</div>` : ''}
    ${puzzlePage}
    ${grown ? '' : '<p class="muted">Say it in whatever language you speak at home. There is no right way to do these.</p>'}`;
}

function picnicSummary(): string {
  const p = store.picnic;
  const words: Record<string, string> = {
    blanket: 'found the blanket',
    sandwiches: 'shared the sandwiches',
    invitation: 'played the invitation',
  };
  const now = p.ended
    ? 'finished.'
    : p.steps.length
      ? `${p.steps.map((s) => words[s]).join(', ')} (${p.steps.length} of 3).`
      : 'not started yet.';
  return `${now} ${p.keepsake ? 'Its picnic photo is in the journal.' : ''} Its sandwich and invitation steps are Pet Kitchen and Jelly Drums rounds; they play at the story's level and don't change those games' levels.`;
}

async function exportBackup() {
  const json = await store.exportAll();
  const fileName = `puddle-island-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([json], fileName, { type: 'application/json' });
  // On iPad the share sheet is the friendliest way to put a file in Files.
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Puddle Island backup' });
      return;
    } catch {
      // Cancelled or unsupported: fall back to a download.
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
