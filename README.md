# A little celebration for KUMKUM

A four-chapter birthday experience, built with HTML, CSS, and vanilla JavaScript. Open `index.html` in a modern browser. No installation or build is needed.

The page opens with an **interactive, edge-to-edge rose**, formed from glowing words over 20 seconds. You can open the surprise at any time. Move the mouse anywhere across the scene to tilt the flower; drag to move the flower in any direction. Hold Shift while dragging to rotate; pinch, use the zoom buttons, or scroll to inspect its lettering. Click the percentage to reset position and zoom. On touchscreens, drag provides direct control. Choose **Open your surprise** to enter the password, or press Escape to return to the birthday page. Controls remain available in the opening. Reduced-motion preferences disable hover tilt and automatic movement.

## The experience

1. **The rose** — a shaded rose with layered, cupped petals and multilingual text inspired by [the reference short from @codingwithmoji](https://www.youtube.com/shorts/ynjXF4rRyAY). It uses 7,989 phrase instances in 16 languages, sampled onto curved petals, a stem, and leaves. Scroll over the flower, pinch with two fingers, or use the **− / +** buttons to zoom from **60% to 24000%**. Mouse wheel zoom follows the pointer without requiring any modifier key. Dragging moves the flower at every zoom level. At high zoom, text is rendered at its actual display resolution and overlapping background phrases are omitted to keep individual characters legible. Drag or use arrow keys to pan above 300% zoom; below that, drag rotates. **Shift + Left / Right** always rotates. Click the percentage or press **0 / Home** to reset the view. With the canvas focused, **+ / −** zoom; browser zoom shortcuts are preserved. Swipe outside the canvas to scroll the page on a phone. Replay the opening, pause, enter full screen, or download a PNG. Manual interaction also exits the automatic opening.
2. **For you** — a birthday portrait and a personal letter from Ritesh.
3. **A wish** — an illustrated cake with candles you can extinguish and relight, plus confetti.
4. **Memories** — eight photo notes, shuffle, and a keyboard-accessible photo viewer.

This is an original interpretation of the text-rose effect, not a copy of the video's code, audio, or exact 117-language composition. No soundtrack is bundled.

## Personalize

Edit `config.js` to change the recipient, sender, date, letter, and photo notes. The displayed birthday is `29 July`, taken from the original project; the old fixed year has been removed.

The password prompt accepts `Kumkum`, `KUMKUM`, or other capitalization, ignoring surrounding spaces. Change `password` in `config.js` to customize it. It is a playful reveal, **not authentication**; every chapter remains directly accessible.

Photos use the original ImageKit account. Those remote images did not load during the browser check, so the site displays a rose placeholder while keeping the notes readable. To use your own photos, put them in an `images` directory and add `src` to the relevant entry:

```js
{ src: 'images/memory-01.jpg', note: 'A favourite little moment.' }
```

Google Fonts are optional; system fonts are used if unavailable. The rose, cake, controls, icons, and letter work offline. Original photography must be supplied locally for a fully offline photo experience.

## Files

- `index.html`, `home.html`, `second.html`, `third.html`: original entry URLs, now sharing one implementation.
- `app.js`: page content, dialogs, photo navigation, and celebration interactions.
- `rose.js`: procedural geometry, text sprites, canvas rendering, and image export.
- `styles.css`: responsive layouts and visual design.
- `config.js`: personalized content.
- `favicon.svg`: local icon and image fallback.

## Accessibility and performance

Native dialogs support Escape and focus containment. Buttons and links work with a keyboard. Status changes are announced, images have alternative text, and navigation identifies the current chapter. Reduced-motion preferences disable automatic rose movement and confetti. Animation pauses when its canvas is out of view or the browser tab is hidden. Device pixel ratio is capped at 2, and phrase textures are cached.

## Checks

```sh
node --check app.js
node --check rose.js
node --check config.js
node --test tests/rose.test.cjs
```

For an optional HTTP preview, run `python -m http.server 4173` from this folder and open `http://localhost:4173`. Any static hosting provider can serve the folder as-is.

## Phone controls

Drag with one finger to move the rose. Pinch around the area you want to inspect, move two fingers to pan, or twist two fingers to rotate. Double-tap the canvas or tap the percentage to reset. The phone toolbar uses two rows with 44-pixel touch targets and safe-area spacing. The password field uses 16-pixel text to avoid automatic input zoom on iPhones.

## 360° rose viewer

Tap **360°** on the toolbar to switch dragging from moving to rotating. Drag horizontally to turn around the flower and vertically to inspect its top and underside, with unrestricted full turns on both axes. Tap **Move** to switch back. On PCs, Shift + drag also rotates on both axes. Zoom reaches **240× (24000%)**, with native text rendering for close inspection. Petal and leaf surface normals drive directional lighting as the rose turns.

## Celebration effects

The rose has gently moving petals and glowing words in 16 languages. The Pause button freezes their animation, and reduced-motion preferences show static effects. The birthday chapter adds a personalized greeting, floating balloons, a gently animated portrait, three birthday wishes, and confetti on arrival or when opening the letter. Use the birthday magic button to celebrate again. Decorative elements do not intercept touch or mouse input.

## Word-by-word flower generation

On arrival the entire flower is generated from the bottom upwards over 20 visible seconds. Glowing words trace a heart and peel away in pairs to form the stem. Two streams of words feed the leaves and the flower, starting at the center and working outward. The edges of petals and leaves grow continuously between word arrivals. The camera does not zoom automatically and there is no bud-opening animation. Pause freezes generation; reduced-motion settings display the complete rose immediately. Explore the rose restarts generation. Zoom, movement, rotation and the birthday password remain available throughout.
