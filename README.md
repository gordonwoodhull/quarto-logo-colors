# Quarto Logo Colors

A utility that extracts the most common colors from PNG images and outputs them in CSV format.

## Description

This Deno TypeScript utility uses ImageScript to analyze PNG images and extract the most common colors. For each of the top colors (default: 10), it outputs:
- Color in hex format with hash prefix (e.g., `#ffffff`)
- Percentage of pixels in the image with that color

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
deno run --allow-read main.ts <image-path> [options]
```

### Options

- `--limit=<number>`: Number of colors to extract (default: 10)
- `--help`, `-h`: Show help information

### Example

```bash
deno run --allow-read main.ts logo.png
```

### Output Format

```
#rrggbb,percentage
#rrggbb,percentage
...
```

## Example Output

For a simple logo image, the output might look like:

```
#ffffff,45.23
#000000,32.12
#3366cc,12.67
#ff0000,5.89
#00ff00,4.09
```

This indicates that the image is 45.23% white, 32.12% black, etc.

## License

MIT