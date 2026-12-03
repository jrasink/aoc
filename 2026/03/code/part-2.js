export default (input) => {
  const grid = input.split('\n').map((s) => s.split('').map((c) => c === '#'));
  const rows = grid.length;
  const cols = grid[0].length;

  // A--B
  // |  |
  // C--D

  // - loop through matrix taking each # as a candidate for A
  // - scan 90 degree field right and down from that point, excluding impossible positions for B, C and D;
  // - the 90 degree field will cover the search area and ensure every square is counted only once
  // - take each position as B and calculate necessary positions for C and D
  // - if B, C and D are all #, count the square

  let res = 0;

  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < cols - 1; col++) {
      if (grid[row][col]) {
        for (let dr = 0, drl = Math.min(rows - row - 1, col + 1); dr < drl; dr++) {
          for (let dc = 1, dcl = Math.min(cols - col, rows - row - dr); dc < dcl; dc++) {
            if (grid[row + dr][col + dc] && grid[row + dc][col - dr] && grid[row + dr + dc][col + dc - dr]) {
              res += 1;
            }
          }
        }
      }
    }
  }

  return res;
}
