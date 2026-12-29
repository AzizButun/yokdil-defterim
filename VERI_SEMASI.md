# Veri Şeması ve Toplu Yükleme

Defterdeki her cümle bir `Sentence` kaydıdır. Tip tanımı [src/types.ts](src/types.ts), içe aktarma kuralları [src/services/sentences.ts](src/services/sentences.ts) içindedir.

## Sentence

| Alan | Tip | Zorunlu | Açıklama |
| --- | --- | --- | --- |
| `english` | string | evet | İngilizce cümle |
| `turkish` | string | evet | Türkçe çeviri |
| `id` | string | hayır | Benzersiz kimlik. Yoksa içerikten üretilir. Öneri: `gun05-p1-001` |
| `dayGroup` | string | hayır | Grup başlığı. Yoksa `Diğer` |
| `wordByWord` | string | hayır | Kelime altı çeviri |
| `tokens` | Token[] | hayır | Renkli ögeler. Boşsa cümle Pratik boyamasında ve Kelime Havuzu'nda kullanılamaz |
| `grammarNotes` | string[] | hayır | Her eleman bir madde |
| `tags` | string[] | hayır | Etiketler |

## Token

| Alan | Tip | Zorunlu | Açıklama |
| --- | --- | --- | --- |
| `text` | string | evet | Cümlede geçtiği haliyle kelime veya öbek |
| `role` | string | hayır | Aşağıdaki değerlerden biri. Tanınmayan değer `other` olur |
| `meaning` | string | hayır | Türkçe anlamı |
| `synonyms` | string[] | hayır | Eş anlamlılar. Eşleştirme oyunu bunları kullanır |
| `antonyms` | string[] | hayır | Zıt anlamlılar |
| `extra` | string | hayır | Özel not veya kural |

`role` değerleri: `subject` (Özne), `verb` (Fiil), `modal` (Modal), `gerund` (Fiilimsi), `object` (Nesne), `conjunction` (Bağlaç), `preposition` (Edat), `other` (Diğer).

Ögeler cümledeki sırayla ve aynı yazımla girilir. Aradaki noktalama ve işaretlenmemiş kelimeler öge yapılmasa da ekranda görünür.

## Gün ve etiket düzeni

- **Gün:** `5. Gün Part 1` biçiminde yazılır. Aynı gün her kayıtta birebir aynı yazılmalıdır, yoksa ayrı grup oluşur. Sıralama sayıya göredir (4. Gün, 10. Gün'den önce gelir).
- **Etiket:** `#` ile başlar, küçük harfli ve Türkçe karaktersizdir, boşluk yerine tire kullanılır: `#gerund`, `#modal`, `#baglac-when`, `#es-anlam`, `#5-gun`.

## Örnek kayıt

```json
[
  {
    "id": "gun05-p1-002",
    "dayGroup": "5. Gün Part 1",
    "english": "You should avoid making the same mistake.",
    "turkish": "Aynı hatayı yapmaktan kaçınmalısın.",
    "wordByWord": "",
    "tokens": [
      { "text": "You", "role": "subject", "meaning": "sen / siz", "synonyms": [], "antonyms": [], "extra": "" },
      { "text": "should", "role": "modal", "meaning": "-meli / -malı", "synonyms": ["ought to"], "antonyms": [], "extra": "Tavsiye bildirir." },
      { "text": "avoid", "role": "verb", "meaning": "kaçınmak", "synonyms": ["refrain from"], "antonyms": [], "extra": "avoid + Ving" },
      { "text": "making", "role": "gerund", "meaning": "yapmak", "synonyms": [], "antonyms": [], "extra": "" },
      { "text": "the same mistake", "role": "object", "meaning": "aynı hata", "synonyms": [], "antonyms": [], "extra": "" }
    ],
    "grammarNotes": ["avoid + Ving: -mekten kaçınmak"],
    "tags": ["#gerund", "#modal", "#5-gun"]
  }
]
```

Dosya bir dizi, tek bir kayıt veya `{ "sentences": [...] }` olabilir. Kopyalanacak şablon: [src/data/import/ornek.json](src/data/import/ornek.json).

## PDF'ten toplu yükleme

1. PDF'teki cümleler yukarıdaki biçimde bir JSON dosyasına dönüştürülür, örneğin `src/data/import/gun05.json`.
2. Dosya denetlenir (Node 22.18 veya üstü gerekir):

   ```
   npm run veri:kontrol -- src/data/import/gun05.json
   ```

3. Uygulamada **İçe Aktar** ile dosya seçilir. Cümleler cihaza ve Supabase'e kaydedilir; bildirim kaç cümlenin eklendiğini gösterir.

`src/data/import/` içindeki dosyalar uygulamaya kendiliğinden yüklenmez. Depoya gönderilirlerse depoyu görebilen herkes okuyabilir. İlk açılıştaki örnek cümleler `src/data/seed.ts` içindedir ve toplu yükleme için değiştirilmez.

## Çakışma kuralları

- İngilizce cümle defterde zaten varsa (büyük/küçük harf farkı önemsizdir) kayıt atlanır. Mevcut cümle değişmez.
- Aynı `id` farklı bir cümlede kullanılmışsa yeni cümleye başka bir `id` verilir ve cümle eklenir.
- `english` veya `turkish` eksikse yalnızca o kayıt atlanır.
