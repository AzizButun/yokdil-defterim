// Toplu yükleme dosyasını uygulamanın kendi kurallarıyla denetler:
//   npm run veri:kontrol -- src/data/import/ornek.json
import { readFileSync } from 'node:fs';
import { ROLES } from '../src/types.ts';
import { addImported, parseImport, segmentSentence } from '../src/services/sentences.ts';

const path = process.argv[2];
if (!path) {
  console.error('Kullanım: npm run veri:kontrol -- <dosya.json>');
  process.exit(1);
}

try {
  const text = readFileSync(path, 'utf8');
  const { sentences, invalid } = parseImport(text);
  const { added, duplicates } = addImported([], sentences);
  const warnings = [];
  for (const s of sentences) {
    const label = `"${s.english.slice(0, 60)}"`;
    if (s.tokens.length === 0) warnings.push(`${label}: öge (token) yok, Pratik ve Kelime Havuzu'nda kullanılamaz`);
    else if (!segmentSentence(s)) warnings.push(`${label}: ögeler cümlede aynı sırayla geçmiyor`);
    if (s.dayGroup === 'Diğer') warnings.push(`${label}: dayGroup boş, "Diğer" grubuna düşecek`);
  }
  const roles = [...text.matchAll(/"role"\s*:\s*"([^"]*)"/g)].map((m) => m[1]);
  const unknown = [...new Set(roles)].filter((r) => !ROLES.includes(r));
  if (unknown.length) warnings.push(`Standart dışı role değerleri: ${unknown.join(', ')}`);

  warnings.forEach((w) => console.log(`UYARI  ${w}`));
  console.log(`${added} cümle hazır, ${duplicates} tekrar, ${invalid} geçersiz, ${warnings.length} uyarı.`);
  process.exitCode = invalid ? 1 : 0;
} catch (e) {
  console.error(`HATA  ${e.message}`);
  process.exitCode = 1;
}
