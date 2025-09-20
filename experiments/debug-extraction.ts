#!/usr/bin/env -S quarto run --allow-read --allow-write

import { Image } from "./deps.ts";
import { basename } from "https://deno.land/std/path/mod.ts";

/**
 * Extracts colors and provides debug output
 */
async function debugColorExtraction(imagePath: string): Promise<void> {
  try {
    // Read the image file
    console.log(`Loading image: ${imagePath}`);
    const imageData = await Deno.readFile(imagePath);

    // Decode the image
    const image = await Image.decode(imageData);
    console.log(`Image dimensions: ${image.width}x${image.height}`);

    // Create color maps for different interpretations
    const rgbaMap = new Map<string, number>();
    const argbMap = new Map<string, number>();
    const bgraMap = new Map<string, number>();
    const abgrMap = new Map<string, number>();

    // Process a sample of pixels for speed (every 4th pixel)
    const sampleInterval = 4;
    let totalProcessed = 0;

    for (let y = 1; y <= image.height; y += sampleInterval) {
      for (let x = 1; x <= image.width; x += sampleInterval) {
        try {
          // Get raw color value
          const colorValue = image.getPixelAt(x, y);

          // RGBA format (R in most significant byte)
          const r1 = (colorValue >> 24) & 0xFF;
          const g1 = (colorValue >> 16) & 0xFF;
          const b1 = (colorValue >> 8) & 0xFF;
          const a1 = colorValue & 0xFF;

          // Skip fully transparent pixels
          if (a1 === 0) continue;

          // RGBA hex
          const rgbaHex = '#' +
            r1.toString(16).padStart(2, '0') +
            g1.toString(16).padStart(2, '0') +
            b1.toString(16).padStart(2, '0');
          rgbaMap.set(rgbaHex.toLowerCase(), (rgbaMap.get(rgbaHex.toLowerCase()) || 0) + 1);

          // ARGB format (A in most significant byte)
          const a2 = (colorValue >> 24) & 0xFF;
          const r2 = (colorValue >> 16) & 0xFF;
          const g2 = (colorValue >> 8) & 0xFF;
          const b2 = colorValue & 0xFF;

          // ARGB hex (excluding alpha in hex)
          const argbHex = '#' +
            r2.toString(16).padStart(2, '0') +
            g2.toString(16).padStart(2, '0') +
            b2.toString(16).padStart(2, '0');
          argbMap.set(argbHex.toLowerCase(), (argbMap.get(argbHex.toLowerCase()) || 0) + 1);

          // BGRA format (B in most significant byte)
          const b3 = (colorValue >> 24) & 0xFF;
          const g3 = (colorValue >> 16) & 0xFF;
          const r3 = (colorValue >> 8) & 0xFF;
          const a3 = colorValue & 0xFF;

          // BGRA hex
          const bgraHex = '#' +
            r3.toString(16).padStart(2, '0') +
            g3.toString(16).padStart(2, '0') +
            b3.toString(16).padStart(2, '0');
          bgraMap.set(bgraHex.toLowerCase(), (bgraMap.get(bgraHex.toLowerCase()) || 0) + 1);

          // ABGR format (A in most significant byte)
          const a4 = (colorValue >> 24) & 0xFF;
          const b4 = (colorValue >> 16) & 0xFF;
          const g4 = (colorValue >> 8) & 0xFF;
          const r4 = colorValue & 0xFF;

          // ABGR hex
          const abgrHex = '#' +
            r4.toString(16).padStart(2, '0') +
            g4.toString(16).padStart(2, '0') +
            b4.toString(16).padStart(2, '0');
          abgrMap.set(abgrHex.toLowerCase(), (abgrMap.get(abgrHex.toLowerCase()) || 0) + 1);

          totalProcessed++;
        } catch (e) {
          console.error(`Error at (${x}, ${y}): ${e.message}`);
        }
      }
    }

    console.log(`Processed ${totalProcessed} pixels (sampled every ${sampleInterval} pixels)`);

    // Helper function to sort and print top colors
    function printTopColors(map: Map<string, number>, name: string, totalPixels: number) {
      console.log(`\nTop 10 colors using ${name} format:`);
      const sortedColors = [...map.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      for (const [hex, count] of sortedColors) {
        const percentage = (count / totalProcessed) * 100;
        console.log(`${hex}: ${percentage.toFixed(2)}%`);
      }

      // Save to file for easier comparison
      const fileContent = sortedColors.map(([hex, count]) => {
        const percentage = (count / totalProcessed) * 100;
        return `${hex},${percentage.toFixed(2)}`;
      }).join('\n');

      const fileBasename = basename(imagePath, ".png");
      const outputPath = `test/${fileBasename}-${name}.csv`;
      Deno.writeTextFileSync(outputPath, fileContent);
      console.log(`Saved top colors to: ${outputPath}`);
    }

    // Print and save top colors for each format
    printTopColors(rgbaMap, "rgba", totalProcessed);
    printTopColors(argbMap, "argb", totalProcessed);
    printTopColors(bgraMap, "bgra", totalProcessed);
    printTopColors(abgrMap, "abgr", totalProcessed);

  } catch (error) {
    console.error(`Error processing image: ${error.message}`);
  }
}

// Main function
async function main() {
  const args = Deno.args;

  if (args.length === 0) {
    console.log('Usage: quarto run debug-extraction.ts <image-path>');
    Deno.exit(1);
  }

  await debugColorExtraction(args[0]);
}

// Run the script
if (import.meta.main) {
  main();
}