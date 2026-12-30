# Page tools and two agents

**The question:** does a ready script that saves a rendered page and measures its parts help the agent, and is it better when one agent reads and checks while another one builds?

## How we measured

**The website:** an invented pottery shop in React, with sample data, nine products, a basket, a filter, a sign-up form, a visitor counter and another menu on the phone. Each run was a fresh agent with its own copy of the project, the same model and the same task. Only the skill it was given differed: with or without the script, 35 KB on the way out and 23 KB on the way back.

**The way out,** from the website to a copy that a person can edit:

- without the script, three runs; with it, three runs; with it and two agents, one run
- We took a picture of each copy and of the original, 1280 and 390 px wide, and compared them pixel by pixel. We also searched each copy for scripts, calls to a server and the customer's name.
- Settled before: the part that saves the page goes if it brings no gain.

**The way back,** from the changes into the source, in two rounds with two runs on each side:

- **Round 1:** a larger title 40 px lower, all cards 12 px lower, one product renamed, the form 60 px to the right, one block with a comment. 13 places to check.
- **Round 2:** also changes on the phone only, two cards out of nine, a moved part inside a moved part, new words on all buttons, a hidden column, a duplicated card. 27 places to check.
- A scorer of our own opened each finished website and compared every part with the wanted place. It also looked for parts that moved without being asked, for new overlaps and sideways scrolling at 1024, 768 and 600 px, and tried the basket, the filter and the form. On the untouched source it reported all changes as missing, on a source we had finished ourselves no fault.
- Settled before: the script stays only if agents without it miss faults that those with it catch. A tie means that it goes.

## What came out

Means of the runs:

| | Without the script | With it | With it, two agents |
|---|---:|---:|---:|
| **Way out:** runs | 3 | 3 | 1 |
| Copies with a script or a call to a server left in | 0 | 0 | 0 |
| Steps | 21 | 26 | 54, the reading agent alone |
| Tokens | 95,700 | 116,100 | 177,100, the reading agent alone |
| **Way back:** runs | 4 | 4 | not tried |
| Changes missing or more than 1 px off | 0 | 0 | |
| Broken functions, or overlaps and sideways scrolling that the wanted design does not have itself | 0 | 0 | |
| Steps | 24 | 24 | |
| Tokens | 116,500 | 122,800 | |
| Time | 5 min 32 s | 5 min 25 s | |

One copy without the script differed from the original in a small spot at the top; the other six did not, but for the name. In round 1 one run left the larger title over the text below it, as the person had put it. Agents without the script wrote measurements of their own, and these were exact enough to meet every wanted place. So script and two agents were left out. [Every run](results/2026-12-30/README.md).

## What this does not show

- Few runs: small differences in tokens or time can be chance.
- One small website, one framework, one model. The changes were made up by us, not by a customer.
- The scorer does not judge the duplicated card, notes, comments, colours, the phone menu or the quality of the code.
- The shop, the script and the scorer are not in this repository, so nobody else can repeat the runs exactly.
