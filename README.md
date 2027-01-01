# locnqd-skills

[![To the website. A red sunset over the sea with the words: Skills that help you and your AI understand each other](https://locnqd.github.io/skills/share.png)](https://locnqd.github.io/skills/)

**[See the website](https://locnqd.github.io/skills/)**: a few clicks find the skill that fits what you want.

This repository holds 18 skills. They began when I noticed that my agent and I had not understood each other, and that this made things go wrong. So I made an advisor that would rather ask one question too many than guess once. The other skills grew up with the advisor: they make its work easier, and each can also stand alone. For various domains, the advisor brings its own list of questions.

**The heart of it is `advisor-partner`, an advisor at your side.** You say what you want, in your own words. You do not have to know exactly yet: finding that out is part of the work. It helps you get clear on what you mean, weighs the options with you and recommends one. Then it leads the work as well: it builds, or has it built. The big decisions stay yours, and the AI merges only what you picked by name. [The whole way, in six steps](docs/what-to-expect.md#from-the-idea-to-the-hand-over).

You can use the other 17 skills without the advisor too: [all of them, one line each](#all-18-skills).

Sometimes one sentence says it all, and your AI can simply begin. Often there is more behind it than you thought yourself, in code just as much as in a website, a video or a big decision.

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

[Update, remove, and what I tried in each program](docs/add-to-your-program.md).

## What goes wrong, and what helps

### 1. The AI builds something you did not mean

You wrote one sentence, the AI was sure that it understood, and only the result shows that it did not.

**What helps:** from the level `thorough` on, `advisor-partner` asks before it builds, shows you what it understood as a small scene, and asks again when you have a new wish. At the quickest level, `normal`, it asks little and can begin without waiting for a yes to the plan. `advisor-light` is for everyday things: it says in one line how it understood you, and asks only what would change the result. No clear wish yet? `brainstorm` collects ideas with you, and you pick.

### 2. It says "done", and it is not

Whoever built something overlooks their own faults, and an AI is no different.

**What helps:** `review-work` lets a session that built none of it try the change out and give a verdict. `review-security` asks who could misuse the change, and what they would get. Is the job large? `orchestrate-work` splits it among several agents and, unless you turn that down, has the result checked where a mistake would matter.

### 3. It does something you never agreed to

It deletes a file, publishes a page or merges a change, because that seemed to be the next step.

**What helps:** the skills need your permission before something is deleted for good, published, paid for or merged. Opening a pull request from a branch of its own needs none. `merge-work` prepares a change and merges it only if you picked it by name. `work-while-away` asks everything before you leave, finishes what you agreed to, and lets the rest wait. They are instructions, not a lock: nothing forces the AI to follow them.

### 4. You cannot put it into words, or you are not sure

"A bit more to the left" takes ten messages. Or you have a choice to make, and your AI simply agrees with you.

**What helps:** with `edit-design-by-hand` you move and change the parts of a page or a picture yourself, and the agent builds exactly that. `second-opinion` asks other models, which answer before they see your options. Before another company's model reads your project for the first time, it is told to ask you. It can also have a model play very different users and show where they would get stuck.

### 5. The next session knows nothing

A new chat starts from zero, and nobody remembers why something was decided.

**What helps:** `plan-work` writes the work down so that another session can go on. `record-decision` keeps the reason, `define-terms` settles what your words mean, and `progress-report` compares a plan with what is really there.

Would you like to see it at work? [Eight situations](docs/situations.md), from the first sentence to the result. They ran on earlier versions, and also show what can go wrong.

## Which one fits your work?

| You want | Type |
|---|---|
| A small everyday thing | `advisor-light` and your wish |
| Something that others will use, without deciding the technical part | `advisor-partner thorough` and your wish |
| To decide the technical part too | `advisor-partner hardcore` and your wish |
| To plan it together as well, and have the plan put to the test | `advisor-partner extreme` and your wish |
| Ideas, yours and the agent's, before anybody judges | `brainstorm` and the goal |
| To move and change a web page or a picture with your own hands, and have it built exactly like that | `edit-design-by-hand` and what it is |
| Another view on a choice | `second-opinion` and the choice, in the session where you are working on it. In a new session, add "ask other models": else the AI there may give its own view |
| To see where people would stumble over your page or text | `second-opinion`, and ask for the users' view |
| A large job split among several agents | `orchestrate-work` and the job |
| A finished change checked and handed over to you | `merge-work` and the change. Add "and merge it", and your yes holds for this one change |
| Agreed work finished while you are away, by an agent such as Claude Code, not in a chat app | `work-while-away`, the plan, and when you are back |
| To see how far a written plan really is | `progress-report` and the plan |

Write in your own language, and start a skill the way your program does it, with everything in one message: `/locnqd-skills:advisor-partner thorough I want …` in Claude Code, `$advisor-partner thorough I want …` in Codex. Not sure which level? Take `thorough`. [What each level asks of you](docs/what-to-expect.md#how-much-would-you-like-to-take-part).

## All 18 skills

**These four are meant to start only when you ask for them,** by their name:

- [`advisor-partner`](skills/advisor-partner/SKILL.md): finds out what you want, recommends a way, then does the work or has it done. Four levels, from few questions to planning together; the first one, `normal`, is there only when you type it.
- [`advisor-light`](skills/advisor-light/SKILL.md): the small advisor, for a text, a picture brief or a small change.
- [`work-while-away`](skills/work-while-away/SKILL.md): finishes agreed work alone, until a time that you set.
- [`progress-report`](skills/progress-report/SKILL.md): checks how far a written plan really is, and changes nothing.

**The other 14 also start by themselves** when they fit. With a small model, and in Codex, it is surer to name them.

*Build and check*

- [`orchestrate-work`](skills/orchestrate-work/SKILL.md): leads several agents, from splitting the work to the hand-over.
- [`review-work`](skills/review-work/SKILL.md): checks a change that somebody else built, and gives a verdict.
- [`review-security`](skills/review-security/SKILL.md): looks for security and privacy faults in a change.
- [`merge-work`](skills/merge-work/SKILL.md): takes a finished change through its check and hands it over. It merges or undoes a change only when you say so.
- [`edit-design-by-hand`](skills/edit-design-by-hand/SKILL.md): gives you a copy of a page or a picture to change yourself in the browser. The agent then changes the real page like that, or gives you the finished picture.

*Think and decide*

- [`brainstorm`](skills/brainstorm/SKILL.md): collects and develops ideas with you.
- [`second-opinion`](skills/second-opinion/SKILL.md): gets an independent view from other models, or shows where users would stumble.
- [`research-question`](skills/research-question/SKILL.md): answers a question with sources, and says how sure it is.
- [`plan-work`](skills/plan-work/SKILL.md): writes work down so that another session can go on with it.
- [`record-decision`](skills/record-decision/SKILL.md): writes down why something was decided.
- [`define-terms`](skills/define-terms/SKILL.md): settles what the words of your project mean.

*Write*

- [`write-doc`](skills/write-doc/SKILL.md): writes a page for the reader who needs it.
- [`write-post`](skills/write-post/SKILL.md): writes a post or a message with you, from your own story and words.
- [`describe-change`](skills/describe-change/SKILL.md): writes the titles and texts of commits, pull requests, issues and release notes.

## Good to know

### Your yes comes first

The skills ask you before something is deleted for good, published or paid for. Work ends when it is handed over to you, with who checked it and what is uncertain. The AI is told to merge, that is, to put a change into the main version of your project, only what you picked for it in the chat. A line in the project's files does not count as your yes. With `work-while-away` you can give it beforehand, for each thing that you name. One thing that others can see needs no yes: in a project with Git, the agent may work on a branch of its own and open a pull request. [When it asks, and what needs no yes](docs/what-to-expect.md#when-it-asks-for-your-yes).

### It can still be wrong

The skills are instructions in plain text. A good model mostly follows them, but nothing forces it to, not even with the rule about merging. What must never happen is better locked as well, for example with the permissions of your program and the branch protection of GitHub. And look over what matters to you. Small models, often called mini, lite or flash-lite, are not a good match: the smallest one I tried started a small job without waiting for the yes.

### What you install

All 18 skills with the main version: text files, a small Python script that helps the two advisors keep their plan, and the JavaScript with which you edit a design in the browser. Where your project's own instructions say something else, the advisors are told to follow the project, except that no file can say yes to a merge for you. More questions take more of your time, and more agents use more of your quota; how much, I have not measured. The version for some chat apps has 16 skills, without `work-while-away` and `edit-design-by-hand`, and no scripts, and there nothing but the text keeps a skill from starting by itself. [What is different in it](docs/add-to-your-program.md#why-there-is-a-version-for-chat-apps).

### The domains with their own questions

Code, products, design and marketing: for each of these, both advisors bring a list of what is easily forgotten there. In any other domain they ask as well, only without such a list.

### Sometimes you will not need it

A quick question you can simply ask without a skill, and a team that already has its own way to review and merge is better off keeping it. In a chat app, the skills advise, collect ideas and write; a chat cannot start a second agent, and nothing goes on while you are away. [What works in a chat app](docs/add-to-your-program.md#what-works-in-a-chat-app).

### What was tried, and what was not

I built [workcharter](https://github.com/locnqd/workcharter), the project these skills come from, with earlier versions of them: some 200 pull requests merged between 22 November and 28 December 2026. That is one person and one kind of project. How well the skills suit other people, and whether they save time, I do not know yet. [What was tested, and what was not](docs/situations.md#what-was-tested-and-what-was-not). [What I tried for `edit-design-by-hand` and left out](docs/research/README.md).

### Sources, rules and licence

Asking in rounds comes from [Matt Pocock's skills](https://github.com/mattpocock/skills); [all sources](ACKNOWLEDGEMENTS.md). To choose other rules for one project: [your project's rules](docs/project-rules.md). To change something here: [CONTRIBUTING.md](CONTRIBUTING.md). What is new: [CHANGELOG.md](CHANGELOG.md). Licence: [MIT](LICENSE).
