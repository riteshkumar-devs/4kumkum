# Editing Kumkum’s birthday site

Start in [the birthday settings](assets/js/config.js). Save your changes, refresh the page you are editing, and use the table below to jump straight to it.

| To change | Open | Look for |
| --- | --- | --- |
| Name, sender, date, or reveal password | [config.js](assets/js/config.js) | `name`, `sender`, `date`, `password` |
| Words blended behind the rose | [config.js](assets/js/config.js) | `roseDedication`. Each quoted item goes on its own line. An empty list hides the lettering. |
| Birthday portrait | [config.js](assets/js/config.js) | `portrait`. Use a local image path or a full image URL. |
| Birthday letter | [config.js](assets/js/config.js) | `letter`. Each quoted item is a paragraph. |
| Scrapbook photos and notes | [config.js](assets/js/config.js) | `photos`. The site shuffles the cards into overlapping piles on entry and on every shuffle. |
| Spoken-style intro messages and final greeting | [opening/index.html](opening/index.html) | Find the exact words you see on screen. Names and dates written in these sentences are edited here too. |
| Intro timing | [opening/main.js](opening/main.js) | `animationTimeline` controls the reveal, countdown, and final link. |
| Chapter headings, wishes and buttons | [app.js](assets/js/app.js) | Search for the exact displayed words. The `views` object contains the four page layouts. |
| Fonts and colors | [styles.css](assets/css/styles.css), [effects.css](assets/css/effects.css) | The top of `styles.css` defines `--serif`, `--sans`, `--bg` and `--pink`. Search for “Foil lettering” in `effects.css` to change the title gradient. |
| Rose lighting and dedication opacity | [rose.js](assets/js/rose.js) | `drawDedication` controls the canvas font, spacing, color, and transparency. `phrases` contains the translations used in the petals. |
| Candles and glow | [candles.js](assets/js/candles.js), [styles.css](assets/css/styles.css) | `blow(strength)` controls the group size. The remaining fraction sets `--candlelight` on the cake scene. |
| Fireworks and audio | [firework-score.js](assets/js/firework-score.js), [sound.js](assets/js/sound.js) | The score sets launch times. Sound playback uses the WAV files in [audio](audio/). |

## Add a memory

1. Put your photo in `assets/images/`, for example `memory-21.jpg`.
2. Add one entry inside the `photos` list, before its closing bracket. A comma separates each entry.

```js
{ src: 'assets/images/memory-21.jpg', note: 'Write what you remember about this day.' },
```

For a text-only card, use a title and note.

```js
{ title: 'A birthday wish', note: 'Write your wish here.' },
```

The existing `file` entries use filenames from the original ImageKit account. Use `src` for your own image paths. The memory viewer uses the list length automatically.

## Change the rose message

The default is `roseDedication: ['I', 'LOVE YOU', 'Kumkum']`. Use short lines so the lettering stays readable on a small phone. The three lines stretch across the rose canvas in bold Georgia, with the middle line in bold italic. The message fades as you zoom in to read the individual petals.

The handwritten opening asides use Caveat. Their size and the animated underline are in `opening/birthday-background.css`. The scrapbook’s pile size, offsets, and tilt are set by `arrange` in `assets/js/app.js`.

To switch the heading font, update the Google Fonts stylesheet link in the four root HTML pages and in `opening/index.html`, then update the font family in the shared styles for the chapter titles. The canvas dedication has its own bold font in `drawDedication`. The website uses Georgia if the display font cannot load.

## Preview your edits

- Open `index.html` for the introduction, `index.html?flower` on your local server for the rose, `home.html` for the birthday letter, `second.html` for the candles, or `third.html` for the scrapbook.
- For a local server, run `python -m http.server 4173` in this folder and open `http://localhost:4173`. On a phone, use the HTTPS site to test microphone access.
- Run `node --test tests/rose.test.cjs` for the rose tests. On Windows with Chrome installed, `node scripts/render-preview.cjs check` checks all four chapters, `mobile-layout` checks the phone intro and toolbar, and `candles` checks gentle and strong simulated puffs.

## Publish the timed release on Cloudflare Pages

The public countdown runs until **27 December 2026 at 00:00 Asia/Kolkata** (26 December at 18:30 UTC). The Cloudflare Pages Worker checks server time before serving any birthday page, photo, script, or audio file. Visitors at the countdown automatically enter the website at release. Local HTML files still open normally for editing.

1. From the project folder run `node scripts/build-pages.mjs`. This produces the **cloudflare-dist** folder with the site, a root `_worker.js`, and an all-path `_routes.json`.
2. For **Pages Direct Upload**, upload that generated folder with the Cloudflare Pages dashboard. For a Git-connected Pages project use build command `node scripts/build-pages.mjs` and output directory `cloudflare-dist`. Rebuild after editing any source files. [Cloudflare Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
3. In the Pages project select **Settings → Runtime → Fail open / closed → Fail closed** before sharing the URL. This keeps static files inaccessible if the free Functions allowance runs out. Ensure custom cache rules respect the gate’s `no-store` responses. [Cloudflare Functions routing](https://developers.cloudflare.com/pages/functions/routing/)
4. Visit the Pages URL in a private tab before release. The root should show the countdown. Direct requests for `/home.html`, `/assets/js/config.js`, and your local photo URLs should return the countdown, a redirect, or an unavailable response. If any returns the surprise, check the build output and routing before sharing.
5. For search indexing, submit `https://YOUR-PAGES-DOMAIN/sitemap.xml` in Google Search Console after publishing. The sitemap expands from the countdown to the chapters at release.

The gate applies to this Pages deployment. Earlier public Render deployments, public GitHub files, older preview deployments, and externally hosted photos have their own access settings. Restrict those separately if the surprise should be private everywhere. Previously downloaded copies can still be viewed.

| To edit | File |
| --- | --- |
| Release instant | `cloudflare/release.mjs` → `releaseAt`. Include the UTC offset and update the human-readable date in the countdown and release tests. |
| Public countdown design, message and share preview | `cloudflare/countdown.html`. The timer uses server-supplied time and checks again on return to a tab. |
| Post-release search titles and descriptions | The head of each of the four root HTML pages. |
| Verify the exact unlock boundary and automatic refresh | `node --test tests/release.test.mjs`. Tests simulate midnight locally. |
