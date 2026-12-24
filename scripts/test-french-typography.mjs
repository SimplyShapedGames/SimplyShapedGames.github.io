import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { frenchText, frenchHtml } from '../src/lib/french-typography.mjs';
import { frenchTypographyProblems } from './french-text-guard.mjs';

const nbsp = '\u00a0';
const thin = '\u202f';
const page = body => `<!doctype html><html lang="fr"><head><title>Titre</title></head><body>${body}</body></html>`;

test('French text gets a typographic apostrophe and no-break spaces, and nothing else changes', () => {
  assert.equal(frenchText("L'idée d'un jeu, aujourd'hui"), 'L\u2019idée d\u2019un jeu, aujourd\u2019hui');
  assert.equal(frenchText('Un projet ? Oui ! Vite ; très vite'), `Un projet${thin}? Oui${thin}! Vite${thin}; très vite`);
  assert.equal(frenchText('Autres projets : jeux et mods'), `Autres projets${nbsp}: jeux et mods`);
  assert.equal(frenchText('Autres projets :'), `Autres projets${nbsp}:`);
  assert.equal(frenchText('« Tap » par Astro'), `«${nbsp}Tap${nbsp}» par Astro`);
  assert.equal(frenchText('7 €/mois, 5,5 Mo et 50 %'), `7${nbsp}€/mois, 5,5${nbsp}Mo et 50${nbsp}%`);
  // A time, a title with its own colon, an address and a word that only looks like a unit stay as typed.
  for (const untouched of ['Rendez-vous à 10:00', 'Create: Copycat Expansion', 'https://example.com/a?b=1', 'nom@example.com', '3 Mods', 'Left 4 Dead 2']) assert.equal(frenchText(untouched), untouched);
  // Text that is already right, or typed with the other no-break space, ends up the same.
  const done = frenchText('Qu\'est-ce que c\'est ? Ceci : « rien » ; 5 €');
  assert.equal(frenchText(done), done);
  assert.equal(frenchText(`Quoi${nbsp}? Ceci${thin}: rien`), `Quoi${thin}? Ceci${nbsp}: rien`);
});

test('rendered French text is corrected between tags only', () => {
  const html = '<p title="l\'info : ici">L&#39;heure : 10:00 ; <a href="/fr/a?b=c\'d">c\'est ici !</a></p><pre>if (a ? b : c) { d\'e }</pre><p>Du <code>code ; brut</code> et <span lang="en">Who\'s there ? <b>Me !</b></span> voilà !</p><!-- note : rien -->';
  assert.equal(frenchHtml(html), `<p title="l'info : ici">L\u2019heure${nbsp}: 10:00${thin}; <a href="/fr/a?b=c'd">c\u2019est ici${thin}!</a></p><pre>if (a ? b : c) { d'e }</pre><p>Du <code>code ; brut</code> et <span lang="en">Who's there ? <b>Me !</b></span> voilà${thin}!</p><!-- note : rien -->`);
  assert.equal(frenchHtml(frenchHtml(html)), frenchHtml(html));
  // Nested elements of the same name do not end the untouched block early.
  assert.equal(frenchHtml('<div lang="en"><div>a ?</div> b ?</div><p>c ?</p>'), `<div lang="en"><div>a ?</div> b ?</div><p>c${thin}?</p>`);
});

test('the build guard reports each kind of slip in text a reader sees or hears', () => {
  assert.deepEqual(frenchTypographyProblems(page(`<p>C\u2019est prêt${thin}! Voici${nbsp}: «${nbsp}tout${nbsp}»${thin}; à 10:00, Create: Copycat Expansion.</p>`)), []);
  for (const [body, expected] of [
    ['<p>Un projet ?</p>', /ordinary space before ; ! or \?/],
    ['<p>Prêt !</p>', /ordinary space before ; ! or \?/],
    ['<p>Un ; deux</p>', /ordinary space before ; ! or \?/],
    ['<p>Autres projets : jeux</p>', /ordinary space before a colon/],
    ['<p><strong>Autres projets</strong> :</p>', /ordinary space before a colon/],
    ['<p>Create est requis <b>;</b> le reste non</p>', /ordinary space before ; ! or \?/],
    ["<p>L'idée</p>", /straight apostrophe inside a word/],
    ['<p>L&#39;idée</p>', /straight apostrophe inside a word/],
    ['<img alt="Icône d\'un jeu">', /straight apostrophe inside a word .* in alt near/],
    ['<a href="/fr/" aria-label="Retour à l&#39;accueil">x</a>', /straight apostrophe inside a word .* in aria-label near/],
    ['<input placeholder="Un mot ?">', /ordinary space before ; ! or \? .* in placeholder near/],
    ['<a href="/fr/" title="Quoi ?">x</a>', /ordinary space before ; ! or \? .* in title near/],
  ]) {
    const problems = frenchTypographyProblems(page(body));
    assert.equal(problems.length, 1, `${body}: expected one problem, got ${JSON.stringify(problems)}`);
    assert.match(problems[0], expected, body);
  }
  // Every slip is listed, not just the first.
  assert.equal(frenchTypographyProblems(page("<p>L'un ? L'autre !</p>")).length, 4);
  // The page title and the descriptions shared on social networks are prose too.
  assert.equal(frenchTypographyProblems('<html lang="fr"><head><title>L\'accueil</title><meta name="description" content="Un jeu ?"><meta property="og:image:alt" content="L&#39;image"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="canonical" href="https://example.com/fr/?a=b"></head><body><p>Bien.</p></body></html>').length, 3);
});

