# locnqd-skills

[![To the website. A red sunset over the sea with the words: Skills that help you and your AI understand each other](https://locnqd.github.io/skills/share.png)](https://locnqd.github.io/skills/)

**18 skills that help you and your AI understand each other.** Say what you want in your own words. You do not have to know exactly yet: finding that out is part of the work.

**The heart of it is `advisor-partner`.** It asks about what is unclear, weighs the options with you and recommends one. Then it builds it, or has it built. The big decisions stay yours. [The whole way, in six steps](docs/what-to-expect.md#from-the-idea-to-the-hand-over)

**[Find the skill that fits, on the website](https://locnqd.github.io/skills/)**

## Add it to your program

<details open>
<summary><b>Claude Code</b></summary>

```sh
claude plugin marketplace add locnqd/skills
claude plugin install locnqd-skills@locnqd
```

</details>

<details>
<summary><b>Codex</b></summary>

```sh
codex plugin marketplace add locnqd/skills
codex plugin add locnqd-skills@locnqd
```

</details>

<details>
<summary><b>Antigravity</b></summary>

```sh
agy plugin install https://github.com/locnqd/skills
```

</details>

<details>
<summary><b>Any other agent</b>, such as OpenCode or Cursor</summary>

```sh
npx skills add locnqd/skills --skill '*'
```

</details>

<details>
<summary><b>Chat apps</b>, without a terminal</summary>

The steps for [Claude](docs/add-to-your-program.md#claude-app-or-web), [ChatGPT](docs/add-to-your-program.md#chatgpt), [Gemini](docs/add-to-your-program.md#gemini-web-or-mac-app) and [Antigravity](docs/add-to-your-program.md#antigravity-app-). There, start with `advisor-light`.

</details>

[Update, remove, and what was tried in each program](docs/add-to-your-program.md)

## What goes wrong, and what helps

| What goes wrong | What helps |
|---|---|
| The AI builds something you did not mean | `advisor-partner` asks first, as much as you choose, and shows you what it understood |
| It says "done", and it is not | `review-work`, started in a new session that did not build it, tries the change out and gives a verdict |
| It does something you never agreed to | The skills tell it to ask before it deletes for good, publishes, pays or merges |
| You cannot say how a page or a picture should look | With `edit-design-by-hand` you move its parts yourself |
| The next session knows nothing | `plan-work` and `record-decision` write down the work and the reasons |

[More on each of them](docs/what-to-expect.md#what-goes-wrong-and-what-helps) · [See them at work in eight situations](docs/situations.md)

## Which one fits your work?

| You want | Type |
|---|---|
| A small everyday thing | `advisor-light` |
| Something for others to use, without the technical questions | `advisor-partner thorough` |
| To decide the technical part too | `advisor-partner hardcore` |
| To plan it together and put the plan to the test | `advisor-partner extreme` |
| Ideas, before anybody judges | `brainstorm` |
| To change a page or a picture with your own hands | `edit-design-by-hand` |
| Another view on a choice | `second-opinion` and "ask other models" |
| A large job split among several agents | `orchestrate-work` |
| A finished change checked and handed over | `merge-work` |
| Agreed work finished while you are away | `work-while-away` |
| To see how far a plan really is | `progress-report` |

Type a skill's name and your wish in one message, in your own language:

- Claude Code: `/locnqd-skills:advisor-partner thorough I want …`
- Codex: `$advisor-partner thorough I want …`
- OpenCode: `@advisor-partner`, picked from the list, then `thorough I want …`

Not sure which level? Take `thorough`. [What each level asks of you](docs/what-to-expect.md#how-much-would-you-like-to-take-part)

## All 18 skills

**These four are meant to start only when you ask for them:**

- [`advisor-partner`](skills/advisor-partner/SKILL.md): finds out what you want, recommends a way, then builds it or has it built.
- [`advisor-light`](skills/advisor-light/SKILL.md): the small advisor, for a text or a small change.
- [`work-while-away`](skills/work-while-away/SKILL.md): finishes agreed work while you are away.
- [`progress-report`](skills/progress-report/SKILL.md): checks how far a written plan really is.

**The other 14 also start by themselves** when they fit. In Codex it is surer to name them.

*Build and check*

- [`orchestrate-work`](skills/orchestrate-work/SKILL.md): leads several agents through a large job.
- [`review-work`](skills/review-work/SKILL.md): checks a change that somebody else built.
- [`review-security`](skills/review-security/SKILL.md): looks for security and privacy faults.
- [`merge-work`](skills/merge-work/SKILL.md): has a finished change checked and hands it over.
- [`edit-design-by-hand`](skills/edit-design-by-hand/SKILL.md): lets you move and change a page or a picture yourself.

*Think and decide*

- [`brainstorm`](skills/brainstorm/SKILL.md): collects ideas with you.
- [`second-opinion`](skills/second-opinion/SKILL.md): asks other models, or shows where users would stumble.
- [`research-question`](skills/research-question/SKILL.md): answers a question with sources.
- [`plan-work`](skills/plan-work/SKILL.md): writes work down for the next session.
- [`record-decision`](skills/record-decision/SKILL.md): keeps the reason for a decision.
- [`define-terms`](skills/define-terms/SKILL.md): settles what your words mean.

*Write*

- [`write-doc`](skills/write-doc/SKILL.md): writes a page for the reader who needs it.
- [`write-post`](skills/write-post/SKILL.md): writes a post or a message with you.
- [`describe-change`](skills/describe-change/SKILL.md): writes the text of commits, pull requests and releases.

## Good to know

- **Not for small models,** often called mini, lite or flash-lite. The smallest one I tried began a job without waiting for the yes.
- **What you install:** text files, one small Python script that helps the advisors keep their plan, and the JavaScript for editing a design in the browser.
- **In chat apps** the skills advise, collect ideas and write. A chat cannot start a second agent. For Gemini, and as a ChatGPT plugin, there is a version with 16 skills, without `work-while-away` and `edit-design-by-hand`. [What works there](docs/add-to-your-program.md#what-works-in-a-chat-app)
- **Code, products, design and marketing:** for these, both advisors bring their own list of questions. In any other domain they ask without one.
- **Sometimes you will not need it:** ask a quick question without a skill, and keep your team's own way to review and merge if it has one.

More: [when it asks for your yes](docs/what-to-expect.md#when-it-asks-for-your-yes) · [limits](docs/what-to-expect.md#where-the-limits-are) · [what was tested](docs/situations.md#what-was-tested-and-what-was-not) · [your project's rules](docs/project-rules.md)

About this project: [where the skills come from](docs/what-to-expect.md#where-the-skills-come-from) · [what is new](CHANGELOG.md) · [contributing](CONTRIBUTING.md) · [sources](ACKNOWLEDGEMENTS.md) · [MIT licence](LICENSE)
