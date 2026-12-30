---
when: The project has no way of its own for titles, and `feat` or `fix` does not fit or you want a scope
checked: 2026-12-28
---
# Titles after Conventional Commits

`type(scope)!: what is different`, for example `fix(export): keep line breaks in notes`. Small letters, no full stop at the end, and as a command: "add", not "added". Up to about 72 characters: many lists cut off the rest.

## From the specification

[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) defines only these:

| Part | Meaning |
|---|---|
| `feat` | Something new for whoever uses it |
| `fix` | Something wrong is repaired |
| `(scope)` | May stand there: a noun for the part of the project |
| `!` before the colon | It breaks what people use today; the title then says what breaks |
| `BREAKING CHANGE: ` | The same as a last paragraph of the message, in capitals, with what breaks. One of the two is enough. Any type can have it |

Other types are allowed, but the specification does not say what they mean. For version numbers it ties `fix` to the last number, `feat` to the middle one and a break to the first.

## From the usual convention

These come from the list of [commitlint](https://github.com/conventional-changelog/commitlint/tree/master/@commitlint/config-conventional), which goes back to [Angular](https://github.com/angular/angular/blob/main/contributing-docs/commit-message-guidelines.md). Angular's own list today has no `chore` and no `style`, and treats `revert` apart.

| Type | Meaning |
|---|---|
| `docs` | Only documentation |
| `refactor` | Code built differently, with no repair and nothing new |
| `perf` | Faster, or needs less |
| `test` | Tests added or corrected |
| `build` | How it is built, or what it depends on |
| `ci` | The automatic checks and jobs |
| `style` | Only the look of the code, such as spaces. Not the look of a page |
| `revert` | Takes a change back: then the old title, and in the text which commit and why |
| `chore` | Upkeep that nothing above fits |

## Which one?

- By what it is for its users, not by the kind of file. Is the text itself the product, such as a course or instructions for an agent? Then a repair in it is a `fix`, no `docs`.
- `feat` and `fix` come before the others: a repair that also tidies up is a `fix`.
- Two types fit equally? Make two commits when you can.
- The words that make a job skip its run, such as `[skip ci]`, never go into a title by accident.
