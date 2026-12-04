export default (input) => {
  const label = input.split('\n').join('').split('');

  const test = (label, length) => {
    const instr = label.slice(0, length);

    for (let pos = length; pos < label.length; pos++) {
      const i = pos % length;

      if (instr[i] === '?') {
        instr[i] = label[pos];
      } else if (label[pos] !== '?' && label[pos] !== instr[i]) {
        return false;
      }
    }

    return true;
  };

  const find = (label) => {
    for (let length = 1; length < label.length; length++) {
      if (test(label, length)) {
        return length;
      }
    }

    return label.length;
  };

  return find(label);
}
