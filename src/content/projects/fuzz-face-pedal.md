---
title: Silicon Fuzz Face Guitar Pedal
summary: "A 4-person Sophomore Project Lab build of a silicon Fuzz Face: 2N3906 bias checked in Multisim, amplifier and I/O boards laid out in KiCad, prototype and PCB on a $200 budget."
date: 2026-11-01
status: in-progress
tags: [Hardware, Analog, PCB]
tools: [Multisim, KiCad, 2N3906, Breadboarding, Soldering]
featured: true
order: 1
# TODO: Jose — add a cover photo (e.g. src/assets/projects/fuzz-face-pedal/cover.jpg) and uncomment:
# cover: ../../assets/projects/fuzz-face-pedal/cover.jpg
# coverAlt: Finished box-car pedal enclosure with two yellow LED headlights
specs:
  - { label: Team, value: '4-person · Sophomore Project Lab (Aug–Nov 2026)' }
  - { label: Topology, value: 'Two-transistor Fuzz Face (R.G. Keen analysis)' }
  - { label: Transistors, value: '2N3906 silicon PNP ×2 (replacing germanium AC128)' }
  - { label: Boards, value: 'Amplifier board + I/O board (true-bypass, LEDs, jacks)' }
  - { label: Switching, value: 'True bypass' }
  - { label: Budget, value: '$200' }
---

## Overview

A team course project to design and build a working fuzz pedal from first principles. The circuit follows R.G. Keen's _Technology of the Fuzz Face_ analysis, swapping the original germanium AC128 transistors for 2N3906 silicon PNPs. The enclosure is styled as a box car, with two yellow LED "headlights" as the on indicator. The team built the prototype and PCB on a $200 budget.

## My Role

This is a 4-person team project. I led **circuit and PCB design**:

- Adapted the germanium Fuzz Face to 2N3906 silicon PNP transistors and checked bias in Multisim.
- Laid out the amplifier and I/O boards in KiCad (true-bypass switch, LEDs, jacks).
- Built the prototype and PCB with the team.

<!-- TODO: Jose — name what teammates own (enclosure, budget, testing, etc.) so your part is clear. -->

## Design

The Fuzz Face is a two-transistor, direct-coupled amplifier. Q1's collector drives Q2's base directly, and a feedback resistor from Q2 back to Q1's base sets the DC bias of both stages. Driven hard, Q2 swings into saturation and cutoff, which produces the pedal's asymmetric clipping.

Silicon and germanium transistors behave differently in this circuit: silicon has higher gain, lower leakage, and a larger base-emitter drop (≈0.6–0.7 V vs. ≈0.2–0.3 V), so the bias network has to be re-checked rather than copied from the germanium original. I used Multisim to confirm the bias point before building anything.

<figure class="tech-figure">
  <svg viewBox="0 0 720 200" role="img" aria-labelledby="fuzz-title fuzz-desc">
    <title id="fuzz-title">Silicon Fuzz Face signal path</title>
    <desc id="fuzz-desc">Guitar input enters Q1, direct-coupled into Q2, with feedback setting bias, then through true bypass to the output jack.</desc>
    <rect class="stroke-ink" x="16" y="72" width="88" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="34" y="101" font-family="ui-monospace, monospace" font-size="13">Input</text>
    <path class="stroke-ink" d="M104 96h36" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="140" y="56" width="120" height="80" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="168" y="90" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Q1</text>
    <text class="ink" x="154" y="112" font-family="ui-monospace, monospace" font-size="11">2N3906 PNP</text>
    <path class="stroke-ink" d="M260 96h36" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="296" y="56" width="120" height="80" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="324" y="90" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Q2</text>
    <text class="ink" x="310" y="112" font-family="ui-monospace, monospace" font-size="11">2N3906 PNP</text>
    <path class="stroke-ink" d="M356 56 V28 H200 V56" stroke-width="1.4"></path>
    <text class="ink" x="230" y="22" font-family="ui-monospace, monospace" font-size="11">feedback · DC bias</text>
    <path class="stroke-ink" d="M416 96h36" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="452" y="56" width="120" height="80" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="468" y="90" font-family="ui-monospace, monospace" font-size="12" font-weight="700">True bypass</text>
    <text class="ink" x="478" y="112" font-family="ui-monospace, monospace" font-size="11">I/O board</text>
    <path class="stroke-ink" d="M572 96h36" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="608" y="72" width="96" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="626" y="101" font-family="ui-monospace, monospace" font-size="13">Output</text>
    <text class="ink" x="16" y="176" font-family="ui-monospace, monospace" font-size="11">Amplifier board: Q1/Q2, bias, coupling. I/O board: footswitch, LEDs, jacks.</text>
  </svg>
  <figcaption>Direct-coupled 2N3906 pair on the amplifier board; true bypass, LEDs, and jacks on the I/O board.</figcaption>
</figure>

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Schematic (KiCad / Multisim).</figcaption></figure>
<!-- TODO: Jose — add schematic image: ![Fuzz Face schematic with 2N3906 transistors](../../assets/projects/fuzz-face-pedal/schematic.png) -->

<!-- TODO: Jose — add the bias values you settled on (Q2 collector voltage, resistor changes from the germanium version). -->

The PCB is split into two boards so the off-board wiring stays short and the main signal path is isolated from the switching hardware:

| Board | Contents |
| --- | --- |
| Amplifier | Q1/Q2, bias and feedback resistors, coupling capacitors |
| I/O | True-bypass footswitch, LED indicators, input/output jacks |

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>KiCad 3D render of the amplifier and I/O boards.</figcaption></figure>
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
