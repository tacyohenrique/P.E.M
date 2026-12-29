// A posição exibida pode mudar. A identidade salva continua sendo o índice original.
const permutations = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];

export function optionOrder(index, answer) {
  // Cada trio recebe A, B e C uma vez. A ordem varia entre trios e permanece estável por questão.
  const block = Math.floor(index / 3);
  const seed = Math.imul(block + 1, 0x9e3779b1);
  const target = permutations[((seed ^ (seed >>> 16)) >>> 0) % permutations.length][index % 3];
  const order = [0,1,2];
  [order[target], order[answer]] = [order[answer], order[target]];
  return order;
}
