export default (input) => {
  const grid = input.split('\n').map((s) => s.split('').map((c) => c === '#'));
  const rows = grid.length;
  const cols = grid[0].length;

  // A--B
  // |  |
  // C--D

  // - loop through matrix taking each # as a candidate for A
  // - scan outwards with increasing side length, excluding impossible positions for B, C and D
  // - scan to the right and down only to prevent double counting
  // - calculate positions for B, C and D
  // - if B, C and D are all #, count the square

  let res = 0;

  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < cols - 1; col++) {
      if (grid[row][col]) {
        for (let i = 1, d = Math.min(rows - row, cols - col); i < d; i++) {
          if (grid[row + i][col] && grid[row][col + i] && grid[row + i][col + i]) {
            res += 1;
          }
        }
      }
    }
  }

  return res;
}
