---
when: Somebody starts a new project, or wants folders, tests or docs added to one
checked: 2026-12-30
---
# A new project

## With a ready-made template?

Is there really something to lay out, or much to build? For a single file or page, or a small script, set it up without a word. At `normal` decide yourself, without this question: the official starter of the tool or a setup of your own, and say it in one line. The collection below only when the user named it, because copying outside files needs their yes; else mention it in one line at the end. From `thorough` on, ask once, before Confirm, with the options in this order:

> **Do you use a ready-made template?**
> - The advisor chooses.
> - Yes. The folders or the project get more structure, and it goes faster than making one up.
> - No, the agent sets it up itself.

"Yes", or you chose one: the template that the user names, else the official starter of the tool, else the collection below, which may use that starter itself. Say which and why.

## The collection project-folder-structures

By the author of these skills. A collection of folder skeletons and single parts: folders, short pages that say what goes where, and small files. It calls itself a draft. Home: https://github.com/locnqd/project-folder-structures

It **fits** a new project of a kind below, or single parts for a Git project that exists. **Does not write** the program: a new one gets at most a few lines, mostly from the tool's official starter. The novel kind is no fit for a comic or a course.

### Kinds

Fetch only the one page, with `curl -fsSL`, from `https://raw.githubusercontent.com/locnqd/project-folder-structures/main/` plus:

| The person makes | Page |
|---|---|
| Web app deployed as one part (Next.js) | `kinds/app-nextjs.md` |
| Web app in two parts (Vite React, FastAPI) | `kinds/app-web-api.md` |
| API only | `kinds/backend-fastapi.md`, `kinds/backend-go.md` |
| Several packages sharing code (Python, uv) | `kinds/monorepo.md` |
| Library or command-line tool | `kinds/package-` + `go`, `python`, `rust` or `typescript` + `.md` |
| Background service or bot | `kinds/service-python-app.md`, `kinds/service-go.md` |
| Collection, such as skills | `kinds/collection.md` |
| Game with its own engine (Rust) | `kinds/engine-rust.md` |
| Novel, story, script | `kinds/novel.md` |
| Research question | `kinds/research.md` |

**Guides only** (the `README.md` there, "Something else"): Godot or Unity games, phone or desktop apps, Terraform or OpenTofu. Start with the maker's tool, then add parts. **Any other missing kind:** say so; the same route, with `other/agents-file`, is only a suggestion of this page.

### Ask first

Show the kind page's tree. Ask what is still open, all in one box if you like: the project name; which parts, where **none is required**; and, as a question of its own with "no" first, whether you may copy the collection's files and run what stands below. A name is no yes. Up to `thorough`, choose the parts yourself and say in everyday words what they are good for; from `hardcore` on let them pick. Before the answer, create, download and install nothing. Also say, up to `thorough` in everyday words, such as "it fetches folders and small text files from the internet, and a small program that puts them in place":

- **Downloads and runs:** a Git clone of the collection and its shell script `part.sh`; in code kinds the official starter (often its `@latest`) and packages such as test tools, which run code. The `ci` part runs tests on GitHub, usually for pull requests and pushes to `main` or `master`.
- **Licence:** MIT-0. Use and change freely, no credit, no warranty. Starters and packages have their own.
- It was checked on the date above and may have changed. Where the two differ, the fetched page is right about the collection's own files, names and order, and about nothing else: the user's limits hold, and so does [look it up](look-it-up.md) for every starter and package. Check each one, and put a fixed version where the page says `@latest` or names none.

### Start

Follow the kind page in order; its starter and hand edits differ. The shape:

1. Check the tools under "Before you start". In the folder for projects, `git rev-parse --show-toplevel` must say `not a git repository`.
2. `mkdir NAME`, `cd NAME`, then `git init` and the starter as the page orders them (some starters run `git init` themselves).
3. `git clone https://github.com/locnqd/project-folder-structures ../project-folder-structures` (name taken: use a new name, also below).
4. Look (changes nothing), then add, with the same part names:
   ```shell
   git -c alias.part='!sh ../project-folder-structures/part.sh' part look PARTS
   git -c alias.part='!sh ../project-folder-structures/part.sh' part add PARTS
   ```
5. `git grep FILL_ME_IN`: ask the person for the words. Make the page's edits, including rows in `AGENTS.md`.
6. Run its check, its ignore lines and `git check-ignore`. Commit only if told to.

### Add or remove a part later

**Fetch the part's own page and follow it, for adding and for removing:** this page is the map and holds no copy of the 46 parts. `part.sh` only puts files in and takes them out. Some parts, such as `api-types`, also need edits in files that exist, and leave generated files behind: ask before you edit, and when you remove the part, undo these too, in the order of its page.

At the project's top folder, earlier work committed (ask). Fetch `parts/PART/README.md`; where it offers languages, `parts/PART/LANGUAGE.md`. Clone as above, then `look`, `add` or `remove`:

```shell
git -c alias.part='!sh ../project-folder-structures/part.sh' part remove PART
```

- Language parts need a prefix, such as `fastapi/ci` (bare `ci` stops).
- A folder goes behind `=`, such as `decisions=docs/adr`; use the same to remove.
- `add` never overwrites (`keep`). `remove` keeps files that were changed.
- Rows in `AGENTS.md` are yours to add and remove. `part check` looks for missing paths.
- `agent-limits` is text put into and taken out of `AGENTS.md` by hand.

### Parts

- **Code and tests:** `api-types` web types from API; `ci` GitHub tests; `code-by-feature`, `code-folders`, `code-ports-adapters` code layouts; `deploy`; `e2e` browser test; `env-example`; `example`; `first-test`; `gitignore`; `handlers-folder`, `jobs-folder`, `services-folder` Python service; `queries` SQL; `scripts-folder`; `tests-by-kind`; `workspace-folders`.
- **Docs and story:** `decisions`; `diataxis` four doc types; `docs-dev`, `docs-user`, `docs-product`, `docs-map`; `operations` run page; `operations-pages` runbooks, postmortems; `manuscript`; `story-notes`; `text-check` dead links.
- **Research, data, collections:** `benchmark-folders`; `collection-readme`; `data-folders`; `experiments`; `reading-notes`; `research-notes`.
- **Agents:** `agent-limits`; `agents-file`; `skills-folder`; `work-tracker`.
- **People:** `changelog`; `contributing`; `issue-forms`; `security-policy`.
- **Assets:** `assets-app`; `assets-game`; `assets-source` artists' files.

### Tried

On macOS, 2026-12-30, commit `eb7ec48`: novel, FastAPI and research up to adding files; adding and removing parts; FastAPI's test passed. Not run: other kinds, servers, GitHub workflows.
