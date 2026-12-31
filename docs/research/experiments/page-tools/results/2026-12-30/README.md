# Runs of 30 December 2026

- **Machine:** a Mac with Apple M5 Pro, macOS 27.3, Node 24.21.0, Google Chrome 159 without a window
- **The shop:** React 19.3.1, Vite 8.4.4
- **Model:** Claude Sonnet 5.6, each run a fresh subagent of Claude Code
- **The skill:** commit `46c2909` on the way out, `279aaba` on the way back

Steps, tokens and time are what Claude Code reported for each agent. Several agents ran at the same time, so the time also holds waiting.

## The way out

| Run | Steps | Tokens | Seconds | Pixels that differ from the original, 1280 / 390 | Customer's name replaced |
|---|---:|---:|---:|---|---|
| Without the script, 1 | 17 | 73,841 | 1,172 | none but the name | yes |
| Without the script, 2 | 23 | 107,353 | 835 | none but the name | yes |
| Without the script, 3 | 24 | 106,048 | 221 | 880 / 864 | no |
| With the script, 1 | 26 | 116,972 | 196 | none but the name | yes |
| With the script, 2 | 28 | 113,612 | 226 | none but the name | yes |
| With the script, 3 | 24 | 117,746 | 203 | 0 / 0 | no |
| Two agents, the reading one | 54 | 177,096 | 796 | 0 / 0 | no |

The name was plainly an invented one. The reading agent sent the copy back once, because of a wrong message that agents working alone had noticed too. In the edit layer of that day, about a quarter of the parts refused a new size; that was repaired later and did not depend on the script.

## The way back

| Run | Steps | Tokens | Seconds | Wanted places met | What the scorer reported besides |
|---|---:|---:|---:|---|---|
| Round 1, without, 1 | 18 | 117,234 | 300 | 13 of 13 | on the phone, all below the new block 83 px lower |
| Round 1, without, 2 | 20 | 108,936 | 262 | 13 of 13 | the same, 85 px |
| Round 1, with, 1 | 26 | 121,417 | 365 | 13 of 13 | the same, 91 px |
| Round 1, with, 2 | 23 | 117,879 | 261 | 13 of 13 | the same, 100 px |
| Round 2, without, 1 | 27 | 106,186 | 302 | 27 of 27 | the form's message put above it on the phone, on purpose, so that it can be read |
| Round 2, without, 2 | 30 | 133,614 | 463 | 27 of 27 | nothing |
| Round 2, with, 1 | 26 | 138,678 | 321 | 27 of 27 | nothing |
| Round 2, with, 2 | 22 | 113,271 | 351 | 27 of 27 | nothing |

- **Round 1:** the larger title covered the text below it. Three agents moved that text down by 49.5 px and said so, one (with the script) left it covered. All four asked about it.
- **Round 2:** the scorer did not recognize the duplicated card in three runs, so we looked by hand. It stood in all four. In three (one without, two with the script) its button really put a product into the basket; in the fourth it was switched off.
