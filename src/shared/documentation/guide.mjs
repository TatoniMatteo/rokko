export function searchGuide(sections, query) {
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  return sections.filter(section => words.every(word => normalize(section.title + ' ' + section.body).includes(word)));
}
