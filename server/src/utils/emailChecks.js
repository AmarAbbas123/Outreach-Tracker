export const KNOWN_TEMPLATE_VARIABLES = [
  'first_name',
  'contact_name',
  'domain',
  'page_url',
  'target_url',
  'client_name',
  'my_name',
  'subject',
  'preheader',
  'unsubscribe_url',
];

/**
 * Runs non-blocking quality checks on a template's subject, preheader, html, and plain text.
 * Returns { warnings: string[], unknownVariables: string[] }
 */
export function runTemplateEmailChecks({
  subject = '',
  preheader = '',
  html = '',
  text = '',
  style = 'plain',
}) {
  const warnings = [];
  const combined = `${subject}\n${preheader}\n${html}\n${text}`;

  // 1. Unknown variables check
  const matches = combined.match(/{{([^}]+)}}/g) || [];
  const unknownVariables = Array.from(
    new Set(
      matches
        .map((m) => m.replace(/[{}]/g, '').trim())
        .filter((k) => k && !KNOWN_TEMPLATE_VARIABLES.includes(k))
    )
  );
  if (unknownVariables.length > 0) {
    warnings.push(
      `Unknown variable(s): ${unknownVariables.map((v) => `{{${v}}}`).join(', ')}`
    );
  }

  // 2. Missing plain text check
  if (!String(text || '').trim()) {
    warnings.push('Missing plain text version: add plain text for mail clients and mailto: fallback.');
  }

  if (html && String(html).trim()) {
    // 3. HTML size > 100 KB warning (Gmail clips emails above ~102 KB)
    const sizeBytes = Buffer.byteLength(html, 'utf8');
    if (sizeBytes > 100 * 1024) {
      warnings.push(
        `HTML size is ${(sizeBytes / 1024).toFixed(1)} KB (above 100 KB; Gmail may clip long emails).`
      );
    }

    // 4. Images without alt text or non-HTTPS src
    const imgTags = html.match(/<img\b[^>]*>/gi) || [];
    let missingAltCount = 0;
    let nonHttpsImgCount = 0;
    for (const tag of imgTags) {
      const altMatch = tag.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const altVal = altMatch ? (altMatch[1] ?? altMatch[2] ?? '').trim() : '';
      if (!altMatch || !altVal) {
        missingAltCount++;
      }

      const srcMatch = tag.match(/\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      const srcVal = srcMatch ? (srcMatch[1] ?? srcMatch[2] ?? '').trim() : '';
      if (srcVal && !/^https:\/\//i.test(srcVal) && !srcVal.startsWith('{{')) {
        nonHttpsImgCount++;
      }
    }
    if (missingAltCount > 0) {
      warnings.push(`${missingAltCount} image(s) missing descriptive alt text.`);
    }
    if (nonHttpsImgCount > 0) {
      warnings.push(`${nonHttpsImgCount} image(s) use a non-HTTPS URL (may fail to load in inboxes).`);
    }

    // 5. Links without https:// (ignoring {{variables}}, mailto:, tel:, and #)
    const linkMatches = Array.from(html.matchAll(/<a\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi));
    let nonHttpsLinkCount = 0;
    for (const m of linkMatches) {
      const href = (m[1] ?? m[2] ?? '').trim();
      if (
        href &&
        !href.startsWith('{{') &&
        !/^https:\/\//i.test(href) &&
        !/^(mailto:|tel:|#)/i.test(href)
      ) {
        nonHttpsLinkCount++;
      }
    }
    if (nonHttpsLinkCount > 0) {
      warnings.push(`${nonHttpsLinkCount} link(s) do not use https://.`);
    }

    // 6. Unsubscribe link in designed_html templates
    if (
      style === 'designed_html' &&
      !html.includes('{{unsubscribe_url}}') &&
      !/unsubscribe/i.test(html)
    ) {
      warnings.push('Designed HTML template does not include an {{unsubscribe_url}} opt-out link.');
    }
  }

  return { warnings, unknownVariables };
}
