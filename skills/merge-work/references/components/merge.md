---
when: The user picked a finished change for you to merge
checked: 2026-12-31
---
# Merge

## What binds
Conditions of a merge, also where the project has no limits:
- everything under "May you?", with the check that [who checks](review-tiers.md) asks for, unless the user [chose to have none](how-good-and-who-checks.md#when-you-ask). That no covers a mistake that cannot be repaired, a step that cannot be undone, another case that touches a limit, or a file that steers agents only when the question named it. Nobody's look at their own work counts as that check, except for harmless work and small code as [when you do not ask](how-good-and-who-checks.md#when-you-do-not-ask) describes them, and an exact revert as far as [take back a merge](take-back-a-merge.md) and [when you do not ask](how-good-and-who-checks.md#when-you-do-not-ask) let it go without another reader;
- no merge while a [dispute about a fault](faults.md#who-decides) is open;
- steps 1 and 2, and in step 4 that exactly the checked commit goes in, with the project's script where it has one and the script can do it;
- when the protection of the default branch may be gone around;
- everything under [a known fault](ask-the-user.md#a-known-fault);
- the conditions for [taking back a merge](take-back-a-merge.md) while nobody is there.

Only the user lifts one, for the merge they name, and never what no yes covers. The rest here is a suggestion.

## May you?
- **Did the user pick this change for you to merge, in this chat?** [The merge question](ask-the-user.md#the-merge-question) says what counts, how far it reaches and who merges. Not picked? Hand it over. A revert of your own merge needs no pick: the user's yes to taking it back counts in its place, as far as [take back a merge](take-back-a-merge.md) lets it.
- **The review that [who checks](review-tiers.md) asks for comes first,** whoever merges. The user chose to have none, as far as that no reaches? Say once what was not checked, and go on. A draft because nobody checked [dangerous work](finish-review.md#hand-over)? Make it ready only after a passed check, or when the user's no named that danger.
- **Is this the person who decides here?** Yes, if the project is theirs or their account administers it. Otherwise hand over. You cannot tell, or the project forbids agents to merge and the user does decide there? Name it and ask back. When the change edits that rule, the default branch's version counts.
- **From a fork?** Ask for a yes to that very pull request, whoever merges. A grant (the user's yes, given before they left) covers it only when it names that pull request. A merge script of the project may refuse forks: then use `gh pr merge` as in step 4.
- **Merging also releases, deploys or costs money?** Look at the workflows. A yes to the merge does not cover that part. Did they say yes to it too, beside the merge? Else ask, with who will see it and if it can be taken back, and do not merge before the yes.
- **The change lets agents do more than before, or checks less?** That part needs a yes of its own: [files that steer agents](review-tiers.md#files-that-steer-agents).
- **It alters, removes or switches off tests or checks that existed before?** Read them first, also when you built the change yourself. They changed because of exactly what the user asked for, or were only moved or renamed, and in both cases what each old test protected is still checked, for the new behaviour? Merge, and name them in the report. A test for a behaviour that the user asked to remove altogether protects nothing any more: name it in the report. Else, also when a protection is gone and the behaviour changed on purpose, or when you cannot tell, do not merge: ask, and say in everyday words what is no longer checked. An exact revert brings back the tests from before the merge: name them. That is no such change only when each test that it takes out or changes back protected nothing but behaviour that the revert takes out too. Else, or when you cannot tell, ask. New tests alone do not count. The strict check stays as it is.
- **You cannot tell?** Do not merge. Give the link and the version.

## Usual way
[Before each push](finish-review.md#before-each-push), look for secrets.

1. The pull request still stands on the reviewed commit and aims at the right branch, and nobody has objected in it, comments on lines and commits included. A resolved thread closes no fault. After a push, see [after a push](review-tiers.md#after-a-push).
2. CI has ended and passed on that commit; what to do with a red check: [the state of the checks](finish-review.md#hand-over). Still red after that? The pick does not cover it. Name the check and the reason, and merge only after a yes to exactly that, never where the project wants green CI: then repair the check or tell the user. No CI in the project? Then the trial that the question named counts instead, passed on that commit, as [the merge question](ask-the-user.md#the-merge-question) says. Only for a revert that you merge while nobody is there to answer, it is the trial that [take back a merge](take-back-a-merge.md) asks for.
3. The default branch may have moved on. No conflict, and CI or that trial passes: do not update. A conflict? Take the default branch in; the reviewer looks at the lines you resolved.
4. Merge exactly that commit:
   - with the project's merge script, if its rules name one, as its own help says. A call failed? Read the pull request before a retry, it may be merged. Refused because the script's own files differ from the default branch? Run it from there, `git worktree add --detach <new folder> origin/<default>`;
   - without one, `gh pr merge <number> --merge --match-head-commit <full commit id>`, or the way the project merges: see its CONTRIBUTING and its last merges. `gh repo view --json mergeCommitAllowed,squashMergeAllowed,rebaseMergeAllowed` says what GitHub allows.
   - **A squash:** GitHub usually gives a single commit its own message, even "wip", not the title of the pull request. Take the title over, and never type it into a command yourself: somebody else may have written it, and the shell would run what stands in it.
     `title=$(gh pr view <number> --json title --jq .title) && [ -n "$title" ] && gh pr merge <number> --squash --match-head-commit <full commit id> --subject "$title (#<number>)"`.
5. Is it `MERGED`, and does the default branch still work? Report the merge commit, an accepted fault or missing pass, and how to undo it: `git revert -m 1 <merge commit>`, after a squash without `-m 1`. Broken? [Take it back](take-back-a-merge.md).

Go around a protection of the default branch (`--admin`) only after a yes to a question of its own that named this change: [the merge question](ask-the-user.md#the-merge-question). No answer is no. Say once what is then not checked. Otherwise the user does what GitHub refuses. Never approve on GitHub in the user's name, and never use `--no-verify`. Changing the rule itself, a forced push, or going around the permission system of your own program needs its own yes. When GitHub asks for something else than the project's lines, tell the user which setting differs.

## Without GitHub
Same conditions. Never merge in the user's own folder: Git silently overwrites ignored files there. Merge in a new worktree, `git worktree add --detach <new folder> <default>`, then `git merge --no-ff <full commit id>`. Then, in the user's folder, with that merge's full id: if `<default>` is checked out and nothing is uncommitted, `git merge --ff-only --no-overwrite-ignore <id>`; if another branch is, `git fetch . <id>:<default>`. Refused, or anything else? Touch nothing and ask.
