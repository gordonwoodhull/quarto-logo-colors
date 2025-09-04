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
  const colorMap: Map<number, number> = new Map();
  
  // Process each pixel and count colors
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Get RGBA value of the pixel (format depends on ImageScript's API)
      const rgba = image.getRGBAAt(x, y);
      
      // Use only RGB part as the key (ignore alpha if fully transparent)
      if ((rgba & 0xFF) === 0) continue; // Skip fully transparent pixels
      
      const rgbKey = rgba >>> 8; // Remove alpha channel for counting
      
      // Update frequency count
      colorMap.set(rgbKey, (colorMap.get(rgbKey) || 0) + 1);
    }
  }
  
  // Convert to array, sort by frequency, and take top 'limit' colors
  const sortedColors = [...colorMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
  
  // Convert to [hex, percentage] format
  return sortedColors.map(([rgb, count]): [string, number] => {
    const hex = '#' + rgb.toString(16).padStart(6, '0');
    const percentage = (count / totalPixels) * 100;
    return [hex, parseFloat(percentage.toFixed(2))];
  });
}