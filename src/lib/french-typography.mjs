// French typography, applied to the French text of the site before it reaches a page:
// a typographic apostrophe, a narrow no-break space before ; ! ?, a no-break space before a colon,
// inside « » and between a number and its unit. Source text is typed with ordinary spaces.
// Plain JavaScript, so the build checks and the tests can use the same functions as the pages.
const noBreakSpace = '\u00a0';
const narrowNoBreakSpace = '\u202f';

/**
 * Prose only: never pass a URL, an e-mail address, an identifier or code.
 * @param {string} text
 * @returns {string}
 */
export function frenchText(text) {
  return text
    .replace(/(?<=\p{L})'(?=\p{L})/gu, '\u2019')
    .replace(/[ \u00a0]+([;!?])/g, narrowNoBreakSpace + '$1')
    // A colon that ends a clause. "10:00" and "Create: Copycat Expansion" have no space before it and stay as typed.
    .replace(/[ \u202f]+:(?=\s|$)/g, noBreakSpace + ':')
    .replace(/« +/g, '«' + noBreakSpace)
    .replace(/ +»/g, noBreakSpace + '»')
    .replace(/(\d) +(?=€|%|(?:ko|Mo|Go)(?![\p{L}\d]))/gu, '$1' + noBreakSpace);
}

const untouchedElements = new Set(['code', 'pre', 'kbd', 'samp', 'script', 'style', 'textarea']);
const tagPattern = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w:-]*)(?:[^>"']|"[^"]*"|'[^']*')*>/g;

/**
 * The same rules for rendered HTML: only text between tags changes. Tags, attributes, code and
 * any element marked with another language are left exactly as they are.
 * @param {string} html
 * @returns {string}
 */
export function frenchHtml(html) {
  let result = '';
  let position = 0;
  let skipped = '';
  let depth = 0;
  const prose = (/** @type {string} */ text) => skipped ? text : frenchText(text.replace(/&(?:#39|#x27|apos);/gi, "'"));
  for (const match of html.matchAll(tagPattern)) {
    result += prose(html.slice(position, match.index)) + match[0];
    position = match.index + match[0].length;
    if (!match[2]) continue;
    const name = match[2].toLowerCase();
    const closing = match[1] === '/';
    const selfClosing = match[0].endsWith('/>');
    if (skipped) {
      if (name !== skipped || selfClosing) continue;
      depth += closing ? -1 : 1;
      if (depth === 0) skipped = '';
    } else if (!closing && !selfClosing && (untouchedElements.has(name) || /\slang=["']?(?!fr\b)[a-zA-Z]/.test(match[0]))) {
      skipped = name;
      depth = 1;
    }
  }
  return result + prose(html.slice(position));
}
