/**
 * Evaluates "+ - * /" with the usual precedence and rounds to whole rupiah.
 * Anything that is not a complete, finite sum gives 0. (No eval: Hermes cannot run source text.)
 */
export function calculate(expression: string): number {
  const tokens = expression.match(/\d*\.?\d+\.?|[+\-*/]/g) ?? [];
  if (tokens.join('') !== expression) return 0;
  let position = 0;

  const number = (): number => {
    const token = tokens[position++];
    if (token === '-') return -number();
    if (token === '+') return number();
    return token === undefined ? NaN : Number(token);
  };
  const term = (): number => {
    let value = number();
    while (tokens[position] === '*' || tokens[position] === '/') {
      value = tokens[position++] === '*' ? value * number() : value / number();
    }
    return value;
  };

  let total = term();
  while (position < tokens.length) {
    const operator = tokens[position++];
    if (operator === '+') total += term();
    else if (operator === '-') total -= term();
    else return 0;
  }
  return Number.isFinite(total) ? Math.round(total) : 0;
}
