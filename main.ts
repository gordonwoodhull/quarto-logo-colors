#!/usr/bin/env -S deno run --allow-read --allow-write

import { extractColors } from "./src/extract_colors.ts";
import { basename, join, parse } from "https://deno.land/std/path/mod.ts";

/**
 * Prints usage information
 */
function printUsage(): void {
  console.log(`
  Usage: quarto run main.ts <image-path> [options]
  
  Extract the most common colors from a PNG image and output in CSV format.
  
  Options:
    --limit=<number>    Number of colors to extract (default: 10)
    --stdout            Output to console instead of file
    --output=<path>     Specify custom output path (default: <basename>.csv)
    --help, -h          Show this help message
  
  Output format:
    #rrggbb,percentage
  
  Examples:
    quarto run main.ts logo.png            # Creates logo.csv
    quarto run main.ts logo.png --stdout   # Outputs to console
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
  let useStdout = false;
  let customOutput = '';
  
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
    } else if (arg === '--stdout') {
      useStdout = true;
    } else if (arg.startsWith('--output=')) {
      customOutput = arg.split('=')[1];
    }
  }
  
  try {
    // Read the image file
    const imageData = await Deno.readFile(imagePath);
    
    // Extract colors
    const colors = await extractColors(imageData, limit);
    
    // Format results as CSV
    const csvContent = colors.map(([hex, percentage]) => `${hex},${percentage}`).join('\n');
    
    // Output results
    if (useStdout) {
      // Output to console
      console.log(csvContent);
    } else {
      // Determine output path
      let outputPath = '';
      if (customOutput) {
        outputPath = customOutput;
      } else {
        const pathInfo = parse(imagePath);
        outputPath = join(pathInfo.dir, `${pathInfo.name}.csv`);
      }
      
      // Write to file
      await Deno.writeTextFile(outputPath, csvContent);
      console.log(`Colors extracted and saved to: ${outputPath}`);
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