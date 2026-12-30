<p align="center">
  <a href="https://yusofjalal.com/"><img width="100%" src="site/share.jpg" alt="Yusof Jalal · يوسف جلال — Jeddah in daylight meets Halifax Harbour at night"></a><br>
  <a href="https://yusofjalal.com/#homes"><img width="100%" src="docs/route.svg" alt="Follow the flight from Halifax to Makkah, about 9,350 km"></a>
</p>

<h1 align="center">Two Homes</h1>

<p align="center">
  <strong>My interactive portfolio, between Nova Scotia and Saudi Arabia.</strong><br>
  I grew up in Halifax and now live in Makkah. Whichever home you land in,<br>
  the other is waiting inside the laptop. Click its screen to switch.
</p>

<p align="center">
  <a href="https://yusofjalal.com/"><strong>Visit yusofjalal.com ↗</strong></a> &nbsp; · &nbsp;
  <a href="https://yusofjalal.com/projects/">Projects</a> &nbsp; · &nbsp;
  <a href="https://yusofjalal.com/achievements/">Achievements</a> &nbsp; · &nbsp;
  <a href="https://yusofjalal.com/about/">About me</a>
</p>

## Choose a window seat

Pick a scene to open the site there. These postcards follow your light or dark theme. On the site, the sun follows local time.

<table>
  <tr>
    <td width="33%" align="center">
      <a href="https://yusofjalal.com/?place=makkah&amp;there=harbour">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="site/worlds/makkah-night-flat.png">
          <img width="100%" alt="The clock tower above the Haram" src="site/worlds/makkah-day-flat.png">
        </picture><br>
        <strong>Makkah</strong>
      </a>
    </td>
    <td width="33%" align="center">
      <a href="https://yusofjalal.com/?place=jeddah&amp;there=gardens">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="site/worlds/jeddah-night-flat.png">
          <img width="100%" alt="The fountain and skyline from the Corniche" src="site/worlds/jeddah-day-flat.png">
        </picture><br>
        <strong>Jeddah</strong>
      </a>
    </td>
    <td width="33%" align="center">
      <a href="https://yusofjalal.com/?place=riyadh&amp;there=cove">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="site/worlds/riyadh-night-flat.png">
          <img width="100%" alt="The towers of the Riyadh skyline" src="site/worlds/riyadh-day-flat.png">
        </picture><br>
        <strong>Riyadh</strong>
      </a>
    </td>
  </tr>
  <tr>
    <td width="33%" align="center">
      <a href="https://yusofjalal.com/?place=harbour&amp;there=makkah">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="site/worlds/harbour-night-flat.png">
          <img width="100%" alt="Georges Island and the harbour bridge" src="site/worlds/harbour-day-flat.png">
        </picture><br>
        <strong>Halifax Harbour</strong>
      </a>
    </td>
    <td width="33%" align="center">
      <a href="https://yusofjalal.com/?place=gardens&amp;there=jeddah">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="site/worlds/gardens-night-flat.png">
          <img width="100%" alt="The bandstand beside the pond" src="site/worlds/gardens-day-flat.png">
        </picture><br>
        <strong>Public Gardens</strong>
      </a>
    </td>
    <td width="33%" align="center">
      <a href="https://yusofjalal.com/?place=cove&amp;there=riyadh">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcset="site/worlds/cove-night-flat.png">
          <img width="100%" alt="The lighthouse on the Atlantic coast" src="site/worlds/cove-day-flat.png">
        </picture><br>
        <strong>Peggy’s Cove</strong>
      </a>
    </td>
  </tr>
</table>

## The stories inside the objects

**[An 11-inch MacBook Air](https://yusofjalal.com/about/)**<br>
Trying to install Minecraft mods on my mom’s 2011 MacBook Air got me curious about how computers work. On the About page, a 3D version of that same model retraces my steps through Finder.

**[A street with 47 lights](https://yusofjalal.com/#community)**<br>
The study group I started in 2023 now serves two classes. I gave each student a window on this street. You can turn off the whole block, then light it up one window at a time.

**[A bronze medal you can spin](https://yusofjalal.com/achievements/#wall)**<br>
I photographed my ATHKA medal to get the lettering, stars and ribbon right. Drag the medal and let go. The ribbon winds up with it, then pulls it back.

**[A bill you can split](https://yusofjalal.com/projects/talatna/#try)**<br>
Talatna is the iOS app I built for sharing expenses with friends. Try adding a taxi ride to the sample outing, then change who paid and see how the transfers change.

## Under the hood

The scenery updates up to 12 times a second. The laptop, phone and medal move independently on a shared WebGL canvas. That lets the water keep its pixel-art rhythm while a dragged object follows your hand.

<details>
<summary><strong>How the scenes and devices work</strong></summary>

| Layer | Implementation |
| --- | --- |
| Pixel art | A [painting engine](tools/worlds/kit.js) renders [six locations](tools/worlds/scenes/) in two lighting conditions. Each painting includes a map of the pixels that can move. |
| Motion | The [canvas renderer](site/js/scene.js) animates water, lights and leaves. The [globe](site/js/globe.js) calculates daylight and the flight path between both homes. |
| Objects | A [three.js stage](site/js/stage.js) positions the devices. Their [displays](site/js/desktop.js) draw Finder and the GitHub view in code. |
| Geometry | The [MacBook Air](tools/models/air11.py) and [ATHKA medal](tools/models/medal/) were modeled specifically for the portfolio. |
| Sound | [Five short cues](docs/AUDIO.md) respond to deliberate actions. Scrolling and idle scenes stay silent. |
| Publishing | Shared [TOML records](content/) feed a [static page builder](tools/pages/build.py) and a [one-page Typst CV](tools/cv/cv.typ). |

</details>

## Run it locally

With Git and Python 3.11 or newer, run these commands and open [localhost:4173](http://localhost:4173/).

```sh
git clone https://github.com/ysys3318/yusofjalal-portfolio.git
cd yusofjalal-portfolio
python3 tools/serve.py
```

The art, models, scripts and fonts are included. The pages also work with reduced motion, without WebGL or with JavaScript disabled.

<details>
<summary><strong>About this source edition and its credits</strong></summary>

Each release automatically updates this repository through GitHub Actions. The local preview uses framed years in place of personal documents. The CV generator uses sample contact and school details. See the [build guide](docs/BUILD.md) for instructions.

The [MacBook Pro and iPhone](site/models/LICENSE.txt) by Jonas Silva (voxvox) and EV_car2013 are licensed under CC BY 4.0. [Three.js](site/vendor/three.LICENSE.txt) uses the MIT license. The [fonts](site/type/) use the SIL Open Font License. Original code, artwork and writing are shared for viewing and study. No additional reuse license is granted.

[Full credits](https://yusofjalal.com/credits/)

</details>

---

<p align="center">
  <a href="https://yusofjalal.com/#departures"><strong>Next stop → Departures</strong></a>
</p>
