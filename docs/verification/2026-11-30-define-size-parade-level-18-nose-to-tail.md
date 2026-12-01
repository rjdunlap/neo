# 2026-11-30 — Define Size Parade level 18, Nose to tail (PR #2580)

**Changed:** docs only. [Size Parade level 18 definition](../definitions/size-parade-dinosaur-lengths.md) (deep time D7): four painted dinosaur cutouts drawn to one scale, rolled nose to a start post, shortest then longest first; the deep-time, Size Parade and recommendations rows, IDEAS, ROADMAP, docs map and a Next ten build line. Next free level ID checked: 18 (no branch ahead of main adds a Size Parade level).
**Source check (deep-time decision 1):** opened the Natural History Museum Dino Directory pages for Pachycephalosaurus (3.0 m), Stegosaurus (9.0 m), Tyrannosaurus (12.0 m; largest specimens almost 13 m) and Diplodocus (26.0 m), and its how-dinosaurs-evolved-into-birds page (birds are living dinosaurs). No second source opened: Smithsonian and AMNH refused automated fetches; the Field Museum, Carnegie and Royal Tyrrell home pages give no lengths. The definition requires a one-fifth margin between neighbours and a second source per animal at build.
**Ran:** `node scripts/check-links.mjs`, `git diff --check`.
**Not run:** code checks (docs only, per the verification budget).
