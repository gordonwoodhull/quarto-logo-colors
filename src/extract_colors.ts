import { Image } from "../deps.ts";

/**
 * Extracts the most common colors from a PNG image
 * @param imageData The raw image data buffer
 * @param limit The maximum number of colors to extract (default: 10)
 * @returns Array of [hexColor, percentage] tuples
 */
export async function extractColors(
  imageData: Uint8Array,
  limit = 10
): Promise<[string, number][]> {
  // Decode the image using ImageScript
  const image = await Image.decode(imageData);

  // Get image dimensions
  const width = image.width;
  const height = image.height;
  const totalPixels = width * height;

  // Create a map to track color frequencies
  const colorMap: Map<string, number> = new Map();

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

        // Create hex color string
        const hexColor = '#' +
          r.toString(16).padStart(2, '0') +
          g.toString(16).padStart(2, '0') +
          b.toString(16).padStart(2, '0');

        // Count occurrences
        colorMap.set(hexColor.toLowerCase(), (colorMap.get(hexColor.toLowerCase()) || 0) + 1);
      } catch (e) {
        // If pixel access fails for any reason, throw an error
        throw new Error(`Failed to access pixel at (${x},${y}): ${e.message}`);
      }
    }
  }

  if (colorMap.size === 0) {
    throw new Error("Failed to extract colors from image");
  }

  // Convert to array, sort by frequency, and take top 'limit' colors
  const sortedColors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  // Format as [hex, percentage]
  return sortedColors.map(([hex, count]): [string, number] => {
    const percentage = (count / totalPixels) * 100;
    return [hex, parseFloat(percentage.toFixed(2))];
  });
}