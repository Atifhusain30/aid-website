import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const PAGES = ['terms.html', 'privacy.html', 'support.html', 'delete-account.html', 'provider-agreement.html'];

test('legal and help pages exist and are linked from the landing page footer', () => {
  const index = read('index.html');
  for (const page of PAGES) {
    assert.ok(existsSync(new URL(`../${page}`, import.meta.url)), `missing ${page}`);
    assert.match(index, new RegExp(`href="${page}"`), `footer link to ${page}`);
  }
  assert.doesNotMatch(index, /will be published before launch/);
});

test('every page links to the others, has one h1, a lang, a title and no draft placeholders', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.match(html, /<html lang="en">/);
    assert.equal((html.match(/<h1>/g) || []).length, 1, page);
    assert.match(html, /<title>[^<]+— AID Roadside<\/title>/);
    for (const other of PAGES) assert.match(html, new RegExp(`href="${other}"`), `${page} → ${other}`);
    assert.doesNotMatch(html, /DRAFT|\[(?:date|If |confirm|Our website|Web page|or our|currently|e\.g\.)/i, `${page} has a draft marker`);
    for (const [, target] of html.matchAll(/href="#([a-z0-9-]+)"/g)) assert.match(html, new RegExp(`id="${target}"`), `${page} #${target}`);
  }
});

test('cross-page section links point at real sections', () => {
  for (const page of PAGES) {
    for (const [, file, anchor] of read(page).matchAll(/href="([a-z-]+\.html)#([a-z0-9-]+)"/g)) {
      assert.match(read(file), new RegExp(`id="${anchor}"`), `${page} → ${file}#${anchor}`);
    }
  }
});

test('terms: all 47 sections of the October 12, 2026 Terms, with the company and contact details', () => {
  const terms = read('terms.html');
  for (let n = 1; n <= 47; n += 1) assert.match(terms, new RegExp(`<h2 id="s${n}">${n}\\. `), `section ${n}`);
  assert.match(terms, /Effective Date: October 12, 2026/);
  assert.match(terms, /Dynamic Management LLC, a Texas limited liability company/);
  assert.match(terms, /NOT AN EMERGENCY RESPONSE SERVICE/);
  assert.match(terms, /support@getaidapp\.com/);
});

test('privacy: says what the app does — no selling, no ad tracking, location, Stripe, deletion, rights, children', () => {
  const privacy = read('privacy.html');
  assert.match(privacy, /We do not sell personal information/i);
  assert.match(privacy, /targeted advertising/);
  assert.match(privacy, /precise location/i);
  assert.match(privacy, /Stripe/);
  assert.match(privacy, /Account → Settings → Delete account/);
  assert.match(privacy, /Texas Data Privacy and Security Act/);
  assert.match(privacy, /at least 18 years old/);
  assert.match(privacy, /not shared with third parties or affiliates for their marketing/);
});

test('support: 911 first, real contact details; delete page explains both ways and what is kept', () => {
  const support = read('support.html');
  assert.match(support, /call 911/i);
  assert.match(support, /mailto:support@getaidapp\.com/);
  assert.match(support, /tel:\+18179136185/);
  const del = read('delete-account.html');
  assert.match(del, /Delete my account permanently/);
  assert.match(del, /mailto:support@getaidapp\.com\?subject=/);
  assert.match(del, /What may be kept/);
});

test('provider agreement: Texas law, independent contractor (40 TAC §815.134), 80% share, insurance, towing, arbitration opt-out', () => {
  const pa = read('provider-agreement.html');
  for (let n = 1; n <= 25; n += 1) assert.match(pa, new RegExp(`<h2>${n}\\. `), `section ${n}`);
  assert.match(pa, /Dynamic Management LLC, a Texas limited liability company/);
  assert.match(pa, /40 Texas Administrative Code §815\.134/);
  assert.match(pa, /<strong>80%<\/strong> of the amount actually charged/);
  assert.match(pa, /\$300,000<\/strong> per tow truck per incident/);
  assert.match(pa, /Texas Occupations Code Chapter 2308/);
  assert.match(pa, /Texas Transportation Code Chapter 601 \(\$30,000 per person and \$60,000 per accident/);
  assert.doesNotMatch(pa, /then-current requirements shown in the app/);
  assert.match(pa, /laws of the State of Texas/);
  assert.match(pa, /Dallas County, Texas/);
  assert.match(pa, /Arbitration Opt-Out/);
  assert.match(pa, /EVEN IF THE CLAIM ALLEGES OR IS CAUSED IN PART BY DYNAMIC'S OWN NEGLIGENCE/, 'Texas express-negligence rule, conspicuous');
  assert.match(pa, /Effective Date: December 4, 2026/);
});
