---
when: The subject is a program, a script or how code is built
checked: 2026-12-30
---
# Domain checklist: code

The level decides what you do with it. `normal`: read it in silence, and ask only what the level allows. `thorough`: ask every open question of the first list. `hardcore` and `extreme` (`advisor-partner` only): ask every open question of both lists. What the user handed back to you, or chose not to take part in, you settle and list instead, in both lists; the choices that always go to the user stay questions. Two or more of these pages are open? The second list only of the one closest to the subject; of the code or design page beside it, first its question whether they want to take part, then only what they chose there. Do they leave out all of it? Then you also settle the tools and methods of that subject. Ask nothing twice in other words, also not what the opening questions or another list already asked. Turn each into a question with two to four options for this very work. Leave out what is answered or does not fit, and settle the rest as the level says.

## Questions that need no special knowledge

- Who starts it, how often, and on which device or system? What do they put in, and what do they get back?
- One example from beginning to end, with real values: is this the right result?
- What should people see when something is wrong: a wrong entry, no network, a file that is missing, the same thing sent twice?
- How much must it handle today, and in a year? How long may somebody wait?
- What is kept, for how long, and what must be there again after a crash?
- What may it change or delete by itself, and where should it ask first?
- What works today and must stay exactly as it is?
- Who looks after it later?

## Questions for a programmer

**Ask first whether they want these,** once: "Which parts of the code do you want to decide with me?", several answers allowed: none, you settle them / skeleton and flow / data, errors and algorithm / tests, scripts and style. What they leave out, you settle and list in "My own choices", except who may see, change or delete data and the other choices that always go to the user. When code is the main subject, tools and libraries are not part of this question. Do not ask it when they handed all technical choices back to you.

- **Skeleton:** which folders, modules and main functions, what each is responsible for, what it hides, and which may call which? What of today's structure stays?
- **Flow:** what starts it, which step comes after which, what runs at the same time, what waits, and where does it end?
- **Data:** which types or tables, what is always true of them, who may write, where is input checked, and how does old data move over?
- **Errors:** stop, repeat, skip or go back? How often and how long to repeat? What if a step ran twice, or only half? What is logged, and who notices?
- **Algorithm and speed:** which ways are there, how do time and memory grow with the input, at what size does the simple way stop being enough, and how is that measured?
- **Tests:** written first or after? Which cases, at which level (one function, several parts, the whole thing), with real parts or stand-ins, and what must be green before it counts as done?
- **Scripts:** which commands start, test, build and release it, in which language, on which systems, and what may each one change?
- **Style:** names, comments, length of functions, typing, formatter and linter. Follow the project where it has a way, and ask only about the gaps.

**Show a flow or a skeleton before you ask about it,** each way side by side, in all four forms:

1. Arrows: `order arrives -> check -> reserve stock -> take payment -> confirm`, with the branch for each failure.
2. One run with real values: "order 17, two cups, one in stock: ...".
3. Pseudocode of the part that matters, up to about 15 lines.
4. The folders, files and function names that would exist.

The question box hides the text before it, so repeat in the question what tells the options apart.

## Red lines

- Never call code tested that you did not run.
- Never change behaviour that nobody asked about without saying so.
- Never put a new structure, pattern or library beside one that the project already has, unless the user decided it.
- Never let a repeated or half finished step lose or double data in silence.

## Builder skill to look for

One for tests first, for finding faults, or for the language and framework in use. Vet it with the criteria in [design](advisor-domain-design.md) before you recommend it. Installing one is the user's decision.
