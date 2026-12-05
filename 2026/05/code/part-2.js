export default (input) => {
  const Op = {
    app: 0,
    mul: 1,
    div: 2,
    rep: 3,
    oct: 4,
    bks: 5
  };

  const execute = (s, { op, args: [a, b] }) => {
    switch (op) {
      case Op.app:
        return s === '0' ? a : `${s}${a}`;
      case Op.mul:
        return `${parseInt(s, 10) * parseInt(a, 10)}`;
      case Op.div:
        return `${Math.floor(parseInt(s, 10) / parseInt(a, 10))}`;
      case Op.rep:
        return s.replaceAll(a, b);
      case Op.oct:
        return parseInt(s, 10).toString(8);
      case Op.bks:
        return s.length > 1 ? s.slice(0, -1) : '0';
    }
  };

  const parse = (button) => {
    if (button.includes('*')) {
      return { op: Op.mul, args: [button.slice(1)] };
    }

    if (button.includes('/')) {
      return { op: Op.div, args: [button.slice(1)] };
    }

    if (button.includes('->')) {
      return { op: Op.rep, args: button.split('->') };
    }

    if (button === 'oct') {
      return { op: Op.oct, args: [] };
    }

    if (button === 'bksp') {
      return { op: Op.bks, args: [] };
    }

    return { op: Op.app, args: [button] };
  };

  const buttons = input.split(' ').map((s) => s.slice(1, -1)).map(parse);

  let found = ['0'];
  const covered = { '0': true };

  while (found.length) {
    const previous = found;
    found = [];

    for (const s of previous) {
      for (const button of buttons) {
        const next = execute(s, button);
        if (!covered[next] && next.length <= 4) {
          found.push(next);
          covered[next] = true;
        }
      }
    }
  }

  return Object.keys(covered).reduce((n, s) => n + parseInt(s, 10), 0);
}
