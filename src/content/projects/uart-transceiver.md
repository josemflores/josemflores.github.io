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

<!-- TODO: Jose — confirm this was a solo project; if not, adjust "My Role". -->

## My Role

I designed, simulated, and implemented every module in the design:

- TX and RX finite state machines.
- A 16× oversampling baud-rate generator.
- Stop-bit framing-error detection on the receiver.
- A 10 ms counter-based button debouncer.
- A time-division-multiplexed 4-digit 7-segment controller.

## Design

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Block diagram: baud generator → TX/RX FSMs → peripherals.</figcaption></figure>
<!-- TODO: Jose — add block diagram: ![UART block diagram](../../assets/projects/uart-transceiver/block-diagram.png) -->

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

<!-- TODO: Jose — add any measured results (bit error rate in loopback, max tested baud, utilization numbers). -->
