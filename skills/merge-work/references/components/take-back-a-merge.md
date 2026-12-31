---
when: A merge broke something, or the user wants one undone
checked: 2026-12-31
---
# Take back a merge

1. Tell the user at once, with the reason. The user is there: they say whether to repair or to take it back.
2. Undo it on a new branch: `git revert -m 1 <merge commit>`, after a squash without `-m 1`. [An exact revert](how-good-and-who-checks.md#when-you-do-not-ask) says how to see that it brings back exactly the old state, and when it needs no other reader.
3. **Nobody is there?** Without the user's yes to [taking back your own merge](ask-the-user.md#the-merge-question), given beforehand, prepare the revert, tell the user, and wait. With it, merge the revert yourself, but only if all of this holds:
   - the fault is shown to come from that merge;
   - nobody merged anything since;
   - the files come out exactly as before, as step 2 shows, and none of the exceptions there applies. One may: a revert that touches files that steer agents goes in once another reader has passed it, never without;
   - it touches no stored data, no money and no security repair;
   - CI has ended and passed on the revert's commit, whatever the project's line on red checks says. No CI in the project? Then you tried it on that commit, and what the merge broke works again;
   - you told the user first;
   - it is the only time: never take back a second one, nor the same one twice.

   Then go through [merge](merge.md): "May you?", steps 1 and 2, then step 4. Where that page and this list differ, the stricter counts. A merge script of the project may have a way of its own for a revert. In every other case, or when the project says to wait, prepare the revert and leave it with one question.

A yes to a merge covers no revert of it, nor of somebody else's work. The conditions in step 3 are binding, also in a project without limits of its own.
