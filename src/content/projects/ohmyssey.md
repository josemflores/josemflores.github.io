---
title: Ohmyssey
summary: A browser RPG where every door and battle on the voyage from Troy to Ithaca is won by solving a circuit question — 5th place at HackUTA 2026.
# TODO: Jose — confirm the HackUTA 2026 date.
date: 2026-10-01
status: complete
tags: [Software, Award]
tools: [React, Phaser 3, Vite, Gemini API, Vercel]
featured: true
order: 4
github: https://github.com/josemflores/ohmyssey
link: https://ohmyssey.study
linkLabel: Play at ohmyssey.study
video: https://youtu.be/-OLd979W2dE
# TODO: Jose — add the Devpost link here too if you want it (e.g. in the Results section).
award: 5th Place, HackUTA 2026
cover: ../../assets/projects/ohmyssey/cover.webp
coverAlt: Ohmyssey title card over in-game pixel art of the Trojan horse entering Troy at night, listing the React, Phaser 3, Vite, Gemini API and Vercel stack
specs:
  - { label: Event, value: 'HackUTA 2026 (24-hour hackathon)' }
  - { label: Team, value: '4 (EE/CE students)' }
  - { label: Result, value: '5th place' }
  - { label: Stack, value: 'React · Phaser 3 · Vite · Gemini API · Vercel' }
  - { label: Topics, value: "Ohm's law through capacitors and inductors" }
  - { label: My role, value: 'Repository owner' }
  - { label: Honor, value: 'HackUTA 2026, 5th place' }
---

## Overview

Ohmyssey is a browser RPG built on Homer's _Odyssey_: you sail from Troy to Ithaca, and the only way home is electronics. Every door, every battle, and the final contest of the bow is won by solving a circuit question. The questions run from Ohm's law up to capacitors and inductors. Athena, powered by Gemini, gives hints but never the answer. A four-person team of EE and CE students built it in 24 hours at HackUTA 2026, and it placed 5th.

It's live at [ohmyssey.study](https://ohmyssey.study), and there's a [video demo on YouTube](https://youtu.be/-OLd979W2dE).

## My Role

I owned the team's repository.

<!-- TODO: Jose — list your specific contributions (levels you built, game mechanics, circuit question logic, Athena/Gemini integration, art pipeline, deployment, etc.) and separate them from teammates' work. -->

## Design

The game runs entirely in the browser:

- **Phaser 3** runs the game world: maps, movement, battles, and level transitions.
- **React** handles the UI around the game.
- **Vite** builds the project, and **Vercel** hosts it.
- **Gemini API** powers Athena, the in-game guide. She can nudge a player toward the right approach but is set up never to hand over the answer.

<!-- TODO: Jose — explain how circuit questions are defined and checked (fixed answers, generated values, tolerance on numeric answers?) and how the Athena prompt keeps Gemini from revealing answers. -->

![Ithaca level in Ohmyssey: the player stands in the pixel-art hall of Odysseus among the feasting suitors, with the objective "Look for the great bow" and Ask Athena (H) and Lessons (L) buttons on screen](../../assets/projects/ohmyssey/ithaca-hall.png)

_Ithaca, the last stop: the suitors feast in Odysseus's hall and the objective is to find the great bow. Athena (H) and the lessons (L) are always one key away._

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>A circuit question guarding a door.</figcaption></figure>
<!-- TODO: Jose — add a screenshot of a circuit question and of Athena giving a hint. -->

## Build & Testing

<!-- TODO: Jose — describe how the team split the 24 hours, what you demoed to judges, and any playtesting. -->

**Demo video:** [youtu.be/-OLd979W2dE](https://youtu.be/-OLd979W2dE)

## Results / What I Learned

- 5th place at HackUTA 2026.
- Shipped a playable, publicly hosted game in 24 hours with a four-person team.

<!-- TODO: Jose — add what you learned (scope control under time pressure, teaching electronics through game design, constraining an LLM tutor, etc.). -->
