// What this game says, keyed by line id; src/content/voice-script.ts gathers every game's lines into SCRIPT.
// The `observatory` prefix stays outside the voice-clip PREFIXES: device speech, nothing rendered in the build.
export const VOICE = {
  'observatory.title': ['Observatory Files'],
  'observatory.instruct.1': [
    'Turn the sky and switch between the dock and the hilltop. Which lettered setting fits the drawing? If more than one still fits, say you can’t tell yet.',
  ],
  'observatory.instruct.2': [
    'Two watchers drew what they saw. Turn the sky and switch where you stand: which setting fits both drawings, or can’t you tell yet?',
  ],
  'observatory.instruct.3': [
    'Same hour, different seasons. Two watchers drew what they saw. Turn the sky and switch where you stand: which setting fits both drawings, or can’t you tell yet?',
  ],
  'observatory.instruct.4': [
    'These stars all formed together, and bigger stars change sooner. Set the age until the model matches the snapshots, or say you can’t tell yet.',
  ],
  'observatory.instruct.5': [
    'A dust cloud hides part of the sky. Set how much dust is in the way until the model matches the photos, or say you can’t tell yet.',
  ],
  'observatory.instruct.6': [
    'A new file. Two watchers drew what they saw. Turn the sky and switch where you stand: which setting fits both drawings, or can’t you tell yet?',
  ],
  'observatory.instruct.7': [
    'A new file. One drawing is open and one is face down. Turn the sky and switch where you stand: which setting fits, or can’t you tell yet?',
  ],
  'observatory.instruct.8': [
    'A new cluster file. Bigger stars change sooner. Set the age until the model matches the snapshots, or say you can’t tell yet.',
  ],
  'observatory.instruct.9': [
    'A new two-view file. Set how much dust is in the way until the model matches the photos, or say you can’t tell yet.',
  ],
  'observatory.age': ['A model: millions of years squeezed into a slide.'],
  'observatory.depth': ['A model: how much dust the light must cross.'],
  'observatory.instruct.look': ['Which star would tell the two ages apart?'],
  'observatory.instruct.view': ['Which look could tell if there are stars inside?'],
  'observatory.instruct.ask': ['Which question would tell the two apart?'],
  'observatory.instruct.claim': ['Now which setting fits every drawing?'],
  'observatory.dock': ['From the dock. The tree and the hill hide part of the sky.'],
  'observatory.hilltop': ['From the hilltop. Only the bottom of the sky is under the hill.'],
  'observatory.eye': ['What eyes see.'],
  'observatory.infrared': ['Infrared. Eyes can’t see it, so we chose colours in wavelength order.'],
  'observatory.notch': ['Setting {letter}.'],
  'observatory.pick': ['Set the sky to one of the lettered settings first.'],
  'observatory.might': ['It might be. So might another.'],
  'observatory.miss': ['Not {letter}. Look at the outlined drawing: at {letter}, it doesn’t match.'],
  'observatory.cant.next': ['Right, more than one still fits. Here is another drawing.'],
  'observatory.cant.ask': ['Right, two settings still fit both drawings.'],
  'observatory.cant.miss': ['Only one setting fits every drawing now. Which one?'],
  'observatory.opened': ['Here is another drawing to help.'],
  'observatory.useless': ['Yes. Both still fit.'],
  'observatory.useless.no': ['No. Both still fit.'],
  'observatory.decides': ['Here is the answer, drawn as a new record.'],
  'observatory.record': ['A watcher’s drawing. A tick means the pattern showed; a cross means it did not.'],
  'observatory.right': ['That’s it! Only {letter} fits every drawing.'],
  'observatory.hint': ['Try the glowing one.'],
  'observatory.done': ['Case closed. The sky and the drawings agree.'],
  'observatory.pick.age': ['Set the age to one of the lettered notches first.'],
  'observatory.same.finished': ['Finished in both. Both still fit.'],
  'observatory.same.steady': ['Steady in both. Both still fit.'],
  'observatory.same.swollen': ['Swollen in both. Both still fit.'],
  'observatory.snapshot': ['A snapshot of one kind of star: steady, swollen or finished.'],
  'observatory.right.age': ['That’s it! Only {letter} fits every snapshot.'],
  'observatory.done.age': ['Case closed. The model and the snapshots agree.'],
  'observatory.photo': [
    'A photo of one star, with eyes or in infrared: a tick if it showed, a cross if it did not.',
  ],
  'observatory.pick.dust': ['Set the dust to one of the lettered notches first.'],
  'observatory.right.view': ['That’s it! Only {letter} fits every photo.'],
  'observatory.done.view': ['Case closed. The model and the photos agree.'],
};
