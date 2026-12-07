export default (input) => {
  // calculate grid as in part 1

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

  const [corner] = Object.entries(connections).find(([source, targets]) => targets.length === 2);
  const [a, b] = connections[corner];
  const grid = [[corner, a], [b]];

  const side = Math.sqrt(Object.keys(connections).length);

  const calculateMiddle = (row, col) => {
    const left = grid[row][col - 1];
    const up = grid[row - 1][col];
    const diagonal = grid[row - 1][col - 1];

    return connections[left].find((id) => connections[up].includes(id) && id !== diagonal);
  };

  const calculateLeftEdge = (row) => {
    const up = grid[row - 1][0];
    const upUp = grid[row - 2][0];
    const upRight = grid[row - 1][1];

    return connections[up].find((id) => ![upUp, upRight].includes(id));
  };

  const calculateTopEdge = (col) => {
    const left = grid[0][col - 1];
    const leftLeft = grid[0][col - 2];
    const leftDown = grid[1][col - 1];

    return connections[left].find((id) => ![leftLeft, leftDown].includes(id));
  };

  for (let n = 2; n <= side - 1; n++) {
    grid[n] = [];

    for (let i = 1; i < n; i++) {
      grid[i][n - i] = calculateMiddle(i, n - i);
    }

    grid[n][0] = calculateLeftEdge(n);
    grid[0][n] = calculateTopEdge(n);
  }

  for (let n = 0; n < side - 1; n++) {
    for (let i = 0; i < (side - n - 1); i++) {
      grid[i + n + 1][side - i - 1] = calculateMiddle(i + n + 1, side - i - 1);
    }
  }

  // take input hardcoded into the puzzle

  const one = { id: '1', x: 47, y: 30 };
  const two = { id: '2', x: 29, y: 59 };
  const three = { id: '3', x: 56, y: 35 };
  const goal = { id: '2026' };

  // create map of relevant positions, ignore the rest of the grid

  const map = {};

  for (let row = 0; row < grid.length; row++) {
    for (let col = 0; col < grid[row].length; col++) {
      const id = grid[row][col];

      if ([one.id, two.id, three.id, goal.id].includes(id)) {
        map[id] = { row, col };
      }
    }
  }

  // test a map: it's aligned if column order of id positions matches increasing x axis, row order matches increasing y axis

  const test = (map) => {
    for (const [left, right] of [[one, two], [one, three], [two, three]]) {
      const dx = left.x - right.x;
      const dy = left.y - right.y;

      const dr = map[left.id].row - map[right.id].row;
      const dc = map[left.id].col - map[right.id].col;

      if ((dx * dc) < 0) {
        return false;
      }

      if ((dy * dr) < 0) {
        return false;
      }
    }

    return true;
  };

  // calculate new positions for each id in the map under rotate and flip transformations, rather than transforming the whole grid

  const rot = ({ row, col }) => ({ row: col, col: side - row - 1 });
  const flip = ({ row, col }) => ({ row: col, col: row });

  const apply = (map, f) => Object.entries(map).reduce((next, [id, pos]) => ({ ...next, [id]: f(pos) }), {});

  // rotate and flip map until aligned

  const orient = (map) => {
    let next = map;

    for (let r = 0; r < 4; r++) {
      if (test(next)) {
        return next;
      }

      const flipped = apply(next, flip);

      if (test(flipped)) {
        return flipped;
      }

      next = apply(next, rot);
    }
  };

  const oriented = orient(map);

  // calculate transformation from rows and columns to cartesian coordinates

  // x1 = offsetX + stepX * col1
  // x2 = offsetX + stepX * col2

  // stepX = (x1 - x2) / (col1 - col2)
  // offsetX = x1 - stepX * col1

  const stepX = (one.x - two.x) / (oriented[one.id].col - oriented[two.id].col);
  const offsetX = one.x - stepX * oriented[one.id].col;

  const stepY = (one.y - two.y) / (oriented[one.id].row - oriented[two.id].row);
  const offsetY = one.y - stepY * oriented[one.id].row;

  // apply transformation to goal id's position and format result

  return `${offsetX + stepX * oriented[goal.id].col},${offsetY + stepY * oriented[goal.id].row}`;
}
