#!/usr/bin/env python3
"""Check the skills. With --copy PAGE, first copy that shared page into every skill that has it.

A shared page lies in several skills, because each skill is installed alone. The copies must be the same.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILLS = ROOT / "skills"
# What a skill may lean on outside its folder, besides the other skills. Each place says what to do without it.
OUTSIDE = {"project-rules", "model-mapping", "private-plans", "docs-tooling", "forge"}
LINK = re.compile(r"\[[^\]]*\]\(([^)\s]+)\)")
NAMED = re.compile(r"`(?:python3 (?:-\w+ )*(?:\./)?(?:scripts/)?([\w-]+\.py)|((?:assets|scripts)/[\w.-]+))[^`\n]*`")
FENCE = re.compile(r"^(```|~~~).*?^\1", re.M | re.S)
# The fields of the format, and one more. Claude's chat app refuses a single skill with any other field.
FIELDS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools", "disable-model-invocation"}
# File types that the Gemini app takes, from its help page of 28 December 2026. Left out: .env, where secrets live.
TYPES = set("""
.docx .pdf .rtf .tex .log .md .rst .txt .markdown .odt .csv .ods .xlsx .odp .pptx .jpg .png .svg .gif .heic .ico .jpeg
.tif .webp .py .sh .ipynb .js .css .html .htm .json .toml .xml .yaml .yml
""".split())
# The pages that tell people which skill to add and what to type.
GUIDES = ("README.md", "docs/add-to-your-program.md", "docs/what-to-expect.md")
# (what must not stand in a skill, why)
UNWANTED = [
    (re.compile(r"/Users/|/home/\w|C:\\Users"), "a personal path"),
    (re.compile(r"\bTODO\b"), "TODO"),
    (re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff\U000e0000-\U000e007f]"), "an invisible character"),
    (re.compile(r"`(?:python3 )?(?:tools|agents)/"), "a tool or page that is not in this repository"),
]


def anchors(text):
    found = set()
    for title in re.findall(r"^#+ +(.+?)\s*$", FENCE.sub("", text), re.M):
        slug = re.sub(r"[^\w\- ]", "", LINK.sub(lambda m: m.group(0)[1:].split("]")[0], title).lower())
        found.add(slug.replace(" ", "-"))
    return found


def shared(skills=SKILLS):
    """Files that lie in more than one skill at the same place."""
    places = {}
    for path in skills.glob("*/**/*"):
        inside = path.relative_to(skills).parts[1:]
        if path.is_file() and (inside[:2] == ("references", "components") or inside[0] in ("assets", "scripts")):
            places.setdefault("/".join(inside), []).append(path)
    return places


def copy(page):
    source = Path(page).resolve()
    inside = "/".join(source.relative_to(SKILLS).parts[1:])
    if inside not in shared():
        sys.exit(f"{page} is not a shared page")
    for path in shared()[inside]:
        path.write_bytes(source.read_bytes())


def front_matter(text):
    if not text.startswith("---\n") or "\n---\n" not in text[4:]:
        return {}
    head = text[4:].split("\n---\n", 1)[0]
    return dict(re.findall(r"^ *([\w-]+): *(.*)$", head, re.M))


def skill_problems(root=ROOT, apps=False):
    """What is wrong in the skills and pages below root. apps: the version for chat apps, made by build_apps.py."""
    skills = root / "skills"
    names = {path.parent.name for path in skills.glob("*/SKILL.md")}
    if not names:
        yield "skills/: no skill found"
    for folder in sorted(path for path in skills.iterdir() if path.is_dir()):
        if folder.name not in names:
            yield f"skills/{folder.name}: no SKILL.md"
            continue
        head = front_matter((folder / "SKILL.md").read_text(encoding="utf-8"))
        if head.get("name") != folder.name or not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", folder.name):
            yield f"skills/{folder.name}: `name` must be the folder's name, in small letters, digits and hyphens"
        description = head.get("description", "")
        if not 1 <= len(description) <= 1024 or ": " in description or " #" in description:
            yield f"skills/{folder.name}: description needs 1 to 1024 characters, without ': ' or ' #'"
        top = (folder / "SKILL.md").read_text(encoding="utf-8")[4:].split("\n---\n", 1)[0]
        if top[:1].isspace():
            yield f"skills/{folder.name}: the fields must begin at the start of the line"
        for line in re.findall(r"^[^\s#].*$", top, re.M):
            field = line.split(":")[0].strip(" \"'")
            if field not in FIELDS:
                yield f"skills/{folder.name}: `{field}` is not a field of the format, and Claude's chat app would refuse the skill"
            elif not re.match(r"[\w-]+:( |$)", line):
                yield f"skills/{folder.name}: write the field plainly, as in `{field}: ...`, so that this check can read it"
        for path in sorted(folder.rglob("*")):
            if path.is_file() and path.suffix not in TYPES and path.name != ".DS_Store":
                yield f"{path.relative_to(root)}: the Gemini app may refuse this type of file"
            if apps and path.is_file() and path.suffix != ".md":
                yield f"{path.relative_to(root)}: the version for chat apps holds only .md files"
        by_user = head.get("invocation") == "user"
        policy = folder / "agents" / "openai.yaml"
        codex = policy.is_file() and re.search(r"^policy:\n +allow_implicit_invocation: false$", policy.read_text(encoding="utf-8"), re.M) is not None
        if by_user and not re.search(r"Runs only when|User-started", description):
            yield f"skills/{folder.name}: the description must say that only the user starts it. In a chat app nothing else does"
        if apps and "disable-model-invocation" in head:
            yield f"skills/{folder.name}: `disable-model-invocation` hides the skill in a ChatGPT plugin"
        if not apps and (by_user != (head.get("disable-model-invocation") == "true") or by_user != codex):
            yield f"skills/{folder.name}: `invocation: user`, `disable-model-invocation: true` and agents/openai.yaml go together"

    for place, paths in sorted(shared(skills).items()):
        if len({path.read_bytes() for path in paths}) > 1:
            yield f"{place}: the copies differ. Run: python3 scripts/check.py --copy skills/<the right one>/{place}"

    for page in sorted([*root.glob("*.md"), *root.glob("docs/**/*.md"), *skills.glob("**/*.md")]):
        text, name = page.read_text(encoding="utf-8"), page.relative_to(root)
        skill = skills / name.parts[1] if name.parts[0] == "skills" else None
        for target in LINK.findall(re.sub(r"`[^`\n]*`", "", FENCE.sub("", text))):
            if re.match(r"[a-z]+:", target):
                continue
            path, _, anchor = target.partition("#")
            goal = (page.parent / path).resolve() if path else page
            if not goal.exists():
                yield f"{name}: dead link {target}"
            elif skill and not goal.is_relative_to(skill):
                yield f"{name}: link leaves the skill's folder: {target}"
            elif anchor and goal.suffix == ".md" and anchor not in anchors(goal.read_text(encoding="utf-8")):
                yield f"{name}: no such heading: {target}"
        if skill:
            for marker in re.findall(r"optional integration: ([\w-]+)", text):
                if marker not in names | OUTSIDE:
                    yield f"{name}: unknown optional integration: {marker}"
            for script, other in NAMED.findall(text):
                named = f"scripts/{script}" if script else other
                if not (skill / named).is_file():
                    yield f"{name}: names {named}, which is not in the skill's folder"
            if apps and re.search(r"\.py\b|`scripts`", text):
                yield f"{name}: names a script, and there is none in the version for chat apps"
            for pattern, what in UNWANTED:
                if pattern.search(text):
                    yield f"{name}: {what}"


def problems():
    yield from skill_problems()
    names = {path.parent.name for path in SKILLS.glob("*/SKILL.md")}
    ours, claude = (json.loads((ROOT / place).read_text(encoding="utf-8")) for place in ("plugin.json", ".claude-plugin/plugin.json"))
    for field in ("name", "version", "description"):
        if ours[field] != claude[field]:
            yield f"plugin.json: `{field}` differs from the one in .claude-plugin/plugin.json"
    if (ROOT / "bin").exists():
        yield "bin/: Claude refuses a plugin with this folder"
    newest = re.search(r"^## (\S+)", (ROOT / "CHANGELOG.md").read_text(encoding="utf-8"), re.M)
    if not newest or newest.group(1) != ours["version"]:
        yield f"CHANGELOG.md: the newest entry must be {ours['version']}, the version in plugin.json"
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    for name in sorted(names):
        if not re.search(rf"`/?{name}\b", readme):
            yield f"README.md: does not name the skill `{name}`"
    for guide in GUIDES:
        text = (ROOT / guide).read_text(encoding="utf-8")
        named = set(re.findall(rf"`(?:/{ours['name']}:|[@$/])([\w-]+)", text)) - {"plugin", "plugins"}
        # Not the address of this repository, which ends in "skills" too, nor the picture on its website
        paths = text.replace(ours["repository"] + "/", "").replace("https://locnqd.github.io/skills/share.png", "")
        named |= set(re.findall(r"\bskills/([\w-]+)", paths))
        named |= set(re.findall(r"\bskills remove ([\w-]+)", text))
        named |= set(re.findall(r"`([a-z]+(?:-[a-z]+)+)`", text))
        for table in re.findall(r"^\| (?:You want|Skill|) *\|.*\n\|[-|]+\n((?:\|.*\n)+)", text, re.M):
            named |= {span.split()[0].lstrip("/") for span in re.findall(r"`([^`]+)`", table)}
        for name in sorted(named - names - {ours["name"]}):
            yield f"{guide}: names the skill `{name}`, which is not here"


if __name__ == "__main__":
    if sys.argv[1:2] == ["--copy"] and len(sys.argv) == 3:
        copy(sys.argv[2])
    elif sys.argv[1:]:
        sys.exit("usage: check.py [--copy skills/<skill>/<shared page>]")
    found = list(problems())
    print("\n".join(found) or "All checks passed.")
    sys.exit(bool(found))
