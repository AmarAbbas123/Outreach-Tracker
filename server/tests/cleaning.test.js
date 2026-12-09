import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import normalizeDomain from '../src/utils/normalizeDomain.js';
import renderTemplate from '../src/utils/renderTemplate.js';
import {
  trimWhitespace,
  changeCase,
  extractDomain,
  removeDuplicates,
  fillEmpty,
  replaceValues,
  prefixSuffix,
  mathOperation,
  splitColumn,
  mergeColumns,
  formatPattern,
  deleteRowsByWhere,
} from '../src/utils/cleaningTransforms.js';
import { aiOperationsResponse, aiValueMapResponse } from '../src/schemas/aiClean.js';

describe('Data Cleaning Pure Transforms', () => {
  it('normalizeDomain strips protocol, www, paths, and ports cleanly', () => {
    assert.equal(normalizeDomain('https://www.Example.com/blog/post?a=1'), 'example.com');
    assert.equal(normalizeDomain('http://sub.site.co.uk/about#team'), 'sub.site.co.uk');
    assert.equal(normalizeDomain('   blog.dev   '), 'blog.dev');
    assert.equal(normalizeDomain(''), '');
  });

  it('trimWhitespace collapses and trims leading/trailing whitespace', () => {
    const input = [{ cells: { name: '  Alice   Johnson  ', niche: '  SaaS ' } }];
    const out = trimWhitespace(input, ['name', 'niche']);
    assert.equal(out[0].cells.name, 'Alice Johnson');
    assert.equal(out[0].cells.niche, 'SaaS');
  });

  it('changeCase supports lower, upper, and title case', () => {
    const rows = [{ cells: { email: 'ALICE@EXAMPLE.COM', name: 'alice johnson' } }];
    assert.equal(changeCase(rows, ['email'], 'lower')[0].cells.email, 'alice@example.com');
    assert.equal(changeCase(rows, ['name'], 'upper')[0].cells.name, 'ALICE JOHNSON');
    assert.equal(changeCase(rows, ['name'], 'title')[0].cells.name, 'Alice Johnson');
  });

  it('extractDomain normalizes URLs into root domain column', () => {
    const rows = [{ cells: { url: 'https://www.techblog.io/write-for-us' } }];
    const out = extractDomain(rows, 'url', 'domain');
    assert.equal(out[0].cells.domain, 'techblog.io');
    assert.equal(out[0].cells.url, 'https://www.techblog.io/write-for-us');
  });

  it('removeDuplicates keeps first matching row (case-insensitive) and preserves blanks', () => {
    const rows = [
      { id: 1, cells: { domain: 'example.com' } },
      { id: 2, cells: { domain: 'EXAMPLE.COM ' } },
      { id: 3, cells: { domain: 'other.com' } },
      { id: 4, cells: { domain: '' } },
    ];
    const out = removeDuplicates(rows, ['domain']);
    assert.deepEqual(
      out.map((r) => r.id),
      [1, 3, 4]
    );
  });

  it('fillEmpty fills only empty cells and preserves existing values', () => {
    const rows = [{ cells: { status: '' } }, { cells: { status: 'active' } }];
    const out = fillEmpty(rows, 'status', 'new');
    assert.equal(out[0].cells.status, 'new');
    assert.equal(out[1].cells.status, 'active');
  });

  it('replaceValues handles contains and whole_cell matching', () => {
    const rows = [{ cells: { geo: 'United States' } }, { cells: { geo: 'USA' } }];
    const whole = replaceValues(rows, ['geo'], 'usa', 'United States', { match: 'whole_cell' });
    assert.equal(whole[1].cells.geo, 'United States');

    const partial = replaceValues(rows, ['geo'], 'States', 'Kingdom', { match: 'contains' });
    assert.equal(partial[0].cells.geo, 'United Kingdom');
  });

  it('prefixSuffix adds prefixes and suffixes only to non-empty cells', () => {
    const rows = [{ cells: { slug: 'guide' } }, { cells: { slug: '' } }];
    const out = prefixSuffix(rows, ['slug'], { prefix: 'https://', suffix: '.com' });
    assert.equal(out[0].cells.slug, 'https://guide.com');
    assert.equal(out[1].cells.slug, '');
  });

  it('mathOperation performs arithmetic safely and ignores divide by zero', () => {
    const rows = [{ cells: { cost: '$100' } }];
    assert.equal(mathOperation(rows, 'cost', 'add', 50)[0].cells.cost, '150');
    assert.equal(mathOperation(rows, 'cost', 'subtract', 25)[0].cells.cost, '75');
    assert.equal(mathOperation(rows, 'cost', 'multiply', 1.5)[0].cells.cost, '150');
    assert.equal(mathOperation(rows, 'cost', 'divide', 4)[0].cells.cost, '25');
    assert.equal(mathOperation(rows, 'cost', 'divide', 0)[0].cells.cost, '100');
  });

  it('splitColumn and mergeColumns round-trip full names cleanly', () => {
    const split = splitColumn([{ cells: { fullName: 'Sam Lee' } }], 'fullName', ' ', [
      'first',
      'last',
    ]);
    assert.equal(split[0].cells.first, 'Sam');
    assert.equal(split[0].cells.last, 'Lee');

    const merged = mergeColumns(split, ['first', 'last'], ' ', 'rebuilt');
    assert.equal(merged[0].cells.rebuilt, 'Sam Lee');
  });

  it('formatPattern cleans numbers, digits, symbols, and URLs', () => {
    const rows = [
      { cells: { phone: '+1 (555) 123-4567', price: '$1,250.50', url: 'www.site.com/blog' } },
    ];
    assert.equal(formatPattern(rows, ['phone'], 'digits_only')[0].cells.phone, '15551234567');
    assert.equal(formatPattern(rows, ['price'], 'clean_number')[0].cells.price, '1250.50');
    assert.equal(
      formatPattern(rows, ['url'], 'clean_url')[0].cells.url,
      'https://site.com'
    );
  });

  it('deleteRowsByWhere filters out matching rows cleanly', () => {
    const rows = [
      { id: 1, cells: { email: '' } },
      { id: 2, cells: { email: 'a@example.com' } },
    ];
    const out = deleteRowsByWhere(rows, [{ column: 'email', op: 'is_empty' }]);
    assert.equal(out.length, 1);
    assert.equal(out[0].id, 2);
  });

  it('renderTemplate flags leftover unreplaced placeholders', () => {
    const ok = renderTemplate('Hi {{first_name}} at {{domain}}', {
      first_name: 'Sam',
      domain: 'example.com',
    });
    assert.equal(ok.output, 'Hi Sam at example.com');
    assert.equal(ok.hasMissing, false);

    const missing = renderTemplate('Hi {{first_name}} from {{unknown_tag}}', {
      first_name: 'Sam',
    });
    assert.equal(missing.hasMissing, true);
  });
});

