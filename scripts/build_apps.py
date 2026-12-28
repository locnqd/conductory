#!/usr/bin/env python3
"""Make the version for chat apps, the branch `apps`, from the skills here.

    build_apps.py            write it to build/apps and check it
    build_apps.py --commit   make one commit of it on top of origin/apps, and print the command that pushes it
    build_apps.py --check    say whether origin/apps, as last fetched, is the same

A ChatGPT plugin does not show a skill that only the user may start, and a Gemini chat refuses a skill that contains a script.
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
# The words of the running program, before anything can change them on the disk. A commit is made only by the committed one.
RUNNING = {f"scripts/{name}": (ROOT / "scripts" / name).read_text(encoding="utf-8").strip() for name in ("build_apps.py", "check.py")}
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
    ("progress-report/references/rules.md", " (optional integration: grant-authority)", ""),
    *((f"{skill}/SKILL.md", "| The user leaves and wants you to go on alone | the skill `grant-authority` (optional integration: grant-authority) |\n", "")
      for skill in ("advisor-partner", "orchestrate-work")),
    *((f"{skill}/references/components/advisor-user-choices.md",
       "Suggest `grant-authority`: it collects the questions first.", "Collect the questions first.") for skill in ADVISORS),
]
README = """# conductory for chat apps

The [skills of conductory](https://github.com/nguyenquocduyloc/conductory) for Gemini, and for ChatGPT where you can only add a plugin: without scripts, without the setting that hides some of them in such a plugin, and without `grant-authority`, which needs that setting. [How to add them](https://github.com/nguyenquocduyloc/conductory/blob/main/docs/add-to-your-program.md).

For Claude, Claude Code, Codex, Antigravity, ChatGPT with an upload under **Skills**, and other programs, take the [main version](https://github.com/nguyenquocduyloc/conductory).

**Please change nothing here.** A script makes this branch from `main`, and the next run would overwrite your change. The message of each commit names the commit of `main` it came from. Licence: [MIT](LICENSE).
"""


def git(*args, **more):
    return subprocess.run(["git", "-C", str(ROOT), *args], check=True, stdout=subprocess.PIPE, text=True, **more).stdout.strip()


def build(out, source):
    """Write the version for chat apps, from the commit source, into the new, empty folder out, and check it."""
    # Read from Git, never from this disk: no private, hidden or half-changed file can come along. A link could point at one.
    for line in git("ls-tree", "-r", "-z", source, "--", "skills", "LICENSE", "plugin.json").split("\0"):
        if line:
            (mode, _, blob), name = line.split("\t", 1)[0].split(), line.split("\t", 1)[1]
            if not mode.startswith("100"):
                sys.exit(f"{name}: only plain files may go into the version for chat apps, no links")
            (out / name).parent.mkdir(parents=True, exist_ok=True)
            (out / name).write_bytes(subprocess.run(["git", "-C", str(ROOT), "cat-file", "blob", blob], check=True, stdout=subprocess.PIPE).stdout)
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


def tree(out):
    """The id that Git gives to the whole content of out."""
    with tempfile.TemporaryDirectory() as folder:
        env = {**os.environ, "GIT_INDEX_FILE": str(Path(folder) / "index"), "GIT_WORK_TREE": str(out),
               "GIT_DIR": git("rev-parse", "--absolute-git-dir")}
        subprocess.run(["git", "add", "--all", "--force", "."], cwd=out, env=env, check=True)
        return subprocess.run(["git", "write-tree"], cwd=out, env=env, check=True, stdout=subprocess.PIPE, text=True).stdout.strip()


def published():
    """The commit and the content of origin/apps, as last fetched."""
    if not git("for-each-ref", "refs/remotes/origin/apps"):
        return None, None
    return git("rev-parse", "origin/apps"), git("rev-parse", "origin/apps^{tree}")


def commit(out, source):
    content, (before, old) = tree(out), published()
    if content == old:
        return "origin/apps is already the same. Nothing to do."
    thanks = git("log", "-1", "--format=%(trailers:key=Co-Authored-By)", source)
    message = f"Version for chat apps, from main {source}\n\nMade by scripts/build_apps.py. Change main, not this branch.\n\n{thanks}"
    new = git("commit-tree", content, *(["-p", before] if before else []), "-m", message.strip())
    # No local branch: nothing of yours is moved, and nothing else can go out with it.
    return f"Made from main {source[:7]}. This publishes it:\ngit push origin {new}:refs/heads/apps"


def show(out, source):
    if OUT.resolve() != OUT:
        sys.exit(f"{OUT.relative_to(ROOT)} is a link. I delete nothing there.")
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(out, OUT)
    return f"Written to {OUT.relative_to(ROOT)}, all checks passed."


def compare(out, source):
    if tree(out) != published()[1]:
        sys.exit("The branch apps does not match main. Who downloads the version for chat apps gets old skills.\n"
                 "On the newest main, run python3 scripts/build_apps.py --commit, then the command it prints.")
    return "The branch apps matches."


if __name__ == "__main__":
    ways = {(): show, ("--commit",): commit, ("--check",): compare}
    if tuple(sys.argv[1:]) not in ways:
        sys.exit(__doc__)
    way = ways[tuple(sys.argv[1:])]
    if way is commit:
        git("fetch", "--quiet", "origin", "+refs/heads/*:refs/remotes/origin/*")
    start = git("rev-parse", "HEAD")
    if way is commit and (start != git("rev-parse", "origin/main") or git("status", "--porcelain")):
        sys.exit("Do this at the newest commit of origin/main, with nothing uncommitted.")
    if way is commit and any(git("show", f"{start}:{name}") != text for name, text in RUNNING.items()):
        sys.exit("scripts/build_apps.py or scripts/check.py is not the committed one, or changed while it ran. Run it again.")
    if way is show and git("ls-files", "--others", "--exclude-standard", "--", "skills"):
        sys.exit("There are new files in skills/ that Git does not know. Run git add skills first, else they are not checked.")
    if way is show:  # what you changed and did not commit yet, as a commit that no branch holds
        start = git("stash", "create") or start
    with tempfile.TemporaryDirectory() as folder:
        fresh = Path(folder).resolve()
        build(fresh, start)
        print(way(fresh, start))
