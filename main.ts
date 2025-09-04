#!/usr/bin/env -S deno run --allow-read

import { extractColors } from "./src/extract_colors.ts";

/**
 * Prints usage information
 */
function printUsage(): void {
  console.log(`
  Usage: deno run --allow-read main.ts <image-path> [options]
  
  Extract the most common colors from a PNG image and output in CSV format.
  
  Options:
    --limit=<number>    Number of colors to extract (default: 10)
    --help, -h          Show this help message
  
  Output format:
    #rrggbb,percentage
  
  Example:
    deno run --allow-read main.ts logo.png
  `);
}

/**
 * Main function
 */
async function main(): Promise<void> {
  // Parse command line arguments
  const args = Deno.args;
  
  // Show help if requested or no arguments provided
  if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
    printUsage();
    return;
  }
  
  // Get the image path (first argument)
  const imagePath = args[0];
  
  // Parse options
  let limit = 10;
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--limit=')) {
      const limitValue = parseInt(arg.split('=')[1]);
      if (!isNaN(limitValue) && limitValue > 0) {
        limit = limitValue;
      } else {
        console.error('Error: --limit must be a positive number');
        Deno.exit(1);
      }
    }
  }
  
  try {
    // Read the image file
    const imageData = await Deno.readFile(imagePath);
    
    // Extract colors
    const colors = await extractColors(imageData, limit);
    
    // Output as CSV
    for (const [hex, percentage] of colors) {
      console.log(`${hex},${percentage}`);
    }
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) {
      console.error(`Error: File not found: ${imagePath}`);
    } else {
      console.error(`Error processing image: ${error.message}`);
    }
    Deno.exit(1);
  }
}

// Execute the main function
if (import.meta.main) {
  main();
}