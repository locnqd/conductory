---
when: You reviewed something and have to record or post the verdict, you push, or you hand work over
checked: 2026-12-31
---
# Record the verdict, and hand over

## Usual way
1. **Same version?** The branch must still stand on the commit you reviewed: `gh pr view <n> --json headRefOid`. If not, look at the difference first.
2. **Write the report** where the next reader finds it, unchanged: a comment on the pull request, or for a tracked item its review section. Without GitHub, or in a project that is not your user's, it goes into your report. A security or data-loss fault gets only its place and kind there, the details go to whoever started you.
3. **Say only what is true.** The record names the full commit id, the row of the table in [who checks](review-tiers.md#can-a-mistake-here-be-repaired), the maker and model of the reviewer, and the result:

| Result | The record says |
|---|---|
| Passed | "passed". Never for code that only its builder checked, except harmless work, small code and the exact revert as [when you do not ask](how-good-and-who-checks.md#when-you-do-not-ask) describes them |
| A real fault is open | "not passed" |
| The user accepted a known fault | "accepted by the user", with the reviewer's own verdict and the fault in a few words. Only after the user's yes to that fault, or their tick for it in a grant: then say that it was given beforehand. Never where the user merges it by hand: it stays "not passed" |
| Same change on a new commit | as before, with the id of the old commit |

Whoever posts and is not the reviewer says for whom: for the reviewer, or for the user when they accepted a fault. Never approve on GitHub in the user's name.

## Other cases
- **A [doubt](faults.md#who-decides) about data or security is open:** that is no pass. A failed verdict also holds for new commits, another pull request or another reviewer, until the fault is fixed, shown to be wrong, or accepted by the user.
- **A trifle** (a typo, a dead link): if you may push, repair it in a commit of its own; the builder, or whoever leads, looks at that difference. If not, hand back the exact words. The lead puts them in word for word, with nothing else in that commit, and posts for you; otherwise you look again. The verdict then names the new commit, never the one before. Anything that changes what the result does goes back to the builder.
- **You are the builder, and it is harmless work, small code or an exact revert** that needs [no other reader](how-good-and-who-checks.md#when-you-do-not-ask): name yourself, and say that nobody else read it. For anything else a builder's own pass is no review. Did only the user's no spare you a reader? Then say so, and call it no pass.
- **An earlier pass stands there and you now find a real fault:** post "not passed" below it, and name the pass that it replaces.
- **You cannot post:** give the verdict and the full commit id to whoever started you. That agent may post it for you, word for word. It changes nothing in it, not even a fault it thinks is wrong.
- **The user accepts a fault after the reviewer has gone:** whoever got that yes records "accepted by the user", with the reviewer's row, name and own verdict unchanged. The reviewer's report stays as it is.
- **CI is still running:** finish the review. Whoever hands the work over waits for CI, or says that it still runs.
- **Do not commit the report to the branch** after the review. That makes a new version nobody has seen.

## Before each push
Look through the difference for secrets, with the project's own secret check if it has one. Nothing found is no proof. Never use `--no-verify`. **A secret is in it:** it does not go in. Replace the secret first, then work on a new branch without that commit.

## Hand over
Every work ends here: a pull request, or without GitHub a branch or a file. Say in it what follows, and then stop, unless the user [picked it for you to merge](ask-the-user.md#the-merge-question):
- **what it is,** with the link or path and the exact version;
- **who checked it,** or that nobody else did, and what became of each fault;
- **what is uncertain,** known faults and what nobody tried included. Of a security hole or lost data only the place and the kind where others can read it;
- **the state of the checks for that exact commit.** Wait until CI has ended, or say that it still runs. No check at all can mean it has not started. Read the log of a red check. Fix a real fault. Else run it again once. Still red? Write the name of the check and the reason in the pull request, unless the project wants green CI (its line "Red CI" says `must be green` or anything else than `may be merged with a reason`, or its own rules do): then repair the check or tell the user. Treat a failure you cannot place as a real fault. When GitHub asks for something else than the project's lines, tell the user which setting differs;
- **whether agents may now do more, or less is checked,** when it touches [files that steer agents](review-tiers.md#files-that-steer-agents).

Never hand it over as finished while a [dispute about a fault](faults.md#who-decides) is open.

**Dangerous work that nobody checked** (a mistake [cannot be repaired](review-tiers.md#can-a-mistake-here-be-repaired), or the project's list demands the strict check) is handed over as a draft pull request, unless the user's no to another reader named that danger. Its first line says that nobody checked it and what could be lost. [The text for another chat](how-good-and-who-checks.md#when-no-second-agent-can-be-started) lies beside it. Without GitHub the first line of the hand-over does it.
