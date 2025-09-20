import { Image, kmeans, colorNamer } from "../deps.ts";

// Type definitions
export interface ClusterInfo {
  color: string;
  rgb: [number, number, number];
  lab: [number, number, number];
  name: string;
  percentage: number;
  variance: number;
  extremeColors: string[];
}

export interface ColorExtractionResult {
  clusters: ClusterInfo[];
  metadata: {
    image: string;
    dimensions: string;
    method: string;
    optimalClusters: number;
    evaluatedClusters: number[];
    scores: number[];
  };
}

export interface ExtractionOptions {
  method: "silhouette" | "elbow" | "manual";
  minClusters: number;
  maxClusters: number;
  iterations: number;
  tolerance: number;
  sampling: number;
  clusterCount?: number; // Used only when method is "manual"
}

/**
 * Converts RGB color to Lab color space
 * This is a simplified version of RGB to Lab conversion
 */
function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  // Normalize RGB values
  r = r / 255;
  g = g / 255;
  b = b / 255;

  // Convert to XYZ color space
  // sRGB to XYZ
  r = r > 0.04045 ? Math.pow(((r + 0.055) / 1.055), 2.4) : r / 12.92;
  g = g > 0.04045 ? Math.pow(((g + 0.055) / 1.055), 2.4) : g / 12.92;
  b = b > 0.04045 ? Math.pow(((b + 0.055) / 1.055), 2.4) : b / 12.92;

  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
  const y = (r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;

  // Convert XYZ to Lab
  const fx = x > 0.008856 ? Math.pow(x, 1/3) : (7.787 * x) + 16/116;
  const fy = y > 0.008856 ? Math.pow(y, 1/3) : (7.787 * y) + 16/116;
  const fz = z > 0.008856 ? Math.pow(z, 1/3) : (7.787 * z) + 16/116;

  const L = (116 * fy) - 16;
  const a = 500 * (fx - fy);
  const b_val = 200 * (fy - fz);

  return [L, a, b_val];
}

/**
 * Converts Lab color back to RGB
 */
