import { notFound } from 'next/navigation';

const titulos = new Map([
  ['inicio', 'Início'], ['materias', 'Matérias'], ['aulas', 'Aulas'],
  ['questoes', 'Questões'], ['enem', 'ENEM'], ['redacao', 'Redação'],
  ['biblioteca', 'Biblioteca'], ['acervo', 'Acervo 2026.3'], ['tutor', 'IA Monarcas'],
  ['flashcards', 'Flashcards'], ['perfil', 'Perfil'], ['ordem', 'Ordem da Fênix'],
  ['professor', 'Professor'],
]);

export type SectionParams = { params: Promise<{ section?: string[] }> };

export async function getSection(params: SectionParams['params']) {
  const { section = [] } = await params;
  const id = section[0] ?? 'inicio';
  const title = titulos.get(id);
  if (!title || section.length > 1) notFound();
  return { id, title };
}