describe('AI Cleaning Schema Guardrails', () => {
  it('accepts valid structured AI cleaning operations', () => {
    const valid = aiOperationsResponse.safeParse({
      explanation: 'Trim whitespace and extract root domains',
      operations: [
        { type: 'trim', columns: ['col_0'] },
        { type: 'extract_domain', column: 'col_1', target: 'col_1' },
      ],
    });
    assert.equal(valid.success, true);
  });

  it('rejects unknown/arbitrary operation types from AI output', () => {
    const invalidOp = aiOperationsResponse.safeParse({
      operations: [{ type: 'exec_shell', command: 'rm -rf /' }],
    });
    assert.equal(invalidOp.success, false);
  });

  it('rejects invalid math operators and oversized operation arrays', () => {
    const badMath = aiOperationsResponse.safeParse({
      operations: [{ type: 'math_operation', column: 'dr', operator: 'eval', value: 1 }],
    });
    assert.equal(badMath.success, false);

    const tooMany = aiOperationsResponse.safeParse({
      operations: Array.from({ length: 25 }, () => ({ type: 'trim', columns: ['col_0'] })),
    });
    assert.equal(tooMany.success, false);
  });

  it('rejects malformed aiValueMapResponse payloads', () => {
    const invalidMap = aiValueMapResponse.safeParse({
      mappings: [{ wrongKey: 'USA', to: 'United States' }],
    });
    assert.equal(invalidMap.success, false);
  });
});
