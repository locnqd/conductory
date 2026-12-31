---
when: A merge broke something, or the user wants one undone
checked: 2026-12-25
---
# Take back a merge

1. Tell the user at once, with the reason. The user is there: they say whether to repair or to take it back.
2. Undo it on a new branch: `git revert -m 1 <merge commit>`. It brings back exactly the old state when these two print the same lines, and not nothing: `git diff --raw --no-renames --no-abbrev <merge commit> <merge commit>^1` and `git diff --raw --no-renames --no-abbrev origin/<default> <revert>`. Then it needs no other reader, whatever files it touches, except the [files that steer agents](review-tiers.md#files-that-steer-agents) where agents merge. It does need one when the merge had closed a security hole, stopped data loss, changed stored data or a rule on who may do what, or when the revert itself publishes or deploys something.
3. **Nobody is there?** Take back your own merge yourself, also where the user merges, but only when step 2 shows the exact old state, none of its exceptions applies, and CI is as the project's line asks. Where the user merges, this is the only merge allowed without a yes. Where agents merge, first post `agent-review` with `tier=0` and yourself as the reviewer. Then merge it as [merge](merge.md) step 4 says; a merge script of the project may have a way of its own for a revert. In every other case, or when the project says to wait, prepare the revert and leave it with one question.

A yes to a merge covers no revert of somebody else's work. The conditions in step 3 are binding, also in a project without limits of its own.
