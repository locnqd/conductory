# What to expect from the skills

What the skills take on, what stays with you, and where their limits are.

## From the idea to the hand-over

Small work needs only one skill: type `advisor-light` and your wish, and it usually does the rest itself. Larger work goes the same way, with more skills. You start the advisor; the others mostly come in by themselves.

1. **Your wish.** You say what you want, in your own words, to `advisor-light` or `advisor-partner`. Only ideas so far? `brainstorm` collects them with you.
2. **Questions and plan.** You see how the advisor understood you, and what it recommends. You are asked what it cannot know; [how much, you choose](#how-much-would-you-like-to-take-part). Where a mistake would matter, you are also asked whether a second agent checks the work, and where there is something to merge, [what the AI may merge](#when-it-asks-for-your-yes), that is, put into the main version of your project. If you chose to be asked more, building waits for your answers. If the work has to go on in a new chat, `plan-work` can write it down.
3. **Building.** The advisor does the work or has it done; `orchestrate-work` leads several agents. You are asked when something needs [your yes](#when-it-asks-for-your-yes), and, depending on the level, when something new comes up.
4. **Checking.** A second agent checks the work with `review-work`. Where security matters, `review-security` can also look for ways to do harm; ask for it if you want to be sure. Without one, the builder reads the work once more. Faults that matter are repaired. You are asked if one is to stay in.
5. **Hand-over.** The work ends here. You get the result, or on GitHub a pull request, a change that waits to be merged. Is it marked as a draft? Then something is still missing, such as a check of dangerous work, and its first lines say what. With it you read who checked it, what is uncertain and whether the automatic checks passed. For a change that is finished already, `merge-work` does this step.
6. **After it, you merge,** if there is something to merge, once the automatic checks have passed and nothing is left for you to decide. Or the AI merges what you picked by name once the checks have passed, with `merge-work`.

## What goes wrong, and what helps

- **The AI builds something you did not mean.** You wrote one sentence, the AI was sure that it understood, and only the result shows that it did not. From the level `thorough` on, `advisor-partner` asks before it builds, shows you what it understood as a small scene, and asks again when you have a new wish. At the quickest level, `normal`, it asks little and can begin without waiting for a yes to the plan. `advisor-light` says in one line how it understood you, and asks only what would change the result. No clear wish yet? `brainstorm` collects ideas with you, and you pick.
- **It says "done", and it is not.** Whoever built something overlooks their own faults, and an AI is no different. `review-work` lets a session that built none of it try the change out and give a verdict. `review-security` asks who could misuse the change, and what they would get. `orchestrate-work` splits a large job among several agents and, unless you turn that down, has the result checked where a mistake would matter.
- **It does something you never agreed to,** because that seemed to be the next step. The skills need [your yes](#when-it-asks-for-your-yes) before something is deleted for good, published, paid for or merged. `merge-work` merges a change only if you picked it by name. `work-while-away` asks everything before you leave, finishes what you agreed to, and lets the rest wait.
- **You cannot put it into words, or you are not sure.** "A bit more to the left" takes ten messages, or your AI simply agrees with you. With `edit-design-by-hand` you move and change the parts of a page or a picture yourself, and the agent builds exactly that. `second-opinion` asks other models, which answer before they see your options. Before another company's model reads your project for the first time, it is told to ask you. In a new session, add "ask other models": else the AI there may give its own view. Ask `second-opinion` for the users' view, and it has a model play very different users and shows where they would get stuck.
- **The next session knows nothing,** and nobody remembers why something was decided. `plan-work` writes the work down so that another session can go on. `record-decision` keeps the reason, `define-terms` settles what your words mean, and `progress-report` compares a plan with what is really there.

## How much would you like to take part?

`advisor-partner` works at four levels. They differ in how much you decide yourself, and so in how much you are asked. From `thorough` on, the advisor asks as much as it can, until nothing that would change the result is left to guess. Only you change the level. If you name none, the advisor offers `thorough`, `hardcore` and `extreme`, and takes `thorough` if you do not answer. You get `normal` only when you type it.

| Level | Your part | What the advisor settles, and shows you |
|---|---|---|
| `normal` | You say one sentence, and the advisor aims for a finished, tried result; what it could not try, it tells you. Few questions: only about what you alone know, what falls under the limits below, or two possible meanings when a wrong guess is hard to undo | How it is built, with which tools and in which order |
| `thorough` | You decide what people see, down to small details, what they pay and agree to, what they must do or could lose, and what binds you later. Many questions, none of which needs special knowledge | The technical part, as a list that you can change |
| `hardcore` | For programmers and other professionals: you decide the technical part too, such as the structure of the code, its flow and its tests. There is more to answer, in the terms of the field; ask, and a term is explained | Nothing alone: it shows its usual choice, and recommends another way if that is better. You can hand the technical part back at the first technical question |
| `extreme` | As `hardcore`, and you plan the work together | Nothing alone. It also tries to break the plan before you start |

`advisor-light` is for small everyday work. It has two levels: `normal`, which asks only what would change the result, and `thorough`, which asks until no open end is left. The level goes behind the name, as in `advisor-light thorough`.

[README](../README.md#which-one-fits-your-work) sorts the levels by kind of work instead. Which level suits which work is the author's recommendation. The quality of the results was not measured at any level.

## What stays with you

At every level you decide what you want, for whom, and when it is good enough. A change to an idea that you named is yours too.

Five questions always go to you, each by itself: who can see or change your data, where a password or key is kept, which personal information reaches somebody else, what costs money, and what is erased for good. A sentence such as "do everything for me" does not change that, and is no yes to merging either.

## When it asks for your yes

- **No settings needed.** From the start, the skills ask for your yes before something is deleted for good, published or paid for, or goes into the main version of your project.
- **What the AI may merge:** where there is something to merge, you are asked once whether the AI may put finished changes into the main version of your project itself, and you pick each one by name. No answer means no, and the work goes on meanwhile. "Fix this and merge it" is a yes to exactly that. A fault that is known, a check that failed, and whatever goes public, costs or deletes is still asked about by itself.
- **To let an agent go on alone,** start `work-while-away`. It asks beforehand about everything that needs you, and leaves the rest waiting.
- **Whether a second agent checks the work** is yours too. You are asked once before it starts. It finds what the builder overlooks and takes longer; without it, a dangerous fault can slip in, and the report says that nobody else looked. You are not asked about harmless work, such as a typing error in a text, nor about small code: it changes one behaviour and nothing that others rely on, can be taken back whole, and a test that failed before now passes. Nor about a `prototype`, a draft that is thrown away. The report then says that nobody else read it. What touches money, passwords, access or deleting, could show private data to others, damage stored data or send something out, brings in a new outside package or changes the rules for agents never counts as small.
- **What needs no yes:** in a project with Git, the agent may put its work on a branch of its own, and open a pull request for it. Undoing its own merge while you are away does need your yes, given beforehand. Even then it does so only once, after telling you, and only if that brings back exactly the old state, nobody merged anything since, the automatic checks have passed (where there are none, it tried that what the merge broke works again), the project does not say to wait, and none of the exceptions in the skill applies, such as a merge that had closed a security hole.
- To choose otherwise for one project, see [your project's rules](project-rules.md).

## Where the limits are

- **No guarantee.** The skills are instructions in plain text. A good model mostly follows them, but nothing forces it to, and it can still be wrong. What must never happen is better locked as well, for example with the permissions of your program and the branch protection of GitHub. Results that matter need a look by you.
- **Small models,** often called mini, lite or flash-lite, are not suited. The smallest one we tried started a small job without waiting for the yes.
- **Chat apps** have no second agent, and nothing goes on after the answer. [What works there](add-to-your-program.md#what-works-in-a-chat-app).
- **Not the right tool** for one quick question, or for a team that already has its own way to review and merge.
- **Time and quota:** more questions take more of your time, and more agents use more of your quota. How much was not measured.
- **Your project's own instructions:** where they say something else, the advisors are told to follow the project, except that no file can say yes to a merge for you.
- **Used by one person so far:** the author, over five weeks, in the project the skills come from. How well they suit other people, and whether they save time, we do not know yet. [What was tested](situations.md#what-was-tested-and-what-was-not).

## What the other skills do

[README](../README.md#all-18-skills) names every skill in one line, and says which ones start by themselves. It is surer to name them with a small model, which often opened none by itself in our trials, and in Codex, which shows its model only their names.

Some of them do more than that line says:

- `advisor-light` is also for a picture brief.
- `progress-report` changes nothing. It only says how far the plan is.
- `research-question` says how sure its answer is.
- `edit-design-by-hand` gives you a copy to change. The agent then changes the real page like that, or gives you the finished picture.
- `describe-change` writes titles as well, and issues.

## Where the skills come from

They began when I noticed that my agent and I had not understood each other, and that this made things go wrong. So I made an advisor that would rather ask one question too many than guess once. The other skills grew up with the advisor: they make its work easier, and each can also stand alone. For various domains, the advisor brings its own list of questions. Asking in rounds comes from [Matt Pocock's skills](https://github.com/mattpocock/skills); [all sources](../ACKNOWLEDGEMENTS.md).

Sometimes one sentence says it all, and your AI can simply begin. Often there is more behind it than you thought yourself, in code just as much as in a website, a video or a big decision.

What was tried for `edit-design-by-hand` and left out is in [the research notes](research/README.md).
