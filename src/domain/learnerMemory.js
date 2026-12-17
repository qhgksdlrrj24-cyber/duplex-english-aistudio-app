const MAX_RECURRING_ERRORS = 3;
const RETIRE_CLEAN_STREAK = 3;
const MAX_SMALL_TALK = 2;
const MAX_IN_PROGRESS_VOCAB = 5;

// COPPA / Korean PIPA child-safety PII redaction patterns (addresses, schools, phones, emails)
const PII_PATTERNS = [
  /\b\d{1,5}\s+[A-Za-z0-9가-힣-]+(?:-[A-Za-z0-9가-힣]+)*\s*(?:daero|ro|gil|st|street|ave|avenue|rd|road|blvd|apt)\b[^,.]*/gi,
  /\b[A-Za-z가-힣]+\s+(?:Elementary|Middle|High)\s+School\b/gi,
  /[가-힣]+(?:초등학교|중학교|고등학교|유치원|어린이집)/g,
  /\b01[016789]-?\d{3,4}-?\d{4}\b/g,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
];

export function redactPiiText(text) {
  if (typeof text !== 'string') return '';
  let cleaned = text;
  for (const regex of PII_PATTERNS) {
    cleaned = cleaned.replace(regex, '').trim();
  }
  return cleaned.replace(/\s{2,}/g, ' ').replace(/,\s*$/g, '').trim();
}

function isUsefulNote(note) {
  if (!note) return false;
  // Drop shell notes that became empty stubs after PII stripping (e.g. "lives at", "goes to")
  return !/^(lives?\s+at|goes?\s+to|attends?|address\s+is)\s*[,.\-]*$/i.test(note.trim());
}

export function mergeMemoryDiff(previousMemory, diff = {}) {
  const base = structuredClone(previousMemory);
  base.personalFacts = base.personalFacts || { interests: [], peopleAndPets: [], contextNotes: [] };
  base.recentSmallTalk = base.recentSmallTalk || [];
  base.vocabulary = base.vocabulary || { inProgress: [], recentlyMastered: [] };
  base.recurringErrors = base.recurringErrors || [];

  // 1. Merge & redact new context notes
  if (Array.isArray(diff.newNotes)) {
    const sanitized = diff.newNotes
      .map(redactPiiText)
      .filter(isUsefulNote);
    const merged = new Set([...base.personalFacts.contextNotes, ...sanitized]);
    base.personalFacts.contextNotes = Array.from(merged).slice(-5);
  }

  // 2. Merge recent small talk open loops (cap at 2)
  if (Array.isArray(diff.newSmallTalk)) {
    const cleanedLoops = diff.newSmallTalk.map((item) => ({
      date: item.date,
      topic: redactPiiText(item.topic),
      openLoop: redactPiiText(item.openLoop),
    }));
    base.recentSmallTalk = [...base.recentSmallTalk, ...cleanedLoops].slice(-MAX_SMALL_TALK);
  }

  // 3. Update recurring errors: increment cleanStreak, retire >= 3, add new up to cap 3
  const cleanSet = new Set(diff.cleanErrorIds || []);
  let errors = base.recurringErrors
    .map((err) => ({
      ...err,
      cleanStreak: cleanSet.has(err.id) ? (err.cleanStreak || 0) + 1 : err.cleanStreak || 0,
    }))
    .filter((err) => err.cleanStreak < RETIRE_CLEAN_STREAK);

  if (Array.isArray(diff.newErrors)) {
    for (const incoming of diff.newErrors) {
      if (errors.length >= MAX_RECURRING_ERRORS) break;
      if (!errors.some((e) => e.id === incoming.id)) {
        errors.push({
          id: incoming.id,
          pattern: redactPiiText(incoming.pattern),
          cleanStreak: incoming.cleanStreak || 0,
        });
      }
    }
  }
  base.recurringErrors = errors.slice(0, MAX_RECURRING_ERRORS);

  // 4. Cap in-progress vocab
  if (Array.isArray(diff.newVocab)) {
    const byWord = new Map(base.vocabulary.inProgress.map((v) => [v.word, v]));
    for (const v of diff.newVocab) {
      byWord.set(v.word, v);
    }
    base.vocabulary.inProgress = Array.from(byWord.values()).slice(-MAX_IN_PROGRESS_VOCAB);
  }

  return base;
}