function labToRgb(L: number, a: number, b: number): [number, number, number] {
  // Convert Lab to XYZ
  const fy = (L + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const x = fx > 0.206893 ? Math.pow(fx, 3) : (fx - 16 / 116) / 7.787;
  const y = fy > 0.206893 ? Math.pow(fy, 3) : (fy - 16 / 116) / 7.787;
  const z = fz > 0.206893 ? Math.pow(fz, 3) : (fz - 16 / 116) / 7.787;

  // Convert XYZ to RGB
  const xNorm = x * 0.95047;
  const yNorm = y;
  const zNorm = z * 1.08883;

  let r = xNorm * 3.2406 + yNorm * -1.5372 + zNorm * -0.4986;
  let g = xNorm * -0.9689 + yNorm * 1.8758 + zNorm * 0.0415;
  let bVal = xNorm * 0.0557 + yNorm * -0.2040 + zNorm * 1.0570;

  // Apply gamma correction
  r = r > 0.0031308 ? 1.055 * Math.pow(r, 1 / 2.4) - 0.055 : 12.92 * r;
  g = g > 0.0031308 ? 1.055 * Math.pow(g, 1 / 2.4) - 0.055 : 12.92 * g;
  bVal = bVal > 0.0031308 ? 1.055 * Math.pow(bVal, 1 / 2.4) - 0.055 : 12.92 * bVal;

  // Convert to 0-255 range and clamp
  return [
    Math.max(0, Math.min(255, Math.round(r * 255))),
    Math.max(0, Math.min(255, Math.round(g * 255))),
    Math.max(0, Math.min(255, Math.round(bVal * 255)))
  ];
}

/**
 * Calculate Euclidean distance between two Lab colors
 */
function colorDistance(lab1: number[], lab2: number[]): number {
  return Math.sqrt(
    Math.pow(lab1[0] - lab2[0], 2) +
    Math.pow(lab1[1] - lab2[1], 2) +
    Math.pow(lab1[2] - lab2[2], 2)
  );
}

/**
 * Converts RGB to hex color string
 */
function rgbToHex(r: number, g: number, b: number): string {
  return '#' +
    r.toString(16).padStart(2, '0') +
    g.toString(16).padStart(2, '0') +
    b.toString(16).padStart(2, '0');
}

/**
 * Extracts colors from an image using k-means clustering
 */
export async function extractColors(
  imageData: Uint8Array,
  options: ExtractionOptions,
  imageName: string
): Promise<ColorExtractionResult> {
  // Decode the image using ImageScript
  const image = await Image.decode(imageData);

  // Get image dimensions
  const width = image.width;
  const height = image.height;

  // Sample pixels from the image
  const sampledPixels: number[][] = [];
  const rgbColors: [number, number, number][] = [];

  // Sample every n-th pixel based on sampling rate
  for (let y = 1; y <= height; y += options.sampling) {
    for (let x = 1; x <= width; x += options.sampling) {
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

        // Store RGB values for later use
        rgbColors.push([r, g, b]);

        // Convert RGB to Lab color space for better perceptual clustering
        const labColor = rgbToLab(r, g, b);
        sampledPixels.push(labColor);
      } catch (e) {
        // Skip errors (e.g., out of bounds)
      }
    }
  }

  if (sampledPixels.length === 0) {
    throw new Error("Failed to extract pixels from image");
  }

  // Determine optimal number of clusters
  const { k: optimalK, scores } = await findOptimalClusters(
    sampledPixels,
    options.minClusters,
    options.maxClusters,
    options.method,
    options.iterations,
    options.tolerance,
    options.clusterCount  // Pass the manual cluster count if available
  );

  // Run k-means with the optimal cluster count
  const { clusters: finalClusters, centroids } = kmeans(sampledPixels, optimalK, {
    initialization: 'kmeans++',
    maxIterations: options.iterations,
    tolerance: options.tolerance,
    seed: 42, // For reproducibility
  });

  // Process clusters to extract color information
  const clusterInfo: ClusterInfo[] = [];
  const clusterSizes: number[] = new Array(optimalK).fill(0);

  // Count number of pixels in each cluster
  for (const cluster of finalClusters) {
    clusterSizes[cluster]++;
  }

  // Calculate percentage of each cluster
  const totalPixels = sampledPixels.length;

  // Process each cluster
  for (let i = 0; i < optimalK; i++) {
    // Get centroid color in Lab space
    const centroidLab = centroids[i];

    // Convert back to RGB
    const [r, g, b] = labToRgb(centroidLab[0], centroidLab[1], centroidLab[2]);

    // Calculate hex color
    const hexColor = rgbToHex(r, g, b).toLowerCase();

    // Calculate percentage
    const percentage = (clusterSizes[i] / totalPixels) * 100;

    // Find pixels belonging to this cluster
    const clusterPixels = sampledPixels.filter((_, idx) => finalClusters[idx] === i);

    // Calculate variance within cluster
    const variance = clusterPixels.reduce((sum, pixel) => {
      return sum + Math.pow(colorDistance(pixel, centroidLab), 2);
    }, 0) / (clusterPixels.length || 1);

    // Find extreme colors (furthest from centroid)
    const clusterRgbPixels = rgbColors.filter((_, idx) => finalClusters[idx] === i);
    const extremeIndices: number[] = [];

    // Find 2 extreme colors (furthest from centroid)
    if (clusterPixels.length > 1) {
      // Calculate distances from centroid
      const distances = clusterPixels.map((pixel) =>
        colorDistance(pixel, centroidLab)
      );

      // Find indices of 2 furthest pixels
      for (let j = 0; j < 2; j++) {
        if (distances.length > 0) {
          // Find max value iteratively to avoid stack overflow with large arrays
          let maxVal = -Infinity;
          let maxIndex = -1;
          for (let k = 0; k < distances.length; k++) {
            if (distances[k] > maxVal) {
              maxVal = distances[k];
              maxIndex = k;
            }
          }
          extremeIndices.push(maxIndex);
          distances[maxIndex] = -1; // Mark as processed
        }
      }
    }

    // Convert extreme colors to hex
    const extremeColors = extremeIndices.map((idx) => {
      const [er, eg, eb] = clusterRgbPixels[idx] || [r, g, b];
      return rgbToHex(er, eg, eb).toLowerCase();
    });

    // If we didn't find enough extreme colors, use the centroid
    while (extremeColors.length < 2) {
      extremeColors.push(hexColor);
    }

    // Get color name
    const colorNames = colorNamer(hexColor);
    const name = colorNames.ntc[0].name;

    // Add to cluster info
    clusterInfo.push({
      color: hexColor,
      rgb: [r, g, b],
      lab: [centroidLab[0], centroidLab[1], centroidLab[2]],
      name,
      percentage: parseFloat(percentage.toFixed(2)),
      variance: parseFloat(variance.toFixed(4)),
      extremeColors,
    });
  }

  // Sort clusters by percentage (descending)
  clusterInfo.sort((a, b) => b.percentage - a.percentage);

  // Prepare evaluated clusters range
  const evaluatedClusters = Array.from(
    { length: options.maxClusters - options.minClusters + 1 },
    (_, i) => i + options.minClusters
  );

  // Create result object
  const result: ColorExtractionResult = {
    clusters: clusterInfo,
    metadata: {
      image: imageName,
      dimensions: `${width}x${height}`,
      method: options.method,
      optimalClusters: optimalK,
      evaluatedClusters,
      scores,
    },
  };

  return result;
}

