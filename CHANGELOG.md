# Changelog

The newest version stands on top. Its number is the one in `plugin.json` and `.claude-plugin/plugin.json`.

## 2.0.0

No skill was renamed or removed. It is a new first number because an old habit, a line in your project's rules or an older plan may no longer work as before.

**What you have to do:**

- **Update** as [the page for your program](docs/add-to-your-program.md) says. We have not tried these steps again for this version.
- **You added only some of the skills, and want your agents to merge?** Add `merge-work` too: the other skills no longer say how to merge, and without it they hand the change over to you.
- **Your agents merged by themselves?** They now ask you. Your yes counts only for the agent that heard it, in that chat: it cannot be passed on to another agent, and a new session asks again. "Fix this and merge it" is such a yes at every level now, also from `thorough` on, where you used to be asked once more about the finished version. Would you like to see it first? Then leave out "and merge it". Look whether a merge script of your project reads the line "Who may merge" before you delete it.
- **Your project on GitHub, or its merge script, lets nothing be merged without `agent-review`, the status that agents used to post?** Change that setting or script, or nothing can be merged there.
- **You keep a table that says which model reviews?** Look at its row for the review. If it names a weak model, a stronger one may now be taken instead, and the reviewer never gets more effort than you gave the advisor.
- **You typed `advisor-partner` without a level and liked the few questions?** Type `advisor-partner normal`.
- **An older plan of yours says `prototype` for something you want to keep?** Change the word, or say so when the AI asks: a `prototype` is now thrown away.

Version 1.2.0 was never released. Its number stood in the project from 31 December 2026 on, so your program may show it: then you have a part of what stands here, and the update brings the rest.

**Different when you use `advisor-partner`:**

- **It asks much more.** From `thorough` on, it goes on asking until nothing that would change the result is left to guess, and it asks again when something unforeseen comes up during the work.
- **`normal` is no longer what you get without a level.** Type it when you want few questions. Without a level the advisor offers `thorough`, `hardcore` and `extreme`, and takes `thorough` if you do not answer.
- **From `thorough` on, it shows you what it understood** before it recommends anything: as a small scene, with the words that can mean two things and with what it is guessing. You correct what is wrong.
- **From `thorough` on, every new wish is asked about,** also after you said yes to the start, and also when the advisor thinks that the plan has it already. Did you leave the technical choices to it at `hardcore` or `extreme`? A new goal opens them again, and so does a new idea for what it touches: say once more if the advisor is to settle them.
- **Questions are easier to read:** first the question, then what happens today, then why it is asked. The first question of each box names the topics that are settled, asked now and still to come.
- **From `thorough` on, the start is a question of its own,** in at most five lines. Points that the advisor concluded by itself and that would be costly if wrong are asked before it.

**A second opinion on a decision shows what it rests on:** a model that can read files looks for the pages that could change its answer, says that something is missing only after a search, and ends with a list of what it read whole, in part or not at all. It also names the drawbacks of what it advises.

**`second-opinion` can ask invented users:** a model, a small one is enough, goes through your page, text or form as six very different people and lists where each gets stuck, understands it wrongly or loses something. This is a reason to look, not what real people said.

**Taken out of both advisors:** "do everything for me" and "stop asking and finish it" no longer have a special meaning: the advisor goes on asking, and neither is a yes to a merge. The script that keeps their plan no longer reminds you when a plan that asks for no more questions leaves open what may be published, spent, deleted or merged. To let an agent go on alone, type `work-while-away`. The advice in 1.1.0 to put the words of every message into the plan no longer applies to the advisors. With `work-while-away`, approve each message before you leave: it goes out only if you agreed to its finished text, who gets it, where, and from which account.

**Different in every skill that builds, checks or merges:**

- **Work ends when it is handed over to you,** with who checked it, what is uncertain and whether the automatic checks passed. The AI merges only the changes that you picked for it by name, in the chat. It asks once, at every level, and no answer means no. "Fix this and merge it" is such a yes, for exactly that. To go past a protection of GitHub, it asks a question of its own that names the change. Does a merge itself publish something or cost money? Then you are asked about that beside it, and without a yes the change is handed over to you.
- **The line "Who may merge: agents" no longer allows anything.** An agent that finds it tells you this once, and asks you like everybody else. [The other lines](docs/project-rules.md) stay.
- **Agents no longer post a review status on GitHub.** The result stands in the hand-over or in a comment.
- **The AI takes back its own merge only with your yes.** For the time when you are away, you give it beforehand. In a project without automatic checks, the question about taking back says what it will try first.
- **A failed check, no automatic checks, or changed old tests:** none of these is merged without a word. The AI asks about a failed check, says beforehand what it will try itself where a project has no checks, and asks when something that an old test protected is no longer checked.
- **A fault whose cause nobody knows:** the AI first makes it happen again, then tests the possible causes one at a time. It cannot make it happen? Then it repairs nothing on a guess and tells you what it tried. After a repair it looks for damage already done, such as wrong stored data, and asks before it changes that data.
- **A second agent that checks the work:** you are no longer asked about harmless work, small code and a `prototype`. Dangerous work that nobody checked comes to you as a draft that says so in its first line, unless you turned a reader down knowing that danger.
- **`orchestrate-work` no longer looks at your AI quota;** only `work-while-away` does. After two reviews that each found a real fault, its report also names the automatic check that would have caught it, or says that none could.
- **`prototype` now means a draft to click and try,** with invented data, that is thrown away. Afterwards you are asked how good the real thing has to be. An older plan may have meant a version to keep: the AI asks before it throws anything away.
- **`progress-report`** shows finished work that is not merged yet as "waits for you", beside the count or the percentage. In a project without automatic checks, a written note counts as proof if it shows that the agreed trial passed on the merged version.

