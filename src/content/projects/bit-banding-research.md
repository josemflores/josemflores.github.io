---
title: Bit-Banding vs. Read-Modify-Write on ARM Cortex-M4
summary: "SRAM bit-banding on a TM4C123 recorded 0 failed updates under interrupt contention, versus ~300 lost per 1M for unprotected RMW, at ~851 vs. ~16 cycles per 32-bit write."
date: 2026-05-01
status: complete
tags: [Embedded, Research]
tools: [C, ARM Cortex-M4, TM4C123GXL, SysTick]
featured: false
github: https://github.com/subhaanelburz/bit-band-research
# TODO: Jose — add a cover image (poster preview, LaunchPad photo, or results chart) and uncomment:
# cover: ../../assets/projects/bit-banding-research/cover.jpg
# coverAlt: TM4C123GXL LaunchPad used for the bit-banding benchmarks
specs:
  - { label: Organization, value: 'ACM at UTA · 7-member research team' }
  - { label: Platform, value: 'TM4C123GXL LaunchPad (Cortex-M4F)' }
  - { label: Measurement, value: 'SysTick cycle counts' }
  - { label: Reliability, value: '0 failed updates vs. ~300 lost / 1M (unprotected RMW)' }
  - { label: Cycle cost, value: '~851 vs. ~16 cycles per 32-bit write' }
  - { label: Venue, value: 'UTA STEMposium, May 2026' }
---

## Overview

Setting one bit in SRAM looks trivial, but how you do it matters on a microcontroller with interrupts. This project measures ARM Cortex-M **bit-banding** against plain **read-modify-write (RMW)** on a TM4C123GXL: cycle cost of a 32-bit write, and whether updates stay intact when interrupts compete for the same word. Results were presented at UTA STEMposium in May 2026.

## My Role

I implemented the SRAM single-bit RMW benchmark in C and collected SysTick cycle data as part of a 7-member ACM at UTA research team.

## Design

**Read-modify-write.** In C, `REG |= (1u << n);` compiles to a load, an OR, and a store. If an interrupt fires between the load and the store and changes the same register, the store writes back a stale value and the ISR's change is lost.

**Bit-banding.** The Cortex-M4 maps every bit in the first 1 MB of SRAM and peripheral space to its own 32-bit word in an alias region. Writing that word sets or clears a single bit in one store, so the update is atomic.

| Region | Bit-band range | Alias base |
| --- | --- | --- |
| SRAM | `0x2000_0000` – `0x200F_FFFF` | `0x2200_0000` |
| Peripheral | `0x4000_0000` – `0x400F_FFFF` | `0x4200_0000` |

`alias_addr = alias_base + (byte_offset × 32) + (bit_number × 4)`

<figure class="tech-figure">
  <svg viewBox="0 0 720 220" role="img" aria-labelledby="bb-alias-title bb-alias-desc">
    <title id="bb-alias-title">Cortex-M4 SRAM bit-band alias mapping</title>
    <desc id="bb-alias-desc">Each SRAM bit maps to a unique 32-bit word in the alias region, so a store updates one bit atomically.</desc>
    <rect class="stroke-ink" x="24" y="36" width="220" height="148" rx="4" stroke-width="1.4"></rect>
    <text class="ink" x="40" y="62" font-family="ui-monospace, monospace" font-size="13" font-weight="700">SRAM bit-band</text>
    <text class="ink" x="40" y="86" font-family="ui-monospace, monospace" font-size="12">0x2000_0000</text>
    <text class="ink" x="40" y="108" font-family="ui-monospace, monospace" font-size="12">… one bit n …</text>
    <text class="ink" x="40" y="130" font-family="ui-monospace, monospace" font-size="12">0x200F_FFFF</text>
    <text class="ink" x="40" y="160" font-family="ui-monospace, monospace" font-size="11">1 MB window</text>
    <path class="stroke-ink" d="M260 110h80" stroke-width="1.4" marker-end="url(#bb-arrow)"></path>
    <defs>
      <marker id="bb-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="currentColor"></path>
      </marker>
    </defs>
    <text class="ink" x="268" y="100" font-family="ui-monospace, monospace" font-size="11">×32 + bit×4</text>
    <rect class="stroke-ink" x="356" y="36" width="340" height="148" rx="4" stroke-width="1.4"></rect>
    <text class="ink" x="372" y="62" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Alias region</text>
    <text class="ink" x="372" y="86" font-family="ui-monospace, monospace" font-size="12">0x2200_0000</text>
    <text class="ink" x="372" y="108" font-family="ui-monospace, monospace" font-size="12">one 32-bit word per bit</text>
    <text class="ink" x="372" y="130" font-family="ui-monospace, monospace" font-size="12">store → atomic set/clear</text>
    <text class="ink" x="372" y="160" font-family="ui-monospace, monospace" font-size="11">no load-or-store window</text>
  </svg>
  <figcaption>Bit-banding turns a three-instruction RMW into one store against a unique alias word.</figcaption>
