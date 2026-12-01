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
  'observatory.instruct.ask': ['Which question would tell the two apart?'],
  'observatory.instruct.claim': ['Now which setting fits every drawing?'],
  'observatory.dock': ['From the dock. The tree and the hill hide part of the sky.'],
  'observatory.hilltop': ['From the hilltop. Only the bottom of the sky is under the hill.'],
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
};
