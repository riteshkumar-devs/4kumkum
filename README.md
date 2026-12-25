# A birthday celebration for Kumkum

Open `index.html` to start the introduction, or choose **Skip to flower** to explore the rose. The site uses plain HTML, CSS, and JavaScript. It runs directly from the folder or on a static host.

## The experience

1. The animated messages lead into a countdown and fireworks. Tap **Enable sound** to hear the fireworks and the looping birthday theme.
2. Glowing phrases in 16 languages form the rose over 20 seconds. Drag to move it, scroll or pinch to zoom, and select **360°** to rotate. Choose **Open your surprise** and enter Kumkum’s name to continue.
3. The birthday page contains the portrait, birthday wishes, and personal letter.
4. The cake page lets you blow out the candles. The memories page has 20 cards to move and open.

## Folder guide

| Location | Contents |
| --- | --- |
| `index.html`, `home.html`, `second.html`, `third.html` | Rose, birthday, cake, and memories pages |
| `opening/` | Intro sequence with its own timeline and styles |
| `assets/js/` | Personalization, page interactions, rose rendering, sound, and effects |
| `assets/css/` | Shared layouts, celebration effects, and intro dialog styles |
| `assets/images/` | Shared SVG stickers and rose fallback icon |
| `audio/` | Locally synthesized music and firecracker tracks |
| `media/` | Video preview player and locally generated recordings |
| `scripts/` | Audio generator, video recorder, and browser checks |
| `tests/` | Rose interaction and project checks |

## Personalize

Use the [editing guide](EDIT-README.md) for copyable memory examples and the exact settings for the rose dedication, fonts, colors, candles, and intro messages.

Edit `assets/js/config.js` to change the recipient, sender, birthday, letter, photos, and reveal password. The password accepts any capitalization and serves as a playful reveal. Photo URLs may point to a remote host or a local file such as `assets/images/memory-01.jpg`. The opening’s personal messages live in `opening/index.html`.

The original intro timeline loads GSAP from a CDN. Remote photos and fonts also require a connection. The rose and both soundtracks are local assets.

## Cloudflare Pages countdown

Build with `node scripts/build-pages.mjs` and upload `cloudflare-dist` to Pages. Set **Fail closed** in the Pages runtime settings. See the [timed-release instructions](EDIT-README.md#publish-the-timed-release-on-cloudflare-pages).

## Development

Run commands from the project folder. Use `python -m http.server 4173` for a local HTTP preview, or deploy the folder using the existing Render static-site configuration.

- `node --test tests/rose.test.cjs` runs the automated suite.
- `node scripts/render-preview.cjs check` exercises all four chapters using locally installed Chrome on Windows.
- `node scripts/render-preview.cjs audio` checks the fireworks-to-music transition.
- `node scripts/create-audio.cjs` regenerates both WAV files.
- `node scripts/render-preview.cjs video` records the local HD preview. Generated WebM recordings and browser-check artifacts are ignored by Git.
