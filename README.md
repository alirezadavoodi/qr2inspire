# QR2Inspire

Scan the QR code, get a random piece of inspiring content (talk, speech, short film or song) tied to the keywords in `content.json`. Ratings at the end tilt future picks.

- `index.html` — the scan-and-play page (YouTube IFrame player, weighted random pick, 👍/👎 rating)
- `content.json` — the content pool (spoilers!)

## Meditation QR
- `meditate/` — same player, separate pool (`meditation.json`) and separate history/preferences
- `qr/meditate.png|svg`, `poster/scan-to-breathe-*.pdf`

## Reflection QR
- `reflect/` — daily question (growth, hope, resilience, positivity), voice or written answer, matching quote and date
- Saved by the sheet script (v3): row in the `reflections` tab, voice file in Drive folder "QR2Inspire reflections"
- `qr/reflect.png|svg`, `poster/scan-to-reflect-*.pdf`
