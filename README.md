# locnqd-skills

**An advisor at your side when you work with AI.** You say what you want, in your own words. It helps you get clear on what you mean, weighs the options with you and recommends one. The big decisions stay yours.

locnqd-skills is a set of 18 free skills: written instructions that your AI reads when it needs them. They are made for one person who works with an AI, in a chat app such as Claude, ChatGPT or Gemini, or with agents, AI programs that also do the work, such as Claude Code, Codex or Antigravity.

This began after three projects had to be started over, because the author and the AI had not understood each other. So the advisor asks as much as it can, and does not guess.

Sometimes one sentence says it all, and your AI can simply begin. Often there is more behind it, and then it helps to be asked. So the skills tell your AI to find out what you really want before it starts, to ask you before anything that cannot be undone, and, where your program can start a second agent, to have risky work checked by it. It is not only for code: a notice for the door, a big decision and a booking page all work the same way.

## What it looks like

**Example 1: New Year's lunch for eleven.** It is 28 December, and somebody types:

> /advisor-light Eleven of us meet at my place on New Year's Day. I don't want to spend the whole day in the kitchen again.

It asks four quick questions first. One of them:

> **What would "not the whole day in the kitchen" look like to you?**
> - a) About an hour or less on the day; cooking on 31 December is fine
> - b) Little work altogether, the days before included
> - c) Cooking on the day is fine, as long as I'm not stuck there while everyone else sits together

The answer is c. Other things come up that the first sentence did not say: a small oven, four children, a nephew who is allergic to nuts, and a potato soup that has to be there. Then comes the plan:

> **The plan: your potato soup is the only thing you cook, and you make it the day before.** […] What I don't know yet is whether your pot and fridge can take 4 litres; if not, tell me and I'll change the Thursday step.

It also says what to do on which day (Thursday is for the soup), and adds a shopping list, with prices that it says it has not checked, and a draft of a message to the guests.

**Example 2: a booking page, built by agents.** A hairdresser with a small website types:

> /advisor-partner I run a hair salon. I want customers to be able to book an appointment on my website. Please build it.

The agent asks first, in two rounds, and only what she alone can answer. One of the questions:

> **When should a customer's name, phone number and note be erased for good from the website?**
> - a) **(Recommended)** 30 days after the appointment. […]
> - c) Only when you delete them yourself.

The second round has five questions, and she answers "a, a, a, a, a". The agent builds the page, a second agent reads the code, and the faults it found are repaired. Then the agent tells her openly how far it got:

> I've written your booking page and your private page, but **neither has been run yet**. I had no way to run PHP here, so treat them as untested until you've tried them.

Both examples are real runs in Claude Code, shortened, with an AI playing the person. In the first one, the skill still had an earlier name, advisor-associate. The second one is from before version 1.2.0; `advisor-partner` now asks much more. Nobody cooked the lunch. We did try the booking page: a booking worked, and a second one for the same time was refused. If you would like to follow more of them from the first sentence to the end, there are [eight whole situations](docs/situations.md), and they also show what can go wrong.

## Add it to your program

A good start is `advisor-light`, for everyday things. If you use a chat app, `brainstorm`, for ideas, and `plan-work`, to write down a plan, are good next ones, and you will not need the others there.

**In an app or the browser**

