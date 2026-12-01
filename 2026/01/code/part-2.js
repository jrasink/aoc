export default (input) => {
  const labels = input.split('\n');

  const map = {};
  const ids = [];

  for (const i of labels) {
    if (!(i in map)) {
      map[i] = 0;
      ids.push(i);
    }
    map[i] += 1;
  }

  const commons = ids.map((i) => ({ id: i, count: map[i] })).sort(({ count: a }, { count: b }) => a - b).slice(0, 3).map(({ id }) => id);
  const res = commons.map((i) => parseInt(i, 10)).reduce((a, b) => a * b, 1);

  return res;
}
