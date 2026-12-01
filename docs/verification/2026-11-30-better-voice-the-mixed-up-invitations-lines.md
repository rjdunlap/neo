# 2026-11-30 — Better voice, the Mixed-Up Invitations lines (PR #2583)

**Changed:** `scripts/voice-clips/clips.mjs` PREFIXES gained `invitations` (the errand built in PR #2574). Rendered 22 new slot-free clips (7218 in all; the prefix's 24 variants include two texts that already had clips); `src/audio/clips` grew by 428,611 bytes (+0.43 MB). No clip was removed. The DESIGN.md story note's Voice line and the ROADMAP Better voice row now say every slot-free line has a clip.
**Ran:** typecheck, the clip test (`scripts/voice-clips/clips.test.mjs`, 4 pass), Prettier on the changed files, and a duration check of the 22 new files (1.5–7.9 s, in line with each line's length).
**Not run:** build and offline checks (the line's tier is typecheck and the clips test; clips are cached on first play since G3a); the full `npm test` (CI runs it); a listen on a phone.
