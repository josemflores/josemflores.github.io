---
title: DIY Fuzz Face Guitar Pedal
summary: A silicon-transistor Fuzz Face built from a Multisim-verified schematic to a two-board KiCad PCB fabricated in-house at UTA.
# TODO: Jose — confirm the start date of the course project.
date: 2026-09-01
status: in-progress
tags: [Hardware, Analog, PCB]
tools: [Multisim, KiCad, 2N3906, Breadboarding, Soldering]
featured: true
order: 1
# TODO: Jose — add a cover photo (e.g. src/assets/projects/fuzz-face-pedal/cover.jpg) and uncomment:
# cover: ../../assets/projects/fuzz-face-pedal/cover.jpg
# coverAlt: Finished box-car pedal enclosure with two yellow LED headlights
specs:
  - { label: Topology, value: 'Two-transistor Fuzz Face (R.G. Keen analysis)' }
  - { label: Transistors, value: '2N3906 silicon PNP ×2 (replacing germanium AC128)' }
  - { label: Boards, value: 'Main (transistors/resistors) + I/O (footswitch, LEDs, jacks)' }
  - { label: Switching, value: 'True bypass' }
  - { label: Fabrication, value: 'In-house PCB fabrication at UTA' }
  - { label: Budget, value: '$200' }
---

## Overview

A team course project to design and build a working fuzz pedal from first principles. The circuit follows R.G. Keen's _Technology of the Fuzz Face_ analysis, swapping the original germanium AC128 transistors for 2N3906 silicon PNPs. The enclosure is styled as a box car, with two yellow LED "headlights" as the on indicator.

## My Role

This is a team project; I lead the **circuit and PCB design**:

- Adapted the Fuzz Face schematic for 2N3906 silicon PNP transistors and verified it in Multisim.
- Built and tested the breadboard prototype.
- Laid out both PCBs in KiCad — the main board (transistors and resistors) and the I/O board (footswitch, LEDs, jacks).

<!-- TODO: Jose — name what teammates own (enclosure, budget, testing, etc.) so your part is clear. -->

## Design

The Fuzz Face is a two-transistor, direct-coupled amplifier. Q1's collector drives Q2's base directly, and a feedback resistor from Q2 back to Q1's base sets the DC bias of both stages. Driven hard, Q2 swings into saturation and cutoff, which produces the pedal's asymmetric clipping.

Silicon and germanium transistors behave differently in this circuit: silicon has higher gain, lower leakage, and a larger base-emitter drop (≈0.6–0.7 V vs. ≈0.2–0.3 V), so the bias network has to be re-checked rather than copied from the germanium original. I used Multisim to confirm the bias point before building anything.

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Schematic (KiCad / Multisim).</figcaption></figure>
<!-- TODO: Jose — add schematic image: ![Fuzz Face schematic with 2N3906 transistors](../../assets/projects/fuzz-face-pedal/schematic.png) -->

<!-- TODO: Jose — add the bias values you settled on (Q2 collector voltage, resistor changes from the germanium version). -->

The PCB is split into two boards so the off-board wiring stays short and the main signal path is isolated from the switching hardware:

| Board | Contents |
| --- | --- |
| Main | Q1/Q2, bias and feedback resistors, coupling capacitors |
| I/O | True-bypass footswitch, LED indicators, input/output jacks |

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>KiCad 3D render of the main and I/O boards.</figcaption></figure>
<!-- TODO: Jose — add KiCad 3D render: ![KiCad 3D render of both boards](../../assets/projects/fuzz-face-pedal/kicad-3d.png) -->

## Build & Testing

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Breadboard prototype.</figcaption></figure>
<!-- TODO: Jose — add breadboard photo: ![Breadboard prototype of the Fuzz Face](../../assets/projects/fuzz-face-pedal/breadboard.jpg) -->

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Scope capture: clean input vs. clipped output.</figcaption></figure>
<!-- TODO: Jose — add scope captures of the clipped waveform (input vs. output, with V/div and time/div visible) and/or an audio clip. -->

<!-- TODO: Jose — record measured numbers: supply current, Q2 collector voltage, output amplitude, any rework needed after fabrication. -->

## Results / What I Learned

- Moving from germanium to silicon meant re-checking bias instead of copying a schematic — simulation caught that before the breadboard.
- Splitting the design into two boards kept the high-gain stage away from the switch and LED wiring.

<!-- TODO: Jose — add quantified results once the final build is tested. -->

## Next Steps

- Finish populating and testing the fabricated boards.
- Capture input/output waveforms and an audio demo.
- Final assembly in the box-car enclosure.
