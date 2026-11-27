---
title: Bit-Banding vs. Read-Modify-Write on ARM Cortex-M4
summary: Benchmarking the cycle cost, code size, and interrupt-safety of bit-banding against read-modify-write bit manipulation on a TM4C123 LaunchPad.
date: 2025-08-01
status: in-progress
tags: [Embedded, Research]
tools: [C, ARM Cortex-M4, TM4C123GXL]
featured: false
github: https://github.com/subhaanelburz/bit-band-research
# TODO: Jose — add a cover image (poster preview, LaunchPad photo, or results chart) and uncomment:
# cover: ../../assets/projects/bit-banding-research/cover.jpg
# coverAlt: TM4C123GXL LaunchPad used for the bit-banding benchmarks
specs:
  - { label: Organization, value: 'ACM at UTA (Aug 2025 – present)' }
  - { label: Platform, value: 'TM4C123GXL LaunchPad (Cortex-M4F)' }
  - { label: Metrics, value: 'Cycle cost · code size · atomicity' }
  - { label: Output, value: 'Poster for UTA STEMposium' }
---

## Overview

Setting one bit in a hardware register looks trivial, but how you do it matters on a microcontroller with interrupts. This project measures the tradeoff between ARM Cortex-M **bit-banding** and plain **read-modify-write (RMW)** on a TM4C123GXL. It compares cycle cost, code size, and whether updates stay atomic when interrupts compete for the same register. The results are going on a poster for UTA's STEMposium.

## My Role

I'm an undergraduate researcher with ACM at UTA. I write the C benchmarks, run the measurements, and lead poster and presentation development.

<!-- TODO: Jose — name your mentor/advisor and any collaborators. -->

## Design

**Read-modify-write.** In C, `REG |= (1u << n);` compiles to a load, an OR, and a store — three instructions. If an interrupt fires between the load and the store and changes the same register, the store writes back a stale value and the ISR's change is lost.

**Bit-banding.** The Cortex-M4 maps every bit in the first 1 MB of SRAM and peripheral space to its own 32-bit word in an alias region. Writing that word sets or clears a single bit in one store, so the update is atomic.

| Region | Bit-band range | Alias base |
| --- | --- | --- |
| SRAM | `0x2000_0000` – `0x200F_FFFF` | `0x2200_0000` |
| Peripheral | `0x4000_0000` – `0x400F_FFFF` | `0x4200_0000` |

`alias_addr = alias_base + (byte_offset × 32) + (bit_number × 4)`

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Benchmark setup: test harness, timer/ISR contention, measurement method.</figcaption></figure>
<!-- TODO: Jose — describe the measurement method (DWT cycle counter, SysTick, GPIO toggle + scope) and how you generate interrupt contention. -->

## Build & Testing

<!-- TODO: Jose — add result tables/charts: cycles per operation, code size (bytes) per method, lost-update counts under contention. -->

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Results chart: cycles and code size, bit-band vs. RMW.</figcaption></figure>

## Results / What I Learned

<!-- TODO: Jose — fill in quantified results once benchmarking is complete. -->

- In progress — preliminary measurements under way.

## Next Steps

- Finish benchmarks across optimization levels.
- Finalize the STEMposium poster.

<!-- TODO: Jose — link the poster PDF here when it's done. -->
