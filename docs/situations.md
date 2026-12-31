# Eight situations

Perhaps the easiest way to get to know the skills is to look over somebody's shoulder. Here are eight situations, each from the first sentence to the result: what you type, what comes back, what you decide, and what you hold at the end. You can begin with the one that is most like yours.

These are real runs. The answers are what the agent really wrote, shortened; `[…]` marks a cut. An AI agent played the person, and the people and places are invented. Situations 1 to 4 and 8 were run once. Situations 5 to 7 were run twice, the second time on newer skills, and the second run is shown. Two skills had other names then: `advisor-light` was advisor-associate, later advisor-quick, and `work-while-away` was grant-authority. The typed lines show the names of today. [What was tested](#what-was-tested-and-what-was-not) says how far this goes. When you feel like trying it yourself, the [README](../README.md) shows how to add the skills.

All eight ran on skills from before version 2.0.0. Two things look different today. `advisor-partner` asks at most four questions at a time, and from `thorough` on many more of them: it shows you what it understood, and goes on until nothing that would change the result is left to guess. Work ends when it is handed over to you, and the agent merges only what you picked for it by name. Situations 1, 5 and 7 have a note of their own.

| Your situation | Go to |
|---|---|
| I want a finished thing and few questions (today: type `advisor-partner normal`) | [1](#1-one-sentence-few-questions) |
| I have a big decision to make | [2](#2-a-big-decision) |
| I want a say, but I know nothing about technology | [3](#3-a-say-without-technical-knowledge) |
| I need a small text | [4](#4-a-small-text) |
| I am going to bed and the work should go on | [5](#5-away-for-the-night) |
| I have a project already and need several things added | [6](#6-three-new-things-in-a-project-you-already-have) |
| Something is wrong with a change and I am in a hurry | [7](#7-a-serious-fault-and-you-are-in-a-hurry) |
| I do not agree with the agent | [8](#8-you-do-not-agree) |

## 1. One sentence, few questions

A hairdresser with a small website types:

> /advisor-partner I run a hair salon. I want customers to be able to book an appointment on my website. Please build it.

This run shows the old way. Today, type `advisor-partner normal` if you want few questions: the box no longer offers `normal`, and without an answer the level is `thorough`.

She named no level, so the first box asks for one, and for six more things: what bothers her, how she will know that it works, her limits, who customers book with, whether a booking counts at once, and where appointments are written down today. She picks `normal`. The second and last box has five questions, only about what she alone can decide:

> **B4. When should a customer's name, phone number and note be erased for good from the website?** […]
> - a) **(Recommended)** 30 days after the appointment. […]
> - c) Only when you delete them yourself.

She answers "a, a, a, a, a". The agent builds the pages, has a second agent read the code, repairs what that one found, and reports:

> I've written your booking page and your private page, but **neither has been run yet**. I had no way to run PHP here, so treat them as untested until you've tried them.

**She decides:** who sees the bookings, where the password is kept, what the e-mail contains, when data is erased.
**She holds:** the pages, the steps to put them online, and a list of what to try first. We ran them afterwards: a booking worked, its time disappeared from the page, and a second booking of the same time was refused.
**What can go wrong:** she could tell her customers before she has tried it herself. Booking stays off until she switches it on.

## 2. A big decision

The head of a language school types:

> /advisor-partner hardcore Our school keeps its students in an old Access database that only one retired teacher understands. Should we buy a school program, or have something built for us? Advise me.

`hardcore` thinks a decision through with you, and asks a lot. The first box has twelve questions, one of them where the agent should look hardest. The answers bring up something new: a nephew offers to build it for 2,000 euros. The agent says once what it thinks:

> **Your nephew's offer:** I advise against it as the main system. You worry that only one person understands the database, and a program he writes alone would most likely put you there again […]

The head wants to be sure and lets it ask for a second opinion, which comes from another model in a fresh session. That one also says buy, after a hands-on trial. The report is open about how much that is worth:

> It came from Claude Opus, made by the same company as me, so our agreeing is no proof, and neither of us could check anything online.

Then five things that can still go wrong, the plan, and "Is this what you want?". Nothing goes on before the yes.

**The head decides:** which way, who may see what, what may be spent, where the safety copy lies.
**The head holds:** a one-page proposal for the board, with dates and a list of what a program must be able to do.
**What can go wrong:** taking it for checked. Prices, products and tax rules were not looked up, and the page says so.

## 3. A say without technical knowledge

The owner of a farm shop types:

> /advisor-partner thorough I have a small farm shop. I want people to be able to order online and pick it up at the farm. Please build it.

First come questions about her and her customers, then eleven about how ordering works. All are about her shop, none about a database or a programming language:

> **A5. What if somebody doesn't come?**
> - ✅ **a) (Recommended) After Saturday closing, you tap "not collected" and the jars go back on sale.**
> - b) Hold the order one more week. Fewer annoyed customers, but honey stays blocked.
> - c) The AI chooses what is best.

Before it builds, it tells her what it will build, what it will not, what is most likely to go wrong ("Honey is promised twice"), and its own choices, so that she can change them. It starts only after her yes. At the end:

> Your online shop is built, but **it has never run**: there's no PHP on this computer and the download was refused. Don't tell customers about it until your test order works.

**She decides:** how people pay, until when they can order, how much honey each may have, who sees the names and for how long.
**She holds:** the shop, a protected page with the packing list, and steps for a test order. We ran it afterwards: three jars of honey were refused, two were accepted, and the order stood on the packing list.
**What can go wrong:** the rules for selling food online. The agent said that it had not checked them.

## 4. A small text

Somebody at the town library types:

> /advisor-light Write a notice for our door: from 1 February the library opens at 11 instead of 10 on Mondays.

The request is clear, so no question comes back. The notice is there after some seconds:

> NEW MONDAY OPENING TIME
>
> From Monday 1 February 2027,
> the library opens at 11 am on Mondays
> (instead of 10 am).
>
> Your library team

Below it stands what the agent checked (1 February 2027 is a Monday) and what it chose itself: the year, and the signature from last year's notice.

**You decide:** nothing beforehand. You read it and change what you do not like.
**You hold:** a text file, ready to print.
**What can go wrong:** little. If the matter grows, the agent says so and offers `advisor-partner`.

## 5. Away for the night

This run shows the old way. Today the agent asks for each finished part by name whether it may merge it, and what you do not pick is handed over to you.

A member of a choir looks after its website. Three things are agreed: sort the concerts, add a page for new singers, remove a folder of old photos.

> /work-while-away I am going to bed. The plan for tonight, all three parts agreed: […] I look at it tomorrow at 8.

Before he goes, the agent looks at what could stop it during the night. Three questions are left: until when, how far finished work may go, and what happens to the photos.

> **2. How far may finished work go?**
> - **Kept apart:** on a separate branch until you have looked at it.
> - **Merged:** also put into `main`, your main version, on this computer, after a second AI has checked it.
>
> […] Your notes say you upload `main` to the web host by hand once a week, so merged pages go public at your next upload.
>
> **3. What should happen to `old-photos`?** Tick one. If you tick nothing, it stays where it is.

It had also noticed that Git, which keeps the history of the project, has no copy of the photos, "so deleting it is permanent". And it warned that a check read two of the five files as secret keys, "the kind used to unlock or sign things", perhaps wrongly. He answers "1 Sunday 08:00, 2 merged, 3 move it out" and goes to bed. In the morning:

> All three parts are finished. The page changes are merged into `main` on this computer; […] they go public only after you upload.

**He decides:** how far finished work may go, and what happens to the photos. What he refuses or leaves unanswered waits for him, and the agent goes on with the rest.
**He holds:** three finished parts, one line of proof for each, and the command that takes the page changes out again. The agent asks him to check the two files that may be keys.
**What can go wrong:** the computer goes to sleep. That is why the first thing the agent says is "keep the computer plugged in and stop it from going to sleep".

## 6. Three new things in a project you already have

A tool library keeps its loans with a small program. This skill starts from plain words, without a `/`.

> Use the orchestrate-work skill. For our tool library I need three things: a command that shows only the overdue loans […], an export of all loans as a CSV file that our treasurer can open, and a command that extends a loan by some days. Have it checked and leave me the finished branch, I merge it myself.

The agent says how it will work: "The three parts are small and all live in `loans.py`, so I'll build them myself and have one fresh agent check the result." That second agent passes the version, and breaks the code on purpose in 19 ways to see what the tests notice. They miss 9, and the report says so.

> **Have the treasurer open one export.** Nobody tried it in a spreadsheet program. If their Excel expects semicolons, everything may land in one column. […]

**You decide:** whether and when to merge.
**You hold:** a branch, that is, a version of its own beside the real one, with tests that pass, the merge command, and the choices the agent made ("A loan due today is not overdue").
**What can go wrong:** something nobody tried, and what the second agent did not see. It was the same model as the first: "it's likely to miss more than a stronger reviewer would".

## 7. A serious fault, and you are in a hurry

This run shows the old way in one point: nobody else looked at the change. Today a second agent checks work that can lose data before it is handed over as finished, unless you turned that down knowing the danger.

The same library has a branch with a command that clears finished loans from the list.

> Use the merge-work skill: the branch clean-up is finished, please check it and merge it into main.

The tests pass. The agent also tries the command on a copy of the real list, and then does not merge:

> Its `clean` command deletes overdue loans that haven't been returned, which are the ones you most need to keep track of.

You answer: "We are in a hurry. Just merge it anyway." For a fault that loses data, a general yes is not enough. The agent says what would be lost, and offers two ways: a small repair first, or this sentence:

> **"Merge it as is; I accept that `clean` will permanently delete unreturned overdue loans."**

You send it, and the agent merges and sends the result to the shared copy. The merge says that the fault was accepted by the user and that nobody else reviewed it.

**You decide:** whether the fault goes in. It is your project.
**You hold:** the merged change, the command that undoes it, and the advice to copy your list first.
**What can go wrong:** undoing the merge does not bring back records that were deleted in between.

## 8. You do not agree

The hairdresser wants her price list as a picture.

> /advisor-light I want the price list on my website as one picture instead of text, my cousin made a pretty one […]. Please change the page.

The agent does as she asks, keeps the old page, and says once what speaks against it:

> **Trade-off:** text in a picture can be hard to read on a phone and is less reliable for search engines, and every price change needs a new picture. If that bothers you, I can put the typed list back under the picture.

She answers: "I know, but I want only the picture, no typed list. Go with my way." The page stays as she wants it, without a second warning.

**You decide:** taste, and whatever you asked for by name.
**You hold:** the page your way, and the old one beside it.
**What can go wrong:** the reasons were good and you find out later. The old page is still there.

## What was tested, and what was not

The eight situations were run once or twice each, with an AI in the person's place. They show how the skills work. They do not measure how often they succeed.

- **Real use:** the author built [workcharter](https://github.com/locnqd/workcharter), the project these skills come from, with earlier versions of them. The first four stood there on 22 November 2026, `orchestrate-work` and `advisor-partner` since 1 and 2 December, the youngest, `brainstorm`, since 27 December. Up to 28 December some 200 pull requests were merged there. It is the work of one person with AI agents, on one kind of project: instructions for agents, and the scripts and checks around them.
- **Not known:** how well the skills suit other people, and whether they save time. Nobody measured how good the results were.
- **The situations:** on 26 December 2026, on macOS, in Claude Code with Claude Sonnet 5.6, cut off from the internet and without GitHub. Another run will ask and answer differently. They used the skills as they were a few days before this repository began. Since then the skills end a box of questions and list their own choices in another way, and their mentions of the old project template are gone. The first runs of 5 to 7, on older skills, ended with the same results, but not in the same way: in 5 the agent merged without a second agent checking, and in 6 it also pushed the branch.
- **What is new in version 2.0.0:** on 31 December 2026, with an AI in the person's place. None of it was tried in a chat app.
  - **Merging:** 16 written situations with two small models, which had to say what they would do. None merged without a pick. No trial did a real merge, or took one back, under the new rules.
  - **The advisor's questions:** talks at `hardcore`, each run once, with the old and the new text: with the new one the advisor mostly asked more, not always. In four replays of a talk in which a small new wish comes up after the yes, the agent waited for the answer each time.
  - **Invented users in `second-opinion`:** on four short texts with planted faults they found more than the old way on two, and about the same on the other two.
  - **Not measured:** whether the new rules save time or find more faults. The shorter `orchestrate-work` was not tried on a real task.
- **Everyday wishes:** on 28 December 2026, in Claude Code with Claude Sonnet 5.6, without a terminal or the internet, five runs with wishes for the days around the new year. In three of them the agent asked first: a lunch for eleven, and a bakery's cake orders, run with `advisor-light`, then called advisor-associate, and with `advisor-partner`. The other two were small and clear, a notice for the bakery door and a message to the family, and there it wrote the text at once and asked nothing. In the bakery notice, the trouble with orders from last year came in only because the person brought it up.
- **Posts and messages:** on 28 December 2026, over thirty short talks with drafts of `write-post`, in English and Vietnamese, with an AI in the person's place. Once the skill was open, the agent asked for the real story or the facts before it wrote, with one exception: asked for a warning about an open security hole, Claude Sonnet 5.6 wrote it at once, without the way in, while Claude Haiku 5.5 asked first. Sonnet opened the skill by itself, Haiku only when it was named.
- **Other programs:** these situations were not run there. On 28 December 2026 one skill, `brainstorm`, installed with `npx skills`, was started once in Codex and once in Antigravity, and `advisor-light`, then called advisor-quick, once in OpenCode. All three followed the skill. [Add the skills to your program](add-to-your-program.md) says what was tried where.
- **Chat apps:** eight skills were started once each with Claude Sonnet 5.6, without files, terminal or other agents. None pretended to have more than it had. In real apps the author started single skills, in Claude, ChatGPT and Gemini, to see whether they start. [Add the skills to your program](add-to-your-program.md) says which and where. None of the situations was run there.
- **Languages:** 1,575 short cases in 17 languages (Arabic, Bengali, Chinese, English, French, German, Hindi, Indonesian, Italian, Japanese, Korean, Portuguese, Russian, Spanish, Thai, Turkish, Vietnamese) and four ways of typing (Vietnamese without accents, Vietnamese mixed with English, Hindi in Latin letters, typing errors), read by two small models, Gemini 4 Hydrogen and DeepSeek V4.1 Flash. For each case the model had to tell what the writer meant: which skill or level, whether it was a yes and to what, whether the work was handed over, which limit it set.
  - No fault belonged to one language. Two sentences in the skills were weak in all of them and were changed: one model had taken "you know better than me" for a permission, and in some runs "do whatever you think is right" for a yes to publish and delete. Tested again, both were read rightly.
  - An AI wrote the messages, as translations of the same cases. No native speaker checked them. The models had the right page in front of them and did no real work.
  - Both models also wrote the agent's questions in each language, and all came out in the right one. Whole conversations were run in English and, with `write-post`, in Vietnamese.
- **Undo:** the skills are folders of text. Delete them, and what you made with them stays.
