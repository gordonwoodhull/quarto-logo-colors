# Logo Color Analysis: Human Perception vs. K-means Clustering

This report analyzes five different logo images and compares human color perception with the results from our k-means clustering color extraction tool.

## 1. Orion's Reach University (orions-reach.png)

![Orion's Reach University Logo](/Users/gordon/src/quarto-logo-colors/test/orions-reach.png)

### Human Perception
When looking at this image, I perceive:
- A deep navy blue circular background
- A purple galactic/nebula shape in the center
- Bright green text and circular border
- A blue/teal center in the galaxy
- Darker green tentacle-like structures around the nebula
- White background surrounding the circular logo

### Tool Results (Silhouette Method)
The tool identified 6 distinct clusters:
1. **Navy/Dark Blue** (#121832 - "Midnight"): 53.06%
   - Accurately captured the dark blue background
   - Extreme colors (#1b4d84, #06457f) show hints of blue variation

2. **White** (#f9fafa - "Alabaster"): 21.95%
   - Correctly identified the white background surrounding the logo

3. **Purple** (#5a2d71 - "Eminence"): 8.66%
   - Successfully captured the purple galactic shape
   - Extreme colors (#8b73a4, #8974a8) show the lighter purple variations

4. **Green** (#5aac66 - "Fern"): 8%
   - Accurately identified the bright green text and border

5. **Dark Green** (#27553c - "Tom Thumb"): 4.55%
   - Correctly distinguished the darker green tentacle-like structures
   - Distinct from the brighter green text despite similar hue

6. **Teal/Blue** (#50798a - "Bismark"): 3.78%
   - Captured the blue/teal gradient at the center of the galaxy
   - Extreme colors (#6dcac5, #6bd0da) reveal the brighter teal variations

### Analysis
Despite the image having several gradients (particularly in the purple galactic shape and its blue center), the algorithm successfully identified meaningful color clusters that correspond well to human perception. The silhouette method found the optimal number of clusters (6), which aligned perfectly with the visually distinct elements of the logo.

## 2. Department of Quantum Linguistics (quantum-linguistics.png)

![Quantum Linguistics Logo](/Users/gordon/src/quarto-logo-colors/test/quantum-linguistics.png)

### Human Perception
When looking at this image, I perceive:
- A deep navy blue background
- Gold/brass design elements including text, atom-like structure, and sound waves
- A small white Gemini watermark in the bottom right corner

### Tool Results (Silhouette Method)
The tool identified exactly 2 clusters:
1. **Navy Blue** (#112d48 - "Blue Whale"): 94.12%
   - Correctly captured the deep navy background

2. **Gold/Brass** (#c2aa73 - "Teak"): 5.88%
   - Accurately identified the gold text and design elements

The small white Gemini watermark was not detected as a separate cluster.

### Analysis
This is a perfect example of where k-means clustering works exceptionally well. The image has two clearly distinct colors with high contrast between them, each representing a significant portion of the image, and relatively uniform colors within each area. The silhouette score was highest for 2 clusters (0.947), confirming that this was indeed the optimal number.

## 3. Ministry of Ecological Balance (ecological-balance.png)

![Ecological Balance Logo](/Users/gordon/src/quarto-logo-colors/test/ecological-balance.png)

### Human Perception
When looking at this image, I perceive:
- A white background
- Multiple shades of green in the tree (light, medium, dark)
- Two shades of blue in the river/stream
- Green text of varying shades

### Tool Results (Silhouette Method)
The tool identified 7 distinct clusters:
1. **White** (#ffffff): 80.18%
2. **Light Green** (#a2cb84 - "Olivine"): 4.67%
3. **Medium Green** (#629962 - "Aqua Forest"): 4.11%
4. **Another Green Shade** (#81b875 - "De York"): 3.38%
5. **Dark Green** (#3d6d4b - "Killarney"): 2.71%
6. **Blue** (#64adc4 - "Glacier"): 2.52%
7. **Light Blue/Aqua** (#a6d9cf - "Sinbad"): 2.43%

### Analysis
The tool did an excellent job of separating the different shades of green, which matches human perception of the tree having multiple distinct green tones. It also successfully distinguished between the two blue shades in the river. The silhouette scores showed that 7 clusters was indeed optimal (score of 0.946). This demonstrates that the algorithm performs well with images containing multiple related but distinct colors, as long as they represent a reasonable percentage of the image.

## 4. Climate Insight NGO (climate-insight.png)

![Climate Insight Logo](/Users/gordon/src/quarto-logo-colors/test/climate-insight.png)

### Human Perception
When looking at this image, I perceive:
- A salmon/coral pink background (dominant color)
- Black line art showing a globe with mountains and leaves
- Black text "CLIMATE INSIGHT NGO"
- A small white Gemini watermark in the bottom right corner

### Tool Results (Silhouette Method)
The tool identified only 2 clusters:
1. **Coral/Salmon Pink** (#f29f87 - "Tonys Pink"): 94.55%
2. **Black** (#160b08 - "Asphalt"): 5.45%

The small white Gemini watermark was not detected as a separate cluster.

### Analysis
The tool accurately identified the two main colors in this simple design (coral background and black elements). However, it failed to detect the small white Gemini watermark in the corner, likely because it represents an extremely small percentage of total pixels (<0.1%). This illustrates a limitation of k-means clustering: it struggles with very small but visually distinct elements, particularly when they represent an extremely tiny percentage of total pixels. Even when forcing higher cluster counts manually (3 and 4), the algorithm continued to subdivide the larger regions rather than isolating the tiny white Gemini watermark.

## 5. Ministry of Tidal Equity (tidal-equity.png)

![Tidal Equity Logo](/Users/gordon/src/quarto-logo-colors/test/tidal-equity.png)

### Human Perception
When looking at this image, I perceive:
- White background
- Teal/turquoise colors (left side wave)
- Red/orange/coral colors (right side wave)
- Purple coral elements at the bottom
- Light shell color in the center
- Dark text at the top

### Tool Results (Silhouette Method with various manual cluster counts)
The tool initially identified 2 clusters with silhouette method:
1. **White** (#fcfcfb - "Alabaster"): 75.24%
2. **Terracotta** (#d76e59): 9.08%

Even with high manual cluster counts (up to 30), the tool never identified purple as its own distinct cluster. Instead, the purple appeared as "extreme colors" within several clusters:
- Very dark purples: #360132, #31002a, #2c002e
- Mid-tone purples: #41203c, #43213f, #624060
- Lighter purples: #785574, #7e5c7b, #876484

### Analysis
This image revealed an important limitation of k-means clustering. Despite the purple being a visually distinct and important element in the image, it wasn't detected as its own cluster even at high cluster counts. This is because:

1. The purple represents a relatively small percentage of total pixels (likely <1%)
2. K-means prioritizes minimizing overall variance, so small color regions get absorbed into larger clusters
3. The algorithm doesn't consider spatial relationships, only color values
4. Lab color space, while better than RGB, still doesn't perfectly match human color perception

This case demonstrates the gap between human visual perception (which easily identifies the purple as a distinct color) and algorithmic clustering (which struggles with small but visually important color areas).

## Summary of Findings

### When the tool performs well:
1. **High-contrast images** with few, clearly distinct colors (Quantum Linguistics)
2. **Images with multiple related colors** where each represents a reasonable percentage (Ecological Balance, Orion's Reach)
3. **Images with gradients** can still work well if the color regions are large enough (Orion's Reach)

### When the tool struggles:
1. **Very small but visually distinct elements** may not be detected (Climate Insight's and Quantum Linguistics' white Gemini watermarks)
2. **Small but perceptually important colors** may not form their own clusters (Tidal Equity's purple corals)

### Watermarks and Tiny Elements
Small watermarks (such as the Gemini watermarks seen in multiple test images), icons, or design elements may not be detected as separate clusters if they comprise a very small percentage of the total image area.

### Algorithm Behavior:
- The silhouette method generally selects an appropriate number of clusters
- Higher cluster counts tend to subdivide large regions rather than isolating small color areas
- Lab color space improves perceptual accuracy but doesn't fully match human color perception
- The extreme colors in each cluster provide valuable insight into color variations

These observations highlight both the strengths of k-means clustering for color extraction and its limitations compared to human perception, particularly when dealing with small but visually significant color elements.

## 6. Innova Pharma Tech (innova-pharma-tech.png)

![Innova Pharma Tech Logo](/Users/gordon/src/quarto-logo-colors/test/innova-pharma-tech.png)

### Human Perception
When looking at this image, I perceive:
- A white background (dominant)
- A DNA double helix structure with blue and green strands
- A blue microscope
- A circular grey border
- Green leaves surrounding the circular border

### Tool Results
With the silhouette method, the tool identified 3 clusters:
1. **White** (#fdfdfd): 93.88%
2. **Kashmir Blue** (#3b668d): 4.34%
3. **Sushi Green** (#77a73b): 1.78%

Notably, the grey circular border was not detected as a separate cluster with the silhouette method.

When using manual clustering with 4 clusters, the tool successfully identified the grey:
1. **White** (#fefefe): 92.97%
2. **Venice Blue** (#235e8b): 3.63%
3. **Sushi Green** (#77a73b): 1.77%
4. **Gray Chateau** (#9ea5a8): 1.63%

### Analysis
This image highlights an interesting limitation in the silhouette method's cluster selection. Despite the grey representing 1.63% of pixels (very close to the green's 1.77%), the silhouette method chose to merge it with another cluster rather than identifying it separately.

This reveals that even when two colors represent similar pixel percentages, the algorithm might prioritize one over the other based on factors like color distance in Lab space or cluster cohesion. Human perception easily identifies the grey circular border as a distinct and important design element, but the algorithm requires manual intervention (specifying 4 clusters) to separate it.

The case demonstrates the value of the manual clustering option for ensuring that all visually significant colors are captured, even when the automatic methods don't prioritize them.