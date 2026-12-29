# Project memory

## Product intent & audience

- YÖKDİL (Turkish English-exam) study app: personal notebook of English sentences with Turkish translations, tokenized grammar tagging, and study tooling.
- Target user: a Turkish speaker preparing for YÖKDİL who studies from their own sentence notes (seeded from a real study notebook).
- Core modes: (1) Tekrar — notebook review with clickable color-coded tokens showing meaning/synonyms/antonyms/notes; (2) Pratik — user self-tags tokens with a paint palette, gets per-item correctness feedback and translation comparison; (3) Sınav — AI-generated (Gemini/OpenAI) 5-option YÖKDİL questions with few-shot reference field, falls back to mock questions without an API key; (4) Kelime Havuzu — auto-built pool of all tokens with category filters (kelime/fiil, edat, bağlaç, modal, fiilimsi), flashcards, and a synonym matching game.
- Management: add/edit sentences modal with per-token tagging, synonym and grammar notes; search by tag/dayGroup/word; JSON export/import backup.

## Brand personality & voice

- Study-companion tone; UI copy and feedback in Turkish.
- Encouraging, exam-focused (correct/incorrect feedback with short explanations).

## Visual design & UX direction

- Notebook-metaphor aesthetic: sentences rendered as rich cards; grammar roles color-coded (subject yellow, verb blue underlined, gerund green, etc.).
- Interactions: clickable token chips open popover with meaning, synonym chain (=), antonyms, extra notes; flip-style flashcards; tappable matching game.
- Practice mode uses a paint-palette toolbar (Özne, Fiil, Modal, Gerund, Bağlaç, Edat, Nesne, Silgi) with hint toggle and accuracy percentage.
- Mobile-first/responsive; PWA installable (manifest added); icons via lucide-react per `.bolt/prompt`.

## Decisions, constraints & rationale

- Data layer: typed sentence model — id, dayGroup, english, turkish, wordByWord, tokens (text, role, meaning, synonyms, antonyms, extra), grammarNotes, tags.
- 4 seed sentences embedded (seed-1..seed-4, "4. Gün" notebook) so the app isn't empty on first run; includes gerund/modals/conjunction patterns and synonym chains like avoid=refrain=abstain=keep away from.
- Exam mode supports Gemini and OpenAI API keys entered by the user in Settings; must not break without a key — ships with ~6 mock YÖKDİL questions and shows correct/wrong + explanation on answer selection.
- Storage: browser-local (localStorage-style) persistence; keys stored securely by the user in settings (never hardcoded).
- Synonym matching game auto-generated from synonym chains in the data.
- Delivered as complete first MVP; build verified clean (one lucide icon-name fix along the way).

## Open questions & assumptions

- Exact provider behavior (Gemini vs OpenAI request shapes) unverified against live APIs — only mock path is fully exercised.
- Tag taxonomy and dayGroup naming may evolve as the user adds more notebook content.
- Spaced-repetition scheduling for Tekrar mode not yet specified (currently simple review).