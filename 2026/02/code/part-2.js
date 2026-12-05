export default (input) => {
  const colours = 'roygbv'.split('');
  const length = colours.length;
  const program = input.split('').map((c) => colours.indexOf(c));

  const counts = colours.map(() => 0);
  for (const i of program) {
    counts[i] += 1;
  }

  const order = colours.map((_, i) => (i + 1) % length).reverse(); // [0, 5, 4, 3, 2, 1]: start at 0, then backwards for max distance

  let res = 0;
  let last = 0;

  for (const next of order) {
    if (counts[next] > 0) {
      res += (next - last - 1 + length) % length + 1; // to waypoint; same colour is length rather than 0
      res += length * (counts[next] - 1); // repeated same waypoint
      last = next;
    }
  }

  return res;
}
