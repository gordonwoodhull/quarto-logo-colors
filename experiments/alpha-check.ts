#!/usr/bin/env -S quarto run --allow-read --allow-write

import { Image } from "./deps.ts";

/**
 * Checks alpha channel distribution in the image
 */
async function checkAlphaDistribution(imagePath: string): Promise<void> {
  try {
    // Read the image file
    console.log(`Loading image: ${imagePath}`);
    const imageData = await Deno.readFile(imagePath);

    // Decode the image
    const image = await Image.decode(imageData);
    console.log(`Image dimensions: ${image.width}x${image.height}`);

    // Count alpha value distributions
    const alphaDistribution = new Map<number, number>();
    let totalPixels = 0;
    let colorPixels = 0;
    let whitePixels = 0;
    let nearWhitePixels = 0;
    let transparentPixels = 0;

    // Sample every 2nd pixel
    const sampleInterval = 2;

    for (let y = 1; y <= image.height; y += sampleInterval) {
      for (let x = 1; x <= image.width; x += sampleInterval) {
        try {
          // Get raw color value
          const colorValue = image.getPixelAt(x, y);

          // Extract RGBA components
          const r = (colorValue >> 24) & 0xFF;
          const g = (colorValue >> 16) & 0xFF;
          const b = (colorValue >> 8) & 0xFF;
          const a = colorValue & 0xFF;

          totalPixels++;

          // Count alpha values
          alphaDistribution.set(a, (alphaDistribution.get(a) || 0) + 1);

          // Count white and near-white pixels
          if (a === 0) {
            transparentPixels++;
          } else if (r > 250 && g > 250 && b > 250) {
            whitePixels++;
          } else if (r > 240 && g > 240 && b > 240) {
            nearWhitePixels++;
          } else {
            colorPixels++;
          }

          // For debugging, log out any colored pixels
          if (a > 0 && (r < 240 || g < 240 || b < 240)) {
            const hex = '#' + r.toString(16).padStart(2, '0') +
                          g.toString(16).padStart(2, '0') +
                          b.toString(16).padStart(2, '0');

            // Only log a small sample of colored pixels
            if (colorPixels < 20) {
              console.log(`Color pixel at (${x},${y}): ${hex}, RGBA(${r},${g},${b},${a})`);
            }
          }
        } catch (e) {
          console.error(`Error at (${x}, ${y}): ${e.message}`);
        }
      }
    }

    // Print alpha distribution
    console.log("\nAlpha channel distribution:");
    for (const [alpha, count] of [...alphaDistribution.entries()].sort((a, b) => a[0] - b[0])) {
      const percentage = (count / totalPixels) * 100;
      console.log(`Alpha ${alpha}: ${count} pixels (${percentage.toFixed(2)}%)`);
    }

    // Print pixel type summary
    console.log("\nPixel type summary:");
    console.log(`Total pixels sampled: ${totalPixels}`);
    console.log(`Transparent pixels: ${transparentPixels} (${(transparentPixels / totalPixels * 100).toFixed(2)}%)`);
    console.log(`White pixels (RGB > 250): ${whitePixels} (${(whitePixels / totalPixels * 100).toFixed(2)}%)`);
    console.log(`Near-white pixels (RGB > 240): ${nearWhitePixels} (${(nearWhitePixels / totalPixels * 100).toFixed(2)}%)`);
    console.log(`Color pixels: ${colorPixels} (${(colorPixels / totalPixels * 100).toFixed(2)}%)`);

  } catch (error) {
    console.error(`Error processing image: ${error.message}`);
  }
}

// Main function
async function main() {
  const args = Deno.args;

  if (args.length === 0) {
    console.log('Usage: quarto run alpha-check.ts <image-path>');
    Deno.exit(1);
  }

  await checkAlphaDistribution(args[0]);
}

// Run the script
if (import.meta.main) {
  main();
}