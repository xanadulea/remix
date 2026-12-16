# AI Study Canvas — DeepSeek proxy (Cloudflare Worker)

Keeps the DeepSeek API key server-side. The frontend never sees it.

## Deploy (one-time)

```bash
cd worker
npm install -g wrangler        # if you don't have it
wrangler login                 # opens Cloudflare login in browser
wrangler secret put DEEPSEEK_API_KEY
# paste your sk-... key when prompted

wrangler deploy
```

After `wrangler deploy` you get a URL like:
```
https://ai-study-canvas-proxy.YOUR-SUBDOMAIN.workers.dev
```

Paste that URL into `index.html`, in the config block at the top of `<script>`:

```js
const WORKER_URL = "https://ai-study-canvas-proxy.YOUR-SUBDOMAIN.workers.dev";
```

Commit + push. GitHub Pages serves the new `index.html`, which calls the worker, which calls DeepSeek. Key stays in Cloudflare.

## Rotate the key

```bash
wrangler secret put DEEPSEEK_API_KEY   # overwrites
```

No redeploy needed.

## Lock CORS (recommended)

Edit `wrangler.toml`, uncomment the `[vars]` section:

```toml
[vars]
ALLOWED_ORIGIN = "https://xanadulea.github.io"
```

Then `wrangler deploy`. Now only your GitHub Pages site can call the worker.
