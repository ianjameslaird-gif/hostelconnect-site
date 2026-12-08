# Hostel Connect 

**Hostel Connect** is a hostel guide and community for travellers: a directory of hostels with a map, traveller stories with ratings and photos, and an ideas board for meetups. It is **not** a booking platform.

- Live site: https://hostelconnect.org/ (also served at https://ianjameslaird-gif.github.io/hostelconnect-site/, which redirects to the custom domain)
- All content is real: the hostel directory (58 Singapore hostels, with a map) and posts from members. Illustrations are original SVG artwork.
- Backend: Supabase (accounts with username and password only, traveller stories, ideas board, photo uploads, moderation). The frontend only ever uses the public anon key; Row Level Security enforces access.
- Directory data lives in `assets/js/data.js` (`HC.hostels`: country, city, area, address, lat/lng, rating, photo + `photoSource`/`photoPage` for attribution). Photos are in `assets/hostels/`. Listings are compiled from public information; hostels are not affiliated unless marked.

## Develop
Static site, no dependencies. `node tools/build.js` regenerates the HTML pages, sitemap, robots.txt and llms.txt from `assets/js/data.js`. `node tools/scenes.js` regenerates the illustrations.
