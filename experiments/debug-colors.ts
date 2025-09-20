#!/usr/bin/env -S deno run --allow-read

import { Image } from "./deps.ts";

/**
 * Analyzes an image file to debug color extraction issues
 */
async function debugImageColors(imagePath: string): Promise<void> {
  try {
    // Read and decode the image file
    console.log(`Loading image: ${imagePath}`);
    const imageData = await Deno.readFile(imagePath);
    const image = await Image.decode(imageData);

    console.log(`Image dimensions: ${image.width}x${image.height}`);

    // Sample a few pixels from different areas of the image
    const samplePoints = [
      { x: Math.floor(image.width * 0.25), y: Math.floor(image.height * 0.25) },  // Top-left quadrant
      { x: Math.floor(image.width * 0.75), y: Math.floor(image.height * 0.25) },  // Top-right quadrant
      { x: Math.floor(image.width * 0.25), y: Math.floor(image.height * 0.75) },  // Bottom-left quadrant
      { x: Math.floor(image.width * 0.75), y: Math.floor(image.height * 0.75) },  // Bottom-right quadrant
      { x: Math.floor(image.width * 0.5), y: Math.floor(image.height * 0.5) },    // Center
    ];

    // Analyze each sample point
    for (const { x, y } of samplePoints) {
      try {
        console.log(`\nSample at (${x}, ${y}):`);

        // Get raw color value at this point
        const colorValue = image.getPixelAt(x, y);
        console.log(`Raw value: 0x${colorValue.toString(16).padStart(8, '0')}`);

        // Try different color formats and see which makes sense

        // RGBA format (R in most significant byte)
        const r1 = (colorValue >> 24) & 0xFF;
        const g1 = (colorValue >> 16) & 0xFF;
        const b1 = (colorValue >> 8) & 0xFF;
        const a1 = colorValue & 0xFF;
        console.log(`RGBA: R:${r1} G:${g1} B:${b1} A:${a1} -> #${r1.toString(16).padStart(2,'0')}${g1.toString(16).padStart(2,'0')}${b1.toString(16).padStart(2,'0')}`);

        // ARGB format (A in most significant byte)
        const a2 = (colorValue >> 24) & 0xFF;
        const r2 = (colorValue >> 16) & 0xFF;
        const g2 = (colorValue >> 8) & 0xFF;
        const b2 = colorValue & 0xFF;
        console.log(`ARGB: A:${a2} R:${r2} G:${g2} B:${b2} -> #${r2.toString(16).padStart(2,'0')}${g2.toString(16).padStart(2,'0')}${b2.toString(16).padStart(2,'0')}`);

        // BGRA format (B in most significant byte)
        const b3 = (colorValue >> 24) & 0xFF;
        const g3 = (colorValue >> 16) & 0xFF;
        const r3 = (colorValue >> 8) & 0xFF;
        const a3 = colorValue & 0xFF;
        console.log(`BGRA: B:${b3} G:${g3} R:${r3} A:${a3} -> #${r3.toString(16).padStart(2,'0')}${g3.toString(16).padStart(2,'0')}${b3.toString(16).padStart(2,'0')}`);

        // ABGR format (A in most significant byte)
        const a4 = (colorValue >> 24) & 0xFF;
        const b4 = (colorValue >> 16) & 0xFF;
        const g4 = (colorValue >> 8) & 0xFF;
        const r4 = colorValue & 0xFF;
        console.log(`ABGR: A:${a4} B:${b4} G:${g4} R:${r4} -> #${r4.toString(16).padStart(2,'0')}${g4.toString(16).padStart(2,'0')}${b4.toString(16).padStart(2,'0')}`);

      } catch (e) {
        console.error(`Error getting pixel at (${x}, ${y}): ${e.message}`);
      }
    }

  } catch (error) {
    console.error(`Error: ${error.message}`);
  }
}

// Main function
async function main() {
  const args = Deno.args;

  if (args.length === 0) {
    console.log('Usage: deno run --allow-read debug-colors.ts <image-path>');
    Deno.exit(1);
  }

  await debugImageColors(args[0]);
}

// Run the script
if (import.meta.main) {
  main();
}