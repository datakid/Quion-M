# Quion suite: plan and identity

Planning deliverables for the Quion suite (Quion M, Quion D, Quion V). This project contains no application code; the apps live in `datakid/quion-M` and `datakid/quion-D`.

## Contents

| Path | What it is |
|---|---|
| `PLAN.md` | Architecture brief for the implementing agents: verdict on the prototypes, suite thesis, shared kit, per-app roadmap with definitions of done, Tauri and suite phases, owner decisions |
| `index.html` | Identity board: marks, colour, type, UI specimen with app and theme toggles, usage rules |
| `brand/tokens.css` | Design tokens (colours, fonts, density, cut-corner utility) for all three apps |
| `brand/quion.svg`, `brand/quion-ink.svg` | Suite mark for dark and light surfaces |
| `brand/quion-m.svg`, `quion-d.svg`, `quion-v.svg` | App marks |
| `css/board.css`, `js/board.js` | Layout and toggle script for the identity board only |

## Status

- The review behind `PLAN.md` covered the READMEs and file listings of both repositories, not the source code.
- The identity board has not been checked in a browser yet. Review the marks visually before adopting them.
- Not deployed. No data storage is used.

## Next steps

1. Owner answers the five decisions in `PLAN.md` section 12.
2. Hand `PLAN.md` and `brand/` to the implementing agents, starting with the kit and the M engine.
3. Check accent text contrast on both themes and adjust the text variants in `tokens.css` if needed.
