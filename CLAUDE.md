# CLAUDE.md — Jose Perez Flores Portfolio Site

## What this project is
A personal portfolio website for **Jose Perez Flores**, an Electrical Engineering junior at UT Arlington (4.0 GPA) targeting internships in **semiconductors, power electronics, and embedded systems** (top target: Texas Instruments). The audience is technical recruiters and hiring engineers who will spend 30–90 seconds on the site. Every design and content decision should serve that: show real hardware work, fast.

The site will be updated often (new projects, photos, research results), so **adding a project must only require adding one Markdown file + images** — never editing layout code.

## Tech stack (do not change without asking)
- **Astro** (latest) with **Content Collections** for projects
- **Tailwind CSS** for styling
- **TypeScript** where scripting is needed; keep client-side JS minimal (static site)
- Deploy to **GitHub Pages** via GitHub Actions (repo: `josemflores/josemflores.github.io`, site URL `https://josemflores.github.io`)
- No CMS, no database, no backend

## Site structure
```
/                 Home: hero, short bio, featured projects (3–4 cards), contact links
/projects         All projects, filterable by tag (Hardware, PCB, FPGA/HDL, Embedded, Software, Research)
/projects/[slug]  Project detail page generated from Markdown
/research         Research experience (Gong Group, ACM embedded research)
/resume           Embedded PDF viewer + download button (file: /public/resume.pdf)
/about            Longer bio, coursework, skills, involvement
```

## Project content schema
Projects live in `src/content/projects/<slug>.md`. Define this schema in `src/content.config.ts` with Zod:

```yaml
title: string
summary: string            # one sentence, shown on cards
date: date                 # start or completion date, used for sorting
status: "complete" | "in-progress"
tags: string[]             # from: Hardware, PCB, FPGA/HDL, Embedded, Software, Research, Analog, Award
tools: string[]            # e.g. ["Verilog", "Vivado", "Basys3"]
featured: boolean          # show on home page
cover: string              # path to image in src/assets/projects/<slug>/
github: string?            # repo URL
link: string?              # demo / Devpost / other
award: string?             # e.g. "5th Place, HackUTA 2026"
```

Each project page body should follow this order (use these H2s):
1. **Overview** – what it is and why, 2–3 sentences
2. **My Role** – what Jose personally did (important for team projects)
3. **Design** – schematic, block diagram, state machine, or architecture image + explanation
4. **Build & Testing** – photos, scope captures, simulation results, measured numbers
5. **Results / What I Learned** – quantified where possible
6. **Next Steps** – only for in-progress projects

Status `in-progress` renders a visible "In Progress" badge. Never hide a project for being unfinished — show the design work done so far.

## Initial projects to create
Create these Markdown files with the content below. Leave image placeholders (a neutral gray box with the caption "Photo coming soon") where no image exists yet, and add a `TODO:` comment in the Markdown so Jose knows what to add.

1. **ohmyssey** — *Ohmyssey* — Odyssey-themed web game that teaches electronics concepts level by level. Built at HackUTA 2026 (24-hour hackathon) by a 4-person EE/CE team. **Award: 5th Place, HackUTA 2026.** Repo: `github.com/josemflores/ohmyssey`. Jose was repo owner. Tags: Software, Award. Featured.
   - TODO for Jose: Devpost link, screenshots, tech stack used, his specific contributions.
2. **fuzz-face-pedal** — *DIY Fuzz Face Guitar Pedal* — status: in-progress. Team course project; Jose leads circuit and PCB design. Based on R.G. Keen's "Technology of the Fuzz Face" analysis; uses 2N3906 silicon PNP transistors in place of the original germanium AC128s. Schematic verified in Multisim; breadboard prototype; two-board PCB designed in KiCad (main board: transistors/resistors; I/O board: footswitch, LEDs, jacks) and fabricated in-house at UTA. True-bypass footswitch; enclosure styled as a box car with two yellow LED "headlights" as the on indicator. $200 budget. Tags: Hardware, Analog, PCB. Featured.
   - TODO for Jose: schematic image, KiCad 3D render, breadboard photo, final build photo, audio clip or scope captures of the clipped waveform.
