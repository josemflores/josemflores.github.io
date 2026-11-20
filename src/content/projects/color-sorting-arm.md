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

<!-- TODO: Jose — specify what you personally built (vision pipeline, serial protocol, Arduino firmware, kinematics, calibration) vs. teammates. -->

I'm working on the vision-to-motion pipeline: HSV contour detection, tuning the color thresholds for variable lighting, and the serial commands that drive the Arduino.

## Design

<figure class="photo-placeholder"><span>Photo coming soon</span><figcaption>System diagram: webcam → OpenCV (Python) → serial → Arduino → servos.</figcaption></figure>
<!-- TODO: Jose — add a system block diagram. -->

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
