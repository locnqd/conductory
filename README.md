# conductory

Skills for one person who works with an AI: in a chat app such as Claude, ChatGPT or Gemini, or with agents, AI programs that also do the work, such as Claude Code, Codex or Antigravity. You lead. The AI finds out what you really want before it starts, asks you before anything that cannot be undone, and, where your program can start a second agent, has risky work checked by it.

**For you if** you give an AI one sentence, it guesses the rest, and you only notice at the end. It is not only for code: a notice for the door, a big decision and a booking page all work the same way.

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

## Add it to your program

A skill is a folder with instructions that your AI reads when it needs them. ✅ means we added the skills this way ourselves. ✅ in the author's own account means the author did it by hand in the real app. 📖 means we only read it in the maker's own pages. [Which skill we started where](docs/add-to-your-program.md).

**In an app or the browser**

Start with `advisor-associate`, for everyday things. Good next ones are `brainstorm`, for ideas, and `plan-work`, to write down a plan. You do not need the others in a chat.

**ChatGPT: which row is yours?** Open **Plugins** and look for **Skills**, there or in the side bar. If you can upload a file under **Skills**, take the first row for ChatGPT, else the second.

| You use | Do this | Then, in a new chat, type |
|---|---|---|
| **Claude** | **Plugins** > **Add** > **Add marketplace**, type `nguyenquocduyloc/conductory`, then add **conductory** 📖. Or **Add** > **Upload plugin** with [this ZIP file](https://github.com/nguyenquocduyloc/conductory/archive/refs/heads/main.zip) ✅ in the author's own account | `/advisor-associate` |
| **ChatGPT** with **Skills** ✅ in the author's own account, plan Plus | Download [the main ZIP file](https://github.com/nguyenquocduyloc/conductory/archive/refs/heads/main.zip) and do not unpack it. **Skills** > **Add** > **Upload from your computer**, and choose it. One upload brings all the skills | In words: use advisor-associate, and your wish |
| **ChatGPT** without **Skills**, such as the plan Free, in the browser | Download [the ZIP file for chat apps](https://github.com/nguyenquocduyloc/conductory/archive/refs/heads/apps.zip) and do not unpack it. **Plugins** > **Add ZIP file**, and choose it 📖. We have not confirmed yet that every skill shows up this way. No such button? Then your account cannot do it yet | `@conductory`, then in words: use advisor-associate, and your wish |
| **Gemini** ✅ in the author's own account | In the browser or the Mac app: download [the ZIP file for chat apps](https://github.com/nguyenquocduyloc/conductory/archive/refs/heads/apps.zip) and unpack it: double-click it on a Mac, or right-click and **Extract all** on Windows. In Gemini: **Customize** > **Skills** > **Create** > **Upload**. Choose the folder `conductory-apps/skills/advisor-associate`, look at it, and **Create** again. Each skill is one upload | `@advisor-associate`, or `/advisor-associate` |
| **Antigravity** app 📖 | Download [this ZIP file](https://github.com/nguyenquocduyloc/conductory/archive/refs/heads/main.zip) and unpack it. **Plugins** > **Skills** > **+**, and choose the folder `conductory-main/skills/advisor-associate`. Each skill is one upload | `/advisor-associate` |

A chat cannot start a second agent, and nothing goes on while you are away. [What works in a chat app](docs/add-to-your-program.md#what-works-in-a-chat-app), and [why there are two ZIP files](docs/add-to-your-program.md#why-there-is-a-version-for-chat-apps).

**In a terminal**

| You use | Type | Then, in a new session |
|---|---|---|
| **Claude Code** ✅ | `claude plugin marketplace add nguyenquocduyloc/conductory`<br>`claude plugin install conductory@conductory` | `/conductory:advisor-associate` |
| **Codex** ✅ | `codex plugin marketplace add nguyenquocduyloc/conductory`<br>`codex plugin add conductory@conductory` | `$advisor-associate` |
| **Antigravity** ✅ from a copy on our disk | `agy plugin install https://github.com/nguyenquocduyloc/conductory` | `/advisor-associate` |
| **OpenCode** 📖, or another one | `npx skills add nguyenquocduyloc/conductory --skill '*'` | OpenCode: `@advisor-associate` |

Take one way for each program. [Every program step by step](docs/add-to-your-program.md), with updating, removing and what each one needs.

## You want this, type that

| You want | Type |
|---|---|
| A small everyday thing, such as a notice or a changed text | `advisor-associate` and your wish |
| Something new made, with few questions | `advisor-partner normal` and your wish |
| A say in everything people see, pay or agree to, without technical questions | `advisor-partner thorough` and your wish |
| A big decision thought through, technical part included | `advisor-partner hardcore` and the question |
| That, and a plan made together that the agent tries to break before you start | `advisor-partner extreme` and the question |
| Ideas, yours and the agent's, before anybody judges | `brainstorm` and the goal |
| Another view on a choice | `second-opinion` and the choice |
| Agreed work finished while you are away, by an agent, not in a chat | `grant-authority`, the plan, and when you are back |
| To see how far a written plan really is | `progress-report` and the plan |

In front comes what the tables above show for your program: `/`, `@` or `$`. In ChatGPT, write it in words, such as "use advisor-partner normal: …", with `@conductory` in front if you added the plugin. Write in your own language.

The other skills start by themselves when they fit, or when you name them in plain words, such as "use merge-work for this branch". In Codex, name them:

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
- You only have a small model, often called mini, lite or flash-lite. The smallest one we tried started a small job without waiting for the yes.
- You need a guarantee. The skills are instructions in plain text: a good model follows them, but nothing forces it to.

## Good to know

- **No settings needed.** From the start, the skills ask for your yes before something is deleted for good, published or paid for, or goes into the main version of your project. One yes can cover a whole plan. If you say "stop asking and finish it", the agent first makes sure the plan names what will be published, paid, deleted and merged, tells you so once, and then does it without asking again. "Do everything for me" is also a yes to merging what has been checked. In a project with Git, the agent may, without any yes, put its work on a branch of its own, open a pull request for it, and undo its own merge exactly. To choose otherwise for one project, see [your project's rules](docs/project-rules.md).
- **What was tested, and what was not,** is at the end of the [situations](docs/situations.md#what-was-tested-and-what-was-not). Not tested: real people and long projects.
- **Credits:** asking in rounds comes from [Matt Pocock's skills](https://github.com/mattpocock/skills). [All sources](ACKNOWLEDGEMENTS.md).
- **Changing something here:** [CONTRIBUTING.md](CONTRIBUTING.md). **What is new:** [CHANGELOG.md](CHANGELOG.md). **Licence:** [MIT](LICENSE).
