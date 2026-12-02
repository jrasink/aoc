export default (input) => {
  const colours = 'roygbv'.split('');
  const length = colours.length;
  const waypoints = input.split('').map((c) => colours.indexOf(c));

  const counts = colours.map(() => 0);
  for (const w of waypoints) {
    counts[w] += 1;
  }

  const order = colours.map((_, i) => (i + 1) % length).reverse(); // [0, 5, 4, 3, 2, 1]: start at 0, then backwards for max distance

  let res = 0;
  let last = 0;

  for (const i of order) {
    if (counts[i] > 0) {
      res += (i - last - 1 + length) % length + 1; // to waypoint; same colour is length rather than 0
      res += length * (counts[i] - 1); // repeated same waypoint
      last = i;
    }
  }

  return res;
}
