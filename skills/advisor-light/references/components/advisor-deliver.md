---
when: You are about to confirm, brief, build or merge
checked: 2026-12-25
---
# Deliver

## Before the start

These five have to be settled. At `normal`, use the defaults and mention only what matters to the user. From `thorough` on, `advisor-partner` asks as "The first boxes" and "Confirm" on its page for `thorough` say. `advisor-light` at `thorough` asks how good it has to be and, unless it is harmless work, small code or a `prototype`, whether another reader checks it, and puts the rest into "My own choices", one question: all, all but (numbers), or one by one. Skipped? Ask once more and wait:

- who builds: this session, one builder, or several with somebody leading them;
- whether another reader checks it: the user's choice at every level, `normal` too, except for [harmless work, small code and a `prototype`](how-good-and-who-checks.md#when-you-do-not-ask), where nobody asks. Ask it as [when you ask](how-good-and-who-checks.md#when-you-ask) says, else have it checked: [who checks](review-tiers.md). Which model builds, reads or tries it, ask only from `hardcore` on and only when the user has a table of models; else choose yourself;
- how good it has to be: `prototype`, `usable` (when nobody chose), `solid` or `polished`, explained in [how good does it have to be](how-good-and-who-checks.md#how-good-does-it-have-to-be);
- how each result will be shown to work, and what makes you stop;
- where builders may look things up: official sources, unless the user says otherwise.

The start of the work does not cover merging, publishing or spending. Merging is [a question of its own](ask-the-user.md#the-merge-question), asked with the last questions about the plan. Ask for the others when they come up, unless the project's rules or an earlier yes covers them, as [ask the user](ask-the-user.md) counts it. A model, builder or reviewer that the user picked changes only with their yes; if it is missing and nobody is there, take the next strongest of an allowed company, and say so.

## Who builds

Build it yourself when it is one topic that you can keep in view. Give it to a builder when it would fill your session. Several parts: `orchestrate-work` (optional integration: orchestrate-work), or an orchestrator that you start (from `advisor-partner` only).

A repair, also of a fault that somebody reports? Whoever builds it follows [fixing](faults.md#fixing). Name that page in the brief, or copy the section into it for a builder who cannot open it.

## The brief

Whoever gets it has not seen the talk. Will they write a commit, a pull request, an issue or release notes? Then name the skill `describe-change` (optional integration: describe-change) in it as the preferred way, whichever template you use and whoever starts them. Use the builder's or reviewer's template of `orchestrate-work` when it is there. Otherwise:

- **Must:** the goal and why, "done when" with a check for each, what the user chose, what to leave alone, the limits, and, if they may start agents, [where](advisor-where-agents-start.md).
- **Suggested:** where to start, a way to do it, facts with their source; mark the ones you have not verified.
- **What can go wrong:** the cases you found, each with a way to check it.
- **Bring back:** every choice that only the user makes, and a list of their own.

Compare it once with the user's answers and the project's rules before it goes out. In Brief mode you hand it to the user with its risks and start nobody to build it.

## While it runs

Decide what is yours, and note it. Ask about the rest, also when the user agreed to the whole: whenever something comes up that no answer covers, or the goal, the scope or a choice of the user would change. While a grant runs (the user is away and gave their yes beforehand), its answers count wherever a page says ask. What they do not cover waits, and the rest goes on. If the work turns out not to be worth it, stop and say so.

## Check

Look at the result yourself, against each "done when". A fresh reviewer looks at it when the user or the project wants one, or when it is neither [harmless work, small code nor a `prototype`](how-good-and-who-checks.md#when-you-do-not-ask) and nobody asked, or when a danger applies that the question did not name: [who checks](review-tiers.md). None? Say so in the report.

## A fault that the review found

Have it fixed. From `thorough` on, also tell the user at once, in a few lines, while the work goes on: what fails, who meets it first, how easily, and whether it would reach the finished thing; what you do now, what you advise, and whether it says something about their original idea. A fault that cannot be solved, or a part not needed: [faults](faults.md#when-it-does-not-get-done) says who decides. Tell them too of a part that a review called superfluous. If they want to go on without the repair, open [a known fault](ask-the-user.md#a-known-fault). "Accept everything", said before the fault was found, is no yes to it; only the tick for it in a grant is.

## Hand over

Every work ends with [the hand-over](finish-review.md#hand-over); [before each push](finish-review.md#before-each-push), look for secrets. For you as the advisor also:

- Tell the user about an open fault or a missing review that they do not know of, and wait for the answer.
- An agent that you started, an orchestrator included, merges nothing. It hands each finished version back to you, and its brief says so.
- The user picked changes for you to merge? [The merge question](ask-the-user.md#the-merge-question) says how far that reaches and what to open.
