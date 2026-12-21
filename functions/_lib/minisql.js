// A tiny, hand-written, SIMULATED SQL WHERE evaluator used by module A05.
// It is NOT a SQL engine. It understands only:
//   - string literals ('...' with '' as escaped quote) and numbers
//   - identifiers (column names)
//   - =  and  LIKE (with % and _)
//   - AND, OR (AND binds tighter than OR)
//   - comments: --  #  and /* ... */
// No eval, no new Function, no dynamic code execution of any kind.

export class SqlSyntaxError extends Error {}

export function tokenize(src) {
  const tokens = [];
  const n = src.length;
  let i = 0;
  while (i < n) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '#') break; // comment until end of line (single-line input)
    if (ch === '-' && src[i + 1] === '-') break;
    if (ch === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) throw new SqlSyntaxError('kòmantè /* pa fèmen');
      i = end + 2;
      continue;
    }
    if (ch === "'") {
      let j = i + 1;
      let value = '';
      let closed = false;
      while (j < n) {
        if (src[j] === "'") {
          if (src[j + 1] === "'") {
            value += "'";
            j += 2;
            continue;
          }
          closed = true;
          j++;
          break;
        }
        value += src[j];
        j++;
      }
      if (!closed) throw new SqlSyntaxError('gillemet la pa fèmen (unterminated string)');
      tokens.push({ t: 'str', v: value });
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch)) {
      let j = i;
      while (j < n && /[0-9.]/.test(src[j])) j++;
      tokens.push({ t: 'num', v: Number(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      const word = src.slice(i, j);
      const upper = word.toUpperCase();
      if (upper === 'AND' || upper === 'OR' || upper === 'LIKE') tokens.push({ t: 'kw', v: upper });
      else tokens.push({ t: 'id', v: word.toLowerCase() });
      i = j;
      continue;
    }
    if (ch === '=') {
      tokens.push({ t: 'op', v: '=' });
      i++;
      continue;
    }
    throw new SqlSyntaxError(`karaktè inatandi "${ch}"`);
  }
  return tokens;
}

export function parseWhere(tokens) {
  let p = 0;
  const peek = () => tokens[p];
  const fail = (msg) => {
    throw new SqlSyntaxError(msg);
  };
  function operand() {
    const tk = tokens[p];
    if (!tk || !['str', 'num', 'id'].includes(tk.t)) fail('eksprèsyon enkonplè');
    p++;
    return tk;
  }
  function comparison() {
    const left = operand();
    const nx = peek();
    if (nx && (nx.t === 'op' || (nx.t === 'kw' && nx.v === 'LIKE'))) {
      p++;
      const right = operand();
      return { type: 'cmp', op: nx.v, left, right };
    }
    return { type: 'val', left };
  }
  function andExpr() {
    let node = comparison();
    while (peek() && peek().t === 'kw' && peek().v === 'AND') {
      p++;
      node = { type: 'and', l: node, r: comparison() };
    }
    return node;
  }
  function orExpr() {
    let node = andExpr();
    while (peek() && peek().t === 'kw' && peek().v === 'OR') {
      p++;
      node = { type: 'or', l: node, r: andExpr() };
    }
    return node;
  }
  if (tokens.length === 0) fail('WHERE vid');
  const ast = orExpr();
  if (p < tokens.length) fail('bout sentaks ki rete apre eksprèsyon an');
  return ast;
}

function resolve(tk, row) {
  if (tk.t === 'id') {
    if (!Object.prototype.hasOwnProperty.call(row, tk.v)) throw new SqlSyntaxError(`kolòn "${tk.v}" pa egziste`);
    return row[tk.v];
  }
  return tk.v;
}

// Case-insensitive LIKE with % and _ (iterative matcher, no regex built from input).
export function like(text, pattern) {
  const t = String(text).toLowerCase();
  const pt = String(pattern).toLowerCase();
  let ti = 0;
  let pi = 0;
  let star = -1;
  let mark = 0;
  while (ti < t.length) {
    if (pi < pt.length && (pt[pi] === '_' || pt[pi] === t[ti])) {
      ti++;
      pi++;
    } else if (pi < pt.length && pt[pi] === '%') {
      star = pi;
      mark = ti;
      pi++;
    } else if (star !== -1) {
      pi = star + 1;
      mark++;
      ti = mark;
    } else {
      return false;
    }
  }
  while (pi < pt.length && pt[pi] === '%') pi++;
  return pi === pt.length;
}

function truthy(v) {
  if (typeof v === 'number') return v !== 0;
  const num = Number(v);
  return !Number.isNaN(num) && num !== 0;
}

export function evaluate(node, row) {
  switch (node.type) {
    case 'and':
      return evaluate(node.l, row) && evaluate(node.r, row);
    case 'or':
      return evaluate(node.l, row) || evaluate(node.r, row);
    case 'cmp': {
      const a = resolve(node.left, row);
      const b = resolve(node.right, row);
      if (node.op === 'LIKE') return like(a, b);
      return String(a).toLowerCase() === String(b).toLowerCase();
    }
    case 'val':
      return truthy(resolve(node.left, row));
    default:
      return false;
  }
}

// Tokenizes, parses and filters `rows` with the WHERE clause text.
export function runWhere(whereText, rows) {
  const ast = parseWhere(tokenize(whereText));
  return rows.filter((row) => evaluate(ast, row));
}
