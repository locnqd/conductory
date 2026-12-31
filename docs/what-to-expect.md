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
- **What needs no yes:** in a project with Git, the agent may put its work on a branch of its own, and open a pull request for it. Undoing its own merge while you are away does need your yes, given beforehand. Even then it does so only once, after telling you, and only if that brings back exactly the old state, nobody merged anything since, the automatic checks are as the project asks, the project does not say to wait, and none of the exceptions in the skill applies, such as a merge that had closed a security hole.
- To choose otherwise for one project, see [your project's rules](project-rules.md).

## Where the limits are

- **No guarantee.** The skills are instructions in plain text. A good model mostly follows them, but nothing forces it to, and it can still be wrong. Results that matter need a look by you.
- **Small models,** often called mini, lite or flash-lite, are not suited. The smallest one we tried started a small job without waiting for the yes.
- **Chat apps** have no second agent, and nothing goes on after the answer. [What works there](add-to-your-program.md#what-works-in-a-chat-app).
- **Not the right tool** for one quick question, or for a team that already has its own way to review and merge.
- **Used by one person so far:** the author, over five weeks, in the project the skills come from. How well they suit other people, and whether they save time, we do not know yet. [What was tested](situations.md#what-was-tested-and-what-was-not).

## One skill for one job

In front of the name comes the sign of your program, `/`, `@` or `$`; in Claude Code, type the full name, such as `/locnqd-skills:brainstorm`.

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

## What the other skills do

[README](../README.md#all-18-skills) names every skill in one line, and says which ones start by themselves. It is surer to name them with a small model, which often opened none by itself in our trials, and in Codex, which shows its model only their names.
