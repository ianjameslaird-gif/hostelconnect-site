# Hostel Connect 

Clickable front-end prototype for **Hostel Connect**, a social network for people staying in hostels (chat, photos, ideas and meetups). It is **not** a booking platform.

- Live site: https://hostelconnect.org/ (also served at https://ianjameslaird-gif.github.io/hostelconnect-site/, which redirects to the custom domain)
- The hostel directory (58 Singapore hostels, with a map) and traveller stories are real. People, ideas and chats marked **Sample** are fictional; illustrations are original SVG artwork.
- Backend: Supabase (accounts with username and password only, traveller stories, ideas board, photo uploads, moderation). The frontend only ever uses the public anon key; Row Level Security enforces access. Sample interactions (check-in, chat, DMs, report/block) stay in `localStorage`.
- Directory data lives in `assets/js/data.js` (`HC.hostels`: country, city, area, address, lat/lng, rating, photo + `photoSource`/`photoPage` for attribution). Photos are in `assets/hostels/`. Listings are compiled from public information; hostels are not affiliated unless marked.

## Develop
Static site, no dependencies. `node tools/build.js` regenerates the HTML pages, sitemap, robots.txt and llms.txt from `assets/js/data.js`. `node tools/scenes.js` regenerates the illustrations.
