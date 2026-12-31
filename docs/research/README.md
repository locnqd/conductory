# Which ideas for `edit-design-by-hand` earn their place?

**Why it matters:** the skill lets a person change a design by hand, and an agent puts the changes into the source. Everything we add to it costs each agent that opens it, and somebody has to look after it. So whoever wants to add a tool, a second agent or ready parts can see here what was tried already.

**Status:** answered for a small shop website and small drafts, on 30 December 2026. Open for large websites.

## Answer so far

- **A script that saves and measures the page for the agent: no.** Agents without it met every wanted place as exactly, for no more steps and somewhat fewer tokens on average (F1, F2). A few sentences on what is easily missed serve instead (F4, F5, F6). How sure: sure for a small React shop, open for large websites (F3).
- **Two agents, one that reads and checks and one that builds: no.** More work and no better copy, but in a single run (F7).
- **The ready building blocks that we made for new drafts: no.** Much less to write, but the pages looked worse to the one person who judged them blind (F8, F9).
- **The name** `edit-design-by-hand`: the only one of four that was never opened by mistake (F10).

What would change this: agents that misplace parts on a large website and a script that prevents it, or several people who prefer drafts made of ready parts.

## Where it comes from

- [Findings](findings.md): what we found, how sure each point is and what shows it
- Our own trials, each with its numbers: [the page tools and the two agents](experiments/page-tools/README.md), [the building blocks](experiments/building-blocks/README.md), [the name](experiments/skill-names/README.md)

There is no page of sources: every finding comes from a trial of our own, and no outside source was used.
