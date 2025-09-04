# logo to colors

This utility, written in Deno Typescript, uses ImageScript to extract the most common colors from a PNG file specified on the command line.

Its output is in CSV format, for the 10 most common colors it prints
* color in hex with hash prefix, i.e. #ffffff
* percentage of pixels in the image with that color.

