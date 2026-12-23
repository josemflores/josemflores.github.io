---
title: Dual-Output Breadboard Power Supply PCB
summary: "Two-layer KiCad PCB that turns a 12 V input into two independently selectable 3.3 V / 5 V rails through LM7805 and LM317, taken through to fabrication-ready Gerbers."
date: 2026-05-02
status: complete
tags: [PCB, Hardware, Analog]
tools: [KiCad, LM7805, LM317, Linear regulators, Gerber]
featured: true
order: 3
github: https://github.com/josemflores/breadboard-power-supply
# TODO: Jose — add a cover image (KiCad 3D render or PCB layout) and uncomment:
# cover: ../../assets/projects/breadboard-power-supply/cover.png
# coverAlt: KiCad 3D render of the dual-output breadboard power supply
specs:
  - { label: Input, value: '12 V DC' }
  - { label: Outputs, value: '2 rails, each selectable 3.3 V or 5 V' }
  - { label: Regulation, value: 'LM7805 (5 V) and LM317 (3.3 V)' }
  - { label: Board, value: '2-layer PCB' }
  - { label: Deliverable, value: 'Fabrication-ready Gerbers' }
---

## Overview

A plug-in power supply for breadboards. A 12 V input feeds two rails, and each rail can be set to 3.3 V or 5 V on its own, so one board can power mixed-voltage circuits. Regulation uses LM7805 and LM317. I took the design from schematic capture to fabrication-ready Gerber files in KiCad.

## My Role

I did the full design: schematic capture, regulator and passive selection, two-layer layout, and design-rule cleanup through to Gerber output.

## Design

<figure class="tech-figure">
  <svg viewBox="0 0 740 250" role="img" aria-labelledby="psu-title psu-desc">
    <title id="psu-title">Dual-output breadboard power supply block diagram</title>
    <desc id="psu-desc">A 12 volt input feeds two independent rails. Each rail can select a 5 volt LM7805 path or a 3.3 volt LM317 path.</desc>
    <rect class="stroke-ink" x="20" y="96" width="88" height="52" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="36" y="118" font-family="ui-monospace, monospace" font-size="13" font-weight="700">12 V DC</text>
    <text class="ink" x="42" y="136" font-family="ui-monospace, monospace" font-size="11">input</text>
    <path class="stroke-ink" d="M108 122h36" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M144 70v104" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M144 70h36" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M144 174h36" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="180" y="28" width="250" height="84" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="196" y="50" font-family="ui-monospace, monospace" font-size="12" font-weight="700">Rail A · selectable</text>
    <rect class="stroke-ink" x="196" y="62" width="96" height="36" rx="2" stroke-width="1.2"></rect>
    <text class="ink" x="210" y="84" font-family="ui-monospace, monospace" font-size="12">LM7805 → 5 V</text>
    <rect class="stroke-ink" x="308" y="62" width="106" height="36" rx="2" stroke-width="1.2"></rect>
    <text class="ink" x="318" y="84" font-family="ui-monospace, monospace" font-size="12">LM317 → 3.3 V</text>
    <rect class="stroke-ink" x="180" y="132" width="250" height="84" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="196" y="154" font-family="ui-monospace, monospace" font-size="12" font-weight="700">Rail B · selectable</text>
    <rect class="stroke-ink" x="196" y="166" width="96" height="36" rx="2" stroke-width="1.2"></rect>
    <text class="ink" x="210" y="188" font-family="ui-monospace, monospace" font-size="12">LM7805 → 5 V</text>
    <rect class="stroke-ink" x="308" y="166" width="106" height="36" rx="2" stroke-width="1.2"></rect>
    <text class="ink" x="318" y="188" font-family="ui-monospace, monospace" font-size="12">LM317 → 3.3 V</text>
    <path class="stroke-ink" d="M430 70h48" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M430 174h48" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="478" y="46" width="110" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="496" y="75" font-family="ui-monospace, monospace" font-size="13">3.3 / 5 V</text>
    <rect class="stroke-ink" x="478" y="150" width="110" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="496" y="179" font-family="ui-monospace, monospace" font-size="13">3.3 / 5 V</text>
    <path class="stroke-ink" d="M588 70h40v28" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M588 174h40v-28" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="628" y="86" width="92" height="72" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="642" y="118" font-family="ui-monospace, monospace" font-size="12" font-weight="700">Breadboard</text>
    <text class="ink" x="650" y="138" font-family="ui-monospace, monospace" font-size="11">headers</text>
    <text class="ink" x="20" y="236" font-family="ui-monospace, monospace" font-size="11">Decoupling sits at the regulator pins. Two-layer layout, DRC-clean Gerbers.</text>
  </svg>
  <figcaption>12 V in, two independent rails, each selectable 3.3 V (LM317) or 5 V (LM7805).</figcaption>
</figure>

**Setting 3.3 V on the LM317.** The LM317 regulates so that 1.25 V appears between its output and adjust pins. The output is set by a resistor divider:

`V_OUT = 1.25 V × (1 + R2 / R1) + I_ADJ × R2`

I sized the adjust-pin resistor network to land the output at 3.3 V. The 5 V option is the fixed LM7805 path.

<!-- TODO: Jose — add your actual R1/R2 values and the resulting calculated V_OUT. -->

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

Source: [github.com/josemflores/breadboard-power-supply](https://github.com/josemflores/breadboard-power-supply).

<!-- TODO: Jose — add max current per rail you designed for and any thermal numbers. -->
