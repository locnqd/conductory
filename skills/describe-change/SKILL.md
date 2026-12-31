---
name: describe-change
description: Writes the title and text of a commit, pull request, issue, changelog entry or release notes. Prefer it whenever you are about to write one of these, such as before `git commit` or `gh pr create`, also for a small change and when your brief does not name it. Not for a post, an introduction or a message to people (write-post).
---
# Describe a change

**Goal:** somebody who was not there sees within a minute what is different for them, and what they have to do.

**What binds,** whatever a template asks for:
- This page allows nobody to publish. Write the text without asking. Before others can see it, you need what the project's limits, the skill you work with or the user's own request already allow. Anything else: show the finished text, say where it goes, and ask.
- No secret, no private data, no path of somebody's machine, no name of a person or customer: "the accounting team", not who works there. Contributors may be named as the project does it, by their public account. What the user tells you goes in as a fact, in your own words, never as a quote.
- **A security hole or a fault that loses data, still open:** nothing public, also when you were asked for an issue, since the name of a file alone can show the way. Say why, write the report for the maintainers, and offer the private way: what SECURITY.md names, or a draft security advisory on GitHub. A public notice only after the user's yes to its exact words, and never how the hole is used or the fault is brought about: no yes covers that while it is open. A review may name the place and the kind, where its own page says so. What the change replaces on purpose, such as an existing file of the same name, is no such fault: say it in the text.
- Only what is true. A guess is called a guess.

**The usual way:**
1. **The project's own way comes first:** its last titles or entries, its CONTRIBUTING, a commitlint file, and its templates, such as `.github/pull_request_template.md`. Open the template yourself: `gh pr create` with a text of yours does not show it. Write like them, also when you know a nicer way. It has none? Take the table below without asking, and tell the user in one line which standard you took.
2. **Begin with the reader:** what they can do now, what no longer goes wrong, or what they have to change. Then why. How it was done only as far as somebody needs it to judge.
3. **Leave the workshop out:** your plan, rounds of review, kinds of check, numbers of findings, models. Not "F2 from review 2", but "a name that begins with = no longer runs as a formula". The record of a review goes where the project keeps it, such as a comment.
4. **Say what is not known,** in the text itself: what nobody tried, what does not work yet. In a changelog only what the reader would run into.
5. **The change grew after you wrote?** Write title and text anew for the whole change as it is now, not a history of its versions.
6. **Keep it short:** a few sentences without headings for a small change, half a page for a large one. Then read it once as a stranger.

| You write | Where the project has no way of its own |
|---|---|
| Title of a pull request or commit | [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `feat: ` something new, `fix: ` a repair, `!` before the colon when it breaks what people use today. Neither fits, or you want a scope: [all types](references/titles.md). Tell the user that you took it. Up to about 72 characters: many lists cut off the rest. One commit and its pull request get the same title: a squash merge may take either |
| Text of a pull request | What is different and why, what somebody has to change, how it was checked, what is open. `Fixes #12` only when the merge really settles it. Give it to `gh` as a file, `--body-file`: typed into the command, backticks get lost or run. On GitHub, put a word that begins with `@`, such as `@types/node`, in backticks, unless you mean to call that person: bare, it can call a stranger |
| Issue | Look for the same one first. A fault: did, expected, happened, version and system, smallest example with invented data; say whether anybody ran it. A wish: what you want to get done, and why |
| Changelog | [Keep a Changelog](https://keepachangelog.com/en/1.1.0/): only what a user notices, newest on top |
| Release notes | What breaks first, each with what to do. Then security: a closed hole is named as one, with who has to update, not how it is used. Then new and repaired. Number: [SemVer](https://semver.org) |
