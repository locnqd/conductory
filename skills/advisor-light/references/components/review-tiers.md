---
when: You plan or confirm work that can go wrong, a change is finished, or you are unsure who checks it
checked: 2026-12-25
---
# Who checks a change

## Does another reader check it? The user decides

At Tier 0 of the table below there is nothing to ask: the builder reads the result once more. For all code, however small, and whatever else can go wrong, ask **once for the whole work, before it starts,** at every level, with the last questions about the plan:

> **Shall a second agent check the result?** It built none of it, so it finds faults that the builder overlooks. It takes longer and may use more of your AI quota. Without it a dangerous fault can slip in, here for example: <the worst case of this work>.
> - Yes
> - No, whoever builds it tries it and reads it once more.

From `hardcore` on the same question has several answers: a reviewer who built none of it / a tester, an agent that tries the result on a real task / neither, the builder tries it and reads it once more. A tick at the reviewer is the yes. Only "neither", or the tester ticked alone, is the no. "The advisor chooses" or nothing ticked is no refusal: have it checked. A tester alone replaces no reviewer: the report says "tried by a tester, read by nobody else".

Recommend one, with the reason; at Tier 2 "yes". Name in it every step that cannot be undone, every other case you know of that touches a limit, and every change to [files that steer agents](#files-that-steer-agents): a no covers these only when the question named them.

- **Already answered?** Do not ask when the user said it for this work, or when the project's line "Second reader" names this kind of change, such as `every code change`: then somebody checks it.
- **Yes:** the table below says who.
- **No:** no review and no status. The builder still runs the checks and reads it once more, and the report says "No other reader checked it" and what that leaves open. A no to the reader is no yes to anything else: a merge, a known fault, a step that cannot be undone, or more power for agents.
- **No answer, or nobody asked?** Where the start waits for the last answers about the plan, as with an advisor from `thorough` on, it waits for this one too. Else go on building, and have it checked as the table says. The same when the user handed the decisions to you. Do they want no more questions until it is finished, or are they leaving? Then it belongs in the questions before that.
- **A danger turns up later that the question did not name?** Do not ask again: the part it touches is checked, and the report says why. The rest of the answer stands. A new permission is still a question of its own.

## Who checks, and how closely

What a mistake could cost decides, not the size and not the kind of file.

| Tier | A mistake would | Who checks |
|---|---|---|
| 0 | cost nothing worth a second reader: text for people, notes, records, comments, pictures, formatting. No code, except an exact [revert](take-back-a-merge.md) | the builder reads the result once more |
| 1 | break something that can be repaired | one fresh session that built none of it |
| 2 | lose data or do something that cannot be undone, leak a secret or private data, spend money, open access, or let an agent go beyond what its user allowed | one fresh session with the strongest model you have. It names the harm first, then tries to cause it in a scratch place |

## Usual way
1. **The builder writes one line:** the tier and the worst case. Code that no other reader checks, after the user's no, needs two proofs, or the report says which is missing: a test seen failing without the change and passing with it, and one ordinary, correct case tried by hand that still works. Small parts that depend on each other may share one test that runs them together.
2. **Text that tells an agent what to do** counts by what following it leads to. A page on who may spend money is Tier 2, a hint about style is Tier 0. For the files that steer agents see below.
3. **The reviewer corrects the tier** when it is wrong, up or down, and says why.
4. **The project's list,** where there is one, can demand Tier 2 for certain files. Its rules say where the list is. No agent goes below that, except for an exact [revert](take-back-a-merge.md).
5. **A step that cannot be undone,** such as deleting the only copy of something, is Tier 2 by itself, however small the code is. It always needs the user's yes to that step. It also needs a second reader who looks before it happens; only that reader falls away when the user's no above named this step. A copy stays until the result has been compared.
6. Too large to keep in view? Split it. Size alone does not raise the tier.

## Which model reviews
- The review row of the project's model table, if there is one. When that model is not available, take the next strongest of a company that may already read the project, without asking, with the effort in the table, else no higher than the advisor's.
- One model for everything is enough, in a fresh session. Tell the user once that it finds less.

## After a push
- **The change is the same, line for line** (for example only the default branch was taken in): the verdict holds. Run this for the old and the new commit. The same number means the same lines in the same files, and the reviewer, or somebody for the reviewer, posts the status again with `carried=`. It does not show the place: where a file repeats itself, look that the lines still stand in the same part. No number at all means that nothing was compared:
  `git diff $(git merge-base origin/<default> <commit>) <commit> | git patch-id --verbatim`. Without `--verbatim`, Git ignores a changed indentation. If `git merge-base --all` names more than one commit, look at the difference instead. A different number can also mean that only the lines around it moved: then a short look is enough.
- **Something differs:** the same reviewer looks at the difference and what it touches, not at everything again. Was its own repair adopted, beyond a trifle? Somebody else checks that part.

## Files that steer agents
The limits part of AGENTS.md, the settings of the agent programs, the CI configuration, the check tools and hooks, the merge script and what it reads, and the pages that say what is allowed: `merge.md`, `take-back-a-merge.md` and `ask-the-user.md`. In AGENTS.md only the text under `## Limits` counts. Without that heading the whole file counts as limits.
- **Where agents merge,** a second agent looks once before the merge, however small the change, also at a revert, unless the user's no above named this change. Tier 1 is enough, and that agent goes deeper when it finds a reason. Its question: may agents now do more, or is less checked? Nobody else looks, after the user's no? Then whoever merges answers this question about the finished text and writes the answer into the report. In both cases the user says yes first: [merge](merge.md).
- **No look is needed** when the user made the edit with their own hands.
- This stops mistakes. It does not stop an agent that holds the user's credentials and means harm.

## Other cases
- **The project's line "Second reader" says `every code change`, or names more:** then nothing it names is Tier 0, except an exact revert.
- **In doubt between two tiers,** take the higher and go on.
- **The change edits the list or the tool itself:** use the copy on the default branch, `git show origin/<default>:<path>`.
- **The user wants more or less checking:** do that. Say once what is then not checked. If nobody reviews it, post no status and merge without a script, as [merge](merge.md) step 4 says. A merge script or a GitHub rule can ask for one.
