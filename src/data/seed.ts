import type { Sentence } from '@/types';

export const SEED_SENTENCES: Sentence[] = [
  {
    id: 'seed-1',
    dayGroup: '4. Gün Part 2',
    english: 'One should stay away from adding extra sugar in her tea.',
    turkish: 'Birisi çayına ekstra şeker eklemekten kaçınmalı.',
    wordByWord: '',
    tokens: [
      { text: 'One', role: 'subject', meaning: 'bir / birisi / kişi', synonyms: [], antonyms: [], extra: 'ones: birileri' },
      { text: 'should', role: 'modal', meaning: '-meli / -malı (tavsiye)', synonyms: ['ought to V1'], antonyms: [], extra: 'Tavsiye bildirir (zorunluluk/şart değildir).' },
      { text: 'stay away from', role: 'verb', meaning: '...-den uzak durmak / kaçınmak', synonyms: ['keep away from', 'abstain from', 'refrain from'], antonyms: [], extra: '' },
      { text: 'adding', role: 'gerund', meaning: 'eklemek (fiilimsi)', synonyms: [], antonyms: [], extra: 'Edatların yanına (sağına) GERUND olarak gelir.' },
      { text: 'extra sugar', role: 'object', meaning: 'ekstra şeker', synonyms: [], antonyms: [], extra: '' },
      { text: 'in', role: 'preposition', meaning: 'içinde / -de', synonyms: [], antonyms: [], extra: '' },
      { text: 'her tea', role: 'object', meaning: 'onun çayı', synonyms: [], antonyms: [], extra: '' }
    ],
    grammarNotes: [
      'should V1 = ought to V1 (-meli / -malı, tavsiye)',
      'Fiilimsiler edatların yanına (sağına) GERUND olarak gelir.'
    ],
    tags: ['#gerund', '#modal', '#tavsiye', '#4-gun']
  },
  {
    id: 'seed-2',
    dayGroup: '4. Gün Part 2',
    english: 'Listening to music in my room when I am alone makes me feel relaxed.',
    turkish: 'Odamda yalnızken müzik dinlemek bana kendimi rahatlamış hissettirir.',
    wordByWord: 'dinlemek müziği içinde benim odam iken/dığında ben yalnızım',
    tokens: [
      { text: 'Listening to music', role: 'gerund', meaning: 'müzik dinlemek', synonyms: [], antonyms: [], extra: 'Cümlenin özne grubunun başı (Gerund subject)' },
      { text: 'in my room', role: 'preposition', meaning: 'odamda / odamın içinde', synonyms: [], antonyms: [], extra: '' },
      { text: 'when', role: 'conjunction', meaning: '-dığında / -iken', synonyms: [], antonyms: [], extra: "Soruysa 'ne zaman?', bağlaçsa '-dığında/-iken' (tam cümle bağlar: SV)" },
      { text: 'I am alone', role: 'subject', meaning: 'ben yalnızım', synonyms: ['single'], antonyms: [], extra: 'alone = single' },
      { text: 'makes me feel relaxed', role: 'verb', meaning: 'beni rahatlamış hissettirir', synonyms: [], antonyms: [], extra: 'make + kişi + V1/sıfat: kişiyi V1 yapmak. (relaxed: rahatlamış - adj)' }
    ],
    grammarNotes: [
      "when...? ne zaman? | when (bağlaçsa): -dığında / -iken (tam cümle bağlar, SV)",
      'make + kişi + (V1) / sıfat: kişiyi V1 yapmak / sıfat kılmak',
      'Örnekler: makes the baby cry (bebeği ağlatır) | make me happy (beni mutlu eder)'
    ],
    tags: ['#gerund', '#baglac-when', '#make-kalibi', '#4-gun']
  },
  {
    id: 'seed-3',
    dayGroup: '4. Gün Part 2',
    english: 'Teenagers love listening to loud music when they are alone in the house.',
    turkish: 'Ergenler/gençler evde yalnızken gürültülü müzik dinlemeye bayılır.',
    wordByWord: '',
    tokens: [
      { text: 'Teenagers', role: 'subject', meaning: 'ergenler / gençler', synonyms: ['adolescent'], antonyms: [], extra: '' },
      { text: 'love', role: 'verb', meaning: 'sevmek / bayılmak', synonyms: [], antonyms: [], extra: '' },
      { text: 'listening to', role: 'gerund', meaning: 'dinlemek', synonyms: [], antonyms: [], extra: '' },
      { text: 'loud music', role: 'object', meaning: 'gürültülü müzik', synonyms: [], antonyms: [], extra: '' },
      { text: 'when', role: 'conjunction', meaning: '-dığında / -iken', synonyms: [], antonyms: [], extra: '' },
      { text: 'they are alone', role: 'other', meaning: 'yalnız olduklarında', synonyms: ['single'], antonyms: [], extra: '' },
      { text: 'in the house', role: 'preposition', meaning: 'evde / evin içinde', synonyms: ['home', 'flat'], antonyms: [], extra: 'house = home = flat' }
    ],
    grammarNotes: [
      'teenager = adolescent',
      'house = home = flat'
    ],
    tags: ['#gerund', '#baglac-when', '#es-anlam', '#4-gun']
  },
  {
    id: 'seed-4',
    dayGroup: '4. Gün Part 3',
    english: "You should avoid touching a cat's tail.",
    turkish: 'Bir kedinin kuyruğuna dokunmaktan kaçınmalısın.',
    wordByWord: 'Sub + V(modal+V1) + Object(gerund + noun + aitlik + noun)',
    tokens: [
      { text: 'You', role: 'subject', meaning: 'sen / siz', synonyms: [], antonyms: [], extra: '' },
      { text: 'should', role: 'modal', meaning: '-meli / -malı (tavsiye)', synonyms: ['ought to V1'], antonyms: [], extra: 'must V1 = have/has to V1: yapmalı (şart)' },
      { text: 'avoid', role: 'verb', meaning: 'kaçınmak / uzak durmak', synonyms: ['refrain from', 'abstain from', 'keep away from'], antonyms: [], extra: "Genelde 'from' edatıyla kullanılan eş anlamlıları vardır." },
      { text: 'touching', role: 'gerund', meaning: 'dokunmak', synonyms: ['contact'], antonyms: [], extra: 'V1: touch | Ving: touching | to V1: to touch' },
      { text: "a cat's tail", role: 'object', meaning: 'bir kedinin kuyruğu', synonyms: ['tail of cat'], antonyms: [], extra: "tail = queue = line | -nın/-nin (aitlik): 1. of, 2. 's" }
    ],
    grammarNotes: [
      'should V1 = ought to V1 (tavsiye) | must V1 = have/has to V1 (şart)',
      'avoid = refrain = abstain = keep away ... (from)',
      'V1: touch / Ving: touching / to V1: to touch',
      "-nın/-nin (aitlik): 1. of, 2. 's -> a cat's tail = tail of cat"
    ],
    tags: ['#gerund', '#modal', '#aitlik', '#4-gun']
  }
];
