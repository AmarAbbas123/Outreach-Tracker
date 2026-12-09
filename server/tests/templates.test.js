import { describe, it, before, after, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.JWT_ACCESS_SECRET ||= 'test-access-secret-key';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret-key';
process.env.NODE_ENV = 'test';

import app from '../src/app.js';
import User from '../src/models/User.js';
import EmailTemplate from '../src/models/EmailTemplate.js';
import Prospect from '../src/models/Prospect.js';
import cleanEmailHtml from '../src/utils/cleanEmailHtml.js';
import { runTemplateEmailChecks } from '../src/utils/emailChecks.js';
import { SYSTEM_TEMPLATES } from '../src/seed/seedTemplates.js';

function queryStub(result) {
  const q = {
    select: () => q,
    populate: () => q,
    sort: () => q,
    skip: () => q,
    limit: () => q,
    lean: () => q,
    then: (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected),
  };
  return q;
}

describe('Module 6: Email HTML Sanitizer, Checks & Starter Library', () => {
  it('removes scripts, iframes, forms, event attributes, and javascript: links while keeping {{variables}} and <style>', () => {
    const dirty = `
      <!DOCTYPE html>
      <html>
        <head><style>body { color: #222; }</style></head>
        <body>
          <script>alert('xss')</script>
          <iframe src="https://evil.test"></iframe>
          <form action="https://evil.test"><input type="text"></form>
          <p onclick="steal()">Hi {{first_name}}</p>
          <img src="https://example.com/logo.png" alt="Logo" onerror="alert(1)">
          <a href="{{target_url}}" style="color:#fff;">See our work</a>
          <a href="{{unsubscribe_url}}">Unsubscribe</a>
          <a href="javascript:alert(1)">Bad link</a>
        </body>
      </html>
    `;

    const cleaned = cleanEmailHtml(dirty);
    assert.ok(!cleaned.includes('<script'));
    assert.ok(!cleaned.includes('<iframe'));
    assert.ok(!cleaned.includes('<form'));
    assert.ok(!cleaned.includes('onclick'));
    assert.ok(!cleaned.includes('onerror'));
    assert.ok(!cleaned.includes('javascript:'));
    assert.ok(cleaned.includes('<style>body { color: #222; }</style>'));
    assert.ok(cleaned.includes('href="{{target_url}}"'));
    assert.ok(cleaned.includes('href="{{unsubscribe_url}}"'));
  });

  it('runTemplateEmailChecks flags unknown vars, missing text, missing alt, non-https, >100KB html, and missing unsubscribe', () => {
    const hugeHtml = `<p>${'x'.repeat(102 * 1024)}</p><img src="http://insecure.test/a.png"><a href="http://insecure.test">Link</a><p>{{mystery_var}}</p>`;
    const { warnings, unknownVariables } = runTemplateEmailChecks({
      subject: 'Hello',
      preheader: '',
      html: hugeHtml,
      text: '',
      style: 'designed_html',
    });

    assert.deepEqual(unknownVariables, ['mystery_var']);
    assert.ok(warnings.some((w) => w.includes('Unknown variable')));
    assert.ok(warnings.some((w) => w.includes('Missing plain text')));
    assert.ok(warnings.some((w) => w.includes('above 100 KB')));
    assert.ok(warnings.some((w) => w.includes('missing descriptive alt text')));
    assert.ok(warnings.some((w) => w.includes('non-HTTPS URL')));
    assert.ok(warnings.some((w) => w.includes('do not use https://')));
    assert.ok(warnings.some((w) => w.includes('unsubscribe_url')));
  });

  it('all 14 predefined starter HTML files exist in server/src/seed/templates', async () => {
    assert.equal(SYSTEM_TEMPLATES.length, 14);
    const tplDir = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      '../src/seed/templates'
    );
    for (const t of SYSTEM_TEMPLATES) {
      const content = await fs.readFile(path.join(tplDir, `${t.slug}.html`), 'utf8');
      assert.ok(content.includes('{{first_name}}'));
      assert.ok(content.length > 100);
    }
  });
});

