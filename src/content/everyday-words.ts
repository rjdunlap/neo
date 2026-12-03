/**
 * Reviewed everyday three-letter words a six-to-eight-year-old reads or sounds out, shared by the word games that only
 * accept or show words worth saying aloud (Word Trails' trails, Word Hop's platforms).
 */
export const EVERYDAY_THREE: ReadonlySet<string> = new Set(
  (
    'ANT APE ARM ATE BAG BAT BED BEE BIG BIN BUD BUG BUN BUS CAN CAP CAT COT COW CUB CUP CUT DAD DAM DEN DIG DOG DOT ' +
    'DUG EAR EAT EGG END FAN FIG FIN FIT FOG FOX FUN GAP GOT GUM HAM HAT HEN HID HIP HOG HOP HOT HUG HUT ICE INK JAM ' +
    'JAR JOG KID KIT LAP LEG LID LIP LOG MAD MAP MAT MOP MUD MUG NAP NET NIP NUT OAK OWL PAD PAN PAT PEA PEN PET PIG ' +
    'PIN PIT POD POT PUP RAT RED RUG RUN SAD SAT SEA SIP SIT SUB SUN TAG TAN TAP TEN TIN TIP TOE TOP TOY TUB TUG WEB ' +
    'WET WIG YAM ZIP ZOO'
  ).split(' '),
);
