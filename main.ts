#!/usr/bin/env -S deno run --allow-read --allow-write

import { extractColors } from "./src/extract_colors.ts";
import { basename, join, parse } from "https://deno.land/std/path/mod.ts";

/**
 * Prints usage information
 */
function printUsage(): void {
  console.log(`
  Usage: quarto run main.ts [options] <image-path>
  
  Extract the most common colors from a PNG image and output in CSV format.
  
  Options:
    --percent-limit=<num>  Include colors until percentage falls below threshold (default: 0.02)
                           This is the default approach
    --limit=<number>       Number of colors to extract (used when --percent-limit=0)
    --stdout               Output to console instead of file
    --output=<path>        Specify custom output path (default: <basename>.csv)
    --debug                Print debug information
    --help, -h             Show this help message
  
  Output format:
    #rrggbb,percentage
  
  Examples:
    quarto run main.ts logo.png                     # Creates logo.csv with colors >= 0.02%
    quarto run main.ts --percent-limit=1 logo.png   # Extract colors with at least 1% coverage
    quarto run main.ts --percent-limit=0 --limit=50 logo.png  # Extract exactly 50 colors
    quarto run main.ts --stdout logo.png            # Outputs to console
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
  
  // Parse options
  let limit = 10;
  let percentLimit = 0.02;
  let usePercentLimit = true;  // Make percent-limit the default approach
  let useStdout = false;
  let customOutput = '';
  let debug = false;
  let imagePath = '';
  
  // Process all arguments to separate options from the image path
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    // Handle options
    if (arg.startsWith('--')) {
      if (arg.startsWith('--limit=')) {
        const limitValue = parseInt(arg.split('=')[1]);
        if (!isNaN(limitValue) && limitValue > 0) {
          limit = limitValue;
        } else {
          console.error('Error: --limit must be a positive number');
          Deno.exit(1);
        }
      } else if (arg.startsWith('--percent-limit=')) {
        const percentValue = parseFloat(arg.split('=')[1]);
        if (!isNaN(percentValue) && percentValue >= 0) {
          percentLimit = percentValue;
          usePercentLimit = percentValue > 0;  // Disable percent limit if set to 0
        } else {
          console.error('Error: --percent-limit must be a non-negative number');
          Deno.exit(1);
        }
      } else if (arg === '--stdout') {
        useStdout = true;
      } else if (arg.startsWith('--output=')) {
        customOutput = arg.split('=')[1];
      } else if (arg === '--debug') {
        debug = true;
      } else if (arg === '--help' || arg === '-h') {
        // Already handled above
      } else {
        console.error(`Error: Unknown option: ${arg}`);
        printUsage();
        Deno.exit(1);
      }
    } else {
      // Assume this is the image path if not an option
      imagePath = arg;
    }
  }
  
  // Verify we have an image path
  if (!imagePath) {
    console.error('Error: No image path provided');
    printUsage();
    Deno.exit(1);
  }
  
  // If debug is enabled, show parsed parameters
  if (debug) {
    console.log('Debug info:');
    console.log(`  Image path: ${imagePath}`);
    console.log(`  Limit: ${limit}`);
    console.log(`  Using percent limit: ${usePercentLimit}`);
    console.log(`  Percent limit: ${percentLimit}`);
    console.log(`  Output to stdout: ${useStdout}`);
    console.log(`  Custom output path: ${customOutput || '(none)'}`);
  }
  
  try {
    // Read the image file
    const imageData = await Deno.readFile(imagePath);
    
    // Extract colors
    const colors = await extractColors(imageData, limit, percentLimit, usePercentLimit);
    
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