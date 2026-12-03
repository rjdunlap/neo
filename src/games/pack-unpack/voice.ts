// What Pack & Unpack says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `pack-unpack.*` prefix is not rendered, so every line stays on device speech until a voice session renders it.
// Words are written in lower case so speech says the word rather than spelling it.
export const VOICE = {
  'pack-unpack.title': ['Pack and Unpack!'],
  'pack-unpack.start': [
    'Help the cart bring the goods! Tap pack, then tap a stop. Tap un, then a pack card, to make unpack. Then tap go.',
  ],
  'pack-unpack.start.2': [
    'Pick things up and drop them off with the right friend. Put a card on every stop, then tap go.',
  ],
  'pack-unpack.start.3': [
    'Watch out for the bumpy bridge! Loose things fall off. Re means again: repack puts them back in the crate.',
  ],
  'pack-unpack.stamp.PACK': ['Pack. Tap a stop.'],
  'pack-unpack.stamp.UN': ['Un means the opposite. Tap a pack card to make unpack.'],
  'pack-unpack.stamp.RE': ['Re means again. Tap a pack card to make repack.'],
  'pack-unpack.card': ['{card}.'],
  'pack-unpack.pickStamp': ['Tap pack, then tap here.'],
  'pack-unpack.needsPack': ['Put a pack card here first, then add {part}.'],
  'pack-unpack.packed': ['Pack! {goods} in the crate.'],
  'pack-unpack.repacked': ['Repack! {goods} back in the crate.'],
  'pack-unpack.unpacked': ['Unpack! Here you go, {friend}!'],
  'pack-unpack.unpackedLoose': ['Unpack! {goods} out of the crate.'],
  'pack-unpack.idle.PACK': ['There is nothing here to pack. Try another card.'],
  'pack-unpack.idle.UNPACK': ['The crate is empty, so there is nothing to unpack. Try another card.'],
  'pack-unpack.idle.REPACK': ['Nothing came out, so there is nothing to repack. Try another card.'],
  'pack-unpack.empty': ['This stop needs a card.'],
  'pack-unpack.spilled': ['Bump! {goods} fell off the cart. Repack them before the bridge.'],
  'pack-unpack.unmet': ['{friend} wanted {goods}.'],
  'pack-unpack.delivered': ['Everything is delivered. Thank you!'],
  'pack-unpack.hint': ['Try the one that glows.'],
};