describe('Module 6: Gallery, Read-Only System Guard & HTML Download API', () => {
  let server;
  let baseUrl;
  let authHeader;
  const userId = new mongoose.Types.ObjectId();
  const workspaceId = new mongoose.Types.ObjectId();
  const systemTplId = new mongoose.Types.ObjectId();
  const userTplId = new mongoose.Types.ObjectId();
  const prospectId = new mongoose.Types.ObjectId();

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
        resolve();
      });
    });

    const token = jwt.sign({ sub: String(userId) }, process.env.JWT_ACCESS_SECRET, {
      expiresIn: '15m',
    });
    authHeader = `Bearer ${token}`;
  });

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  function mockAuth() {
    mock.method(User, 'findById', () =>
      queryStub({ _id: userId, name: 'Sam Sender', email: 'sam@test.io', workspace: workspaceId })
    );
  }

  it('blocks editing and deleting predefined system templates (403)', async () => {
    mockAuth();
    mock.method(EmailTemplate, 'findById', () =>
      queryStub({ _id: systemTplId, kind: 'system', slug: 'guest-post-pitch-simple' })
    );

    const putRes = await fetch(`${baseUrl}/templates/${systemTplId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ name: 'Hacked System Name' }),
    });
    assert.equal(putRes.status, 403);

    const delRes = await fetch(`${baseUrl}/templates/${systemTplId}`, {
      method: 'DELETE',
      headers: { Authorization: authHeader },
    });
    assert.equal(delRes.status, 403);
  });

  it('POST /templates/gallery/:slug/use creates an editable copy leaving system template untouched', async () => {
    mockAuth();
    mock.method(EmailTemplate, 'findOne', () =>
      queryStub({
        _id: systemTplId,
        kind: 'system',
        slug: 'guest-post-pitch-simple',
        name: 'Guest post pitch with article ideas',
        category: 'guest_post',
        style: 'simple_html',
        subject: 'Guest post idea for {{domain}}',
        html: '<p>Hi {{first_name}}</p>',
        text: 'Hi {{first_name}}',
      })
    );

    let createdPayload = null;
    mock.method(EmailTemplate, 'create', async (doc) => {
      createdPayload = doc;
      return {
        toObject: () => ({ _id: userTplId, ...doc }),
      };
    });

    const res = await fetch(`${baseUrl}/templates/gallery/guest-post-pitch-simple/use`, {
      method: 'POST',
      headers: { Authorization: authHeader },
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(createdPayload.kind, 'user');
    assert.equal(String(createdPayload.basedOn), String(systemTplId));
    assert.equal(String(createdPayload.workspace), String(workspaceId));
    assert.equal(body.data.template.kind, 'user');
  });

  it('rejects slugs with disallowed characters and HTML larger than 300 KB', async () => {
    mockAuth();

    const badSlugRes = await fetch(`${baseUrl}/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({
        name: 'Test',
        slug: 'bad slug!!',
        subject: 'Subj',
        text: 'Body',
      }),
    });
    assert.equal(badSlugRes.status, 400);

    const giantHtmlRes = await fetch(`${baseUrl}/templates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({
        name: 'Giant',
        slug: 'giant-html',
        subject: 'Subj',
        html: `<p>${'a'.repeat(305 * 1024)}</p>`,
      }),
    });
    assert.equal(giantHtmlRes.status, 400);
  });

  it('GET /templates/:id/download returns raw placeholders or prospect-filled HTML file', async () => {
    mockAuth();
    mock.method(EmailTemplate, 'findOne', () =>
      queryStub({
        _id: userTplId,
        slug: 'pitch-simple',
        name: 'Pitch Simple',
        subject: 'Hello {{domain}}',
        html: '<p>Hi {{first_name}}, reading {{domain}} via {{target_url}}</p>',
        text: 'Hi {{first_name}}',
      })
    );
    mock.method(Prospect, 'findOne', () =>
      queryStub({
        _id: prospectId,
        domain: 'example.com',
        pageUrl: 'https://example.com/post',
        contactName: 'Dana White',
        campaign: {
          name: 'Q4 Links',
          targetUrls: ['https://myclient.com/guide'],
          client: { name: 'My Client' },
        },
      })
    );

    const rawRes = await fetch(`${baseUrl}/templates/${userTplId}/download`, {
      headers: { Authorization: authHeader },
    });
    assert.equal(rawRes.status, 200);
    assert.match(rawRes.headers.get('content-type') || '', /text\/html/);
    assert.match(
      rawRes.headers.get('content-disposition') || '',
      /attachment; filename="pitch-simple\.html"/
    );
    const rawHtml = await rawRes.text();
    assert.ok(rawHtml.includes('{{first_name}}'));

    const filledRes = await fetch(
      `${baseUrl}/templates/${userTplId}/download?prospect=${prospectId}`,
      { headers: { Authorization: authHeader } }
    );
    assert.equal(filledRes.status, 200);
    const filledHtml = await filledRes.text();
    assert.ok(filledHtml.includes('Hi Dana, reading example.com via https://myclient.com/guide'));
  });
});
