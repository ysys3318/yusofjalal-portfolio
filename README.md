[![Yusof Jalal in English and Arabic over Jeddah by day and Halifax Harbour at night](site/share.jpg)](https://yusofjalal.com/)

# Two Homes · Yusof Jalal’s portfolio

[**Explore yusofjalal.com**](https://yusofjalal.com/) · [Projects](https://yusofjalal.com/projects/) · [Achievements](https://yusofjalal.com/achievements/) · [About me](https://yusofjalal.com/about/)

I grew up in Halifax and now live in Makkah. I wanted my portfolio to feel like both places, so I put the other home inside the laptop on the first screen. **Click its display to switch sides of the Atlantic.**

| Makkah at night | Halifax Public Gardens | Peggy’s Cove |
| :---: | :---: | :---: |
| ![The green clock face above the lights of Makkah](site/worlds/makkah-night-flat.png) | ![The bandstand, trees and pond in daylight](site/worlds/gardens-day-flat.png) | ![The lighthouse above the Atlantic at night](site/worlds/cove-night-flat.png) |

## A few details worth finding

- **[My first computer story](https://yusofjalal.com/about/)** — I learned my way around a filesystem trying to install Minecraft mods on my mom’s 11-inch MacBook Air. The 2011 laptop on this page retraces that route through Finder.
- **[The street with 47 windows](https://yusofjalal.com/#community)** — Each light represents one student in the study community I started. You can switch them on and off.
- **[The medal](https://yusofjalal.com/achievements/#wall)** — Spin my ATHKA bronze medal and watch the ribbon wind up and unwind. The model started with photographs of the real thing.
- **[The flight home](https://yusofjalal.com/#homes)** — Follow the plane between the two homes as you scroll. The globe shows which side of Earth is in daylight.

## How it works

The site serves static HTML, CSS and JavaScript. A canvas animates the pixel art, and a shared three.js scene draws the objects above it. The pages stay readable with JavaScript disabled.

| Start here | What to look for |
| --- | --- |
| [Painting engine](tools/worlds/kit.js) · [Scenes](tools/worlds/scenes/) | Six places, each painted by day and by night. The build produces layers and a map of the pixels that can move. |
| [Scene renderer](site/js/scene.js) · [Location picker](site/js/where.js) | Ripples, lights, foliage and the choice of local daylight. |
| [3D stage](site/js/stage.js) · [Laptop displays](site/js/desktop.js) | How the devices follow the page and how Finder and the GitHub view are drawn on their screens. |
| [MacBook Air](tools/models/air11.py) · [Medal](tools/models/medal/) | The geometry behind two objects built specifically for this site. |
| [Content](content/) · [Page builder](tools/pages/build.py) · [CV template](tools/cv/cv.typ) | The same TOML records supply the website and a one-page PDF typeset with Typst. |

## Run locally

With Git and Python 3.11 or newer installed, run the following commands.

```sh
git clone https://github.com/ysys3318/yusofjalal-portfolio.git
cd yusofjalal-portfolio
python3 tools/serve.py
```

Open [localhost:4173](http://localhost:4173/). The paintings, models, fonts and scripts are included. The preview works without a build step or an npm install.

This repository updates automatically when I release changes to [yusofjalal.com](https://yusofjalal.com/). The source edition keeps personal documents out of Git. The framed years link to achievement details. Contact and CV links lead to the live site, and the local CV generator uses sample contact and school details.

[Build instructions](docs/BUILD.md) · [Interaction sounds](docs/AUDIO.md) · [Credits](https://yusofjalal.com/credits/)

## Credits and reuse

The [MacBook Pro and iPhone models](site/models/LICENSE.txt) by Jonas Silva (voxvox) and EV_car2013 are licensed under CC BY 4.0. [Three.js](site/vendor/three.LICENSE.txt) uses the MIT license. The [fonts](site/type/) use the SIL Open Font License.

The original code, artwork and writing are shared for viewing and study. No additional reuse license is granted.
