# The name of the skill

**The question:** a program may show an agent little more than the names of the skills. Which name is opened when it fits, and only then?

## How we measured

Three small models saw 18 names, without descriptions: the 17 other skills and one candidate, in mixed order. For each of eight requests they named the one skill that they would open first, or none. Each candidate was asked about once per model.

- **Four requests that fit:** to move the buttons of a homepage oneself, to drag things around on a poster, to drag the parts of a website and have the code follow (in Vietnamese), to try spacing and colours by hand
- **Four that do not:** make the header look nicer, design a logo for a bakery, review the design document of a database, change the colour of a button to blue

## What came out

| Name | Opened when it fits | Opened when it does not |
|---|---:|---:|
| `edit-design-by-hand` | 12 of 12 | 0 of 12 |
| `edit-design-visually` | 12 of 12 | 1 of 12 |
| `visually-design` | 12 of 12 | 5 of 12 |
| `design-visually` | 12 of 12 | 6 of 12 |

So the skill is called `edit-design-by-hand`. [By model](results/2026-12-30/README.md).

## What this does not show

One answer for each request, and only names. Where a program also shows the description, as most do, the difference may be smaller.
