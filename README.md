# VERTICAL PRO – The Ultimate Sports Training

A training app for athletes. Pick your sports, positions and goals, and it builds a personalized 7-week plan. Every exercise has an animated demo and a suggested weight. It also has a guided workout mode with a rest timer, a workout streak, and progress tracking.

**Open it:** https://tylerwaring47-eng.github.io/vertical-pro/

## Put it on your phone
- **iPhone (Safari):** open the link, tap Share, then Add to Home Screen.
- **Android (Chrome):** open the link, tap the menu, then Install app.

After the first visit it works offline.

## AI coach and AI-designed plans
These run on Claude. To turn them on, open **AI coach** on the dashboard and paste your own Anthropic API key (from console.anthropic.com → API keys, after adding a little credit under Billing). The key is stored only in your phone's browser. It is never in backups and is only sent to Anthropic. A coach question costs about 1–3 cents; building a plan about 5–15 cents. Without a key, plans come from the built-in plan builder and everything else still works.

## Your progress
Progress saves automatically in the browser on the device you use. With account sync turned on (see [SUPABASE_SETUP.md](SUPABASE_SETUP.md)), you can create a free account under **Save and sync** on the dashboard and log in on any device to see the same progress. You can also copy a backup code there and restore it on another device.

## Files
Plain HTML, CSS and JavaScript with no build step: `index.html`, `js/`, `icons/`, `manifest.webmanifest`, and `sw.js` (offline support).
