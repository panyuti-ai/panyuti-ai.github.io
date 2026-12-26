# The Moon

The source of [panyuti-ai.github.io](https://panyuti-ai.github.io), a small house on the Moon that you walk through yourself.

There are no bought or downloaded 3D models in here. The shapes, their surfaces and the sounds are made by the code in `src/`, and [three.js](https://threejs.org) draws them. The two animals and your space suit are made by the code in `pets/` and `suit/`, and the laptop, the plants, the record player and the other small things in the house by the code in `things/`, in [Blender](https://www.blender.org). Only the pictures of the Earth and the Milky Way, the places of the stars and the letters come from somewhere else, see [`src/licenses.txt`](src/licenses.txt).

## Add a fix

Change one file, [`moon/facts.json`](../moon/facts.json), and put the new fix at the top of `"fix"`. Nothing has to be built.

```json
{ "repo": "kubernetes/kubernetes", "pr": 123456, "short": "What was wrong, in one sentence.", "when": "3 January 2027", "fix": 3, "test": 68 },
```

- `when` is the day it was merged. Without it, the fix counts as "in review".
- `fix` and `test` are lines of code and lines of tests.
- For a project that is not in the list yet, add `"name": "Kubernetes"`, `"what": "runs containers across many machines"` and `"stars": "128k"`.

The page then has one more lamp outside, one more line in "Things I made" and in the text version, and all the numbers follow.

The other fixes also tell the whole story: `q` is the question, `cause` why it broke, `did` what I changed, `bad` and `good` before and after, `code` the lines that matter. All of that can be left out.

The next build also writes the new fix into `index.html`, for visitors without JavaScript and for search engines, and sews one more stitch into the icon.

## Write more about a fix

A write-up is a page of its own, in plain HTML. Copy [`kueue-20824.html`](../kueue-20824.html), change the words, and put the name of the new page into `moon/facts.json`, as `"more"` of that fix. For its pictures, add a view to `photos.mjs` and run `node photos.mjs` with the name of that view. It goes to the lamp of that fix, takes them, and tells where the light is, for `--x` and `--y` in the page.

Then run `npm run build`. It puts the two lamps beside this one at the end of the page, the new one at the end of theirs, and the page into `sitemap.xml`.

## Change something else

This needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install      # gets three.js, which draws, esbuild, which packs the code, and resvg, which turns the icon into a picture for phones
npm run build    # writes ../index.html, the icons and ../moon/, and fills in the end of every write-up
npm start        # shows it on http://localhost:8080
npm test         # opens the real page and plays with it, about half an hour
```

The tests also need [Playwright](https://playwright.dev) with its Chromium.

## What is where

| | |
| --- | --- |
| `src/data.js` | every sentence that is not about a fix |
| `src/house.js`, `yard.js`, `field.js`, `pods.js`, `me.js`, `land.js` | the shapes |
| `src/real.js`, `rack.js` | the things you look at from very near: tea, the glass ball, bubble tea, the very small data centre |
| `src/things.js` | the small things that were made in Blender |
| `src/ground.js`, `terrain.js`, `sky.js`, `stage.js` | craters, stars, the Earth, light and shadow |
| `src/player.js`, `mouse.js`, `outdoors.js`, `rover.js`, `games.js`, `helm.js`, `stars.js` | walking and the things to do |
| `src/pets.js`, `pet.js`, `moves.js`, `fur.js`, `looks.js` | Mocha and the puppy: who comes along, what they do, how they move, their fur |
| `src/suit.js`, `visor.js`, `air.js` | you: the suit that throws your shadow, how it walks, and how the golden visor shows you |
| `src/panels.js`, `term.js`, `ui.js`, `page.html`, `style.css` | everything you can read |
| `src/entry.js`, `first.js`, `warm.js` | the first seconds: the view on the loading screen, its number, and what the graphics card has to get ready |
| `src/pace.js`, `again.js` | what happens when the graphics card is too slow, or gives up |
| `icon.mjs` | the icon, a patch with one stitch for every merged fix |
| `album.mjs` | the photos in the laptop, taken on this Moon |
| `photos.mjs` | the pictures of the write-ups and of `404.html`, taken on this Moon |
| `window.mjs` | the pictures and the stars of the loading screen. They are the view from the window, so take them again when that view has changed |
| `data/` | pictures, star places, and light that was worked out before |
| `light/` | works that light out again. Only needed after a shape or a lamp has moved |
| `pets/` | makes the two animals in Blender. Only needed to change how they are built |
| `suit/` | makes your space suit in Blender, with real folds in its cloth. Only needed to change how it is built |
| `mac/` | makes the laptop in Blender, the signs on its desktop, and the mountain behind them: Yushan, from real heights. Only needed to change how they look |
| `things/` | makes the small things in the house in Blender, and paints them. Only needed to change how they look. After that, work out the light again |
| `test/` | the tests |
