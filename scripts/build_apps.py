#!/usr/bin/env python3
"""Make the version for chat apps, the branch `apps`, from the skills here.

    build_apps.py            write it to build/apps and check it
    build_apps.py --commit   and put it on your local branch apps, as one commit on top of origin/apps
    build_apps.py --check    and say whether origin/apps is the same

ChatGPT does not show a skill that only the user may start, and a Gemini chat refuses a skill that contains a script.
So this version has neither the settings for that nor scripts, and one skill less. Everything else is word for word the same.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import check

ROOT = check.ROOT
OUT = ROOT / "build" / "apps"
UPDATE = "git fetch origin && python3 scripts/build_apps.py --commit && git push origin apps"
ADVISORS = ("advisor-associate", "advisor-partner")
# Without its setting, only its description says that the user starts it. Two of four models we tried opened it by themselves.
SKILLS_LEFT_OUT = ("grant-authority",)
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
    # What points at the skill left out
    *((f"{skill}/SKILL.md", "| The user leaves and wants you to go on alone | the skill `grant-authority` (optional integration: grant-authority) |\n", "")
      for skill in ("advisor-partner", "orchestrate-work")),
    *((f"{skill}/references/components/advisor-user-choices.md",
       "Suggest `grant-authority`: it collects the questions first.", "Collect the questions first.") for skill in ADVISORS),
]
README = """# conductory for chat apps

The [skills of conductory](https://github.com/nguyenquocduyloc/conductory) for ChatGPT and Gemini: without scripts, without the setting that hides some of them there, and without `grant-authority`, which needs that setting. [How to add them](https://github.com/nguyenquocduyloc/conductory/blob/main/docs/add-to-your-program.md).

For Claude, Claude Code, Codex, Antigravity and other programs, take the [main version](https://github.com/nguyenquocduyloc/conductory).

**Please change nothing here.** A script makes this branch from `main`, and the next run would overwrite your change. The message of each commit names the commit of `main` it came from. Licence: [MIT](LICENSE).
"""


def git(*args, **more):
    return subprocess.run(["git", "-C", str(ROOT), *args], check=True, stdout=subprocess.PIPE, text=True, **more).stdout.strip()


def build():
    shutil.rmtree(OUT, ignore_errors=True)
    # Only what Git knows, so that no private or hidden file from this disk comes along.
    for name in git("ls-files", "-z", "--", "skills", "LICENSE", "plugin.json").split("\0"):
        if name:
            (OUT / name).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, OUT / name)
    for name in SKILLS_LEFT_OUT:
        shutil.rmtree(OUT / "skills" / name)
    for name in LEFT_OUT:
        page = OUT / "skills" / name
        if not page.is_file():
            sys.exit(f"skills/{name} is not there any more. Change LEFT_OUT in scripts/build_apps.py")
        page.unlink()
        if not any(page.parent.iterdir()):
            page.parent.rmdir()
    for name, old, new in CHANGES:
        page = OUT / "skills" / name
        text = page.read_text(encoding="utf-8") if page.is_file() else ""
        if text.count(old) != 1:
            sys.exit(f"skills/{name}: expected exactly once, found {text.count(old)} times: {old!r}. Change CHANGES in scripts/build_apps.py")
        page.write_text(text.replace(old, new), encoding="utf-8")
    (OUT / "README.md").write_text(README, encoding="utf-8")
    found = list(check.skill_problems(OUT, apps=True))
    if found:
        sys.exit("The version for chat apps has faults:\n" + "\n".join(found))


def tree():
    """The id that Git gives to the whole content of build/apps."""
    with tempfile.TemporaryDirectory() as folder:
        env = {**os.environ, "GIT_INDEX_FILE": str(Path(folder) / "index"), "GIT_WORK_TREE": str(OUT),
               "GIT_DIR": git("rev-parse", "--absolute-git-dir")}
        subprocess.run(["git", "add", "--all", "--force", "."], cwd=OUT, env=env, check=True)
        return subprocess.run(["git", "write-tree"], cwd=OUT, env=env, check=True, stdout=subprocess.PIPE, text=True).stdout.strip()


def published():
    """The commit and the content of origin/apps, as last fetched."""
    if not git("for-each-ref", "refs/remotes/origin/apps"):
        return None, None
    return git("rev-parse", "origin/apps"), git("rev-parse", "origin/apps^{tree}")


def commit():
    if git("branch", "--show-current") != "main" or git("status", "--porcelain"):
        sys.exit("Do this on the branch main, with everything committed.")
    source, content, (before, old) = git("rev-parse", "HEAD"), tree(), published()
    if content == old:
        return "origin/apps is already the same. Nothing to do."
    thanks = git("log", "-1", "--format=%(trailers:key=Co-Authored-By)", source)
    message = f"Version for chat apps, from main {source}\n\nMade by scripts/build_apps.py. Change main, not this branch.\n\n{thanks}"
    new = git("commit-tree", content, *(["-p", before] if before else []), "-m", message.strip())
    git("update-ref", "refs/heads/apps", new)
    return f"Branch apps is now {new[:7]}, from main {source[:7]}. Next: git push origin apps"


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--commit"], ["--check"]):
        sys.exit(__doc__)
    build()
    if sys.argv[1:] == ["--commit"]:
        print(commit())
    elif sys.argv[1:] == ["--check"]:
        if tree() != published()[1]:
            sys.exit(f"The branch apps does not match main. People with ChatGPT and Gemini get old skills. On main: {UPDATE}")
        print("The branch apps matches.")
    else:
        print(f"Written to {OUT.relative_to(ROOT)}, all checks passed.")
