# The Purple Detection Challenge: A Case Study with K-means Clustering

## Introduction

This report documents an interesting challenge encountered during the development of an image color extraction tool. The specific case involves an image named `tidal-equity.png`, which contains several visually distinct color regions, including a purple coral area. Despite being visually prominent to human observers, this purple region proved surprisingly difficult to detect algorithmically using k-means clustering.

## The Image

![Tidal Equity Logo](/Users/gordon/src/quarto-logo-colors/test/tidal-equity.png)

The image depicts "The Ministry of Tidal Equity" logo with ocean imagery including waves, coral, and a shell. The color palette primarily consists of:

1. White background (approximately 72% of pixels)
2. Teal/turquoise colors (left side wave)
3. Red/orange/coral colors (right side wave)
4. Purple coral elements (bottom of the image)
5. Beige/cream colors (shell and text)

## The Challenge

Despite the purple coral being clearly visible to human observers as a distinct color element in the composition, our color extraction algorithm based on k-means clustering consistently failed to identify it as a distinct cluster, even when:

1. Using a high number of clusters (tested up to 30)
2. Processing every pixel in the image (--sampling=1)
3. Using Lab color space for perceptual uniformity

## Investigation and Findings

### Purple Detection in Different Cluster Counts

We tested the image with manual cluster counts from 5 to 30. Here's what we observed:

#### With 8 clusters:
- Purple appeared as extreme colors in "Ming" cluster (#357987): #785b6f and #7e5c7b
- Purple appeared as extreme colors in "Clam Shell" cluster (#d5afa9): #815e80 and #7b566e
- Purple appeared as extreme colors in "Vulcan" cluster (#131b23): #775267 and #734e69

#### With 20 clusters:
- A "Mortar" cluster (#54434e) emerged - a dark grayish-purple at 0.4% of pixels

#### With 25 clusters:
- "Don Juan" cluster (#5b4a55) - similar dark grayish-purple at 0.42% of pixels

#### With 30 clusters:
- "Mortar" cluster (#5c4a56) - again a dark grayish-purple at 0.4% of pixels

### Analysis of Purple Representation

The purple colors identified in the image included:
- Very dark purples: #360132, #31002a, #2c002e, #4c103a, #340028
- Mid-tone purples: #41203c, #43213f, #624060, #5f3d55
- Lighter purples: #785574, #7e5c7b, #876484, #9b6477

Despite testing with increased cluster counts, the purple remained challenging to isolate as a distinct cluster. Instead, it often appeared as an "extreme color" within other clusters.

## Explaining the Challenge

Several factors contribute to this phenomenon:

### 1. Perceptual vs. Mathematical Distance

Human vision has evolved to be particularly sensitive to certain color differences, especially purple hues. Purple stands out visually to us more than it "stands out" mathematically in color space distances used by k-means clustering.

### 2. Relative Pixel Count

While visually prominent, the purple region likely comprises less than 1% of total pixels in the image. K-means clustering optimizes for minimizing overall variance across the entire dataset, which means:
- Large color regions (white background at ~72%) get prioritized
- Variations within large regions may form multiple clusters
- Small but distinct color regions may be absorbed into larger clusters

### 3. No Spatial Awareness

K-means clustering considers only color values, not spatial relationships. The fact that the purple forms a contiguous region is irrelevant to the algorithm, which sees only a collection of individual color points in Lab color space.

### 4. Lab Color Space Limitations

While Lab color space is more perceptually uniform than RGB, it still doesn't perfectly match human color perception, particularly when it comes to distinguishing purples from neighboring colors.

## Alternative Approaches

To better capture visually distinct but numerically underrepresented colors, several alternative approaches could be considered:

### 1. Spatially-Aware Algorithms

Algorithms that consider both color AND spatial proximity would likely better preserve the purple region:

- **Mean-shift clustering**: Identifies clusters based on density in feature space
- **Superpixel segmentation**: Groups pixels based on both color similarity and spatial proximity

### 2. Color Space Adjustments

Adjusting the color space to give more weight to the blue-red components that comprise purple might help it stand out mathematically.

### 3. Pre-processing Options

- Boost saturation of less common colors
- Apply non-linear transformations to expand the perceptual distance of underrepresented hues

## Conclusion

This case study highlights an interesting gap between human perception and algorithmic analysis of color. While we immediately recognize the purple as a distinct and important part of the image, the k-means algorithm—even with extensive tuning—struggles to isolate it as its own cluster.

The challenge demonstrates that even seemingly simple perceptual tasks can require sophisticated approaches when automated. For applications where capturing all visually distinct colors is important, considering spatially-aware clustering algorithms or perception-based preprocessing may be necessary supplements to traditional clustering methods.

In practice, the manual clustering option we've implemented provides a useful workaround, allowing users to specify a higher cluster count when they know an image contains small but important color regions.