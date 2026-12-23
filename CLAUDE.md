# Garage Gym: guidance for changes

Workout tracker used on a phone. Static, no build step. `README.md` lists the features.

- **`main` is the real one.** Work from it. Until Jason switches GitHub Pages to `main` (Settings, Pages, Branch), the live site is still built from `ccr-5dc7d25b-nesliq`, so push the same commit to both.
- **Ask first.** Anything that changes how the site looks or works is shown to Jason as a plain before-and-after, and waits for a yes. Tests, notes and fixes nobody sees can go ahead.
- Australian spelling. Plain words, no Oxford comma.
- This repository and its website are public: no student information, passwords or private details.
- **All workouts live only in the phone's browser** (`garage-gym-v1`). New fields only ever get added, with a default in `load()`. Data that can't be read is copied to `garage-gym-v1:unreadable` before the app starts fresh.
- Bump `APP_VERSION` in `app.js` and every `?v=` in `index.html` together. Phones use it to pick up the new version.
- Rehab exercises never count towards records or "go up" suggestions. Don't write medical advice.
- Equipment: cable stacks, bench, pull-up bar, dip bars and Smith bar. No plates.

## Before publishing

`node --test tests/*.test.js` checks records, one-rep max, suggested weights, saving, importing and the version numbers.
