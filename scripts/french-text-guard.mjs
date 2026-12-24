// Build guard for French typography. It reads a built French page and reports text a reader can
// see (or hear from a screen reader) that still has an ordinary space before ; : ! ? or a straight
// apostrophe inside a word. It shares no code with src/lib/french-typography.mjs, which does the fixing.
const boundary = '\u0001';
const ignoredElements = new Set(['script', 'style', 'code', 'pre', 'kbd', 'samp', 'textarea']);
const proseAttributes = ['alt', 'title', 'aria-label', 'placeholder'];
const proseMeta = /\b(?:name|property)="(?:description|og:title|og:description|og:image:alt|twitter:image:alt)"/;
const tagPattern = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
const namedEntities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: '\u00a0' };
const decode = text => text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, value) => {
  if (value[0] !== '#') return namedEntities[value.toLowerCase()] ?? all;
  const point = value[1].toLowerCase() === 'x' ? parseInt(value.slice(2), 16) : Number(value.slice(1));
  return point <= 0x10ffff ? String.fromCodePoint(point) : all;
});

const rules = [
  [new RegExp(` ${boundary}*[;!?]`, 'g'), 'ordinary space before ; ! or ? (use a narrow no-break space, U+202F)'],
  [new RegExp(` ${boundary}*:(?=[\\s${boundary}]|$)`, 'g'), 'ordinary space before a colon (use a no-break space, U+00A0)'],
  [/\p{L}'\p{L}/gu, 'straight apostrophe inside a word (use the typographic one, U+2019)'],
];

function problemsIn(text, where) {
  const found = [];
  for (const [pattern, message] of rules) {
    for (const match of text.matchAll(pattern)) {
      const near = text.slice(Math.max(0, match.index - 30), match.index + 20).replaceAll(boundary, '').replace(/\s+/g, ' ').trim();
      found.push(`${message} ${where} near "${near}"`);
    }
  }
  return found;
}

// Returns one line per problem found in the text and in the prose attributes of the page.
export function frenchTypographyProblems(html) {
  const body = html.replace(/<head\b[\s\S]*?<\/head>/i, head => (head.match(/<title\b[^>]*>[\s\S]*?<\/title>/i)?.[0] ?? '') + (head.match(/<meta\b[^>]*>/gi) ?? []).filter(tag => proseMeta.test(tag)).join(''));
  const problems = [];
  let visible = '';
  let position = 0;
  let ignored = '';
  let depth = 0;
  for (const match of body.matchAll(tagPattern)) {
    if (!ignored) visible += body.slice(position, match.index) + boundary;
    position = match.index + match[0].length;
    if (!match[2]) continue;
    const name = match[2].toLowerCase();
    const closing = match[1] === '/';
    const selfClosing = match[0].endsWith('/>');
    const otherLanguage = /\slang=["']?(?!fr\b)[a-zA-Z]/.test(match[3]);
    if (ignored) {
      if (name !== ignored || selfClosing) continue;
      depth += closing ? -1 : 1;
      if (depth === 0) ignored = '';
      continue;
    }
    if (closing) continue;
    if (!otherLanguage) {
      const attributes = name === 'meta' ? (proseMeta.test(match[3]) ? ['content'] : []) : proseAttributes;
      for (const attribute of attributes) {
        const value = match[3].match(new RegExp(`\\s${attribute}="([^"]*)"`))?.[1];
        if (value) problems.push(...problemsIn(decode(value), `in ${attribute}`));
      }
    }
    if (!selfClosing && (ignoredElements.has(name) || otherLanguage)) { ignored = name; depth = 1; }
  }
  if (!ignored) visible += body.slice(position);
  problems.push(...problemsIn(decode(visible), 'in the text'));
  return problems;
}
