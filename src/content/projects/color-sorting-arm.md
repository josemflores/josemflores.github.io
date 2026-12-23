---
title: Vision-Based Color Sorting Robotic Arm
summary: A webcam and OpenCV HSV pipeline classifies colored cubes in real time and sends serial commands to an Arduino-driven 5-DOF arm.
date: 2026-02-01
status: in-progress
tags: [Embedded, Software, Hardware]
tools: [Python, OpenCV, Arduino, Serial/UART]
featured: false
# TODO: Jose — add a cover photo of the arm and uncomment:
# cover: ../../assets/projects/color-sorting-arm/cover.jpg
# coverAlt: 5-DOF robotic arm sorting colored cubes
specs:
  - { label: Organization, value: 'AutonoBots UTA (Feb 2026 – present)' }
  - { label: Arm, value: '5 degrees of freedom' }
  - { label: Vision, value: 'OpenCV HSV thresholding + contour detection' }
  - { label: Link, value: 'PC → Arduino over serial' }
---

## Overview

An autonomous sorting system built with AutonoBots UTA. A webcam watches the workspace, and an OpenCV pipeline classifies colored cubes in real time. The PC then sends serial commands to an Arduino that drives a 5-degree-of-freedom arm to pick and place each cube.

## My Role

I'm developing the OpenCV HSV contour-detection pipeline: classifying colored cubes from a webcam in real time, tuning color thresholds for variable lighting, and sending serial commands to the Arduino that drives the arm.

## Design

<figure class="tech-figure">
  <svg viewBox="0 0 740 180" role="img" aria-labelledby="arm-title arm-desc">
    <title id="arm-title">Color-sorting arm pipeline</title>
    <desc id="arm-desc">A webcam feeds OpenCV HSV contour detection on a PC, which sends serial commands to an Arduino driving a 5 degree of freedom arm.</desc>
    <rect class="stroke-ink" x="16" y="56" width="110" height="56" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="36" y="89" font-family="ui-monospace, monospace" font-size="13">Webcam</text>
    <path class="stroke-ink" d="M126 84h28" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="154" y="40" width="180" height="88" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="174" y="74" font-family="ui-monospace, monospace" font-size="13" font-weight="700">OpenCV · Python</text>
    <text class="ink" x="174" y="96" font-family="ui-monospace, monospace" font-size="11">BGR → HSV masks</text>
    <text class="ink" x="174" y="114" font-family="ui-monospace, monospace" font-size="11">contour classify</text>
    <path class="stroke-ink" d="M334 84h28" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="362" y="56" width="110" height="56" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="386" y="89" font-family="ui-monospace, monospace" font-size="13">Serial</text>
    <path class="stroke-ink" d="M472 84h28" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="500" y="56" width="100" height="56" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="518" y="89" font-family="ui-monospace, monospace" font-size="13">Arduino</text>
    <path class="stroke-ink" d="M600 84h28" stroke-width="1.4"></path>
    <rect class="stroke-ink" x="628" y="56" width="96" height="56" rx="3" stroke-width="1.4"></rect>
    <text class="ink" x="646" y="89" font-family="ui-monospace, monospace" font-size="13">5-DOF</text>
    <text class="ink" x="16" y="160" font-family="ui-monospace, monospace" font-size="11">Hue thresholds tuned for variable lighting; pick-and-place follows the classified color.</text>
  </svg>
  <figcaption>Webcam → OpenCV HSV contours → serial → Arduino → 5-DOF arm.</figcaption>
</figure>

**Detection.** Each frame is converted from BGR to HSV. Hue separates colors more reliably than RGB when brightness changes. Per-color HSV ranges produce binary masks, and contour detection on each mask finds a cube's position and size.

**Lighting robustness.** I tuned the thresholds so detection holds up under variable lighting, which is where fixed RGB thresholds typically fail.

**Actuation.** After classifying a cube, the PC sends a serial command to the Arduino, which sequences the arm's servos to pick up the cube and drop it in the bin for that color.

<!-- TODO: Jose — document the serial command format and the HSV ranges you settled on. -->

## Build & Testing

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>Detection overlay: masks and bounding boxes on live video.</figcaption></figure>
<!-- TODO: Jose — add a screenshot of the detection overlay and a photo/GIF of the arm sorting. -->

<!-- TODO: Jose — add measured numbers: frame rate, classification accuracy across lighting conditions, cycle time per cube. -->

## Results / What I Learned

- Real-time color classification with HSV contour detection, tuned for changing lighting.

<!-- TODO: Jose — quantify results once testing is done. -->

## Next Steps

- Measure classification accuracy under different lighting conditions.
- Measure the end-to-end cycle time per cube.

<!-- TODO: Jose — update with the team's roadmap. -->
