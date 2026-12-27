# conductory

Skills for one person who works with AI agents. You lead. The agent finds out what you really want before it starts, asks you before anything that cannot be undone, and has risky work checked by a second agent.

**For you if** you give an agent one sentence, it guesses the rest, and you only notice at the end. It is not only for code: a notice for the door, a big decision and a booking page all work the same way.

## What it looks like

A hairdresser with a small website types:

> /advisor-partner I run a hair salon. I want customers to be able to book an appointment on my website. Please build it.

The agent asks first, in two rounds, and only what she alone can answer. One of the questions:

> **When should a customer's name, phone number and note be erased for good from the website?**
> - a) **(Recommended)** 30 days after the appointment. […]
> - c) Only when you delete them yourself.

The second round has five questions, and she answers "a, a, a, a, a". The agent builds the page, a second agent reads the code, and the faults it found are repaired. Then comes the report:

> I've written your booking page and your private page, but **neither has been run yet**. I had no way to run PHP here, so treat them as untested until you've tried them.

This was a real run, shortened. An AI played the hairdresser. We tried the page afterwards: a booking worked, and a second one for the same time was refused. [Eight whole situations](docs/situations.md) show more, also what can go wrong.

## Install

In the folder of your project, or in an empty one:

```bash
npx skills add nguyenquocduyloc/conductory --skill '*'
```

It asks which agent programs you use: pick yours, and take the suggested answer for the rest. Then start a new session of your agent in that folder and type one of the lines below.

- **You need** a terminal, [Node.js](https://nodejs.org) 22.20 or newer, Git, and Claude Code, Codex or OpenCode with a strong model. When a second agent checks something, that uses more of your AI allowance.
- **For all your projects:** add `-g`. **One skill only:** put its name in place of `'*'`. Each works alone, but `advisor-partner` hands some work to the others when they are there.
- **Update:** `npx skills update`. **Remove one:** `npx skills remove brainstorm`. **Remove several:** `npx skills remove`, then pick from the list; the names are in the two tables below. What you made with them stays.
- The installer is not ours. It sends anonymous usage data; on macOS and Linux, `DISABLE_TELEMETRY=1` in front of the command turns that off.

**As a Claude Code plugin instead,** without Node.js: type these two lines in Claude Code. The skills are then called `/conductory:advisor-partner` and so on. Take one of the two ways, not both, or you have every skill twice.

```text
/plugin marketplace add nguyenquocduyloc/conductory
/plugin install conductory@conductory
```

## You want this, type that

| You want | Type |
|---|---|
| A small everyday thing, such as a notice or a changed text | `/advisor-associate` and your wish |
| Something new made, with few questions | `/advisor-partner normal` and your wish |
| A say in everything people see, pay or agree to, without technical questions | `/advisor-partner thorough` and your wish |
| A big decision thought through, technical part included | `/advisor-partner hardcore` and the question |
| That, and a plan made together that the agent tries to break before you start | `/advisor-partner extreme` and the question |
| Ideas, yours and the agent's, before anybody judges | `/brainstorm` and the goal |
| Another view on a choice | `/second-opinion` and the choice |
| Agreed work finished while you are away | `/grant-authority`, the plan, and when you are back |
| To see how far a written plan really is | `/progress-report` and the plan |

This is Claude Code. In Codex type `$` instead of `/`, in OpenCode `@`. Write in your own language.

The other skills start by themselves when they fit, or when you name them in plain words, such as "use merge-work for this branch":

| Skill | What it does |
|---|---|
| `orchestrate-work` | Leads several agents: splits the work, has it checked, puts it together |
| `merge-work` | Takes a finished change through its check and into the main version of your project, or undoes that |
| `review-work` | Checks a change that somebody else built |
| `review-security` | Looks for ways to do harm with a change |
| `plan-work` | Writes work down so that another session can go on with it |
| `research-question` | Answers a question with sources, and says how sure it is |
| `record-decision` | Writes down why something was decided |
| `model-domain` | Settles what the words of your project mean |
| `write-doc` | Writes a page for the reader who needs it |

## When not to use it

- You have one quick question. Ask it without a skill.
- Your team already has its own way to review and merge.
- You only have a small model. The smallest one we tried started a small job without waiting for the yes.
- You need a guarantee. The skills are instructions in plain text: a good model follows them, but nothing forces it to.

## Good to know

- **No settings needed.** From the start, the skills ask for your yes before something is deleted for good, published or paid for, or goes into the main version of your project. One yes can cover a whole plan. If you say "stop asking and finish it", the agent first makes sure the plan names what will be published, paid, deleted and merged, tells you so once, and then does it without asking again. "Do everything for me" is also a yes to merging what has been checked. Without any yes, the agent may put its work on a branch of its own, open a pull request for it, and undo its own merge exactly. To choose otherwise for one project, see [your project's rules](docs/project-rules.md).
- **What was tested, and what was not,** is at the end of the [situations](docs/situations.md#what-was-tested-and-what-was-not). Not tested: real people and long projects.
- **Credits:** asking in rounds comes from [Matt Pocock's skills](https://github.com/mattpocock/skills). [All sources](ACKNOWLEDGEMENTS.md).
- **Changing something here:** [CONTRIBUTING.md](CONTRIBUTING.md). **What is new:** [CHANGELOG.md](CHANGELOG.md). **Licence:** [MIT](LICENSE).
