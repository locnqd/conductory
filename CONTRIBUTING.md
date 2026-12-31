# Changing a skill

Found a fault, or have an idea? [Tell us in a form](https://github.com/locnqd/skills/issues/new/choose), a few words are enough. Could somebody use the fault to do harm? Then [in private](SECURITY.md). Pull requests come from people we invited, and from their agents.

This page describes how a skill in this repository is changed, from the first idea to the pull request, for people and for agents. Thank you for taking the time. For a skill of your own, the [format](https://agentskills.io) is the place to start.

## Before you write

- A skill is a procedure for a case that comes back. An agent that sees only the description opens it at the right moment, and finishes the job with the skill's folder alone.
- Does a skill for this job exist? Improve that one.
- The skills are stable. A change needs a case where today's text goes wrong: show it, with the new text beside the old.
- Some ideas for `edit-design-by-hand` were tried already: [what we tried and left out](docs/research/README.md). A trial of your own goes into `docs/research/experiments/SHORT_NAME/`, with the question, how it was measured and what came out, and each run in `results/` under its day. What follows from it gets a row in [the findings](docs/research/findings.md).

## The way

1. **Name and description first.** What the skill does and when to use it, as "Writes ...", not "I write ..." or "You can ...". This is all an agent sees before it opens the skill, and long lists get cut, so the main use comes first. Codex shows its model [only the names](https://developers.openai.com/codex/skills#skill-descriptions-in-codex-cli) from version 0.176 on, unless its settings say otherwise: a name has to tell the task too. Is another skill close to it? Name it as the one to take instead.
2. **Before you shorten, split or move rules,** let somebody who does not write the new text list the rules it must keep, those on data, secrets, money and permission first. Compare the list with the result, and name what is lost on purpose.
3. **Write the body:** the goal, the usual way in order, how to see that it worked, when to ask. Say what is binding; the rest is a suggestion.
4. **Move detail** that only some cases need to `references/`, commands to `scripts/`, templates to `assets/`.
5. **It has to work alone.** Whatever lies outside its folder is optional. Name no tool that only one agent program has.
6. **A skill that spends money or changes what others see** is started only by the user, unless its own steps ask first, as `merge-work` does.
7. **Try it.** Copy the folder alone into an empty one, and let fresh agents do real tasks with it, about three, also with a small model. Do the same tasks with the text of today: what comes out no better does not go in. Then give them requests that should open the skill and similar ones that should not, without naming it.
8. **Check:** `python3 scripts/check.py`, then `python3 scripts/build_apps.py`. They need Git, Python 3.9 or newer and nothing else. A change to the edit layer also runs `node tests/edit-layer/test.mjs`, which needs Node 22 or later and the installed Chrome, no packages (`CHROME` names another program).
9. **Open a pull request** with one topic and [a title like ours](#titles), and add a line to [CHANGELOG.md](CHANGELOG.md) if somebody who uses the skills would notice.

Ask first when the skill needs a secret or an access that nobody has described, or when text comes from somewhere else.

## Titles

Commits and pull requests are named after [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), such as `fix(merge-work): keep the title in a squash merge`. [All types](skills/describe-change/references/titles.md).

- **The skills are the product.** A change to what an agent does is `feat` or `fix`, also when it is only text. `docs` is for this page, the README and `docs/`.
- The scope is the name of the skill, if it is one skill.
- `!` when somebody has to change something, for example because a skill got another name.
- One commit for each matter, so that each can be taken back alone.

Older titles stay as they are. A merge commit keeps the title that GitHub gives it, with the title of the pull request below. No check or job reads the titles. Only the [words that make GitHub skip a run](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/skip-workflow-runs), such as `[skip ci]`, have an effect: leave them out.

## Shared pages

Each skill is installed alone, so pages that several skills need lie in each of them, in `references/components/`, `assets/` or `scripts/`. The copies must be the same. Edit one, then copy it to the others:

```bash
python3 scripts/check.py --copy skills/merge-work/references/components/faults.md
```

## Form

| Field in `SKILL.md` | Rule |
|---|---|
| `name` | Up to 64 small letters, digits and single hyphens, the same as the folder. Without `claude` and `anthropic`, which Anthropic keeps for itself |
| `description` | Up to 1,024 characters, no XML tags |
| `metadata.invocation: user` | Only the user starts it. Goes with `disable-model-invocation: true` and the file `agents/openai.yaml`, as in `work-while-away` |
| Any other field | Only `license`, `compatibility` and `allowed-tools`. Claude's chat app refuses a single skill with a field that the [format](https://agentskills.io/specification) does not know. `disable-model-invocation` is the one exception we accept |

- About 1,000 tokens in `SKILL.md`, 2,000 in each reference. More is a sign to split, not a fault. The [format](https://agentskills.io/specification#progressive-disclosure) recommends at most 500 lines and 5,000 tokens.
- `SKILL.md` itself names every page that a normal run needs, and when to open it. A page that only another page names is easily missed.
- What can become out of date, such as a version, a number or a limit of a program, gets its source and the day it was checked.
- A page is named in the step or table row that needs it. One fact stands in one place.
- Inside the folder: a relative link, such as `[rules](references/rules.md)`. Never a link that leaves the folder.
- Outside the folder: in code marks, followed by `(optional integration: <name>)`, with a way to go on without it. The name is another skill, or one from the list at the top of `scripts/check.py`.
- No `TODO`, no secret, no personal path.

## The files that programs read

| File | Read by |
|---|---|
| `plugin.json` | Antigravity, Codex, ChatGPT as a plugin (from the branch `apps`) |
| `.claude-plugin/plugin.json` | Claude, Claude Code |
| `.claude-plugin/marketplace.json` | Claude, Claude Code, Codex |

Name, version and description must be the same in both `plugin.json` files. **People get a change only when the version goes up:** Claude Code compares nothing but this number, and keeps the old skills otherwise. The number follows [SemVer](https://semver.org): a new first number, such as 2.0.0 after 1.1.0, is needed when a skill is renamed or removed, when a word that starts one changes, such as the name of a level, when such a word or a level gets another meaning, and when a permission that a project wrote down no longer works. Add a file for another program only when that program reads none of these. Make no folder `bin/`: Claude then refuses the whole plugin. In `skills/` use only file types that Gemini takes: the list is at the top of `scripts/check.py`.

## The version for chat apps

People with Gemini, or with ChatGPT where only a plugin can be added, download the branch `apps`. Nobody edits it. After each merge into `main`, the job "renew the branch apps" makes it anew and pushes it when something changed, so a merge that changes a skill reaches these people at once.

- **What differs** from `main`, and why, stands in the lists at the top of `scripts/build_apps.py`. The script stops when a text it changes is not there exactly once: then correct its list in the same pull request.
- **To look at it** before: `python3 scripts/build_apps.py` writes it to `build/apps`.
- **The job failed, or `apps` is old?** On GitHub, under **Actions**, open the run of the newest commit of `main` and choose **Re-run jobs**. A run of an older commit changes nothing.
- **No run at all?** GitHub starts none when the message of the merge contains `[skip ci]` or the like, also when it only comes from the title of a pull request. Take it out before you merge. Did it slip through? The next merge into `main` makes up for it.

## Text from somewhere else

The licence must allow passing it on. Put a file `CREDITS.md` beside the skill, as in `define-terms`: address, commit, author, licence, what you changed, date. Add it to [ACKNOWLEDGEMENTS.md](ACKNOWLEDGEMENTS.md).