</figure>

## Build & Testing

The benchmark is a single-bit RMW loop in SRAM, timed with SysTick on the TM4C123GXL. Interrupt contention is injected so a competing handler writes the same word. Lost or failed updates are counted over 1 million iterations; cycle cost is reported per 32-bit write.

<figure class="tech-figure">
  <svg viewBox="0 0 720 280" role="img" aria-labelledby="bb-res-title bb-res-desc">
    <title id="bb-res-title">Bit-banding versus unprotected read-modify-write</title>
    <desc id="bb-res-desc">Bit-banding had 0 failed updates per million iterations and about 851 cycles per 32-bit write. Unprotected RMW lost about 300 updates per million and took about 16 cycles per 32-bit write.</desc>
    <text class="ink" x="24" y="32" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Measured tradeoff · SysTick on TM4C123GXL</text>
    <text class="ink" x="24" y="68" font-family="ui-monospace, monospace" font-size="11">Failed / lost updates per 1M iterations</text>
    <text class="ink" x="24" y="96" font-family="ui-monospace, monospace" font-size="12">bit-band</text>
    <rect class="bar-ok" x="120" y="82" width="8" height="18"></rect>
    <text class="ink" x="136" y="96" font-family="ui-monospace, monospace" font-size="12">0</text>
    <text class="ink" x="24" y="126" font-family="ui-monospace, monospace" font-size="12">RMW</text>
    <rect class="bar-accent" x="120" y="112" width="300" height="18"></rect>
    <text class="ink" x="428" y="126" font-family="ui-monospace, monospace" font-size="12">~300</text>
    <text class="ink" x="24" y="168" font-family="ui-monospace, monospace" font-size="11">Cycles per 32-bit write</text>
    <text class="ink" x="24" y="196" font-family="ui-monospace, monospace" font-size="12">bit-band</text>
    <rect class="bar-accent" x="120" y="182" width="340" height="18"></rect>
    <text class="ink" x="468" y="196" font-family="ui-monospace, monospace" font-size="12">~851</text>
    <text class="ink" x="24" y="226" font-family="ui-monospace, monospace" font-size="12">RMW</text>
    <rect class="bar-ok" x="120" y="212" width="16" height="18"></rect>
    <text class="ink" x="144" y="226" font-family="ui-monospace, monospace" font-size="12">~16</text>
    <text class="ink" x="24" y="260" font-family="ui-monospace, monospace" font-size="11">Atomicity vs. cycle cost, same SRAM word, interrupt contention.</text>
  </svg>
  <figcaption>Bit-banding: 0 failed updates and ~851 cycles per 32-bit write. Unprotected RMW: ~300 lost updates per 1M and ~16 cycles.</figcaption>
</figure>

## Results / What I Learned

- Bit-banding recorded **0 failed updates** under interrupt contention. Unprotected RMW lost **~300 updates per 1M iterations**.
- A 32-bit write cost **~851 cycles** with bit-banding and **~16 cycles** with RMW.
- Atomicity is not free: the alias store removes the load-or-store window and spends far more cycles doing it.
- Presented at UTA STEMposium, May 2026.

Source: [github.com/subhaanelburz/bit-band-research](https://github.com/subhaanelburz/bit-band-research).
