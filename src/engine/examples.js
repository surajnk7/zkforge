export const EXAMPLES = [
  {
    id: 'square',
    label: 'Square and add',
    inputs: { x: '3', y: '4' },
    source: `public x
public y
output square
output sum

square <== x * x
sum <== square + y
`,
  },
  {
    id: 'bit',
    label: 'Boolean check',
    inputs: { bit: '1', x: '8' },
    source: `private bit
public x
output out

# bit is 0 or 1 because bit * bit = bit
bit * bit === bit
out <== bit * x
`,
  },
  {
    id: 'product',
    label: 'Product of three',
    inputs: { a: '2', b: '3', c: '4' },
    source: `public a
public b
public c
wire ab
output out

ab <== a * b
out <== ab * c
`,
  },
]