test('the build guard leaves alone what is not French prose', () => {
  for (const body of [
    '<p lang="en">Who\'s there ? Me : you !</p>',
    '<div lang="en"><p>It\'s <b>fine</b> ?</p><div>Really ?</div></div>',
    '<pre>if (a ? b : c) { d\'e }</pre><p>Du <code>code ; brut</code>.</p>',
    '<script>const a = b ? "c\'d" : e;</script><style>a:hover { color : red }</style>',
    '<a href="https://example.com/?a=b\'c" data-label="l\'info ?" class="a ? b">lien</a>',
    '<a class="lang-switch" href="/" lang="en" aria-label="Read this page in English, it\'s here" title="What ?">EN</a>',
    '<textarea>Brouillon : l\'idée ?</textarea>',
  ]) assert.deepEqual(frenchTypographyProblems(page(body)), [], body);
  // An English page is not checked at all.
  assert.deepEqual(frenchTypographyProblems('<html lang="en"><head><title>It\'s here</title></head><body><p>Who\'s there ?</p></body></html>'), []);
});

test('every French string of the site passes the guard once the site has formatted it', async () => {
  const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const check = (text, where) => assert.deepEqual(frenchTypographyProblems(page(`<p>${escape(frenchText(text))}</p>`)), [], where);
  const module = { exports: {} };
  runInNewContext(ts.transpileModule(await readFile('src/lib/fr.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { module, exports: module.exports });
  const { fr, frTags } = module.exports;
  assert(Object.keys(fr).length > 150 && Object.keys(frTags).length >= 8, 'The French text table could not be read');
  for (const [english, french] of Object.entries(fr)) check(french, `fr.ts: ${english}`);
  for (const [tag, label] of Object.entries(frTags)) { check(label, `fr.ts tag ${tag}`); assert.doesNotMatch(label, /\s/, `A tag label is one word: ${label}`); }
  // Text typed in the French Markdown files: titles, summaries, captions, labels and paragraphs.
  let lines = 0;
  for (const folder of ['src/content/projects-fr', '_posts-fr']) {
    for (const file of (await readdir(folder)).filter(name => name.endsWith('.md'))) {
      for (const line of (await readFile(`${folder}/${file}`, 'utf8')).split(/\r?\n/)) {
        // Markdown link targets and raw HTML are addresses and markup, not prose.
        const prose = line.replace(/\]\([^)]*\)/g, ']').replace(/<[^>]*>/g, ' ');
        check(prose, `${folder}/${file}: ${line.slice(0, 60)}`);
        lines++;
      }
    }
  }
  assert(lines > 300, 'The French Markdown files could not be read');
});

test('the pages format French text through one place each', async () => {
  const i18n = await readFile('src/lib/i18n.ts', 'utf8');
  assert.match(i18n, /return frenchText\(value\);/, 'Translated interface text must be formatted where it is looked up');
  const catalogue = await readFile('src/lib/catalogue.ts', 'utf8');
  assert.match(catalogue, /lang === 'fr' \? frenchProject\(/, 'French project records must be formatted where they are loaded');
  assert.match(catalogue, /lang === 'fr' \? frenchPost\(/, 'French journal posts must be formatted where they are loaded');
  assert.match(catalogue, /frenchHtml\(/, 'The rendered French Markdown must be formatted too');
  const verify = await readFile('scripts/verify-build.mjs', 'utf8');
  assert.match(verify, /frenchTypographyProblems\(await readHtml\(file\)\)/, 'The build check must run the French typography guard on the built French pages');
});
