# josemflores.github.io

Portfolio site for **Jose Perez Flores**, Electrical Engineering @ UT Arlington.
Built with [Astro](https://astro.build) + Tailwind CSS and deployed to GitHub Pages.

## Quick start

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # type-check + production build into dist/
npm run preview   # serve the built site
```

## Add a new project (no layout code needed)

1. Create `src/content/projects/<slug>.md` — copy an existing one as a template. Frontmatter:

   ```yaml
   ---
   title: My New Project
   summary: One sentence shown on the card.
   date: 2027-01-15            # used for sorting (newest first)
   status: in-progress         # or: complete  ("In Progress" badge shows automatically)
   tags: [Hardware, PCB]       # Hardware, PCB, FPGA/HDL, Embedded, Software, Research, Analog, Award
   tools: [KiCad, LTspice]
   featured: true              # show on the home page (top 4 by `order`)
   order: 1                    # optional: home-page position (lower = first)
   cover: ../../assets/projects/<slug>/cover.jpg   # optional; placeholder shown if omitted
   coverAlt: What the cover photo shows
   github: https://github.com/josemflores/...      # optional
   link: https://devpost.com/...                   # optional
   linkLabel: Devpost                              # optional label for `link`
   video: https://youtu.be/...                     # optional; adds a "Watch demo" button
   award: 1st Place, Some Hackathon                # optional; adds the award ribbon
   specs:                                          # optional datasheet table
     - { label: Input, value: '12 V DC' }
   ---
   ```

2. Put images in `src/assets/projects/<slug>/` and reference them from the Markdown with relative paths:
   `![Schematic of the input stage](../../assets/projects/<slug>/schematic.png)`.
   Images are optimized automatically, and readers can click any write-up image to view it full-size.
3. Set `featured: true` to show it on the home page.
4. Commit and push to `main` — GitHub Actions builds and deploys automatically.

Write-ups use these `##` sections in order: **Overview**, **My Role**, **Design**, **Build & Testing**,
**Results / What I Learned**, and **Next Steps** (in-progress projects only).

If you don't have a photo yet, leave a placeholder and a TODO:

```html
<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Caption.</figcaption></figure>
<!-- TODO: add the photo -->
```

Search the repo for `TODO` to find everything still waiting on content.

## Portfolio PDF

`/portfolio` is a print-optimized version of the whole site. It builds from the same content, so new projects
appear there automatically. To make a PDF for applications:

1. Open `/portfolio` and click **Save as PDF** (or press Ctrl/Cmd+P).
2. In the dialog, set Destination to **Save as PDF**, paper to **Letter**, margins to **Default**, and turn on
   **Background graphics**.

Every other page also prints cleanly: navigation is hidden, the light theme is forced, and links print their URLs.

## Other content

- Contact info, skills, education, and experience live in `src/data/site.ts`.
  Add your LinkedIn URL there (`linkedin: '...'`).
- Resume: put your PDF at `public/resume.pdf`. The `/resume` page shows it once the file exists.
  The resume PDF is public once deployed, so remove anything you don't want online first (phone number, street address).
- Social preview image: `public/og.png` (regenerate with `node scripts/make-og.mjs`).

## Deploying

The repository must be named `josemflores.github.io`. In **Settings → Pages**, set **Source** to **GitHub Actions**.
Every push to `main` runs `.github/workflows/deploy.yml`.
