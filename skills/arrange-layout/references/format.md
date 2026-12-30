---
when: You fill in the draft of board.html, or read what the person arranged
checked: 2026-12-30
---
# Draft and result

Copy `assets/board.html` into the project's folder. Replace only the JSON in `<script type="application/json" id="draft">`. **Write every `<` in it as `\u003c`**, so content cannot end the script.

## Draft

- `id` (names the saved file: letters, digits, `.`, `_`, `-`; one per board), `title`, `canvas` (`page` or `sheet`), `blocks`. Optional: `lang`, `rev`, `ui`.
- `rev`: your mark for this draft, new with every draft you hand over. The result repeats it.
- `ui`: your words for the interface, `{…}` kept. All keys with their English: `sed -n '/^const WORDS/,/^};/p' board.html`.
- Longer than 5000 characters of `text`, or 200 of `title` or `name`, is refused.
- Block: `id` (unique), `type`, `text`. Types: `heading text image button list card form menu table own`. `own` has a `name`.
- `text` lines are list and menu entries, form fields (`[Send]` is a button), table rows (cells split by `|`), or a card's title then body.
- `image`: `src` is a relative path or `data:image/…`; web addresses are not loaded.
- `page`: `desktop` (12 columns) and `phone` (4), each `{column,row,span,rows}` counted from 1. A row is 44 px. Omitted places are stacked.
- `sheet`: `size` `{w,h}` in mm (A4 210×297, A5 148×210), `grid` (mm, default 1); blocks have `x y w h z`.
- Resizing a block does not change its letter size. Whoever wants bigger type says so in the note.

## Result

The person saves `<id>-layout.json` into the project folder, or pastes it in the chat. They can rename it, so confirm the file's name.

**Before you build:** `id` and `rev` must be those of your present draft. Another `rev` means an older draft: settle the differences first, for example by loading the result into the present board, which says so or refuses.

- `changed` is what the person really touched. **Untouched does not mean approved.**
- `pushed` (pages, per view): blocks whose place the page chose while making room, not the person.
- `keep: true`: keep this block exactly like this. `note`: their wish.
- `text` and `name` appear only if changed or added. Take the others from the draft.
- `hidden` blocks are unwanted, not deleted from the draft.
- `order` is the reading order, worked out by the board and ignored on loading.
- `draft` is the board's fingerprint of the draft. A result you write by hand may leave it out; then only what `changed` names is applied.

Page:

```json
{"format":"arrange-layout","version":1,"id":"shop","draft":"9f2c01ab","rev":1,"canvas":"page",
 "blocks":[{"id":"title","type":"heading",
   "desktop":{"column":1,"row":1,"span":8,"rows":2},
   "phone":{"column":1,"row":1,"span":4,"rows":2},
   "hidden":false,"note":"bigger","keep":false,"text":"Fresh bread"}],
 "order":{"desktop":["title"],"phone":["title"]},
 "pushed":{"desktop":[],"phone":[]},
 "changed":[{"id":"title","what":["desktop","note","text"]}]}
```

Sheet:

```json
{"format":"arrange-layout","version":1,"id":"flyer","draft":"51d0e77c","canvas":"sheet",
 "size":{"w":148,"h":210},
 "blocks":[{"id":"logo","type":"image","x":10,"y":12,"w":40,"h":30,"z":1,
   "hidden":false,"note":"","keep":true}],
 "order":["logo"],
 "changed":[{"id":"logo","what":["place","keep"]}]}
```

`what` can hold `added`, `text`, `name`, `hidden`, `note`, `keep`, `desktop`, `phone`, `place`, `z`.
