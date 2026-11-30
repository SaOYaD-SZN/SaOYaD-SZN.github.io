<div align="center">

# SaOYaD — Personal Workbench

**A project-led portfolio for software, Linux, learning, and creative interests.**

[![Live portfolio](https://img.shields.io/badge/Live%20site-saoyad--szn.github.io-9b7bd5?style=flat-square&logo=googlechrome&logoColor=white)](https://saoyad-szn.github.io/)
[![GitHub](https://img.shields.io/badge/Source-GitHub-171717?style=flat-square&logo=github)](https://github.com/SaOYaD-SZN/SaOYaD-SZN.github.io)
[![Pages](https://img.shields.io/badge/Hosting-GitHub%20Pages-667085?style=flat-square&logo=githubpages)](https://pages.github.com/)

</div>

## About the site

This repository contains the source for [SaOYaD's portfolio](https://saoyad-szn.github.io/). It presents current projects, a learning journey, a Linux workstation overview, and a few useful browser-based tools.

The visual direction combines a midnight background, soft violet accents, translucent surfaces, and original local artwork. The site is intentionally framed as a student's evolving workbench rather than a claim of professional expertise.

## What's inside

### Portfolio sections

- **Featured project:** STEAMer ACADEMY INFINITY, the main Discord learning-community project.
- **Project shelf:** Hyprland-Dots, Neovim-Dots, Aesthetic-Wallpapers, and Hoshiko-bot.
- **Workbench:** Arch Linux / Hyprland environment and workstation details.
- **Learning journey:** current interests and education timeline.
- **Off hours:** anime-inspired visual interests and creative direction.
- **About and contact:** profile details and social links.

The STEAMer ACADEMY source code is not hosted in this repository. The portfolio describes the project; it does not include or deploy the production bot.

### Interactive features

- Responsive navigation, dark/light themes, a persistent pause-motion control, reduced-motion support, and polished scroll-reveal transitions
- Project search and category filters
- Copy-to-clipboard clone commands
- Searchable, category-filtered browser toolbox with 13 local-first tools: JSON formatter, text cleaner/counter, focus timer, WCAG contrast checker, Base64/URL encoder, safe Markdown preview, CSS gradient and shadow studios, colour palette generator, UUID v4 generator, Unix timestamp converter, SEO meta preview, and copyable developer snippets
- A local portfolio terminal for navigating the site (it does not execute operating-system commands)
- Public GitHub profile statistics and activity loaded through GitHub's API, with a saved fallback where available
- Keyboard-first command palette (Ctrl/⌘ + K), live local clock, cursor-aware artwork, scroll progress, interactive card lighting, and PWA/offline navigation support

## Technology

| Layer | Implementation |
| --- | --- |
| Markup | HTML5 |
| Styling | CSS, custom properties, Grid, and Flexbox |
| Interactions | Vanilla JavaScript |
| Artwork | Local SVG assets and repository images |
| Data | GitHub public REST API for public profile/activity data |
| Hosting | GitHub Pages |
| Offline support | Web App Manifest and Service Worker |

There is no package manager or build step in the current static-site setup.

## Repository structure

```text
.
├── index.html              # Page structure and metadata
├── styles.css              # Main visual system and responsive styles
├── studio.css               # Refined visual layer and toolbox styles
├── script.js               # Navigation, utilities, project filters, API data
├── studio.js                # Local-first palette, shadow, UUID, timestamp and SEO tools
├── assets/
│   ├── animations/         # Local animation artwork
│   ├── css/                # Additional stylesheets
│   ├── js/                 # Reusable visual/effect scripts
│   ├── cover-*.svg         # Project cover artwork
│   └── saoyad-workspace.svg # Original workstation illustration
├── logo.avif               # Site icon / social preview artwork
├── manifest.json           # PWA metadata
├── sw.js                   # Service worker
├── robots.txt
├── sitemap.xml
└── README.md
```

## Run locally

Python 3 is sufficient for a local preview:

```bash
git clone https://github.com/SaOYaD-SZN/SaOYaD-SZN.github.io.git
cd SaOYaD-SZN.github.io
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000).

Using a local server is preferable to opening `index.html` directly because browser modules, service workers, and some API behaviours require an HTTP origin.

## Publish with GitHub Pages

The site is designed for GitHub Pages from the repository root.

1. Open the repository's **Settings → Pages**.
2. Select **Deploy from a branch**.
3. Choose `main` and the `/ (root)` folder.
4. Save and allow the Pages workflow to publish the site.

The custom domain is not required; the published URL is [https://saoyad-szn.github.io/](https://saoyad-szn.github.io/).

## Privacy and data

- Portfolio utilities run in the visitor's browser; their text inputs are not sent to a custom backend.
- Public GitHub profile and activity information is requested from GitHub's public API.
- The local terminal is a navigation demo, not a shell.
- Never commit API secrets, session credentials, private deployment details, or personal account tokens.

## Accessibility and performance

The site includes responsive layouts, semantic page structure, keyboard-accessible controls, focus states, and reduced-motion handling. Images should have useful alternative text and be sized for the space where they appear. Prefer local, appropriately sized artwork over low-resolution remote GIFs.

## License

See [LICENSE](./LICENSE).