| You use | How to add it | Then, in a new chat, type |
|---|---|---|
| **Claude** | **Plugins** > **Add** > **Upload plugin**, with [this ZIP file](https://github.com/locnqd/skills/archive/refs/heads/main.zip) ✅ in the author's own account. Or **Add marketplace** 📖. [The steps](docs/add-to-your-program.md#claude-app-or-web) | `/advisor-light` |
| **ChatGPT** | If you can upload a file under **Skills**: **Add** > **Upload from your computer**, with [the main ZIP file](https://github.com/locnqd/skills/archive/refs/heads/main.zip) ✅ in the author's own account, plan Plus. If not, such as on the plan Free: **Plugins** > **Add ZIP file** in the browser, with [the ZIP file for chat apps](https://github.com/locnqd/skills/archive/refs/heads/apps.zip) 📖. We have not confirmed yet that every skill shows up this way, and without that button your account cannot do it yet. [The steps for both](docs/add-to-your-program.md#chatgpt) | In words: use advisor-light, and your wish. As a plugin, with `@locnqd-skills` in front |
| **Gemini** | One skill at a time, as a folder ✅ in the author's own account. [The steps](docs/add-to-your-program.md#gemini-web-or-mac-app) | `@advisor-light`, or `/advisor-light` |
| **Antigravity** app | One skill at a time, as a folder 📖. [The steps](docs/add-to-your-program.md#antigravity-app-) | `/advisor-light` |

**In a terminal**

| You use | Type | Then, in a new session |
|---|---|---|
| **Claude Code** ✅ | `claude plugin marketplace add locnqd/skills`<br>`claude plugin install locnqd-skills@locnqd` | `/locnqd-skills:advisor-light` |
| **Codex** ✅ | `codex plugin marketplace add locnqd/skills`<br>`codex plugin add locnqd-skills@locnqd` | `$advisor-light` |
| **Antigravity** ✅ | `agy plugin install https://github.com/locnqd/skills` | `/advisor-light` |
| **OpenCode** ✅, or another one 📖 | `npx skills add locnqd/skills --skill '*'` | OpenCode: `@advisor-light` |

A ZIP file is best left as it is, except for Gemini and the Antigravity app. ✅ means we added the skills this way ourselves. ✅ in the author's own account means the author did it by hand in the real app. 📖 means we only read it in the maker's own pages. One way for each program is enough; with two, you would have every skill twice. Updating, removing and what each program needs: [every program step by step](docs/add-to-your-program.md).

## Which one fits your work?

You can write in your own language. In front comes the sign that your program uses in the tables above: `/`, `@` or `$`. In ChatGPT you simply say it, such as "use advisor-partner normal: …".

| You want | Type |
|---|---|
| A small everyday thing, such as a notice or a changed text | `advisor-light` and your wish |
| Clear work that you would like done quickly, with few questions | `advisor-partner normal` and your wish |
| Something that other people will use | `advisor-partner thorough` and your wish |
| A serious product or a big decision, and you know the field, as a programmer or another professional does, and want to decide the technical part too | `advisor-partner hardcore` and your wish |
| That, and a plan made together that the agent tries to break before you start | `advisor-partner extreme` and your wish |
| Ideas, yours and the agent's, before anybody judges | `brainstorm` and the goal |
| To move and change a web page or a picture with your own hands, and have it built exactly like that | `edit-design-by-hand` and what it is |
| Another view on a choice | `second-opinion` and the choice |
| Agreed work finished while you are away, by an agent, not in a chat | `work-while-away`, the plan, and when you are back |
| To see how far a written plan really is | `progress-report` and the plan |

Which level gives the best result, nobody has measured. `normal` asks little, `thorough` asks a lot, and both need no special knowledge; `hardcore` asks a lot, in the terms of the field. [What each level asks of you](docs/what-to-expect.md#how-much-would-you-like-to-take-part) helps you choose.

The other eleven start by themselves when they fit, or when you name them, such as "use merge-work for this branch": `orchestrate-work`, `merge-work`, `review-work`, `review-security`, `plan-work`, `research-question`, `record-decision`, `define-terms`, `write-doc`, `write-post` and `describe-change`. With a small model, and in Codex, it is surer to name them. [What each one does](docs/what-to-expect.md#what-the-other-skills-do).

## Good to know

**Your yes comes first.** Without any settings, the skills ask you before something is deleted for good, published or paid for, or goes into the main version of your project. With `work-while-away` you can also give your yes beforehand, for each thing that you name. In a project with Git, the agent may work on a branch of its own and open a pull request without asking. [When it asks, and what needs no yes](docs/what-to-expect.md#when-it-asks-for-your-yes).

**It can still be wrong.** The skills are instructions in plain text. A good model mostly follows them, but nothing forces it to, so it is worth looking over what matters to you. Small models, often called mini, lite or flash-lite, are not a good match: the smallest one we tried started a small job without waiting for the yes.

**Sometimes you will not need it.** A quick question you can simply ask without a skill, and a team that already has its own way to review and merge is better off keeping it. In a chat app, the skills advise, collect ideas and write; a chat cannot start a second agent, and nothing goes on while you are away. [What works in a chat app](docs/add-to-your-program.md#what-works-in-a-chat-app).

**We tell you what was tried.** The author built [workcharter](https://github.com/locnqd/workcharter), the project these skills come from, with earlier versions of them: some 200 pull requests merged between 22 November and 28 December 2026. That is one person and one kind of project. How well the skills suit other people, and whether they save time, we do not know yet. [What was tested, and what was not](docs/situations.md#what-was-tested-and-what-was-not). [What we tried and left out](docs/research/README.md).

Asking in rounds comes from [Matt Pocock's skills](https://github.com/mattpocock/skills); [all sources](ACKNOWLEDGEMENTS.md). To choose other rules for one project: [your project's rules](docs/project-rules.md). To change something here: [CONTRIBUTING.md](CONTRIBUTING.md). What is new: [CHANGELOG.md](CHANGELOG.md). Licence: [MIT](LICENSE).
