# Hostel Connect (prototype)

Clickable front-end prototype for **Hostel Connect**, a social network for people staying in hostels (chat, photos, ideas and meetups). It is **not** a booking platform.

- Live demo: https://ianjameslaird-gif.github.io/hostelconnect-site/
- All people, posts, photos and messages are **fictional demo content**; illustrations are original SVG artwork.
- Interactions (check-in, ideas, photo preview, chat, DMs, report/block) run client-side and are stored in `localStorage` only. Nothing is sent anywhere.
- Singapore hostels are listed by name and area only from public information; they are not partners.

## Develop
Static site, no dependencies. `node tools/build.js` regenerates the HTML pages, sitemap, robots.txt and llms.txt from `assets/js/data.js`. `node tools/scenes.js` regenerates the illustrations.
