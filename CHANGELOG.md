# Changelog

The newest version stands on top. Its number is the one in `plugin.json` and `.claude-plugin/plugin.json`.

## 1.0.0

First version. 15 of the 17 skills come from the project template [workcharter](https://github.com/locnqd/workcharter/tree/c745b8c7e8c62ca61501a809a984a38fa43348a1/template/agents/skills), where they were written and used up to its version 0.19.0 and some days after it.

On 28 and 29 December 2026 these skills were public under the name `conductory`. The plugin is now `locnqd-skills` and the repository `locnqd/skills`. If you added them under the old name, please remove that first, then [add the new one](docs/add-to-your-program.md). The old address is no longer ours, so nothing should update from there. The old plugin does not turn into the new one, and with both you would have every skill twice.

**Before you remove anything,** in any program: keep a copy of every skill that you changed yourself, because removing it erases your changes. Do not delete a skill that you shared with others, since it can be gone for them too, for good: replace it, or leave it.

| You use | To remove the old one |
|---|---|
| Claude Code | `claude plugin uninstall conductory@conductory`, then `claude plugin marketplace remove conductory` |
| Codex | `codex plugin remove conductory@conductory`, then `codex plugin marketplace remove conductory` |
| Antigravity | `agy plugin uninstall conductory` |
| `npx skills` | `npx skills remove advisor-associate advisor-quick model-domain grant-authority`, early names that you may still have. Then add the skills once more: the others change to the new address by that. For skills added with `-g`, put `-g` behind both lines |
| An app | Remove the plugin `conductory` in the app. Did you upload single skills? Remove those that you did not share. In Gemini, **More**, then **Replace skill** also works for a shared one |

**Did you add the skills from `locnqd/skills` on 29 or 30 December?** The small advisor was called `advisor-quick` then, and is now `advisor-light`. With `npx skills`: `npx skills remove advisor-quick`, then add the skills once more; for skills added with `-g`, put `-g` behind both lines. For a single skill in Gemini, open it and choose **More**, then **Replace skill**. In another app, add the new one beside it. What stands above about copies and shared skills holds here too. A plugin in Claude Code keeps the old name until version 1.0.1, because it only looks at the number.

What is different here:

- Some skills have a new name:

  | Before | Now | Why |
  |---|---|---|
  | grant-authority | `work-while-away` | The old name sounded like access rights |
  | model-domain | `define-terms` | The old name was read as an AI model or a web domain |
  | advisor-associate, and from 28 to 30 December advisor-quick | `advisor-light` | The first name did not say that it is the small one |

- Two skills are new. `describe-change` writes what other people read about a change, such as a pull request, an issue or release notes. `write-post` writes posts, introductions and messages with the person who sends them.
- `review-security` follows the OWASP Top 10:2025 and names a fault by its CWE number where it is sure of it, so that anybody can look it up.
- `merge-work` keeps the title of a pull request when it squashes.
- Each skill works without that template. Where a skill named one of its pages, tools or folders, it now says what to do. The page on asking the user came along.
- `write-skill` became a page for people who work on this repository: [CONTRIBUTING.md](CONTRIBUTING.md).
- `tailor-template` stayed behind. It only made sense inside the template.
- Gemini, and ChatGPT where only a plugin can be added, get a version of their own, the branch `apps`: without scripts, without the setting that hides a skill in such a plugin, and without `work-while-away`. [Why](docs/add-to-your-program.md#why-there-is-a-version-for-chat-apps).
- One folder `skills/` serves every program. `plugin.json` is for Antigravity and OpenAI, `.claude-plugin/` for Claude, and Codex reads that list too. [How to add it](docs/add-to-your-program.md).
