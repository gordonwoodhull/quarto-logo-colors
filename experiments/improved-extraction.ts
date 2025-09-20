#!/usr/bin/env -S quarto run --allow-read --allow-write

import { Image } from "./deps.ts";
import { parse, join } from "https://deno.land/std/path/mod.ts";

/**
 * Extracts colors from an image with improved handling for white backgrounds
 * @param imageData The raw image data buffer
 * @returns Array of [hexColor, percentage] tuples
 */
async function extractImprovedColors(imageData: Uint8Array, skipWhite = true): Promise<[string, number][]> {
  // Decode the image using ImageScript
  const image = await Image.decode(imageData);

  // Get image dimensions
  const width = image.width;
  const height = image.height;

  // Create a map to track color frequencies
  const colorMap: Map<string, number> = new Map();
  let totalProcessed = 0;

  // Process each pixel in the image
  // Note: ImageScript uses 1-based indexing for coordinates
  for (let y = 1; y <= height; y++) {
    for (let x = 1; x <= width; x++) {
      try {
        // Get color at current pixel position
        const color = image.getPixelAt(x, y);

        // Extract RGBA components (ImageScript uses RGBA format)
        const r = (color >> 24) & 0xFF;
        const g = (color >> 16) & 0xFF;
        const b = (color >> 8) & 0xFF;
        const a = color & 0xFF;

        // Skip fully transparent pixels
        if (a === 0) continue;

        // Skip white and near-white pixels if option is enabled
        if (skipWhite && r > 240 && g > 240 && b > 240) continue;

        // Create hex color string
        const hexColor = '#' +
          r.toString(16).padStart(2, '0') +
          g.toString(16).padStart(2, '0') +
          b.toString(16).padStart(2, '0');

        // Count occurrences
        colorMap.set(hexColor.toLowerCase(), (colorMap.get(hexColor.toLowerCase()) || 0) + 1);
        totalProcessed++;
      } catch (e) {
        // Skip error pixels
      }
    }
  }

  if (colorMap.size === 0) {
    throw new Error("Failed to extract colors from image");
  }

  // Convert to array and sort by frequency (descending)
  const sortedColors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20);  // Take top 20 colors

  // Format as [hex, percentage]
  return sortedColors.map(([hex, count]): [string, number] => {
    const percentage = (count / totalProcessed) * 100;
    return [hex, parseFloat(percentage.toFixed(2))];
  });
}

/**
 * Main function
 */
async function main() {
  const args = Deno.args;

  if (args.length === 0) {
    console.log('Usage: quarto run improved-extraction.ts <image-path>');
    Deno.exit(1);
  }

  const imagePath = args[0];
  const skipWhite = !args.includes('--include-white');

  try {
    // Read the image file
    console.log(`Processing ${imagePath} ${skipWhite ? '(skipping white pixels)' : '(including all pixels)'}`);
    const imageData = await Deno.readFile(imagePath);

    // Extract colors
    const colors = await extractImprovedColors(imageData, skipWhite);

    // Output as CSV
    const outputContent = colors.map(([hex, percentage]) => `${hex},${percentage}`).join('\n');

    // Determine output path
    const pathInfo = parse(imagePath);
    const outputPath = join(pathInfo.dir, `${pathInfo.name}-improved.csv`);

    // Write to file
    await Deno.writeTextFile(outputPath, outputContent);
    console.log(`Colors extracted and saved to: ${outputPath}`);

    // Also print to console
    console.log("\nTop colors:");
    for (const [hex, percentage] of colors) {
      console.log(`${hex}: ${percentage}%`);
    }

  } catch (error) {
    console.error(`Error processing image: ${error.message}`);
    Deno.exit(1);
  }
}

// Execute the main function
if (import.meta.main) {
  main();
}