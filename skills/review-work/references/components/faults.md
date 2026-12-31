---
when: Somebody reports a fault, a check or a review found something, a fix did not hold, or a second review still finds a real fault
checked: 2026-12-31
---
# Faults

## Does it have to be fixed?

First ask [who meets it](#who-meets-it).

| What was found | Then |
|---|---|
| It breaks one of the project's limits: data lost, a secret or a security hole, more than the user allowed, a check that never ran reported as done | Do not hand it over as finished. [A known fault](ask-the-user.md#a-known-fault) says what the user can decide |
| What was asked for is missing or wrong, or something that worked is broken | Fix it before the hand-over, unless the user [wants it as it is](ask-the-user.md#a-known-fault) |
| It works but is fragile, unclear, seems superfluous or could be nicer | One line in the report, no fix needed |
| Paperwork or old evidence is missing | The reviewer fills it in. No fault |
| It was there before the change | Tell the user, of a secret or a serious hole at once. Fix it only when the change makes it worse or easier to reach. A secret has to be replaced; do not rewrite history unasked |
| The wording can be misread | A fault only when an ordinary reading leads somebody to break a limit |

**The user chose a level?** It moves only the line between "fix" and "note": a `prototype` is a draft to throw away and gets only what the try needs, fragile things too at `solid`, remarks too at `polished`. [What each level asks for](how-good-and-who-checks.md#how-good-does-it-have-to-be). Nobody chose? The table above, and somebody tries it by hand only when no test can show it.

No level relaxes a limit.

## Who meets it?
"I made it happen" shows that it is possible, not that it matters. Name who gets there, and by which step. "Anybody with such a file" is nobody, if you made it by hand and cannot say how else it comes about.
- **In ordinary use:** a person, machine, language or agent that this is made for. What is certain for one of these is not rare. A crash or a full disk can happen to anybody, two runs at the same moment only where several people, agents or jobs share the place.
- **On purpose:** somebody who can reach it and use it to harm others or to get at what is not theirs, with or without a gain. Not sure whether they can? Then they can.

| You can name | Then |
|---|---|
| Somebody | The table above holds |
| Nobody, after you looked for both | A remark that names the odd state it needs. Lost data or a leaked secret always gets a line in the user's report |
| You cannot tell, for example without seeing the data | An [open doubt](#who-decides) if the harm cannot be undone. A cheap guard is enough, such as a copy before. Else a remark. Say where you looked |

**Name the kind, not the example.** Cases with one cause are one fault, closed by one guard against them all, such as "stops when the target exists". Once it holds, another example is a remark, unless you can name who meets it.

## Who decides
- The reviewer says how serious a fault is, for whom, and how to see it happen. If it is a real fault, also:
  - **Closed when:** what must then work, in which similar places too, and what must keep working.
  - **Is the part needed?** The smallest part it sits in that could be left out, held against the words of the request. Yes, no or cannot tell, and why.
  - **Can it be solved** while that part stays? Same answers. No means by nobody, or only at a cost out of proportion, whatever the approach.
  - Optional: a direction for the repair, marked tried or not tried. Only a small fault may carry a tried repair itself. A security review owes a direction, or "I see none, I looked at ..."; it reports the hole at once either way.
- Neither a no nor the cost of a repair lowers a fault or removes anything. Only the no of a reviewer who made the ordinary check, not the [strict one](review-tiers.md#can-a-mistake-here-be-repaired), has to be confirmed first, by the user or, without asking, by a fresh session of the strongest model you may use.
- The builder may answer with evidence. Whoever leads passes both on word for word, lowers and leaves out nothing, and marks its own idea as a suggestion. Nothing is handed over as finished while they disagree: a fresh session looks at that one question, or the user decides. Only the reviewer changes its verdict.
- A finding that reads a sentence against its plain sense does not count once its reviewer withdraws it or a second reader agrees, with one line why; never on the builder's word alone, and never when it is about a limit or was shown by running it.
- **An open doubt** counts like a fault: you cannot tell whether something happens or who meets it, and it would be a security hole or harm that cannot be undone. It ends when shown to be unfounded, or closed by a guard. Rare is not unknown: what nobody meets is a remark, however bad.

## Fixing
1. **Cause unknown?** First make one command fail on this very fault, in a scratch copy if that could change or lose data. If it comes and goes, vary timing or load in a scratch copy until it fails often, and count. Then write down two or three possible causes, each with what you would see if it were true, and test one at a time.
   - **A try did not end the fault?** Take it out before the next one: only your own try, nothing of anybody else, and never by throwing away uncommitted work that is not yours.
   - **You cannot make it fail?** Repair nothing on a guess: report what you tried. A guard against an open doubt, as above, is no such guess.
2. Find the cause and all it breaks. If one fix did not hold, take it out as step 1 says, and look the cause up first.
3. For code, first write a test that shows the fault.
4. Fix the cause and all it breaks at once. A suggested repair is one candidate: pick the best, with one line why. Take away before you add, but nothing the user asked for.
5. After the repair, look for damage that the fault already did, such as wrong stored data, and report it. Do not repair stored data without the user's yes.

## Does the repair cost more than the part is worth?
Whoever repairs says what it costs, and the cheapest way that still stops the harm: refuse with a clear message, leave the part out, or promise less. For lost data, a leaked secret or a hole, a note about the limit is not enough.

`normal` or no level: the lead takes that way and reports it, but asks before the user gets less than they asked for. From `thorough` on: ask the user which, also after a no because of the cost.

## When it does not get done
Count the reviews of one goal that found a real fault, over all pull requests and reviewers. Does no other reader check it? Then count the repairs that did not hold.

- **After the second:** one more small fix is fine if every repair held, all old faults are closed and only that is left.
- **Otherwise, and always after two repairs that did not hold, stop patching.** Ask a fresh session whether the approach is right: give it the goal, the change and the faults, not your own idea. Did the user want no other reader? Then start no extra one: the fresh session that builds the part, as below, judges the approach before it begins. Whether the idea is worth it, the user decides. If the user chose `hardcore` or `extreme`, ask them first; a tick in their grant, the yes they gave before they left, counts. Then change the approach, or split off the part that fails when the rest can stand alone. A fresh session builds it then. It gets the whole part with its goal, not only the list of faults: a list gets each place patched and leaves the cause. One more review follows, unless the user chose to have no other reader: then its builder proves it, as [the user's no](how-good-and-who-checks.md#when-you-ask) asks.
- **Still a real fault after that, or a confirmed no, this one even at the first review?** Stop repairing that part at once. Ways on: another approach, split the part off, promise less and note the limit. Going on with it takes [the user's yes](ask-the-user.md#a-known-fault). Who picks:
  - `normal` or no level: whoever leads. Nothing is deleted, and the report names it. Giving the user less than they asked for, or dropping a part, they ask. Under a grant the agreed plan or the user's own words may settle that; else it waits as below.
  - `thorough`: the lead picks the technical way, the user decides on "not needed", on a repair that costs too much, and on less than promised.
  - `hardcore`: the user decides each such fault, all of one review together. Other repairs go on without a question.
  - `extreme`: as `hardcore`, but first a fresh session tries to refute each no. Hold all faults against the plan, and ask whether to plan a part again that one disproves.
- **Ordinary faults left over** go into the report, and where the project's line "Issues for leftover faults" or the user allows it, into issues, at most three at a time, after a search for the same one. How to write it: the skill `describe-change` (optional integration: describe-change), else what was done, expected and seen, with invented data. Security and lost data only in private.
  - No answer there yet? From `thorough` on, ask at the first one, with the exact words, and store the answer in that line. At `normal`, end the report with one line that offers it.
  - Somebody else's repository: ask for each issue, with its text.
- **The user decides, but is away or wants no questions?** Unless their grant covers it, that part waits as a draft with its question, nothing is handed over in its place as if it were whole, and the rest goes on.
