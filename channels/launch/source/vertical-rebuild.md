# Rebuild the Reel and Stories

Keep the directory structure of the full brand ZIP. From its top-level folder or the repository checkout, run the following with Python 3.10+, Pillow, Playwright for Python, Chromium, and FFmpeg with libx264 installed.

```sh
python3 channels/launch/source/build_vertical.py --out ./vertical-proof
```

For Python dependencies, use `python3 -m pip install Pillow playwright`. The script uses a local Chromium binary from `PATH` or `CHROMIUM_PATH`. If neither is available, install Playwright’s Chromium with `python3 -m playwright install chromium`. Browser capture reads the included renderer locally. Allow about a minute for software rendering, depending on your machine.

The source file contains the Armenian copy, text positions and colors. In `build_reel`, the width timeline and camera angle control the nine-second motion. In `build_stories`, the layout and caption for each still can be edited independently. The generator uses the shared source fonts and wordmark, `storefront/public/assets/soft-edge.webp` and `storefront/public/band-renderer.js`. Captured frames stream directly to FFmpeg.

The command creates one 1080 × 1920 H.264 video and three 1080 × 1920 JPEGs. Omit `--out` to replace those four assets in `channels/launch/vertical/`. Standardize Chromium, Pillow and FFmpeg versions when pixel-identical exports are needed. [Overlay transcript and sticker placement](../vertical/production.md)