/**
 * Find optimal number of clusters using either silhouette or elbow method
 */
async function findOptimalClusters(
  data: number[][],
  minK: number,
  maxK: number,
  method: "silhouette" | "elbow" | "manual",
  iterations: number,
  tolerance: number,
  manualClusterCount?: number
): Promise<{ k: number; scores: number[] }> {
  // For manual mode, just return the specified cluster count
  if (method === "manual" && manualClusterCount !== undefined) {
    return { k: manualClusterCount, scores: [1.0] };
  }

  const scores: number[] = [];
  const kValues = Array.from({ length: maxK - minK + 1 }, (_, i) => i + minK);

  // Calculate score for each k value
  for (const k of kValues) {
    if (k >= data.length) {
      // Can't have more clusters than data points
      scores.push(0);
      continue;
    }

    const { clusters, centroids } = kmeans(data, k, {
      initialization: 'kmeans++',
      maxIterations: iterations,
      tolerance,
      seed: 42,
    });

    if (method === "silhouette") {
      // Use sampling for large datasets to speed up silhouette calculation
      const score = data.length > 1000
        ? calculateSampledSilhouetteScore(data, clusters, centroids)
        : calculateSilhouetteScore(data, clusters, centroids);
      scores.push(score);
    } else {
      // Calculate sum of squared distances (inertia)
      let sse = 0;
      for (let i = 0; i < data.length; i++) {
        const centroid = centroids[clusters[i]];
        sse += Math.pow(colorDistance(data[i], centroid), 2);
      }
      scores.push(sse);
    }
  }

  // Select optimal k
  let optimalK: number;

  if (method === "silhouette") {
    // Higher silhouette score is better
    const maxIndex = scores.indexOf(Math.max(...scores));
    optimalK = kValues[maxIndex];
  } else {
    // Find "elbow" point using the second derivative
    // First normalize the scores
    const normalizedScores = [...scores];
    const maxScore = Math.max(...normalizedScores);
    for (let i = 0; i < normalizedScores.length; i++) {
      normalizedScores[i] = normalizedScores[i] / maxScore;
    }

    // Calculate second derivatives
    const secondDerivatives: number[] = [];
    for (let i = 1; i < normalizedScores.length - 1; i++) {
      const secondDeriv =
        (normalizedScores[i-1] - 2 * normalizedScores[i] + normalizedScores[i+1]);
      secondDerivatives.push(Math.abs(secondDeriv));
    }

    // Find the point of maximum curvature (elbow)
    const maxIndex = secondDerivatives.indexOf(Math.max(...secondDerivatives));
    optimalK = kValues[maxIndex + 1]; // +1 because we lose one index in second derivative
  }

  // If method is elbow, reverse the scores since lower SSE is better
  // but we want higher scores to be better for consistency
  const finalScores = method === "elbow"
    ? scores.map(s => 1 - s / Math.max(...scores)) // Normalize and invert
    : scores;

  return { k: optimalK, scores: finalScores };
}

