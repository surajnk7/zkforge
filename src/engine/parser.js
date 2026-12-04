const KEYWORDS = new Set(['public', 'private', 'output', 'wire'])

export class CircuitError extends Error {
  constructor(message, line) {
    super(line ? `Line ${line}: ${message}` : message)
    this.name = 'CircuitError'
    this.line = line ?? null
  }
}

function tokenize(source) {
  const tokens = []
  let i = 0
  let line = 1
  while (i < source.length) {
    const c = source[i]
    if (c === '\n') {
      tokens.push({ type: 'nl', line })
      i += 1
      line += 1
      continue
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      i += 1
      continue
    }
    if (c === '#' || (c === '/' && source[i + 1] === '/')) {
      while (i < source.length && source[i] !== '\n') i += 1
      continue
    }
    if (source.startsWith('<==', i)) {
      tokens.push({ type: 'assign', line })
      i += 3
      continue
    }
    if (source.startsWith('===', i)) {
      tokens.push({ type: 'eq', line })
      i += 3
      continue
    }
    if ('+-*()'.includes(c)) {
      tokens.push({ type: c, line })
      i += 1
      continue
    }
    if (c >= '0' && c <= '9') {
      let j = i
      while (j < source.length && source[j] >= '0' && source[j] <= '9') j += 1
      const digits = source.slice(i, j).replace(/^0+(?=\d)/, '')
      tokens.push({ type: 'num', value: BigInt(digits), line })
      i = j
      continue
    }
    if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || c === '_') {
      let j = i
      while (j < source.length && /[A-Za-z0-9_]/.test(source[j])) j += 1
      tokens.push({ type: 'ident', value: source.slice(i, j), line })
      i = j
      continue
    }
    throw new CircuitError(`unexpected character '${c}'`, line)
  }
  tokens.push({ type: 'eof', line })
  return tokens
}

export function parseCircuit(source) {
  const tokens = tokenize(source)
  let p = 0
  const peek = () => tokens[p]
  const stmts = []

  function eat(type) {
    const token = peek()
    if (token.type !== type) {
      throw new CircuitError(`expected ${type}`, token.line)
    }
    p += 1
    return token
  }

  function eatName() {
    const token = eat('ident')
    if (KEYWORDS.has(token.value)) {
      throw new CircuitError(`'${token.value}' is a keyword`, token.line)
    }
    if (token.value === 'one') {
      throw new CircuitError("'one' is reserved for the constant signal", token.line)
    }
    return token
  }

  function skipNl() {
    while (peek().type === 'nl') p += 1
  }

  function parseExpr() {
    return parseAdd()
  }

  function parseAdd() {
    let left = parseMul()
    while (peek().type === '+' || peek().type === '-') {
      const op = peek()
      p += 1
      const right = parseMul()
      left = { type: 'binary', op: op.type, left, right, line: op.line }
    }
    return left
  }

  function parseMul() {
    let left = parseUnary()
    while (peek().type === '*') {
      const op = peek()
      p += 1
      const right = parseUnary()
      left = { type: 'binary', op: '*', left, right, line: op.line }
    }
    return left
  }

  function parseUnary() {
    if (peek().type === '-') {
      const op = peek()
      p += 1
      return { type: 'unary', op: '-', expr: parseUnary(), line: op.line }
    }
    return parsePrimary()
  }

  function parsePrimary() {
    const token = peek()
    if (token.type === 'num') {
      p += 1
      return { type: 'num', value: token.value, line: token.line }
    }
    if (token.type === 'ident') {
      if (KEYWORDS.has(token.value)) {
        throw new CircuitError(`expected expression, found '${token.value}'`, token.line)
      }
      p += 1
      return { type: 'var', name: token.value, line: token.line }
    }
    if (token.type === '(') {
      p += 1
      const expr = parseExpr()
      if (peek().type !== ')') throw new CircuitError('expected )', peek().line)
      p += 1
      return expr
    }
    throw new CircuitError('expected expression', token.line)
  }

  skipNl()
  while (peek().type !== 'eof') {
    const token = peek()
    if (token.type === 'ident' && KEYWORDS.has(token.value)) {
      p += 1
      const name = eatName()
      stmts.push({ type: 'decl', kind: token.value, name: name.value, line: token.line })
    } else {
      const expr = parseExpr()
      if (peek().type === 'assign') {
        if (expr.type !== 'var') {
          throw new CircuitError('assignment target must be a signal name', expr.line)
        }
        p += 1
        const rhs = parseExpr()
        stmts.push({ type: 'assign', name: expr.name, expr: rhs, line: expr.line })
      } else if (peek().type === 'eq') {
        p += 1
        const rhs = parseExpr()
        stmts.push({ type: 'assert', left: expr, right: rhs, line: expr.line ?? token.line })
      } else {
        throw new CircuitError('expected <== or ===', peek().line)
      }
    }
    if (peek().type !== 'eof' && peek().type !== 'nl') {
      throw new CircuitError('expected end of line', peek().line)
    }
    skipNl()
  }
  return stmts
}

export function exprToString(expr) {
  if (expr.type === 'num') return expr.value.toString()
  if (expr.type === 'var') return expr.name
  if (expr.type === 'unary') {
    const inner = exprToString(expr.expr)
    return expr.expr.type === 'binary' ? `-(${inner})` : `-${inner}`
  }
  return `(${exprToString(expr.left)} ${expr.op} ${exprToString(expr.right)})`
}
