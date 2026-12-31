# Findings

One row for each point that helps to answer [the question](README.md). The last column names the trial that shows it.

A number stays with its finding. If a finding turns out to be wrong, keep the row, write **Wrong** and say what shows it.

| How sure | When |
|---|---|
| **Sure** | We tried it ourselves, and the sentence claims no more than the trial shows |
| **Likely** | One good source says it, and none says the opposite |
| **Open** | There is only a hint, or what we have disagrees |

## List

| Number | What we found | How sure | Shown by |
|---|---|---|---|
| F1 | On a small React shop, agents without the script put every wanted place within 1 px, as those with it did: four runs each | Sure | [page-tools](experiments/page-tools/README.md), way back |
| F2 | On the way from that shop to the copy, three runs each, we saw no steady gain from the script, and it took 21 % more tokens on average | Sure | [page-tools](experiments/page-tools/README.md), way out |
| F3 | On a large website a script pays off | Open: nobody tried | |
| F4 | One saved page is not the whole website: the shop builds another menu for the phone by script, puts in some styles by script, and counts a visit as soon as the original is opened | Sure | [page-tools](experiments/page-tools/README.md), way out |
| F5 | A duplicated product card, meant to keep a place for a new product, went into the basket like any other product in three of four runs | Sure | [page-tools](experiments/page-tools/README.md), way back, round 2 |
| F6 | A block drawn in the computer view was also built for the phone in four of four runs, and pushed the page down there by 83 to 100 px | Sure | [page-tools](experiments/page-tools/README.md), way back, round 1 |
| F7 | A reading agent beside a building one makes a better copy | Open: one run, more work, no better copy | [page-tools](experiments/page-tools/README.md), way out |
| F8 | With the building blocks that we made, an agent wrote 58 to 85 % fewer characters for a draft | Sure | [building-blocks](experiments/building-blocks/README.md) |
| F9 | Drafts without such building blocks look better | Open: one person, blind, chose them in six of six pairs | [building-blocks](experiments/building-blocks/README.md) |
| F10 | Among four names, only `edit-design-by-hand` was opened in none of 12 cases where it did not fit; all four were opened in each of the 12 where they did | Sure for three small models | [skill-names](experiments/skill-names/README.md) |

F4, F5 and F6 stand as instructions in [the skill](../../skills/edit-design-by-hand/SKILL.md). Whether they help was not measured.
