#!/usr/bin/env -S deno run --allow-read --allow-write

import { extractColors, ExtractionOptions, ColorExtractionResult } from "./src/extract_colors.ts";
import { parse, join, basename } from "https://deno.land/std/path/mod.ts";

/**
 * Prints usage information
 */
function printUsage(): void {
  console.log(`
  Usage: quarto run main.ts [options] <image-path>

  Extract the dominant colors from a PNG image using k-means clustering.

  Options:
    --method=<string>     Cluster detection method: "silhouette", "elbow", or "manual:N" where N is
                           the exact number of clusters to use (default: "silhouette")
    --min-clusters=<n>    Minimum number of clusters to consider (default: 2)
    --max-clusters=<n>    Maximum number of clusters to consider (default: 8)
    --iterations=<n>      Maximum k-means iterations (default: 100)
    --tolerance=<n>       Convergence tolerance (default: 0.0001)
    --sampling=<n>        Pixel sampling rate (default: 4, every 4th pixel)
    --output=<path>       Specify custom output path (default: <basename>.json)
    --stdout              Output to console instead of file
    --debug               Print debug information
    --help, -h            Show this help message

  Output format:
    JSON with cluster information including:
    - Centroid colors in hex and RGB
    - Color names
    - Cluster percentages
    - Variance metrics
    - Most extreme colors in each cluster

  Examples:
    quarto run main.ts logo.png                    # Creates logo.json using silhouette method
    quarto run main.ts --method=elbow logo.png     # Use elbow method for cluster detection
    quarto run main.ts --method=manual:6 logo.png  # Use exactly 6 clusters
    quarto run main.ts --min-clusters=3 logo.png   # Set minimum cluster count
    quarto run main.ts --stdout logo.png           # Output JSON to console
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

  // Default extraction options
  const options: ExtractionOptions = {
    method: "silhouette", // Default method
    minClusters: 2,
    maxClusters: 8,
    iterations: 100,
    tolerance: 0.0001,
    sampling: 4, // Sample every 4th pixel by default
  };

  // Other command options
  let useStdout = false;
  let customOutput = '';
  let debug = false;
  let imagePath = '';

  // Process all arguments to separate options from the image path
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    // Handle options
    if (arg.startsWith('--')) {
      if (arg.startsWith('--method=')) {
        const methodArg = arg.split('=')[1].toLowerCase();

        // Check for manual:N format
        if (methodArg.startsWith('manual:')) {
          const clusterCount = parseInt(methodArg.split(':')[1]);
          if (!isNaN(clusterCount) && clusterCount >= 2) {
            options.method = "manual";
            options.clusterCount = clusterCount;
          } else {
            console.error('Error: --method=manual:N requires N to be a number >= 2');
            Deno.exit(1);
          }
        } else if (methodArg === 'silhouette' || methodArg === 'elbow') {
          options.method = methodArg as "silhouette" | "elbow";
        } else {
          console.error('Error: --method must be "silhouette", "elbow", or "manual:N"');
          Deno.exit(1);
        }
      } else if (arg.startsWith('--min-clusters=')) {
        const minClusters = parseInt(arg.split('=')[1]);
        if (!isNaN(minClusters) && minClusters >= 2) {
          options.minClusters = minClusters;
        } else {
          console.error('Error: --min-clusters must be at least 2');
          Deno.exit(1);
        }
      } else if (arg.startsWith('--max-clusters=')) {
        const maxClusters = parseInt(arg.split('=')[1]);
        if (!isNaN(maxClusters) && maxClusters >= options.minClusters) {
          options.maxClusters = maxClusters;
        } else {
          console.error('Error: --max-clusters must be at least equal to min-clusters');
          Deno.exit(1);
        }
      } else if (arg.startsWith('--iterations=')) {
        const iterations = parseInt(arg.split('=')[1]);
        if (!isNaN(iterations) && iterations > 0) {
          options.iterations = iterations;
        } else {
          console.error('Error: --iterations must be a positive number');
          Deno.exit(1);
        }
      } else if (arg.startsWith('--tolerance=')) {
        const tolerance = parseFloat(arg.split('=')[1]);
        if (!isNaN(tolerance) && tolerance > 0) {
          options.tolerance = tolerance;
        } else {
          console.error('Error: --tolerance must be a positive number');
          Deno.exit(1);
        }
      } else if (arg.startsWith('--sampling=')) {
        const sampling = parseInt(arg.split('=')[1]);
        if (!isNaN(sampling) && sampling > 0) {
          options.sampling = sampling;
        } else {
          console.error('Error: --sampling must be a positive number');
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
    console.log(`  Method: ${options.method}`);
    console.log(`  Min clusters: ${options.minClusters}`);
    console.log(`  Max clusters: ${options.maxClusters}`);
    console.log(`  Iterations: ${options.iterations}`);
    console.log(`  Tolerance: ${options.tolerance}`);
    console.log(`  Sampling: ${options.sampling}`);
    console.log(`  Output to stdout: ${useStdout}`);
    console.log(`  Custom output path: ${customOutput || '(none)'}`);
  }

  try {
    // Read the image file
    const imageData = await Deno.readFile(imagePath);

    // Extract colors using k-means clustering
    const result = await extractColors(imageData, options, basename(imagePath));

    // Format results as JSON
    const jsonContent = JSON.stringify(result, null, 2);

    // Output results
    if (useStdout) {
      // Output to console
      console.log(jsonContent);
    } else {
      // Determine output path
      let outputPath = '';
      if (customOutput) {
        outputPath = customOutput;
      } else {
        const pathInfo = parse(imagePath);
        outputPath = join(pathInfo.dir, `${pathInfo.name}.json`);
      }

      // Write to file
      await Deno.writeTextFile(outputPath, jsonContent);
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