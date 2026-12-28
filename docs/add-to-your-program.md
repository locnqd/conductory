# Add the skills to your program

For each program: how to add the skills, start one, update and remove them. The ways without a terminal come first.

**How sure is this?** ✅ stands only beside a step that we did ourselves on 28 December 2026, on a Mac. Everything else, 📖 or without a mark, we only read in the maker's own pages that day. Menus change: if a name is different on your screen, look for the nearest one.

## Without a terminal

For most of these you need [the ZIP file](https://github.com/nguyenquocduyloc/conductory/archive/refs/heads/main.zip) with everything in it.

### Claude, app or web 📖

1. Open **Plugins** in the side bar. If you see **Customize** there, open that, then **Plugins**.
2. Choose **Add**, then **Add marketplace**, and type `nguyenquocduyloc/conductory`.
3. Open **conductory** in the list and choose **Add**.

- **Start one:** type `/` and pick it, for example `/advisor-associate`.
- **Other way:** **Add**, then **Upload plugin**, and the ZIP file as it is. That copy does not update itself.
- **Update:** open the menu of the marketplace and choose **Check for updates**. **Remove:** open the plugin, then its menu.
- **You need:** any plan, Free too, with code execution switched on. In a company, an owner can forbid it.
- **Do not upload a single skill folder here.** By Claude's rules it refuses four of them, both advisors among them, because of a line that keeps them from starting by themselves. We found no such rule at the other makers.

It then shows up in Cowork and Claude Code with the same account too.

### ChatGPT, web 📖

1. Open **Plugins** in the side bar.
2. Choose **Add ZIP file** and take the ZIP file as it is.

- **Start one:** type `@` and pick it.
- **Update:** open the plugin and choose **Upload new version** if you see it, else add the new ZIP file. **Remove:** open the plugin and choose **Uninstall plugin**.
- **You need** to see **Add ZIP file**. OpenAI says "when the upload option is available" and names no plan. In a company, an administrator decides.

### Gemini, web or Mac app 📖

Gemini takes one skill at a time and asks for its folder.

1. Double-click the ZIP file to unpack it. The skills are the folders inside `skills`.
2. In Gemini choose **Customize** in the side bar (perhaps under **More**), then **Skills**.
3. Choose **Create**, then **Upload**, and pick one folder, such as `advisor-associate`. Look at it and choose **Create**.

- **Good ones to begin with:** `advisor-associate`, `brainstorm`, `plan-work`.
- **Start one:** type `/` and pick it. No menu? Some accounts have `@` instead.
- **Update:** open the skill, then **More**, then **Replace skill**. **Switch off:** **More**, then **Deactivate**. **Remove:** **More**, then **Delete**. That cannot be undone, and if you shared the skill with others, it is gone for them too.
- **You need** to be 18 or older and signed in. On a phone, upload in the browser; the skill then works in the app too.
- **The upload fails?** Unpack the ZIP file once more and choose the folder in Gemini's own window, without opening it in the Finder first. The Finder can leave a hidden file in a folder, and Gemini may refuse that.

### Antigravity app 📖

1. Unpack the ZIP file.
2. Open **Plugins**, then **Skills**, choose **+**, and pick one folder inside `skills`.

- **Start one:** type `/` and pick it.
- **Update and remove:** we found no page that says how.
- Google says these skills work in remote conversations. For work on your own computer, the way with `agy` below is surer.

## With a terminal

### Claude Code

```bash
claude plugin marketplace add nguyenquocduyloc/conductory
claude plugin install conductory@conductory
```

- **Add** ✅ as above. Inside Claude Code the same works with `/plugin` in place of `claude plugin` 📖.
- **Start one:** `/conductory:advisor-associate`. We started `/conductory:brainstorm` ✅.
- **Update** ✅: `claude plugin marketplace update conductory`, then `claude plugin update conductory@conductory`, and start Claude Code again. Or switch on auto-update under `/plugin`, **Marketplaces** 📖.
- **Remove** ✅: `claude plugin uninstall conductory@conductory`.

### Codex

```bash
codex plugin marketplace add nguyenquocduyloc/conductory
codex plugin add conductory@conductory
```

- **Add** ✅ as above.
- **In the ChatGPT desktop app** the plugin then stands under **Plugins**, and a skill starts with `@` 📖.
- **Start one:** type `$` and pick it, for example `$advisor-associate`. We started `$brainstorm` ✅, but from a copy that `npx skills` had put there, not from the plugin.
- **Update** ✅: `codex plugin marketplace upgrade conductory`, then a new session.
- **Remove** ✅: `codex plugin remove conductory@conductory`.
- Codex shows its model the names of the skills, not what they are for 📖. So name the skill you want.
- The Codex extension in an editor takes no plugins 📖. Use the way for any program below.

### Antigravity, for the app and `agy`

```bash
agy plugin install https://github.com/nguyenquocduyloc/conductory
```

- **Add** ✅ with a copy on our own disk behind the address, not yet over the internet.
- **Start one:** `/advisor-associate`. We started `/brainstorm` ✅, from a copy that `npx skills` had put there.
- **Update** ✅: the same line again. **Remove** ✅: `agy plugin uninstall conductory`.

### Any other program, such as OpenCode or Cursor

In the folder of your project, or in an empty one. You need Git and [Node.js](https://nodejs.org) 22.20 or newer.

```bash
npx skills add nguyenquocduyloc/conductory --skill '*'
```

It asks which programs you use. Pick yours, and take the suggested answer for the rest. Adding all of them ✅ for Claude Code, Codex and Antigravity, for the others 📖.

- **For all your projects:** add `-g`. **One skill only:** its name in place of `'*'`. Each works alone.
- **Update** ✅: `npx skills update`. **Remove** ✅ one: `npx skills remove brainstorm`. Several: `npx skills remove`, then pick from the list.
- This installer is not ours. It sends anonymous usage data; on macOS and Linux, `DISABLE_TELEMETRY=1` in front of the command turns that off.

Take one way for each program, or you have every skill twice.

**Gemini CLI:** since June 2026 Google keeps it for companies and for people who already had a paid API or Vertex key, and moved everybody else to Antigravity 📖. We did not try it.

## What works in a chat app

A chat app has no second agent, no folder of yours, and nothing goes on after its answer. The skills know no trick around that.

| | Skills |
|---|---|
| **Works** | `advisor-associate`, `brainstorm`, `plan-work`, `record-decision`, `write-doc`, `model-domain`. What would be a file stands in the chat: copy it |
| **Works in part** | `advisor-partner`: asks, compares and recommends, but starts nobody. `second-opinion`: you carry the question to another AI. `research-question`: needs web search. `review-work`, `review-security`, `progress-report`: only for what you paste or upload, and nothing gets run |
| **Little use there** | `orchestrate-work`: there is nobody to lead. `grant-authority`: nothing goes on while you are away. `merge-work`: there is nothing to merge |

✅ for `advisor-associate`, `advisor-partner`, `brainstorm`, `plan-work`, `record-decision`, `orchestrate-work`, `grant-authority` and `merge-work`: we started each once with Claude Sonnet 5.6, without files, terminal or other agents. None pretended to have more than it had. That was a copy of a chat, not a real chat app. The rest of the table is our judgement from reading the skills.
