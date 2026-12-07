export default (input) => {
  // create map of node connections

  const connections = {};

  for (const line of input.split('\n')) {
    const [source, s] = line.split('-');
    const targets = s.split(',');

    for (const id of [source, ...targets]) {
      if (!(id in connections)) {
        connections[id] = [];
      }
    }

    for (const target of targets) {
      if (!(connections[source].includes(target))) {
        connections[source].push(target);
      }

      if (!(connections[target].includes(source))) {
        connections[target].push(source);
      }
    }
  }

  // four corners have two connections each, pick any one and start a grid
  const [corner] = Object.entries(connections).find(([source, targets]) => targets.length === 2);
  const [a, b] = connections[corner];
  const grid = [[corner, a], [b]];

  // every square that has two known neighbours can be determined: it's the connected id the neighbours share
  // to find the center square, we only need to calculate the quadrant between our chosen corner and the center

  const side = Math.sqrt(Object.keys(connections).length);
  const center = (side - 1) / 2;

  const calculateMiddle = (row, col) => {
    // calculate a position that's not on an edge
    // the id will be shared by its known neighbours' connections and not equal to the other known shared position

    const left = grid[row][col - 1];
    const up = grid[row - 1][col];
    const diagonal = grid[row - 1][col - 1];

    return connections[left].find((id) => connections[up].includes(id) && id !== diagonal);
  };

  const calculateLeftEdge = (row) => {
    // calculate a position on the left edge
    // the id will be in its known neighbour's connections and not equal to the other known positions

    const up = grid[row - 1][0];
    const upUp = grid[row - 2][0];
    const upRight = grid[row - 1][1];

    return connections[up].find((id) => ![upUp, upRight].includes(id));
  };

  const calculateTopEdge = (col) => {
    // calculate a position on the top edge
    // the id will be in its known neighbour's connections and not equal to the other known positions

    const left = grid[0][col - 1];
    const leftLeft = grid[0][col - 2];
    const leftDown = grid[1][col - 1];

    return connections[left].find((id) => ![leftLeft, leftDown].includes(id));
  };

  // fill the top left quadrant up to the diagonal

  for (let n = 2; n <= center; n++) {
    grid[n] = [];

    for (let i = 1; i < n; i++) {
      grid[i][n - i] = calculateMiddle(i, n - i);
    }

    grid[n][0] = calculateLeftEdge(n);
    grid[0][n] = calculateTopEdge(n);
  }

  // fill the rest of the top left quadrant

  for (let n = 0; n < center; n++) {
    for (let i = 0; i < (center - n); i++) {
      grid[i + n + 1][center - i] = calculateMiddle(i + n + 1, center - i);
    }
  }

  // return center position
  return grid[center][center];
}
