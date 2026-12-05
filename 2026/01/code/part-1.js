export default (input) => {
  const labels = input.split('\n');

  // count id occurrences

  const countsById = {};

  for (const id of labels) {
    if (!(id in countsById)) {
      countsById[id] = { id, count: 0 };
    }
    countsById[id].count += 1;
  }

  const counts = Object.values(countsById);

  // pick best three

  const ids = [];

  for (let i = 0; i < 3; i++) {
    let candidate = null;

    for (const { id, count } of counts) {
      if (!ids.includes(id) && (candidate === null || count > candidate.count)) {
        candidate = { id, count };
      }
    }

    ids.push(candidate.id);
  }

  // compute result

  return ids.map((id) => parseInt(id, 10)).reduce((a, b) => a * b, 1);
}