/**
 * Calculate silhouette score for clustering
 * A higher silhouette score indicates better-defined clusters
 */
function calculateSilhouetteScore(
  data: number[][],
  clusters: number[],
  centroids: number[][]
): number {
  // Early exit if there's only one cluster or one data point
  if (new Set(clusters).size <= 1 || data.length <= 1) {
    return 0;
  }

  const n = data.length;
  let totalSilhouette = 0;
  const uniqueClusters = [...new Set(clusters)];
  const k = uniqueClusters.length;

  // For each data point
  for (let i = 0; i < n; i++) {
    const pointCluster = clusters[i];
    const pointData = data[i];

    // Calculate average distance to points in the same cluster (cohesion)
    let sameClusterCount = 0;
    let totalSameClusterDistance = 0;

    for (let j = 0; j < n; j++) {
      if (i === j) continue; // Skip self
      if (clusters[j] === pointCluster) {
        sameClusterCount++;
        totalSameClusterDistance += colorDistance(pointData, data[j]);
      }
    }

    // Handle case where there's only one point in the cluster
    const a = sameClusterCount > 0 ? totalSameClusterDistance / sameClusterCount : 0;

    // Calculate average distance to points in the nearest cluster (separation)
    const avgDistanceByCluster = new Map<number, number>();
    const countByCluster = new Map<number, number>();

    for (let j = 0; j < n; j++) {
      if (clusters[j] === pointCluster) continue; // Skip same cluster

      const otherCluster = clusters[j];
      const dist = colorDistance(pointData, data[j]);

      // Accumulate distances by cluster
      avgDistanceByCluster.set(
        otherCluster,
        (avgDistanceByCluster.get(otherCluster) || 0) + dist
      );
      countByCluster.set(
        otherCluster,
        (countByCluster.get(otherCluster) || 0) + 1
      );
    }

    // Calculate average distance to each other cluster
    let b = Infinity;
    for (const cluster of uniqueClusters) {
      if (cluster === pointCluster) continue;

      const count = countByCluster.get(cluster) || 0;
      if (count > 0) {
        const avgDist = (avgDistanceByCluster.get(cluster) || 0) / count;
        b = Math.min(b, avgDist);
      }
    }

    // Handle edge case where no other clusters exist
    if (b === Infinity) b = 0;

    // Calculate silhouette for this point
    const s = sameClusterCount === 0 ? 0 : (b - a) / Math.max(a, b);
    totalSilhouette += s;
  }

  // Return average silhouette score
  return totalSilhouette / n;
}

/**
 * Calculate silhouette score using sampling for efficiency with large datasets
 */
function calculateSampledSilhouetteScore(
  data: number[][],
  clusters: number[],
  centroids: number[][]
): number {
  // Early exit if there's only one cluster or one data point
  if (new Set(clusters).size <= 1 || data.length <= 1) {
    return 0;
  }

  // Sample at most 500 points for efficiency
  const maxSamples = 500;
  const sampleRate = Math.max(1, Math.floor(data.length / maxSamples));

  let totalSilhouette = 0;
  let sampledCount = 0;

  // Calculate within-cluster distances to centroids (for cohesion)
  const withinClusterDistances: number[] = new Array(data.length);

  // For each data point
  for (let i = 0; i < data.length; i += sampleRate) {
    const pointCluster = clusters[i];
    const pointData = data[i];
    sampledCount++;

    // Calculate distance to own centroid
    const ownCentroid = centroids[pointCluster];
    const distToOwnCentroid = colorDistance(pointData, ownCentroid);

    // Find nearest other cluster
    let nearestOtherClusterDist = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      if (c === pointCluster) continue;
      const dist = colorDistance(pointData, centroids[c]);
      nearestOtherClusterDist = Math.min(nearestOtherClusterDist, dist);
    }

    // Handle case where there's only one cluster
    if (nearestOtherClusterDist === Infinity) nearestOtherClusterDist = 0;

    // Calculate silhouette
    const s = (nearestOtherClusterDist - distToOwnCentroid) /
              Math.max(distToOwnCentroid, nearestOtherClusterDist);

    totalSilhouette += s;
  }

  // Return average silhouette score
  return sampledCount > 0 ? totalSilhouette / sampledCount : 0;
}