# Quarto Logo Colors

A utility that extracts dominant colors from PNG images using k-means clustering and outputs them in JSON format with detailed color information.

## Description

This Deno TypeScript utility uses ImageScript and machine learning techniques to analyze PNG images and extract dominant colors. It uses k-means clustering in Lab color space for perceptually accurate color grouping and can automatically determine the optimal number of color clusters using silhouette or elbow methods.

For each identified color cluster, it outputs:
- Centroid color in hex and RGB formats
- Color name
- Lab color space coordinates
- Percentage of pixels in the image belonging to the cluster
- Variance within the cluster
- Extreme colors within each cluster

## Requirements

- [Deno](https://deno.land/) (v1.20.0 or higher)

## Installation

No installation needed, just clone this repository:

```bash
git clone https://github.com/yourusername/quarto-logo-colors.git
cd quarto-logo-colors
```

## Usage

```bash
quarto run main.ts [options] <image-path>
```

### Options

- `--method=<string>`: Cluster detection method: "silhouette", "elbow", or "manual:N" where N is the exact number of clusters to use (default: "silhouette")
- `--min-clusters=<n>`: Minimum number of clusters to consider (default: 2)
- `--max-clusters=<n>`: Maximum number of clusters to consider (default: 8)
- `--iterations=<n>`: Maximum k-means iterations (default: 100)
- `--tolerance=<n>`: Convergence tolerance (default: 0.0001)
- `--sampling=<n>`: Pixel sampling rate (default: 4, every 4th pixel)
- `--output=<path>`: Specify custom output path (default: <basename>.json)
- `--stdout`: Output to console instead of file
- `--debug`: Print debug information
- `--help`, `-h`: Show help information

### Examples

```bash
quarto run main.ts logo.png                    # Creates logo.json using silhouette method
quarto run main.ts --method=elbow logo.png     # Use elbow method for cluster detection
quarto run main.ts --method=manual:6 logo.png  # Use exactly 6 clusters
quarto run main.ts --sampling=1 logo.png       # Process every pixel (slower but more accurate)
quarto run main.ts --stdout logo.png           # Output JSON to console
```

### Output Format

The output is a JSON file with detailed information about each color cluster:

```json
{
  "clusters": [
    {
      "color": "#ffffff",
      "rgb": [255, 255, 255],
      "lab": [100, 0, 0],
      "name": "White",
      "percentage": 80.18,
      "variance": 1.0556,
      "extremeColors": ["#e0eecf", "#e0f0d1"]
    },
    {
      "color": "#629962",
      "rgb": [98, 153, 98],
      "lab": [58.15, -29.58, 23.02],
      "name": "Aqua Forest",
      "percentage": 4.11,
      "variance": 32.7144,
      "extremeColors": ["#13610b", "#839c87"]
    }
  ],
  "metadata": {
    "image": "example.png",
    "dimensions": "512x512",
    "method": "silhouette",
    "optimalClusters": 7,
    "evaluatedClusters": [2, 3, 4, 5, 6, 7, 8],
    "scores": [0.90, 0.93, 0.93, 0.94, 0.93, 0.95, 0.94]
  }
}
```

## Algorithm Details

### K-means Clustering
The tool uses k-means clustering to group pixels with similar colors. Unlike simple frequency-based approaches, k-means identifies natural groupings in the color data, which better represents how humans perceive distinct color areas in an image.

### Lab Color Space
Instead of working directly in RGB space, the tool converts colors to Lab color space before clustering. Lab is more perceptually uniform, meaning distances between colors in this space better match how humans perceive color differences.

### Automatic Cluster Detection
Two methods are available for determining the optimal number of clusters:

1. **Silhouette Method (Default)**: Measures how well each color fits within its assigned cluster compared to other clusters. Higher scores indicate better-defined, more distinct clusters.

2. **Elbow Method**: Examines diminishing returns as more clusters are added, finding the "elbow point" where adding more clusters provides minimal benefit.

### Manual Cluster Selection
For cases where you know exactly how many color clusters you want, you can specify a precise number using `--method=manual:N`.

## Limitations

### Small Color Areas
The algorithm may not detect very small but visually distinct color areas (typically <1% of total pixels). This is an inherent limitation of k-means clustering, which prioritizes minimizing overall variance across the dataset.

### Gradients and Transitions
Images with smooth gradients or many transitional colors may result in clusters that don't perfectly align with perceived color boundaries. K-means draws hard boundaries in color space where natural boundaries might be fuzzy.

### Spatial Information
The algorithm considers only color values, not their spatial relationships in the image. Two visually distinct elements with the same color will be grouped together, and spatially contiguous regions of slightly different colors may be split.

### Processing Large Images
For very large images, using `--sampling=1` may cause performance issues or excessive memory usage. The default sampling rate (4) is about 3-4x faster than processing every pixel, while still providing good accuracy for most cases. For critical color analysis, consider using `--sampling=1`.

### Watermarks and Tiny Elements
Small watermarks, icons, or design elements may not be detected as separate clusters if they comprise a very small percentage of the total image area.

## License

MIT