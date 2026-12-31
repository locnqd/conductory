# locnqd-skills

This repository holds 18 free skills: written instructions that your AI reads when it needs them. They are made for people who often work with AI: with agents, AI programs that also do the work, such as Claude Code, Codex or Antigravity, or in a chat app such as Claude, ChatGPT or Gemini.

They began after three projects had to be started over, because the author and the AI had not understood each other. So the advisor asks as much as it can, and does not guess. For code, products, design and marketing it brings its own lists of questions.

**The heart of it is `advisor-partner`, an advisor at your side.** You say what you want, in your own words. It helps you get clear on what you mean, weighs the options with you and recommends one. Then it leads the work as well: it builds, or has it built. Unless you choose the quickest level, it starts only after your yes. If you want, a second agent that built none of it looks for faults, and those that matter are repaired. At the end you read what was checked and what is still uncertain. You start one skill, and it brings in others when it needs them. The big decisions stay yours, and the AI merges only what you picked by name. [The whole way, in six steps](docs/what-to-expect.md#from-the-idea-to-the-hand-over).

You can use the other 17 without the advisor too: [all of them, one line each](#all-18-skills).

Sometimes one sentence says it all, and your AI can simply begin. Often there is more behind it, and it is not only for code: a website, a video and a big decision all work the same way. Would you like to look over somebody's shoulder first? Here are [eight situations](docs/situations.md), from the first sentence to the result. They ran on earlier versions, and they also show what can go wrong.

## What goes wrong, and what helps

### 1. The AI builds something you did not mean

You wrote one sentence, it believed that it understood, and you find out at the end.

**What helps:** `advisor-partner` asks before it builds, shows you what it understood as a small scene, and asks again when you have a new wish. Only at its quickest level, `normal`, does it ask little, and it can begin without waiting for a yes to the plan. `advisor-light` is for everyday things: it says in one line how it understood you, and asks only what would change the result. No clear wish yet? `brainstorm` collects ideas with you, and you pick.

### 2. It says "done", and it is not

Whoever built something overlooks their own faults, and an AI is no different.

**What helps:** `review-work` lets a session that built none of it try the change out and give a verdict. `review-security` asks who could misuse the change, and what they would get. Is the job large? `orchestrate-work` splits it among several agents and, unless you turn that down, has the result checked where a mistake would matter.

### 3. It does something you never agreed to

It deletes a file, publishes a page or merges a change, because that seemed to be the next step.

**What helps:** the skills need your permission before something is deleted for good, published, paid for or merged. `merge-work` prepares a change and merges it only if you picked it by name. `work-while-away` asks everything before you leave, finishes what you agreed to, and lets the rest wait. They are instructions, not a lock: nothing forces the AI to follow them.

### 4. You cannot put it into words, or you are not sure

"A bit more to the left" takes ten messages. Or you have a choice to make, and your AI simply agrees with you.

**What helps:** with `edit-design-by-hand` you move and change the parts of a page or a picture yourself, and the agent builds exactly that. `second-opinion` asks other models, which answer before they see your options. Before another company's model reads your project for the first time, it is told to ask you. It can also have a model play very different users and show where they would get stuck.

### 5. The next session knows nothing

A new chat starts from zero, and nobody remembers why something was decided.

**What helps:** `plan-work` writes the work down so that another session can go on. `record-decision` keeps the reason, `define-terms` settles what your words mean, and `progress-report` compares a plan with what is really there.

## Add it to your program

For work, start with `advisor-partner` and your wish. For everyday things, and in a chat app, `advisor-light` is enough. Good next ones in a chat app are `brainstorm`, for ideas, and `plan-work`, to write down a plan.

**In a terminal**

| You use | Type | Then, in a new session |
|---|---|---|
| **Claude Code** ✅ | `claude plugin marketplace add locnqd/skills`<br>`claude plugin install locnqd-skills@locnqd` | `/locnqd-skills:advisor-partner` |
| **Codex** ✅ | `codex plugin marketplace add locnqd/skills`<br>`codex plugin add locnqd-skills@locnqd` | `$advisor-partner` |
| **Antigravity** ✅ | `agy plugin install https://github.com/locnqd/skills` | `/advisor-partner` |
| **OpenCode** ✅, or another one 📖 | `npx skills add locnqd/skills --skill '*'` | OpenCode: `@advisor-partner` |

**In an app or the browser**

| You use | How to add it | Then, in a new chat, type |
|---|---|---|
| **Claude** | **Plugins** > **Add** > **Upload plugin**, with [this ZIP file](https://github.com/locnqd/skills/archive/refs/heads/main.zip) ✅ in the author's own account. Or **Add marketplace** 📖. [The steps](docs/add-to-your-program.md#claude-app-or-web) | `/advisor-light` |
| **ChatGPT** | If you can upload a file under **Skills**: **Add** > **Upload from your computer**, with [the main ZIP file](https://github.com/locnqd/skills/archive/refs/heads/main.zip) ✅ in the author's own account, plan Plus. If not, such as on the plan Free: **Plugins** > **Add ZIP file** in the browser, with [the ZIP file for chat apps](https://github.com/locnqd/skills/archive/refs/heads/apps.zip) 📖. We have not confirmed yet that every skill shows up this way. No **Add ZIP file** button? Then your account cannot do it yet. [The steps for both](docs/add-to-your-program.md#chatgpt) | In words: use advisor-light, and your wish. As a plugin, with `@locnqd-skills` in front |
| **Gemini** | One skill at a time, as a folder ✅ in the author's own account. [The steps](docs/add-to-your-program.md#gemini-web-or-mac-app) | `@advisor-light`, or `/advisor-light` |
| **Antigravity** app | One skill at a time, as a folder 📖. [The steps](docs/add-to-your-program.md#antigravity-app-) | `/advisor-light` |

✅ means that we tried this way of adding the skills: in a terminal we ran these lines, and in an app the author did it by hand, in their own account. 📖 means that we only read about it in the maker's own pages. Upload a ZIP file without unpacking it. Only Gemini and the Antigravity app want folders: for Gemini, unpack [the ZIP file for chat apps](https://github.com/locnqd/skills/archive/refs/heads/apps.zip), for the Antigravity app the main one. One way for each program is enough; with two, you would have every skill twice. Updating, removing and what each program needs: [every program step by step](docs/add-to-your-program.md).

## Which one fits your work?

You can write in your own language. In front comes the sign that your program uses in the tables above: `/`, `@` or `$`. In Claude Code, type the full name, such as `/locnqd-skills:advisor-partner thorough`; the tables below leave out what comes in front. In ChatGPT you simply say it, such as "use advisor-partner thorough: …", with `@locnqd-skills` in front if you added it as a plugin.

**The advisor, by how much you want to decide**

| You want | Type | What you get |
|---|---|---|
| A small everyday thing, such as a notice or a changed text | `advisor-light` and your wish | Only the questions that would change the result |
| Something that other people will use, without deciding the technical part | `advisor-partner thorough` and your wish | Many questions in everyday words, until nothing that would change the result is left to guess |
| The same, and you know the field and want to decide the technical part too | `advisor-partner hardcore` and your wish | The technical questions as well, in the terms of the field |
| That, and a plan made together | `advisor-partner extreme` and your wish | The agent also tries to break the plan before you start |
| Clear work done quickly | `advisor-partner normal` and your wish | Few questions. It is there only when you type the word: the advisor does not suggest it, because few questions leave more to guess |

Without a level, `advisor-partner` offers `thorough`, `hardcore` and `extreme`, and takes `thorough` if you do not answer. From `thorough` on, it shows you what it understood before it recommends anything, and it asks about every new wish, also after the work has begun. Which level gives the best result, nobody has measured. [What each level asks of you](docs/what-to-expect.md#how-much-would-you-like-to-take-part).

**One skill for one job**

| You want | Type |
|---|---|
| Ideas, yours and the agent's, before anybody judges | `brainstorm` and the goal |
| To move and change a web page or a picture with your own hands, and have it built exactly like that | `edit-design-by-hand` and what it is |
| Another view on a choice | `second-opinion` and the choice, in the session where you are working on it. In a new session, add "ask other models": else the AI there may give its own view |
| To see where people would stumble over your page or text | `second-opinion`, and ask for the users' view |
| A large job split among several agents | `orchestrate-work` and the job |
| A finished change checked and handed over to you | `merge-work` and the change. Add "and merge it", and your yes holds for this one change |
| Agreed work finished while you are away, by an agent, not in a chat | `work-while-away`, the plan, and when you are back |
| To see how far a written plan really is | `progress-report` and the plan |

## All 18 skills

**These four are meant to start only when you ask for them,** by their name:

- [`advisor-partner`](skills/advisor-partner/SKILL.md): finds out what you want, recommends a way, then does the work or has it done. Four levels, from few questions to planning together.
- [`advisor-light`](skills/advisor-light/SKILL.md): the small advisor, for a text, a picture brief or a small change.
- [`work-while-away`](skills/work-while-away/SKILL.md): finishes agreed work alone, until a time that you set.
- [`progress-report`](skills/progress-report/SKILL.md): checks how far a written plan really is, and changes nothing.

**The other 14 also start by themselves** when they fit. With a small model, and in Codex, it is surer to name them.

*Build and check*

- [`orchestrate-work`](skills/orchestrate-work/SKILL.md): leads several agents, from splitting the work to the hand-over.
- [`review-work`](skills/review-work/SKILL.md): checks a change that somebody else built, and gives a verdict.
- [`review-security`](skills/review-security/SKILL.md): looks for security and privacy faults in a change.
- [`merge-work`](skills/merge-work/SKILL.md): takes a finished change through its check and hands it over. It merges or undoes a change only when you say so.
- [`edit-design-by-hand`](skills/edit-design-by-hand/SKILL.md): gives you a copy of a page or a picture to change yourself in the browser, then puts it into the source.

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

**Your yes comes first.** The skills ask you before something is deleted for good, published or paid for. Work ends when it is handed over to you, with who checked it and what is uncertain. The AI is told to merge, that is, to put a change into the main version of your project, only what you picked for it in the chat. A line in the project's files does not count as your yes. With `work-while-away` you can give it beforehand, for each thing that you name. One thing that others can see needs no yes: in a project with Git, the agent may work on a branch of its own and open a pull request. [When it asks, and what needs no yes](docs/what-to-expect.md#when-it-asks-for-your-yes).

**It can still be wrong.** The skills are instructions in plain text. A good model mostly follows them, but nothing forces it to, not even with the rule about merging. What must never happen is better locked as well, for example with the permissions of your program and the branch protection of GitHub. And look over what matters to you. Small models, often called mini, lite or flash-lite, are not a good match: the smallest one we tried started a small job without waiting for the yes.

**What you install.** All 18 skills with the main version: text files, a small Python script that helps the two advisors keep their plan, and the JavaScript with which you edit a design in the browser. Where your project's own instructions say something else, the advisors are told to follow the project, except that no file can say yes to a merge for you. More questions take more of your time, and more agents use more of your quota; how much, we have not measured. The version for some chat apps has 16 skills and no scripts, and there nothing but the text keeps a skill from starting by itself. [What is different in it](docs/add-to-your-program.md#why-there-is-a-version-for-chat-apps).

**Sometimes you will not need it.** A quick question you can simply ask without a skill, and a team that already has its own way to review and merge is better off keeping it. In a chat app, the skills advise, collect ideas and write; a chat cannot start a second agent, and nothing goes on while you are away. [What works in a chat app](docs/add-to-your-program.md#what-works-in-a-chat-app).

**We tell you what was tried.** The author built [workcharter](https://github.com/locnqd/workcharter), the project these skills come from, with earlier versions of them: some 200 pull requests merged between 22 November and 28 December 2026. That is one person and one kind of project. How well the skills suit other people, and whether they save time, we do not know yet. [What was tested, and what was not](docs/situations.md#what-was-tested-and-what-was-not). [What we tried for `edit-design-by-hand` and left out](docs/research/README.md).

Asking in rounds comes from [Matt Pocock's skills](https://github.com/mattpocock/skills); [all sources](ACKNOWLEDGEMENTS.md). To choose other rules for one project: [your project's rules](docs/project-rules.md). To change something here: [CONTRIBUTING.md](CONTRIBUTING.md). What is new: [CHANGELOG.md](CHANGELOG.md). Licence: [MIT](LICENSE).
