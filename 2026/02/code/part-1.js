export default (input) => {
  const colours = 'roygbv'.split('');
  const length = colours.length;
  const waypoints = input.split('').map((c) => colours.indexOf(c));

  let res = 0;
  let last = 0;

  for (const i of waypoints) {
    res += (i - last - 1 + length) % length + 1; // same colour is length rather than 0
    last = i;
  }

  return res;
}
