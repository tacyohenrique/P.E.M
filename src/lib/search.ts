function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
}

export function matchesSearch(query: string, ...fields: string[]) {
  return normalize(fields.join(' ')).includes(normalize(query));
}

export const emptySearch = 'Nenhum resultado. Tente outro termo ou limpe os filtros.';
