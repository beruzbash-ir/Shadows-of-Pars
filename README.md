<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/fffb5ddf-b37c-4788-93ed-c064577b1abf

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`


## Bundled offline narration

Persian narration clips are shipped inside `public/audio/narration` and are mapped by
`manifest.json`. The game plays these assets locally; players do not need to import or
download a separate voice-pack file. The current pack is intentionally partial, and
missing lines continue through the game's existing fallback narration/subtitle path.

To merge a later `shp-voice-pack-v1` JSON pack into the bundled assets, install `ffmpeg`
and run:

```bash
npm run voice:import -- ./path/to/voice-pack.json
```

The importer converts WAV clips to compact 24 kHz mono MP3 files, preserves existing
entries, and updates the manifest. Use `--force` after the JSON path only when an
existing clip should be replaced.
