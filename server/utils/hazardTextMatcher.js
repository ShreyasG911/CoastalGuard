const DEFAULT_EVIDENCE_TARGET = 4;

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'being', 'by', 'for',
  'from', 'in', 'into', 'is', 'it', 'near', 'of', 'on', 'or', 'the', 'to',
  'was', 'were', 'with', 'this', 'that', 'there', 'here'
]);

const NEGATION_WORDS = new Set([
  'no', 'not', 'never', 'without', 'neither', 'nor', 'isnt', 'isn', 'wasnt',
  'wasn', 'werent', 'weren', 'didnt', 'didn', 'doesnt', 'doesn', 'hasnt',
  'hasn', 'absence'
]);

const normalize = (value = '') => String(value)
  .toLowerCase()
  .replace(/[’']/g, '')
  .replace(/[.!?;\n]+/g, ' | ')
  .replace(/[^a-z0-9| -]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const phrasePattern = (phrase) => {
  const normalized = normalize(phrase);
  const flexibleSpaces = escapeRegExp(normalized).replace(/\\ /g, '\\s+');
  return new RegExp(`(^|[^a-z0-9])${flexibleSpaces}($|[^a-z0-9])`, 'i');
};

const isNegatedAt = (text, startIndex) => {
  const before = text.slice(Math.max(0, startIndex - 60), startIndex).split('|').pop();
  const words = before.match(/[a-z0-9]+/g) || [];
  if (words.slice(-4).some((word) => NEGATION_WORDS.has(word))) return true;
  return /\b(no|not|without|absence of)\b(?:\s+\w+){0,3}\s*$/.test(before);
};

const findPhraseMatches = (text, phrases) => {
  const matches = [];
  for (const phrase of phrases || []) {
    const normalizedPhrase = normalize(phrase);
    if (!normalizedPhrase) continue;
    const pattern = new RegExp(phrasePattern(normalizedPhrase).source, 'gi');
    let match;
    let accepted = null;
    while ((match = pattern.exec(text)) !== null) {
      const start = match.index + match[1].length;
      if (!isNegatedAt(text, start)) {
        accepted = { term: phrase, start, end: start + normalizedPhrase.length };
        break;
      }
    }
    if (accepted) matches.push(accepted);
  }
  return matches;
};

const findKeywordMatches = (text, keywords, excludedRanges = []) => {
  const matches = [];
  const seen = new Set();

  for (const keyword of keywords || []) {
    const normalizedKeyword = normalize(keyword);
    if (!normalizedKeyword || STOP_WORDS.has(normalizedKeyword) || seen.has(normalizedKeyword)) continue;
    seen.add(normalizedKeyword);

    const pattern = new RegExp(phrasePattern(normalizedKeyword).source, 'gi');
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const start = match.index + match[1].length;
      const end = start + normalizedKeyword.length;
      const overlapsPhrase = excludedRanges.some((range) => start < range.end && end > range.start);
      if (overlapsPhrase || isNegatedAt(text, start)) continue;
      matches.push({ term: keyword, start, end });
      break;
    }
  }
  return matches;
};

/**
 * Score text evidence for one hazard category.
 * A specific phrase is worth 2 points, a distinct strong keyword 1 point,
 * and a distinct supporting keyword 0.5 points only after strong evidence.
 * Repetition does not increase the score, and keywords inside matched phrases
 * are not double-counted. This is a preliminary signal, not hazard confirmation.
 */
const scoreHazardText = (description, hazardSigns, evidenceTarget = DEFAULT_EVIDENCE_TARGET) => {
  const text = normalize(description);
  if (!text || !hazardSigns || typeof hazardSigns !== 'object') {
    return {
      textScore: 0,
      evidenceScore: 0,
      matchedPhrases: [],
      matchedStrongKeywords: [],
      matchedSupportingKeywords: []
    };
  }

  const phraseMatches = findPhraseMatches(text, hazardSigns.phrases || []);
  const phraseRanges = phraseMatches.map(({ start, end }) => ({ start, end }));
  const strongMatches = findKeywordMatches(text, hazardSigns.strongKeywords, phraseRanges);
  const hasStrongEvidence = phraseMatches.length > 0 || strongMatches.length > 0;
  const supportingMatches = hasStrongEvidence
    ? findKeywordMatches(text, hazardSigns.supportingKeywords, phraseRanges)
    : [];

  const evidenceScore = (phraseMatches.length * 2)
    + strongMatches.length
    + (supportingMatches.length * 0.5);
  const safeTarget = Number.isFinite(evidenceTarget) && evidenceTarget > 0
    ? evidenceTarget
    : DEFAULT_EVIDENCE_TARGET;

  return {
    textScore: Math.max(0, Math.min(1, evidenceScore / safeTarget)),
    evidenceScore,
    matchedPhrases: phraseMatches.map(({ term }) => term),
    matchedStrongKeywords: strongMatches.map(({ term }) => term),
    matchedSupportingKeywords: supportingMatches.map(({ term }) => term)
  };
};

module.exports = {
  DEFAULT_EVIDENCE_TARGET,
  normalizeHazardText: normalize,
  scoreHazardText
};
