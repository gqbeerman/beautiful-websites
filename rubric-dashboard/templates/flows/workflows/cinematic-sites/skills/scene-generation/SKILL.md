# Scene Generation

## Purpose
Generate AI hero imagery and animate it into a scroll-ready video sequence.

## Input
- Brand data from the Brand Analysis step (colors, style, business type)

## Process
1. Generate a hero image using AI (Nano Banana Pro) based on brand identity
2. Animate the image into a 5s video using Kling 3.0 Pro via WaveSpeed
3. Extract JPEG frames from the video using FFmpeg for scroll-driven animation
4. Store frames in the site's assets folder

## Output
- Hero image and animated video
- Extracted frame sequence for scroll animation
- Cost: ~$0.56 per site (video generation)
