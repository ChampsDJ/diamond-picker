# Find Your Ring 💍

A step-by-step picker for designing a diamond engagement ring. Choose a shape, setting, metal and stone, watch the ring take shape as you go, then send the finished wishlist.

**Live site:** https://champsdj.github.io/diamond-picker/

![Find Your Ring](og-image.png)

## What it does

- Walks through 10 steps: shape, setting, prongs, metal, carat, color, clarity, cut, extras (ring size and notes) and summary.
- Draws the ring as SVG from the current picks, including a to-scale view on a finger for carat size.
- Blocks combinations jewelers don't usually make, such as six prongs on a princess cut, and corrects earlier picks if a later change makes them incompatible.
- Suggests good-value choices and lists notes to raise with the jeweler.
- Saves progress in the browser, so you can close the page and come back.
- Lets you send, copy or print the summary.

## How it works

| Path | Purpose |
|---|---|
| `index.html` | The whole site: markup, styles and plain JavaScript. No dependencies or build step. |
| `worker/worker.js` | Cloudflare Worker that receives the picks and opens a GitHub issue with them. |
| `worker/wrangler.toml` | Worker settings: target repo, allowed origins and rate limit. |

The Worker keeps the GitHub token out of the page and means the sender doesn't need a GitHub account. It only accepts requests from the allowed origins, and limits each visitor to 5 sends per minute.

> **Privacy:** submissions become issues in the repo set in `wrangler.toml`. If that repo is public, so are the picks and notes. To keep them private, point `GITHUB_REPO` at a private repo that the token can access.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```sh
npx serve .
```

Everything works locally except sending, because the Worker only accepts requests from the live site. To test sending, add your local address to `ALLOWED_ORIGINS` and redeploy the Worker. Test sends create real issues.

## Deploy

**Site:** GitHub Pages serves the root of `main`, so pushing to `main` publishes it.

**Worker:** you need a Cloudflare account and a fine-grained GitHub token with read and write access to Issues on the target repo.

```sh
cd worker
npx wrangler deploy
npx wrangler secret put GITHUB_TOKEN
```

## Make it your own

1. In `worker/wrangler.toml`, set `GITHUB_OWNER`, `GITHUB_REPO` and `ALLOWED_ORIGINS` (the site's origin only, with no path).
2. Deploy the Worker, then set `RELAY_URL` in `index.html` to its address.
3. In `index.html`, change the personal wording: the note in `welcomeHTML()`, and the name in the send button and messages.
4. Update the `og:url` and `og:image` links at the top of `index.html`.

The ring options and their descriptions are in the data section at the start of the script. The compatibility rules are there too, and `sanitize()` applies them.