## 1.1.0

No skill was renamed or removed since 1.0.0. [How to update in your program](docs/add-to-your-program.md). If you added the skills on 29 or 30 December, read the note on `advisor-quick` under 1.0.0 too.

**New:**

- **`edit-design-by-hand`**: change the design of a web page or a picture yourself. On your computer, you open a working copy in the browser; your live website stays untouched. Drag, size, reword and colour the parts, leave notes, press "Copy for the agent" and paste the result into the chat. The agent then updates the real page or gives you the finished picture. Editing was tried only in Chrome on macOS so far. The version for chat apps does not have it. [What it can and cannot do](skills/edit-design-by-hand/references/format.md).
- **Take part in the code or the design:** at `hardcore` and `extreme`, `advisor-partner` asks which parts of the code you want to decide yourself, such as tests, structure or the order of steps. For a new design or a large change to one, it asks how you want to take part: choose among drafts, change one yourself or decide together step by step.
- **When your goal changes,** both advisors start a new plan, keep the answers that still fit and ask what the new goal opens.
- **A larger new project:** from `thorough` on, both advisors ask whether you want a ready-made starting point.

**Different when you use the advisors:**

- **The level decides how much you are asked and in which words.** `normal` asks little. `thorough` asks much in everyday words, and you now decide even small details that people see. `hardcore` and `extreme` use the terms of the field and explain them when you ask.
- **A second agent that checks the work:** for code and other work where a mistake matters, you are normally asked once, before the start, whether you want one, with what it brings and what it costs in time and quota. Your project may already require one. After a no, a part is still checked when a danger turns up in it that the question did not name.
- **Fewer questions:** limits that you have already settled are not asked again, and no round ends with "anything else?".
- **You want no more questions until it is finished?** Then put the words of every message to people, and who gets it, into the plan. A message that does not stand there waits until the end. Before, its kind was enough.
- **A question is unclear, or two of your answers contradict each other?** The advisor explains it, with an example or a picture where that helps, or shows both answers, and asks again.

**Repaired:** agents now recommend `describe-change` to the agents they start for commits, pull requests, issues and release notes, so that titles and texts follow the way of your project.

## 1.0.0

First version. 15 of the 17 skills come from the project template [workcharter](https://github.com/locnqd/workcharter/tree/c745b8c7e8c62ca61501a809a984a38fa43348a1/template/agents/skills), where they were written and used up to its version 0.19.0 and some days after it.

On 28 and 29 December 2026 these skills were public under the name `conductory`. The plugin is now `locnqd-skills` and the repository `locnqd/skills`. If you added them under the old name, please remove that first, then [add the new one](docs/add-to-your-program.md). The old address is no longer ours, so nothing should update from there. The old plugin does not turn into the new one, and with both you would have every skill twice.

**Before you remove anything,** in any program: keep a copy of every skill that you changed yourself, because removing it erases your changes. Do not delete a skill that you shared with others, since it can be gone for them too, for good: replace it, or leave it.

| You use | To remove the old one |
|---|---|
| Claude Code | `claude plugin uninstall conductory@conductory`, then `claude plugin marketplace remove conductory` |
| Codex | `codex plugin remove conductory@conductory`, then `codex plugin marketplace remove conductory` |
| Antigravity | `agy plugin uninstall conductory` |
| `npx skills` | `npx skills remove advisor-associate advisor-quick model-domain grant-authority`, early names that you may still have. Then add the skills once more: the others change to the new address by that. For skills added with `-g`, put `-g` behind both lines |
| An app | Remove the plugin `conductory` in the app. Did you upload single skills? Remove those that you did not share. In Gemini, **More**, then **Replace skill** also works for a shared one |

**Did you add the skills from `locnqd/skills` on 29 or 30 December?** The small advisor was called `advisor-quick` then, and is now `advisor-light`. With `npx skills`: `npx skills remove advisor-quick`, then add the skills once more; for skills added with `-g`, put `-g` behind both lines. For a single skill in Gemini, open it and choose **More**, then **Replace skill**. In another app, add the new one beside it. What stands above about copies and shared skills holds here too. A plugin in Claude Code keeps the old name until version 1.1.0, because it only looks at the number.

What is different here:

- Some skills have a new name:

  | Before | Now | Why |
  |---|---|---|
  | grant-authority | `work-while-away` | The old name sounded like access rights |
  | model-domain | `define-terms` | The old name was read as an AI model or a web domain |
  | advisor-associate, and from 28 to 30 December advisor-quick | `advisor-light` | The first name did not say that it is the small one |

- Two skills are new. `describe-change` writes what other people read about a change, such as a pull request, an issue or release notes. `write-post` writes posts, introductions and messages with the person who sends them.
- `review-security` follows the OWASP Top 10:2025 and names a fault by its CWE number where it is sure of it, so that anybody can look it up.
- `merge-work` keeps the title of a pull request when it squashes.
- Each skill works without that template. Where a skill named one of its pages, tools or folders, it now says what to do. The page on asking the user came along.
- `write-skill` became a page for people who work on this repository: [CONTRIBUTING.md](CONTRIBUTING.md).
- `tailor-template` stayed behind. It only made sense inside the template.
- Gemini, and ChatGPT where only a plugin can be added, get a version of their own, the branch `apps`: without scripts, without the setting that hides a skill in such a plugin, and without `work-while-away`. [Why](docs/add-to-your-program.md#why-there-is-a-version-for-chat-apps).
- One folder `skills/` serves every program. `plugin.json` is for Antigravity and OpenAI, `.claude-plugin/` for Claude, and Codex reads that list too. [How to add it](docs/add-to-your-program.md).
