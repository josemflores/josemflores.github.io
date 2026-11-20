---
title: Dual-Output Breadboard Power Supply PCB
summary: Two-layer KiCad PCB that turns a 12 V input into two independently selectable 3.3 V / 5 V rails, taken through to fabrication-ready Gerbers.
date: 2026-05-02
status: complete
tags: [PCB, Hardware, Analog]
tools: [KiCad, LM317, Linear regulators, Gerber]
featured: true
order: 3
github: https://github.com/josemflores/breadboard-power-supply
# TODO: Jose — add a cover image (KiCad 3D render or PCB layout) and uncomment:
# cover: ../../assets/projects/breadboard-power-supply/cover.png
# coverAlt: KiCad 3D render of the dual-output breadboard power supply
specs:
  - { label: Input, value: '12 V DC' }
  - { label: Outputs, value: '2 rails, each selectable 3.3 V or 5 V' }
  - { label: Regulation, value: 'Three-terminal linear (LM317 adjustable)' }
  - { label: Board, value: '2-layer PCB' }
  - { label: Deliverable, value: 'Fabrication-ready Gerbers' }
---

## Overview

A plug-in power supply for breadboards. A 12 V input feeds two rails, and each rail can be set to 3.3 V or 5 V on its own, so one board can power mixed-voltage circuits. I took it from schematic capture to fabrication-ready Gerber files in KiCad.

<!-- TODO: Jose — confirm this was a solo project. -->

## My Role

I did the full design: schematic capture, regulator and passive selection, two-layer layout, and design-rule cleanup through to Gerber output.

## Design

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Schematic: 12 V input, two regulator channels, rail-select jumpers/switches.</figcaption></figure>
<!-- TODO: Jose — add schematic image: ![Power supply schematic](../../assets/projects/breadboard-power-supply/schematic.png) -->

**Setting 3.3 V on the LM317.** The LM317 regulates so that 1.25 V appears between its output and adjust pins. The output is set by a resistor divider:

`V_OUT = 1.25 V × (1 + R2 / R1) + I_ADJ × R2`

I sized the adjust-pin resistor network to land the output at 3.3 V.

<!-- TODO: Jose — add your actual R1/R2 values and the resulting calculated V_OUT, and which part produces the 5 V option. -->

**Decoupling.** I placed the input and output capacitors right at the regulator pins to keep loop inductance low and suppress noise when the load current steps.

**Layout cleanup.** Getting to a manufacturable revision meant fixing DRC violations, thermal-relief connections on the ground pours, and footprint mismatches.

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Two-layer PCB layout (front and back copper).</figcaption></figure>
<!-- TODO: Jose — add PCB layout screenshot and 3D render. -->

## Build & Testing

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Assembled board / measured output voltages.</figcaption></figure>
<!-- TODO: Jose — if built, add photos and measured rail voltages (no load / loaded), ripple on a scope, and regulator temperature. -->

## Results / What I Learned

- A clean, DRC-passing two-layer design delivered as fabrication-ready Gerbers.
- Linear regulators trade efficiency for simplicity. Dropping 12 V to 3.3 V burns (12 − 3.3) × I_LOAD in the regulator, so heat, not voltage, limits how much current each rail can supply.

<!-- TODO: Jose — add max current per rail you designed for and any thermal numbers. -->
