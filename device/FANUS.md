# Fanus (فانوس) — bedside device

Screenless bedside companion for QR2Inspire. Chosen direction: **the Lantern** (8 cm wooden cube).

## Interaction
- One big button: press = play/pause, hold = skip
- Morning (≈5 AM–noon): inspiration pool, normal volume
- Evening (≈8 PM on): meditation pool, lower volume, gentle fade-in, auto-off at the end
- 👍 saves a like and keeps playing; 👎 saves a dislike and skips
- Light bar: amber = morning, teal = night, slow pulse = paused, flash = rating saved, off after night meditation
- Ratings go to the same Google Sheet as the web pages; one-time Wi-Fi setup, no phone after that

## Draft parts (~$30–40)
- ESP32-S3 (or Raspberry Pi Zero 2 W if Spotify is the source)
- MAX98357A I2S amp + 40 mm 3 W speaker
- 24–30 mm main button, two 12 mm buttons, rotary volume knob
- Addressable LED strip behind frosted acrylic
- USB-C power
- Shell: 6 mm plywood/oak cube, slatted speaker side

## Open decision
Audio source: YouTube audio can't be streamed by a homemade device under YouTube's terms. Options: creator podcast feeds (e.g. Hosein Aura's podcast), Spotify Premium, or owned/permitted audio files.
