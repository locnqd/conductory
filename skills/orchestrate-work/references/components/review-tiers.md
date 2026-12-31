---
when: You plan or confirm work that can go wrong, a change is finished, or you are unsure who checks it
checked: 2026-12-31
---
# Who checks a change

Whether another reader checks it, when you ask the user, and what their no covers: [how good, and whether another reader checks it](how-good-and-who-checks.md). This page says who checks, and how closely.

## Can a mistake here be repaired?

What a mistake could cost decides who checks and how closely, not the size and not the kind of file.

| Check | A mistake would | Who checks |
|---|---|---|
| **No other reader:** harmless work, small code or a `prototype` | cost nothing worth a second reader: text for people, notes, records, comments, pictures, formatting. No code, except an exact [revert](how-good-and-who-checks.md#when-you-do-not-ask). Or it is a `prototype`, a draft with invented data that is thrown away. Or it is small code, but only when it meets all four conditions of [when you do not ask](how-good-and-who-checks.md#when-you-do-not-ask) and is nothing that page calls never small, such as a new outside package or a file that steers agents | the builder reads the result once more, and the report says that nobody else read it |
| **Ordinary check:** yes, it can be repaired | break something that can be repaired | one fresh session that built none of it, [chosen as below](#which-model-reviews) |
| **Strict check:** no, it cannot | lose data or do something that cannot be undone, leak a secret or private data, spend money, open access, or let an agent go beyond what its user allowed | one fresh session that built none of it, [the strongest or of the advisor's class](#which-model-reviews). It names the harm first, then tries to cause it in a scratch place |

**The strict check is a must** before the work is handed over as finished; until then it is a [draft](finish-review.md#hand-over). Only the user can do without it, with a no to a [question that named this danger](how-good-and-who-checks.md#when-you-ask); any other no leaves it standing. What becomes of a fault that it finds: [faults](faults.md).

## Usual way
1. **The builder writes one line:** the row of the table and the worst case. Code that no other reader checks, after the user's no, needs [two proofs](how-good-and-who-checks.md#when-you-ask).
2. **Text that tells an agent what to do** counts by what following it leads to. A page on who may spend money gets the strict check, a hint about style is harmless. For the files that steer agents see below.
3. **The reviewer corrects the row** when it is wrong, up or down, and says why.
4. **The project's list,** where there is one, can demand the strict check for certain files, also under its old name, Tier 2. Its rules say where the list is. No agent goes below that, except for an exact [revert](how-good-and-who-checks.md#when-you-do-not-ask) that needs no other reader.
5. **A step that cannot be undone,** such as deleting the only copy of something, gets the strict check by itself, however small the code is. It always needs the user's yes to that step. It also needs a second reader who looks before it happens; only that reader falls away when the user said no to a [question that named this step](how-good-and-who-checks.md#when-you-ask). A copy stays until the result has been compared.
6. Too large to keep in view? Split it. Size alone does not make the check stricter.

## Which model reviews
- The strongest model that you can start, or one of the advisor's class, of a company that may already read the project.
- The review row of the project's model table, or else of the user's, if there is one: read only that row. When that model is not available, take the next strongest of a company that may already read the project, without asking, with the effort in the table, but never higher than the advisor's. The row names a weaker model than the first line here allows? Take one that it allows.
- Never more effort than the user gave the advisor, also when a table names more.
- One model for everything is enough, in a fresh session. Tell the user once that it finds less.

## After a push
- **The change is the same, line for line** (for example only the default branch was taken in): the verdict holds. Run this for the old and the new commit. The same number means the same lines in the same files, and the reviewer, or somebody for the reviewer, says so where the verdict stands, with both commit ids. It does not show the place: where a file repeats itself, look that the lines still stand in the same part. No number at all means that nothing was compared:
  `git diff $(git merge-base origin/<default> <commit>) <commit> | git patch-id --verbatim`. Without `--verbatim`, Git ignores a changed indentation. If `git merge-base --all` names more than one commit, look at the difference instead. A different number can also mean that only the lines around it moved: then a short look is enough.
- **Something differs:** the same reviewer looks at the difference and what it touches, not at everything again. Was its own repair adopted, beyond a trifle? Somebody else checks that part.

## Files that steer agents
The limits part of AGENTS.md, the settings of the agent programs, the CI configuration, the check tools and hooks, the merge script and what it reads, and the pages that say what is allowed: `merge.md`, `take-back-a-merge.md`, `finish-review.md` and `ask-the-user.md`. In AGENTS.md only the text under `## Limits` counts. Without that heading the whole file counts as limits.
- **Never small:** [the question about a second agent](how-good-and-who-checks.md#when-you-ask) comes as for other work, also at a revert. The ordinary check is the least, and that agent goes deeper when it finds a reason. Where a mistake cannot be repaired, or the project's list demands it, the strict check applies. The question for either: may agents now do more, or is less checked? Nobody else looks, after the user's no? Then whoever hands the work over answers this question about the finished text and writes the answer into the hand-over.
- **Agents may do more than before, or less is checked?** That part needs the user's yes. The reviewer, or whoever hands it over when the user chose to have none, compares the finished text with that yes. Ask again only if it now gives more, or if the project's line asks for a yes to the finished text. Your report names it and the way back.
- **No look is needed** when the user made the edit with their own hands.
- This stops mistakes. It does not stop an agent that holds the user's credentials and means harm.

## Other cases
- **The project's line "Second reader" says `every code change`, or names more:** then somebody checks all that it names, also what is harmless or small, except an exact revert that needs no other reader.
- **In doubt between two rows,** take the stricter and go on.
- **No second agent can be started,** such as in a chat app? Never call the work checked. [What to say, what to give the user, and what waits](how-good-and-who-checks.md#when-no-second-agent-can-be-started).
- **The change edits the list or the tool itself:** use the copy on the default branch, `git show origin/<default>:<path>`.
- **The user wants more or less checking:** do that. A no covers the strict check, a step that cannot be undone, another case that touches a limit, or a file that steers agents only when the [question named it](how-good-and-who-checks.md#when-you-ask). Say once what is then not checked.
