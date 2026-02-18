# Video KeepAlive Extension

## What it does
- Works across many learning platforms (LinkedIn Learning, Udemy, Coursera, Skillshare, etc.).
- Patches visibility/focus checks early at page start.
- Auto-resumes paused media for both `<video>` and `<audio>`.
- Click extension icon to toggle ON/OFF globally.

## Install in Chrome
1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder: `video-keepalive-extension`.

## If already installed
1. Go to `chrome://extensions`.
2. Click **Reload** on `Video KeepAlive`.
3. Refresh your learning page.

## Standalone script (without extension)
Use `universal-learning-keepalive.js` in either mode:
- Tampermonkey: create a new userscript and paste file contents.
- DevTools Console: paste and run on the course page.

File: `video-keepalive-extension/universal-learning-keepalive.js`

## Notes
- Some platforms enforce server-side anti-background checks; no client script can bypass all of those.
- Start playback once manually if browser autoplay policy blocks resume.
