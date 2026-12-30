---
when: You add edit-layer.js to a copy of a page, or read what the person changed
checked: 2026-12-30
---
# The edit layer and its result

## Add it

Work on a **copy**: plain HTML with sample data and the calls to the backend cut out. Put `assets/edit-layer.js` beside it and make this the first script in `<head>`:

```html
<script src="edit-layer.js"></script>
```

The person opens the file by double-click, at a computer (made for 1200 px and wider). Mark what they should move with `data-edit="name"`; without marks any element can be chosen. Marks and `id`s make the parts easy to find again after the page changes.

Give parts that repeat, such as cards the backend makes, a common `data-edit-group="card"`, which marks them too: they need no `data-edit` of their own. The person then says whether a change covers this one, some or all: once for its place and looks, and once more for its words, which are never carried over with the rest. Unmarked rows of alike siblings are asked about too, with "this one only" preselected.

Optional settings, anywhere in the page (write every `<` in it as `\u003c`):

```html
<script type="application/json" id="edit-layer">{"id":"shop","rev":1,"title":"Home page","lang":"vi",
 "ui":{},"names":{"hero":"Big picture"},"views":{"desktop":1280,"phone":390}}</script>
```

- `id`: letters, digits, `.`, `_`, `-`; names the saved file. Default: the page's file name; for `index.html`, its folder's name.
- `rev`: your mark for this copy. A new one starts with no kept work.
- `views`: widths in CSS pixels, or `[width, height]`. Default 1280×800 and 390×844. Add `"tablet":768` if it matters; the person can also switch it on.
- `picture`: a page whose body holds only one inline `<svg>` is a picture, with one view in the SVG's own size. `true` or `false` overrides.
- `underlay`: the flat original of a rebuilt picture, a file beside the page or a `data:image/` address. The person can lay it half transparent over the parts to compare.
- `names`: by mark, selector or group. `ui`: single words of the interface to replace.

**Another language:** put the words file beside `edit-layer.js` and add its line, anywhere in the page. `ui` in the settings wins over it.

```html
<script src="words-vi.js"></script>
```

[words-vi.js](../assets/words-vi.js) is the whole Vietnamese set. For another language copy it, translate the words, keep the keys and `{placeholders}`, and set `lang`.

## Result

The person saves `<id>-layout.json`, or pastes the result in the chat. Look for the file in the page's folder; not there, ask where they saved it, and do not search their whole disk. They can rename it, so confirm the file's name, and that `id` and `rev` are those of your present copy.

```json
{"format":"edit-layer","version":1,"id":"shop","rev":1,
 "page":{"saved":"2026-12-30T09:15:00","hash":"5f0c1a9e"},
 "views":{"desktop":{"width":1280,"height":800,"parts":[
   {"name":"hero","selector":"[data-edit=\"hero\"]","quote":"Fresh bread",
    "set":["position","note"],"from":{"x":32,"y":120,"w":600,"h":80},"to":{"x":48,"y":120,"w":600,"h":80},
    "distance":{"x":16,"y":0},"note":"bigger"}]}},
 "comments":[{"view":"desktop","shape":"rect","x":40,"y":300,"w":200,"h":120,"text":"A map here",
   "touches":[],"near":["hero"]}]}
```

- `name` is for people, in the interface's words; find the part by `selector` and `quote`.
- Only what changed is listed. **Untouched does not mean approved.** `set` says what the person changed: `position dimensions size color background hidden order text note keep`, and `copy` and `inside` for a copy.
- `from` and `to`: what the browser renders at that view's width, in CSS pixels from the top left of the page (of the picture). Compare with `getBoundingClientRect()` plus the scroll. `to` is what they saw, also where new words moved other things.
- A part inside a moved part moves along: its `from`, `to` and `distance` include that move. Its own share is its `distance` minus that of the nearest listed part around it (for a copy, around its source); adding both moves it twice. `distance` under `inside` is own share already.
- Parts inside a moved part are not listed unless changed themselves.
- `size` is the letter size. `order` is a `z-index`; in SVG, steps among the neighbours. `keep`: keep this part exactly like this.
- `page.saved` is when the copy's file was last saved, in local time: compare it with the file (`stat`); a difference means the work was made on another version.
- `set` with `copy`: a part the person duplicated, a **wish** that is not in the source. `copyOf` names the original; place, size and words are what to build.
- `inside` on a copy: how parts within the source differed when the copy was made. Build the copy as the source's own markup with these applied, even where the source itself has since been changed back. Each entry finds its part within `copyOf` by `selector` and `quote` and holds only what differs from the source: `text`, `distance` (moved within the copy), `w`, `h`, `size`, `color`, `background`, `hidden`, `order`. `add` is a further copy of that part inside the copy, and `inside` may nest.
- `group` on a repeated part: `number` is the one that was changed, from 1 in page order. `scope` is whom the place and looks cover: `one`, `some` (see `which`) or `all`; `words` holds the same (`scope`, `which`, `say`) for changed words. `say` is the person's own words and outranks `scope`. Give each covered part the same change and the same own share of `distance`, not the same place. Without `words.scope` of `some` or `all`, change the words of that one part only, also when `scope` is `all`.
- Several parts moved together have one entry each.
- `text`, `note` and `keep` hold for every view; the rest for its view only.
- Comment blocks are no part of the design. Arrows and lines also have `start` and `end`. `touches` and `near` name the parts under and beside the block as they stood when it was drawn, moved or resized; a result without them, or from another version of the page, gets them when it is loaded. They are not rewritten later, so a named part may since have been moved, hidden, reworded or, for a copy, removed: check it against `parts`. A block does not follow a box that scrolls inside the page.

Put the changes into the source in the source's own way (margins, grid, order), then measure against `to`. A result loaded into a changed page applies what still fits, by selector and words, and lists the rest.

## What the layer cannot do

- **Network:** from its line on, the browser refuses `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon` and form posts, and the layer shows a warning. It cannot stop or show: calls made before its line, links and `location` changes by the page's scripts, `window.open`, and addresses of images, styles, scripts, fonts or frames, which can carry data too. A service worker or WebRTC can also pass. Cut the calls out of the copy; the warning is a net, not the fix.
- The page's own scripts run as they would without the layer. The person edits a still picture of the page as it was after loading, the same for every view: what a script arranges for one width only, shows on scrolling or types into a field may differ. Plain HTML and CSS are safest.
- Words can be changed only where there is text and inline formatting, with no marked or edited part inside. Changed words lose inline formatting.
- Contents of shadow roots and of frames cannot be chosen.
- Kept work lives in the browser under the file's path, `id` and `rev`. Moving the file leaves it behind: the saved file is the safe copy.