3. **uart-transceiver** — *UART Transceiver & Peripheral Suite* — Verilog, Vivado, Xilinx Artix-7 (Basys3). May 2026. Full-duplex UART in synthesizable Verilog: independent TX/RX state machines, 16× oversampling baud generator, stop-bit framing error detection at 9600 baud. All peripherals built without vendor IP: 10 ms counter-based debouncer, time-division-multiplexed 4-digit 7-segment controller at 760 Hz refresh. Repo: `github.com/josemflores/basys3-uart-hdl-peripheral-suite`. Tags: FPGA/HDL, Hardware. Featured.
4. **breadboard-power-supply** — *Dual-Output Breadboard Power Supply PCB* — KiCad, linear regulator design. May 2026. Two-layer PCB from schematic capture through fabrication-ready Gerbers; two independently selectable 3.3 V / 5 V rails from a 12 V input using three-terminal regulators. Sized the LM317 adjust-pin resistor network for 3.3 V; placed decoupling caps close to regulator pins to suppress load-transient noise; resolved DRC, thermal relief, and footprint errors. Repo: `github.com/josemflores/breadboard-power-supply`. Tags: PCB, Hardware, Analog. Featured.
5. **color-sorting-arm** — *Vision-Based Color Sorting Robotic Arm* — status: in-progress. AutonoBots UTA, Feb 2026–present. Python, OpenCV, Arduino. Webcam + OpenCV HSV contour detection classifies colored cubes in real time and sends serial commands to an Arduino driving a 5-DOF arm; color thresholds tuned for variable lighting. Tags: Embedded, Software, Hardware.
6. **bit-banding-research** — *Bit-Banding vs. Read-Modify-Write on ARM Cortex-M4* — status: in-progress. ACM at UTA, Aug 2025–present. C on TM4C123GXL. Benchmarking cycle cost, code size, and atomicity under interrupt contention; poster for UTA STEMposium. Tags: Embedded, Research.

## Research page content
- **Gong Research Group, UT Arlington** — Undergraduate Researcher, Aug 2026–present. Perovskite photovoltaics, energy storage, photodetectors. One of four undergraduates selected; training in thin-film fabrication and characterization (doping, deposition, optical measurement). Developing an independent study on 2D-material solar cells toward an undergraduate paper.
- **ACM at UTA** — Embedded Systems Researcher (link to the bit-banding project page).

## About page content
- B.S. Electrical Engineering, UT Arlington, expected Fall 2028. GPA 4.0. President's List, Dean's List. Maverick Scholarship, Samuel Quinn EE Scholarship.
- Coursework: Embedded Systems, Circuit Analysis, Digital Circuits & Systems, Passive and Active Devices, Electronics.
- Roles: PLTL Leader for Calculus II; peer tutor; Computer Technician Intern at Northwest ISD (1,000+ tickets).
- Involvement: IEEE Student Member, ACM, AutonoBots.
- Skills grouped as: Hardware & HDL / Programming & Platforms / Lab & Test (pull from resume).
- Interests line: semiconductors and power electronics.

## Contact info — privacy rules
- Show: email `jmp1726@mavs.uta.edu`, GitHub `github.com/josemflores`, LinkedIn (TODO: Jose to add URL), "Fort Worth / Dallas, TX".
- **Do NOT put phone number or street address/ZIP anywhere on the site.** (The resume PDF is Jose's choice; don't extract those into HTML.)
- Obfuscate the email in markup lightly (e.g. assemble in JS or use a `mailto:` built at runtime) to reduce scraping.

## Design direction
- Clean, technical, engineer-made — not a generic template. Think datasheet / lab notebook aesthetic: off-white or dark background, one accent color (copper/orange or PCB green), monospace for labels and tags, a readable sans for body.
- Support light and dark mode (respect `prefers-color-scheme`, with a toggle).
- Hero: name, "Electrical Engineering @ UT Arlington", one line on focus (semiconductors, power electronics, embedded), buttons: View Projects / Resume / GitHub.
- Project cards: cover image, title, one-line summary, tool chips, status badge, award ribbon if present.
- Images: use Astro `<Image>` for optimization; schematics should open full-size on click.
- Mobile-first; must look good on a phone.
- Accessibility: alt text on every image, sufficient contrast, keyboard navigable.
- Performance: Lighthouse ≥ 95 on all categories. No heavy animation libraries.

## Writing style for site copy
- First person, concise, concrete. Lead with numbers and specifics (baud rate, refresh rate, voltages), not adjectives.
- No buzzwords ("passionate", "synergy", "cutting-edge").
- Clearly separate Jose's individual contributions from team work.

## Conventions
- Components in `src/components/`, layouts in `src/layouts/`, one `BaseLayout.astro` with SEO meta (title, description, Open Graph image).
- Keep components small; no inline styles — Tailwind classes only.
- Add a `sitemap` (`@astrojs/sitemap`) and `robots.txt`.
- Run `npm run build` and fix all errors/warnings before declaring a task done.
- Commit in small logical steps with clear messages.

## How Jose adds a new project later
Document this in `README.md` as well:
1. Create `src/content/projects/<slug>.md` with the frontmatter above.
2. Put images in `src/assets/projects/<slug>/`.
3. Set `featured: true` to show it on the home page.
4. Commit and push — GitHub Actions deploys automatically.

## Out of scope (ask before adding)
- Blog, comments, analytics, contact forms with a backend, CMS integrations.
