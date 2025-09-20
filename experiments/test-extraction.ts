#!/usr/bin/env -S quarto run --allow-read --allow-write

import { Image } from "./deps.ts";

/**
 * Test multiple bit-shifting approaches for color extraction
 */
async function testColorExtraction(imagePath: string): Promise<void> {
  try {
    console.log(`Processing image: ${imagePath}`);
    const imageData = await Deno.readFile(imagePath);
    const image = await Image.decode(imageData);
    console.log(`Image dimensions: ${image.width}x${image.height}`);

    // Get some sample pixels first
    const samplePoints = [
      { x: 128, y: 128 },
      { x: 384, y: 128 },
      { x: 128, y: 384 },
      { x: 384, y: 384 },
      { x: 256, y: 256 },
    ];

    console.log("\nSample pixel values:");
    for (const { x, y } of samplePoints) {
      const color = image.getPixelAt(x, y);
      console.log(`Pixel at (${x}, ${y}): 0x${color.toString(16).padStart(8, '0')}`);
    }

    // Get the top colors using a few different bit-shifting approaches

    // Approach 1: Original RGBA bit-shifting (R in most significant byte)
    console.log("\n1. Using original RGBA approach (R in most significant byte):");
    const originalResults = extractWithShifts(
      image,
      c => (c >> 24) & 0xFF,  // R
      c => (c >> 16) & 0xFF,  // G
      c => (c >> 8) & 0xFF,   // B
      c => c & 0xFF           // A
    );
    console.log(originalResults.join("\n"));

    // Approach 2: ABGR (A in most significant byte)
    console.log("\n2. Using ABGR approach (A in most significant byte):");
    const abgrResults = extractWithShifts(
      image,
      c => c & 0xFF,          // R
      c => (c >> 8) & 0xFF,   // G
      c => (c >> 16) & 0xFF,  // B
      c => (c >> 24) & 0xFF   // A
    );
    console.log(abgrResults.join("\n"));

    // Approach 3: BGRA (B in most significant byte)
    console.log("\n3. Using BGRA approach (B in most significant byte):");
    const bgraResults = extractWithShifts(
      image,
      c => (c >> 8) & 0xFF,   // R
      c => (c >> 16) & 0xFF,  // G
      c => (c >> 24) & 0xFF,  // B
      c => c & 0xFF           // A
    );
    console.log(bgraResults.join("\n"));

    // Approach 4: Try something different - RGB with alpha masking
    console.log("\n4. Using RGB with mask for pixels with alpha < 255:");
    const alphaFilteredResults = extractWithAlphaFiltering(
      image,
      c => (c >> 24) & 0xFF,  // R
      c => (c >> 16) & 0xFF,  // G
      c => (c >> 8) & 0xFF,   // B
      c => c & 0xFF,          // A
      200                     // Alpha threshold
    );
    console.log(alphaFilteredResults.join("\n"));

  } catch (error) {
    console.error(`Error: ${error.message}`);
  }
}

/**
 * Extract colors using custom bit shifts
 */
function extractWithShifts(
  image: any,
  rShift: (c: number) => number,
  gShift: (c: number) => number,
  bShift: (c: number) => number,
  aShift: (c: number) => number
): string[] {
  const colorMap = new Map<string, number>();
  const totalPixels = image.width * image.height;
  const sampleInterval = 8; // Sample less frequently for speed

  // Process pixels
  for (let y = 1; y <= image.height; y += sampleInterval) {
    for (let x = 1; x <= image.width; x += sampleInterval) {
      try {
        const color = image.getPixelAt(x, y);
        const r = rShift(color);
        const g = gShift(color);
        const b = bShift(color);
        const a = aShift(color);

        // Skip transparent pixels
        if (a === 0) continue;

        // Create hex color
        const hexColor = '#' +
          r.toString(16).padStart(2, '0') +
          g.toString(16).padStart(2, '0') +
          b.toString(16).padStart(2, '0');

        colorMap.set(hexColor.toLowerCase(), (colorMap.get(hexColor.toLowerCase()) || 0) + 1);
      } catch (e) {
        // Skip errors
      }
    }
  }

  // Sort and take top 10
  const sortedColors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // Format results
  return sortedColors.map(([hex, count]) => {
    const percentage = (count / (Math.ceil(totalPixels / (sampleInterval * sampleInterval)))) * 100;
    return `${hex}: ${percentage.toFixed(2)}%`;
  });
}

/**
 * Extract colors with alpha filtering
 */
function extractWithAlphaFiltering(
  image: any,
  rShift: (c: number) => number,
  gShift: (c: number) => number,
  bShift: (c: number) => number,
  aShift: (c: number) => number,
  alphaThreshold: number
): string[] {
  const colorMap = new Map<string, number>();
  let totalSampled = 0;
  const sampleInterval = 4;

  // Process pixels
  for (let y = 1; y <= image.height; y += sampleInterval) {
    for (let x = 1; x <= image.width; x += sampleInterval) {
      try {
        const color = image.getPixelAt(x, y);
        const r = rShift(color);
        const g = gShift(color);
        const b = bShift(color);
        const a = aShift(color);

        // Skip pixels with alpha below threshold
        if (a < alphaThreshold) continue;

        // Skip white and near-white pixels
        if (r > 240 && g > 240 && b > 240) continue;

        // Create hex color
        const hexColor = '#' +
          r.toString(16).padStart(2, '0') +
          g.toString(16).padStart(2, '0') +
          b.toString(16).padStart(2, '0');

        colorMap.set(hexColor.toLowerCase(), (colorMap.get(hexColor.toLowerCase()) || 0) + 1);
        totalSampled++;
      } catch (e) {
        // Skip errors
      }
    }
  }

  if (totalSampled === 0) {
    return ["No non-white pixels found above alpha threshold"];
  }

  // Sort and take top 10
  const sortedColors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  // Format results
  return sortedColors.map(([hex, count]) => {
    const percentage = (count / totalSampled) * 100;
    return `${hex}: ${percentage.toFixed(2)}%`;
  });
}

// Main function
async function main() {
  const args = Deno.args;

  if (args.length === 0) {
    console.log('Usage: quarto run test-extraction.ts <image-path>');
    Deno.exit(1);
  }

  await testColorExtraction(args[0]);
}

// Run the script
if (import.meta.main) {
  main();
}