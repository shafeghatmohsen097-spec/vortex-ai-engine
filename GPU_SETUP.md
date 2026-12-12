# External GPU image engine

The server supports an optional external GPU inference endpoint.

Set these environment variables on the host running this Node.js server:

- `GPU_IMAGE_API_URL`: Full HTTPS URL of the GPU service's image-generation POST endpoint.
- `GPU_API_TOKEN`: Optional bearer token. Keep it secret; never commit it to GitHub.

The endpoint receives JSON:

```json
{ "prompt": "A cinematic mountain landscape", "width": 512, "height": 512 }
```

It may return either raw image bytes with an `image/*` content type, or JSON containing one of:
- `image` (base64 or data URL)
- `dataUrl` / `data_url`
- `result.image`
- `result.dataUrl`
- `output.image`
- `images[0]`

For base64 JSON responses, optionally include `mimeType` or `mime_type`.

When configured, `POST /api/image` tries the GPU endpoint first. If it fails and Cloudflare credentials are configured, the server falls back to Cloudflare Workers AI. Without either provider, the request returns a clear error.

`GET /api/health` reports `gpuImageEngine: "configured"` when the URL is present. This confirms configuration only; it does not prove the remote GPU is reachable.

**Important:** This code does not provision a GPU. The URL must point to a separately hosted service that actually runs inference on a GPU.
