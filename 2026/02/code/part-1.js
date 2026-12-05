export default (input) => {
  const colours = 'roygbv'.split('');
  const length = colours.length;
  const program = input.split('').map((c) => colours.indexOf(c));

  let res = 0;
  let last = 0;

  for (const next of program) {
    res += (next - last - 1 + length) % length + 1; // same colour is length rather than 0
    last = next;
  }

  return res;
}
