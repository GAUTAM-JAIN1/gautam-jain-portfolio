# Gautam Jain — Portfolio

[Visit gautam-jain.xyz](https://gautam-jain.xyz/) · [Browse without the tour](https://gautam-jain.xyz/?swarm=0)

My portfolio includes interactive demos of [Voxera](https://gautam-jain.xyz/#voxera), [MediSarthi](https://gautam-jain.xyz/#medisarthi) and [DinePro](https://gautam-jain.xyz/#dinepro), along with my coding profiles, skills and résumé.

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000/). The site uses HTML, CSS and JavaScript. It needs no build step.

## Tour controls

The homepage starts the tour on a fresh visit and on reload. Use the toolbar to change the speed, pause, skip or enable sound. Some browsers require a click before playing music.

Skipping the tour keeps section animations running. The header control pauses all animations. To open a section directly, use a link such as [#projects](https://gautam-jain.xyz/#projects).

## Editing the site

- `index.html` contains the text, links and initial playback settings.
- `build.js` runs the cursor tour and synchronizes the music.
- `cinema.js` and `showcase.js` handle project transitions and demos.
- `motion.js`, `details.js` and `app.js` handle page interactions and navigation.
- `assets/` contains the portrait, résumé, music, icons, fonts and license notices.

## Deployment

The production site runs on Vercel as a static project. Use the repository root as the site directory and leave the build command empty.
