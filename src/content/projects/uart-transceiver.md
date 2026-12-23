---
title: UART Transceiver & Peripheral Suite
summary: Full-duplex UART in synthesizable Verilog on a Basys3 (Artix-7) with 16× oversampling and framing-error detection — no vendor IP.
date: 2026-05-01
status: complete
tags: [FPGA/HDL, Hardware]
tools: [Verilog, Vivado, Artix-7, Basys3]
featured: true
order: 2
github: https://github.com/josemflores/basys3-uart-hdl-peripheral-suite
# TODO: Jose — add a cover image (board photo, block diagram, or simulation waveform) and uncomment:
# cover: ../../assets/projects/uart-transceiver/cover.jpg
# coverAlt: Basys3 board running the UART transceiver
specs:
  - { label: Baud rate, value: '9600' }
  - { label: Oversampling, value: '16×' }
  - { label: Error detection, value: 'Stop-bit framing error' }
  - { label: Debounce window, value: '10 ms (counter-based)' }
  - { label: Display, value: '4-digit 7-segment, TDM at 760 Hz refresh' }
  - { label: Vendor IP cores, value: '0' }
---

## Overview

A full-duplex UART transceiver written in synthesizable Verilog for the Digilent Basys3 (Xilinx Artix-7). TX and RX run as independent state machines, so the board can send and receive at the same time at 9600 baud. Every supporting peripheral — baud generator, debouncer, display driver — is written from scratch instead of pulled from vendor IP.

## My Role

I designed, simulated, and implemented every module in the design:

- TX and RX finite state machines.
- A 16× oversampling baud-rate generator.
- Stop-bit framing-error detection on the receiver.
- A 10 ms counter-based button debouncer.
- A time-division-multiplexed 4-digit 7-segment controller.

## Design

<figure class="tech-figure">
  <svg viewBox="0 0 740 280" role="img" aria-labelledby="uart-title uart-desc">
    <title id="uart-title">Basys3 UART and peripheral suite block diagram</title>
    <desc id="uart-desc">A 100 megahertz clock feeds a 16 times oversampling baud generator. Independent TX and RX state machines run at 9600 baud. A 10 millisecond debouncer and a 760 hertz 7-segment controller sit beside the UART.</desc>
    <rect class="stroke-ink" x="20" y="28" width="120" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="40" y="57" font-family="ui-monospace, monospace" font-size="13">100 MHz clk</text>
    <path class="stroke-ink" d="M140 52h40" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="180" y="20" width="200" height="64" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="198" y="46" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Baud generator</text>
    <text class="ink" x="198" y="66" font-family="ui-monospace, monospace" font-size="11">16× · tick ≈ 651 cycles</text>
    <path class="stroke-ink" d="M380 40h40" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M380 64h40" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="420" y="16" width="140" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="456" y="45" font-family="ui-monospace, monospace" font-size="13">TX FSM</text>
    <rect class="stroke-ink" x="420" y="72" width="140" height="48" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="456" y="101" font-family="ui-monospace, monospace" font-size="13">RX FSM</text>
    <path class="stroke-ink" d="M560 40h48" stroke-width="1.4"></path>
    <path class="stroke-ink" d="M560 96h48" stroke-width="1.4"></path>
    <text class="ink" x="616" y="44" font-family="ui-monospace, monospace" font-size="12">TX 9600</text>
    <text class="ink" x="616" y="100" font-family="ui-monospace, monospace" font-size="12">RX 9600</text>
    <text class="ink" x="430" y="140" font-family="ui-monospace, monospace" font-size="11">framing error on bad stop bit</text>
    <rect class="stroke-ink" x="20" y="168" width="200" height="72" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="36" y="196" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Debouncer</text>
    <text class="ink" x="36" y="218" font-family="ui-monospace, monospace" font-size="11">10 ms · 1e6 cycles @ 100 MHz</text>
    <rect class="stroke-ink" x="250" y="168" width="250" height="72" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="266" y="196" font-family="ui-monospace, monospace" font-size="13" font-weight="700">7-segment controller</text>
    <text class="ink" x="266" y="218" font-family="ui-monospace, monospace" font-size="11">4-digit TDM · 760 Hz refresh</text>
    <rect class="stroke-ink" x="530" y="168" width="190" height="72" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="548" y="196" font-family="ui-monospace, monospace" font-size="13" font-weight="700">Basys3 I/O</text>
    <text class="ink" x="548" y="218" font-family="ui-monospace, monospace" font-size="11">buttons · anodes · cathodes</text>
    <text class="ink" x="20" y="264" font-family="ui-monospace, monospace" font-size="11">All modules synthesizable Verilog. Vendor IP cores: 0.</text>
  </svg>
  <figcaption>Independent TX/RX FSMs share a 16× baud tick. Debouncer and 7-segment driver are written without vendor IP.</figcaption>
</figure>

**Baud generation.** The receiver samples each bit 16 times. At 9600 baud from the Basys3's 100 MHz clock, that's a tick every 100 MHz ÷ (9600 × 16) ≈ 651 clock cycles.

**Receiver.** RX waits for the falling edge of the start bit and re-checks it at mid-bit (sample 8 of 16) to reject glitches. After that it samples each data bit at its center, LSB first. If the line isn't high during the stop bit, it flags a framing error.

**Transmitter.** TX is a separate FSM (idle → start → 8 data bits → stop), so transmit and receive can overlap.

**Peripherals.** The debouncer only accepts a button change after the input has been stable for 10 ms (1,000,000 cycles at 100 MHz). The display controller drives one digit at a time and cycles through all four at a 760 Hz refresh rate, which is fast enough that no flicker is visible.

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>RX/TX state diagrams.</figcaption></figure>
<!-- TODO: Jose — add state machine diagrams for TX and RX. -->

## Build & Testing

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Vivado behavioral simulation of a received byte.</figcaption></figure>
<!-- TODO: Jose — add a Vivado simulation waveform screenshot (show start bit, data bits, stop bit, and the framing-error flag). -->

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Basys3 running the design, connected to a PC terminal.</figcaption></figure>
<!-- TODO: Jose — add a board photo; note how you tested on hardware (PuTTY/terminal loopback, scope on the TX pin, etc.). -->

<!-- TODO: Jose — add resource utilization from Vivado (LUTs, FFs) and timing slack. -->

## Results / What I Learned

- Full-duplex operation at 9600 baud with framing-error detection, built without any vendor IP cores.
- Oversampling and mid-bit sampling make the receiver tolerant of small clock mismatches between the two ends of the link.
- Writing the debouncer and display driver myself made counter sizing and clock-enable design concrete instead of a black box.

Source: [github.com/josemflores/basys3-uart-hdl-peripheral-suite](https://github.com/josemflores/basys3-uart-hdl-peripheral-suite).

<!-- TODO: Jose — add any measured results (bit error rate in loopback, max tested baud, utilization numbers). -->
