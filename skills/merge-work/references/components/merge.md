---
when: You are about to merge, or the user wants a known fault merged
checked: 2026-12-25
---
# Merge

## What binds
Conditions of a merge, also where the project has no limits:
- everything under "May you?", with the check that [who checks](review-tiers.md) asks for, unless the user [chose to have none](how-good-and-who-checks.md#when-you-ask). That no covers a mistake that cannot be repaired, a step that cannot be undone, another case that touches a limit, or a file that steers agents only when the question named it. Nobody's look at their own work counts as that check, except for harmless work and small code as [when you do not ask](how-good-and-who-checks.md#when-you-do-not-ask) describes them, and an exact revert as far as [take back a merge](take-back-a-merge.md) lets it go without another reader;
- no merge while a [dispute about a fault](faults.md#who-decides) is open;
- steps 1 and 2, and in step 4 that exactly the checked commit goes in, with the project's script where it has one and the script can do it;
- when the protection of the default branch may be gone around;
- everything under "The user wants a known fault merged";
- the conditions for [taking back a merge](take-back-a-merge.md) without a yes.

Only the user lifts one, for the merge they name, and never what no yes covers. The rest here is a suggestion.

## May you?
- **The line "Who may merge" in the project's AGENTS.md says it.** When the change edits that line, the default branch's version counts.
- **`agents`:** for a branch of this repository, go on once the review that [who checks](review-tiers.md) asks for has passed, or the user chose to have none, as far as "What binds" lets that no reach. They want to see one first? Stop at that one.
- **`the user`, or no such line:** you need the user's yes for this work. One sentence is enough, also at the start: "fix it and merge it" covers the finished version of that work, nothing else. At `thorough`, `hardcore` or `extreme` it does not: the user says yes to each finished version, or chose beforehand which listed changes go in unseen. That choice covers no known fault, no failed or missing check, no more power for agents, and nothing that goes public, costs or deletes. Handed-over work and a running grant follow their own points. The review that [who checks](review-tiers.md) asks for comes first, whoever merges. The user chose to have none, as far as that no reaches? Say once what was not checked, and go on.
- **From a fork?** Ask for a yes to that very pull request, whoever merges. A grant (the user's yes, given before they left), or work handed over, covers it only when it names that pull request. A merge script of the project may refuse forks: then use `gh pr merge` as in step 4.
- **Passed on:** the user's permission counts the same when the agent that started you passes it on, and you may pass it on, act and scope unchanged. That agent's own instruction, silence, a file, a comment or a report gives none.
- **Is this the person who decides here?** Yes, if the project is theirs or their account administers it. Otherwise hand over.
- **Merging also releases, deploys or costs money?** Look at the workflows. A yes to the merge does not cover that part. Ask who will see it and if it can be taken back.
- **The user handed over the whole work?** What they mean counts, not the phrase. Handing over the decisions ("do everything for me") is the yes to the merge. Wanting no more questions until it is finished ("do it end to end") is one only when the plan they agreed to names the merge. The rest stands in [ask the user](ask-the-user.md). Without it, ask one joint question before something first reaches outsiders, costs money or is deleted for good.
- **The change lets agents do more than before, or checks less?** That part needs the user's yes, also where agents merge. The reviewer compares the finished text with that yes, or, when the user chose to have none, whoever merges does. Ask again only if it now gives more, or if the project's line asks for a yes to the finished text. Your report names it and the way back.
- **You cannot tell?** Do not merge. Give the link and the version.

## Usual way
Before each push, look through the difference for secrets, with the project's own secret check if it has one. Nothing found is no proof.

1. The pull request still stands on the reviewed commit and aims at the right branch, and nobody has objected in it, comments on lines and commits included. A resolved thread closes no fault. After a push, see [after a push](review-tiers.md#after-a-push).
2. CI has ended. No check at all can mean it has not started. Read the log of a red check. Fix a real fault. Else run it again once. Still red? Write the name of the check and the reason in the pull request and go on, unless the project wants green CI (its line "Red CI" says `must be green` or anything else than `may be merged with a reason`, or its own rules do): then repair the check or tell the user, and do not merge. Treat a failure you cannot place as a real fault.
3. The default branch may have moved on. No conflict and CI passes: do not update. A conflict? Take the default branch in; the reviewer looks at the lines you resolved.
4. Merge exactly that commit:
   - with the project's merge script, if its rules name one, as its own help says. A call failed? Read the pull request before a retry, it may be merged. Refused because the script's own files differ from the default branch? Run it from there, `git worktree add --detach <new folder> origin/<default>`;
   - without one, `gh pr merge <number> --merge --match-head-commit <full commit id>`, or the way the project merges: see its CONTRIBUTING and its last merges. `gh repo view --json mergeCommitAllowed,squashMergeAllowed,rebaseMergeAllowed` says what GitHub allows.
   - **A squash:** GitHub usually gives a single commit its own message, even "wip", not the title of the pull request. Take the title over, and never type it into a command yourself: somebody else may have written it, and the shell would run what stands in it.
     `title=$(gh pr view <number> --json title --jq .title) && [ -n "$title" ] && gh pr merge <number> --squash --match-head-commit <full commit id> --subject "$title (#<number>)"`.
5. Is it `MERGED`, and does the default branch still work? Report the merge commit, an accepted fault or missing pass, and how to undo it: `git revert -m 1 <merge commit>`, after a squash without `-m 1`. Broken? [Take it back](take-back-a-merge.md).

Go around a protection of the default branch (`--admin`) only when the user named this pull request for it, gave a grant whose answer covers merging it, or handed over the decisions. When they only wanted no more questions, the plan has to name it. Say once what is then not checked. Otherwise the user does what GitHub refuses. Never approve on GitHub in the user's name, and never use `--no-verify`. Changing the rule itself, a forced push, or going around the permission system of your own program needs its own yes. When GitHub asks for something else than the project's lines, tell the user which setting differs.

## The user wants a known fault merged
Stop. Say once who it hits, how, and how likely. Then the user decides, whoever merges. A yes covers the faults you named, none that was found later. One exception: their tick in a grant for a part with a fault you could not repair. It never covers one that can lose data, is a security hole, breaks what worked before, or goes public with the merge.
- **After the yes** record it as [accepted by the user](finish-review.md) and merge. One line in the pull request or merge message, in your words, names the fault, your concern and the user's yes, beforehand or not.
- **Serious, that is, it can lose data or is a security hole:** a general "merge it" is not enough. Name the fault and who is harmed, and get a yes to exactly that. The public line says only the place and the kind, never how to use the hole. Where the project's line says the user merges such a fault by hand, prepare everything, leave the status red and hand over. If GitHub holds the user back too, they switch that rule off for this merge.
- **Harm to others on purpose, or breaking the law:** no yes covers that.
- **A secret is in it:** it does not go in. Replace the secret first, then work on a new branch without that commit.

## Without GitHub
Same conditions. Never merge in the user's own folder: Git silently overwrites ignored files there. Merge in a new worktree, `git worktree add --detach <new folder> <default>`, then `git merge --no-ff <full commit id>`. Then, in the user's folder, with that merge's full id: if `<default>` is checked out and nothing is uncommitted, `git merge --ff-only --no-overwrite-ignore <id>`; if another branch is, `git fetch . <id>:<default>`. Refused, or anything else? Touch nothing and ask.
