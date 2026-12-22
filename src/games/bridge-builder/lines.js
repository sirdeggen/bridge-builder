/** Quiet hints. A sag is something to notice, not a score. */

export const HINTS = {
  sag: 'It dipped a little. A post can hold the middle.',
  climb: 'That rise is steep. A triangle can help.',
  clearance: 'The boat still needs room underneath.',
  gap: 'The planks do not reach both banks yet.',
  wild: 'That one folded. A stiffer beam might help.',
};

const SPEAKING = new Set(['audrey', 'mommy', 'daddy', 'mia', 'luke']);

export function speakerFor(traveler) {
  return SPEAKING.has(traveler) ? traveler : 'audrey';
}
