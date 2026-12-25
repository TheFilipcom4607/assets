# D4KC page, source

- Rebuild the page after changing anything in `src/`: `node build.mjs ../index.html`
- `src/planner.js` turns wanted settings into presses, `src/manual.js` is the manual, `src/engine.js` runs the firmware.
- `host/build/*.wasm` is the real Anduril 2 firmware (ToyKeeper, GPLv3, https://github.com/ToyKeeper/anduril), model 0283: `shipped` is commit a00e653 (2026-09-12+12), `latest` is r2026-12-11. `host/inc` and `host/api.c` replace the parts that talk to the chip.
- To rebuild the firmware, put a clone of the Anduril repo in `anduril/` and the tools `build.py` calls (ziglang 0.17.1, binaryen 134) in `tools/`, then `python3 host/build.py latest`.
- Checks: `node host/plan.mjs latest 0 4 160` and `node host/manual.mjs latest` test the presses against the firmware. `node tests/clicks.mjs` and `node tests/settings.mjs latest 9` test the page in headless Chrome (needs `mkdir tests/shots` for screenshots).
- The font is Archivo (OFL).
