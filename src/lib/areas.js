// areas.js — the 10 Ilorin areas seeded in NEPA Prophet (approximate neighbourhood names;
// real outages follow feeders and transformers, not these labels).

export const AREAS = [
  { id: 'tanke', name: 'Tanke' },
  { id: 'gra', name: 'GRA' },
  { id: 'challenge', name: 'Challenge' },
  { id: 'unity', name: 'Unity' },
  { id: 'basin', name: 'Basin' },
  { id: 'sango', name: 'Sango' },
  { id: 'fate', name: 'Fate' },
  { id: 'oloje', name: 'Oloje' },
  { id: 'adewole', name: 'Adewole' },
  { id: 'ipata', name: 'Ipata' },
];

export function getArea(id) {
  return AREAS.find((a) => a.id === id) || null;
}
