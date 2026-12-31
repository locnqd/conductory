#!/usr/bin/env python3
"""Write the version for chat apps, the branch `apps`, to build/apps and check it: python3 scripts/build_apps.py

This is only a look at it. After each merge, .github/workflows/check.yml runs this and pushes the result to `apps`.

A ChatGPT plugin does not show a skill that only the user may start, and a Gemini chat refuses a skill that contains a script.
So this version has neither the settings for that nor scripts, and two skills less. Everything else is word for word the same.
"""
import shutil
import subprocess
import sys
from pathlib import Path

import check

ROOT = check.ROOT
OUT = ROOT / "build" / "apps"
ADVISORS = ("advisor-light", "advisor-partner")
# work-while-away: without its setting, only its description says that the user starts it. Two of four models we tried opened it by themselves.
# edit-design-by-hand: its page needs a folder that the person can open, and holds a script; nobody tried whether Gemini takes it.
SKILLS_LEFT_OUT = ("work-while-away", "edit-design-by-hand")
LEFT_OUT = [
    *(f"{skill}/scripts/advisor-plan-tool.py" for skill in ADVISORS),
    *(f"{skill}/agents/openai.yaml" for skill in (*ADVISORS, "progress-report")),
]
# (page, old text, new text). Each old text must stand there exactly once.
CHANGES = [
    *((f"{skill}/SKILL.md", "disable-model-invocation: true\n", "") for skill in (*ADVISORS, "progress-report")),
    *((f"{skill}/references/components/advisor-plan.md",
       "`python3 -B advisor-plan-tool.py save | record | check` from the skill's `scripts` folder (`--help` shows how) writes it "
       "safely and lists what is missing. The list is a reminder, not a gate. It refuses only a place that Git would commit and an "
       "update that would lose or change an answer written with `record`; answers typed in by hand are yours to keep. `save` prints "
       "the path it used. Is that not the one you gave? Then the plan there has changed since you read it: read it, and keep one of "
       "the two.",
       "Write it by hand. No folder to write in? Put the whole plan into the chat, so that the user can copy it. Before you change a "
       "plan, read it again, and never lose or change an answer in it.") for skill in ADVISORS),
    *((f"{skill}/assets/plan.md", "<written by the tool: the question with its options, then the user's words>",
       "<the question with its options, then the user's words>") for skill in ADVISORS),
    # What points at the skills left out
    *((f"{skill}/references/components/advisor-domain-design.md",
       "**I change it myself:** they move and change the parts by hand, with the skill `edit-design-by-hand` (optional integration: edit-design-by-hand), then",
       "**I say what goes where:** they tell you in the chat, part by part, then") for skill in ADVISORS),
    ("progress-report/references/rules.md", " (optional integration: work-while-away)", ""),
    *((f"{skill}/SKILL.md", "| The user leaves and wants you to go on alone | the skill `work-while-away` (optional integration: work-while-away) |\n", "")
      for skill in ("advisor-partner", "orchestrate-work")),
    *((f"{skill}/SKILL.md", " Say once that `work-while-away` is there for that.", "") for skill in ADVISORS),
    *((f"{skill}/references/components/advisor-user-choices.md",
       "Suggest `work-while-away`: it collects the questions first.", "Collect the questions first.") for skill in ADVISORS),
]
README = """# locnqd-skills for chat apps

An advisor at your side when you work with AI. You say what you want, in your own words. It helps you get clear on what you mean, weighs the options with you and recommends one. The big decisions stay yours.

This is the version of [locnqd-skills](https://github.com/locnqd/skills) for Gemini, and for ChatGPT where you can only add a plugin. [How to add them](https://github.com/locnqd/skills/blob/main/docs/add-to-your-program.md).

It has no scripts, no setting that hides some of the skills in such a plugin, no `work-while-away`, which needs that setting, and no `edit-design-by-hand`, which needs a folder that you can open. For Claude, Claude Code, Codex, Antigravity, ChatGPT with an upload under **Skills**, and other programs, the [main version](https://github.com/locnqd/skills) is the right one.

**Please change nothing here.** GitHub makes this branch from `main` after each merge there, and would overwrite your change. The message of each commit names the commit of `main` it came from. Licence: [MIT](LICENSE).
"""


def listed(*args):
    found = subprocess.run(["git", "ls-files", "-z", *args], cwd=ROOT, check=True, stdout=subprocess.PIPE, encoding="utf-8").stdout
    return [name for name in found.split("\0") if name]


def build(out):
    if out.resolve() != out:
        sys.exit(f"{out.relative_to(ROOT)} is a link. I delete nothing there.")
    shutil.rmtree(out, ignore_errors=True)
    if listed("--others", "--exclude-standard", "--", "skills"):
        sys.exit("There are new files in skills/ that Git does not know. Run git add skills first, else they would be missing.")
    # Only what Git knows. A link could point at a private file.
    for name in listed("--", "skills", "LICENSE", "plugin.json"):
        if (ROOT / name).is_symlink():
            sys.exit(f"{name}: only plain files may go into the version for chat apps, no links")
        if (ROOT / name).exists():  # else deleted, and not committed yet
            (out / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, out / name)
    for name in SKILLS_LEFT_OUT:
        shutil.rmtree(out / "skills" / name)
    for name in LEFT_OUT:
        page = out / "skills" / name
        if not page.is_file():
            sys.exit(f"skills/{name} is not there any more. Change LEFT_OUT in scripts/build_apps.py")
        page.unlink()
        if not any(page.parent.iterdir()):
            page.parent.rmdir()
    for name, old, new in CHANGES:
        page = out / "skills" / name
        text = page.read_text(encoding="utf-8") if page.is_file() else ""
        if text.count(old) != 1:
            sys.exit(f"skills/{name}: expected exactly once, found {text.count(old)} times: {old!r}. Change CHANGES in scripts/build_apps.py")
        page.write_text(text.replace(old, new), encoding="utf-8")
    (out / "README.md").write_text(README, encoding="utf-8")
    found = list(check.skill_problems(out, apps=True))
    if found:
        sys.exit("The version for chat apps has faults:\n" + "\n".join(found))


if __name__ == "__main__":
    if sys.argv[1:]:
        sys.exit(__doc__)
    build(OUT)
    print(f"Written to {OUT.relative_to(ROOT)}, all checks passed.")
