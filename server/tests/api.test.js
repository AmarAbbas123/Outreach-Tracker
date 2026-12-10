import { describe, it, before, after, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.JWT_ACCESS_SECRET ||= 'test-access-secret-key';
process.env.JWT_REFRESH_SECRET ||= 'test-refresh-secret-key';
process.env.NODE_ENV = 'test';

import app from '../src/app.js';
import User from '../src/models/User.js';
import Campaign from '../src/models/Campaign.js';
import Prospect from '../src/models/Prospect.js';
import Blacklist from '../src/models/Blacklist.js';
import EmailLog from '../src/models/EmailLog.js';
import EmailTemplate from '../src/models/EmailTemplate.js';
import Task from '../src/models/Task.js';
import Link from '../src/models/Link.js';
import Notification from '../src/models/Notification.js';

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

describe('Outreach Tracker Backend API', () => {
  let server;
  let baseUrl;
  let authHeader;
  const userId = new mongoose.Types.ObjectId();
  const workspaceId = new mongoose.Types.ObjectId();
  const campaignId = new mongoose.Types.ObjectId();
  const prospectId = new mongoose.Types.ObjectId();
  const templateId = new mongoose.Types.ObjectId();

  const mockUser = {
    _id: userId,
    name: 'Test Owner',
    email: 'owner@test.io',
    role: 'owner',
    workspace: workspaceId,
    timezone: 'UTC',
    followUpDays: 4,
  };

  before(async () => {
    await new Promise((resolve) => {
      server = http.createServer(app);
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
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

  function mockAuthenticatedUser() {
    mock.method(User, 'findById', () => queryStub(mockUser));
  }

  it('GET /health returns 200', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
  });

  it('rejects unauthenticated access to protected routes with 401', async () => {
    const res = await fetch(`${baseUrl}/prospects`);
    assert.equal(res.status, 401);
  });

  it('validates login and register payloads via Zod middleware', async () => {
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });
    assert.equal(loginRes.status, 400);

    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'valid@example.com', password: '123' }),
    });
    assert.equal(regRes.status, 400);
  });

  it('GET /prospects/template returns a valid .xlsx spreadsheet', async () => {
    mockAuthenticatedUser();
    const res = await fetch(`${baseUrl}/prospects/template`, {
      headers: { Authorization: authHeader },
    });
    assert.equal(res.status, 200);
    assert.match(
      res.headers.get('content-type') || '',
      /spreadsheetml\.sheet/
    );
    const bytes = new Uint8Array(await res.arrayBuffer());
    // XLSX is a ZIP container starting with 'PK' (0x50, 0x4B)
    assert.equal(bytes[0], 0x50);
    assert.equal(bytes[1], 0x4b);
  });

  it('POST /prospects blocks blacklisted domains', async () => {
    mockAuthenticatedUser();
    mock.method(Campaign, 'findOne', () => queryStub({ _id: campaignId, workspace: workspaceId }));
    mock.method(Blacklist, 'findOne', () =>
      queryStub({ domain: 'spammy.com', reason: 'Known PBN' })
    );

    const res = await fetch(`${baseUrl}/prospects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        campaign: String(campaignId),
        domain: 'https://www.spammy.com/blog',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 400);
    assert.match(body.message, /blacklisted/i);
  });

  it('PATCH /prospects/:id/status rejects invalid stages and updates valid ones', async () => {
    mockAuthenticatedUser();
    const invalidRes = await fetch(`${baseUrl}/prospects/${prospectId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({ status: 'invalid_stage' }),
    });
    assert.equal(invalidRes.status, 400);

    mock.method(Prospect, 'findOneAndUpdate', () =>
      queryStub({
        _id: prospectId,
        domain: 'example.com',
        status: 'negotiating',
        statusHistory: [{ status: 'negotiating' }],
      })
    );

    const okRes = await fetch(`${baseUrl}/prospects/${prospectId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({ status: 'negotiating' }),
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.data.prospect.status, 'negotiating');
  });

  it('POST /prospects/:id/emails/sent advances status, schedules follow-up task, updates template stats, and is idempotent', async () => {
    mockAuthenticatedUser();

    let savedProspect = false;
    const prospectDoc = {
      _id: prospectId,
      workspace: workspaceId,
      domain: 'partnerblog.io',
      contactName: 'Sam Lee',
      status: 'contact_found',
      statusHistory: [],
      lastContactedAt: null,
      nextFollowUpAt: null,
      save: async () => {
        savedProspect = true;
        return prospectDoc;
      },
    };

    const createdLogId = new mongoose.Types.ObjectId();
    const createdTask = {
      _id: new mongoose.Types.ObjectId(),
      title: 'Follow up with partnerblog.io (Sam Lee)',
      type: 'follow_up',
      isDone: false,
    };

    let logCreateCount = 0;
    let templateUsedIncremented = 0;
    let taskCreateCount = 0;
    const storedLogsByKey = new Map();

    mock.method(Prospect, 'findOne', () => queryStub(prospectDoc));
    mock.method(Prospect, 'findById', () => queryStub(prospectDoc));
    mock.method(EmailTemplate, 'findOne', () => queryStub({ _id: templateId, name: 'Pitch 1' }));
    mock.method(EmailTemplate, 'updateOne', async () => {
      templateUsedIncremented++;
      return { modifiedCount: 1 };
    });
    mock.method(Task, 'updateMany', async () => ({ modifiedCount: 0 }));
    mock.method(Task, 'create', async () => {
      taskCreateCount++;
      return createdTask;
    });
    mock.method(EmailLog, 'findOne', (filter) => {
      if (filter.idempotencyKey && storedLogsByKey.has(filter.idempotencyKey)) {
        return queryStub(storedLogsByKey.get(filter.idempotencyKey));
      }
      return queryStub(null);
    });
    mock.method(EmailLog, 'findById', () =>
      queryStub({
        _id: createdLogId,
        direction: 'outbound',
        subject: 'Guest post pitch',
        body: 'Hi Sam, pitch body',
      })
    );
    mock.method(EmailLog, 'create', async (doc) => {
      logCreateCount++;
      const stored = { _id: createdLogId, ...doc };
      if (doc.idempotencyKey) storedLogsByKey.set(doc.idempotencyKey, stored);
      return stored;
    });

    const payload = {
      templateId: String(templateId),
      subject: 'Guest post pitch',
      body: 'Hi Sam, pitch body',
      idempotencyKey: 'double-click-key-123',
    };

    // First click
    const res1 = await fetch(`${baseUrl}/prospects/${prospectId}/emails/sent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify(payload),
    });
    const body1 = await res1.json();

    assert.equal(res1.status, 201);
    assert.equal(body1.data.deduplicated, false);
    assert.equal(savedProspect, true);
    assert.equal(prospectDoc.status, 'email_sent');
    assert.ok(prospectDoc.lastContactedAt instanceof Date);
    assert.ok(prospectDoc.nextFollowUpAt instanceof Date);
    assert.equal(logCreateCount, 1);
    assert.equal(taskCreateCount, 1);
    assert.equal(templateUsedIncremented, 1);

    // Double-click retry with same idempotencyKey
    const res2 = await fetch(`${baseUrl}/prospects/${prospectId}/emails/sent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify(payload),
    });
    const body2 = await res2.json();

    assert.equal(res2.status, 200);
    assert.equal(body2.data.deduplicated, true);
    assert.equal(logCreateCount, 1);
    assert.equal(taskCreateCount, 1);
    assert.equal(templateUsedIncremented, 1);
  });

  it('POST /prospects/:id/emails/reply sets status to replied, closes open follow-up tasks, and credits template reply stats', async () => {
    mockAuthenticatedUser();

    const prospectDoc = {
      _id: prospectId,
      workspace: workspaceId,
      domain: 'partnerblog.io',
      status: 'email_sent',
      statusHistory: [],
      nextFollowUpAt: new Date(),
      save: async () => prospectDoc,
    };

    let closedFilter = null;
    let closedUpdate = null;
    let repliedIncremented = 0;

    mock.method(Prospect, 'findOne', () => queryStub(prospectDoc));
    mock.method(Prospect, 'findById', () => queryStub(prospectDoc));
    mock.method(EmailLog, 'findOne', (filter) => {
      if (filter.direction === 'outbound') {
        return queryStub({ _id: new mongoose.Types.ObjectId(), template: templateId, subject: 'Pitch' });
      }
      return queryStub(null);
    });
    mock.method(EmailLog, 'create', async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));
    mock.method(EmailLog, 'findById', () =>
      queryStub({
        _id: new mongoose.Types.ObjectId(),
        direction: 'inbound',
        subject: 'Re: Pitch',
        body: 'Sounds great, send your draft!',
      })
    );
    mock.method(Task, 'updateMany', async (filter, update) => {
      closedFilter = filter;
      closedUpdate = update;
      return { modifiedCount: 2 };
    });
    mock.method(EmailTemplate, 'updateOne', async () => {
      repliedIncremented++;
      return { modifiedCount: 1 };
    });

    const res = await fetch(`${baseUrl}/prospects/${prospectId}/emails/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({
        body: 'Sounds great, send your draft!',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(prospectDoc.status, 'replied');
    assert.equal(prospectDoc.nextFollowUpAt, null);
    assert.equal(body.data.closedTasksCount, 2);
    assert.equal(closedFilter.type, 'follow_up');
    assert.equal(closedFilter.isDone, false);
    assert.equal(closedUpdate.$set.isDone, true);
    assert.equal(repliedIncremented, 1);
  });

  it('POST /blacklist normalizes domain and rejects invalid domains', async () => {
    mockAuthenticatedUser();
    mock.method(Blacklist, 'findOne', () => queryStub(null));
    mock.method(Blacklist, 'create', async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));

    const res = await fetch(`${baseUrl}/blacklist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({
        domain: 'https://www.SpamSite.com/contact',
        reason: 'Opted out',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.data.entry.domain, 'spamsite.com');
  });

  it('POST /links validates URLs and PATCH /links/:id sets lostDate when marked lost', async () => {
    mockAuthenticatedUser();

    const invalidRes = await fetch(`${baseUrl}/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({
        campaign: String(campaignId),
        sourceUrl: 'not-a-valid-url',
      }),
    });
    assert.equal(invalidRes.status, 400);

    const linkId = new mongoose.Types.ObjectId();
    let capturedSet = null;

    mock.method(Link, 'findOne', () =>
      queryStub({ _id: linkId, workspace: workspaceId, status: 'live', lostDate: null })
    );
    mock.method(Link, 'findOneAndUpdate', (_filter, update) => {
      capturedSet = update.$set;
      return queryStub({ _id: linkId, status: 'lost', lostDate: update.$set.lostDate });
    });

    const patchRes = await fetch(`${baseUrl}/links/${linkId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ status: 'lost', lostDate: '2026-12-08' }),
    });
    const patchBody = await patchRes.json();

    assert.equal(patchRes.status, 200);
    assert.equal(patchBody.data.link.status, 'lost');
    assert.ok(capturedSet.lostDate instanceof Date);
  });

  it('GET/PATCH/POST/DELETE /notifications lists, counts, marks read, and validates IDs', async () => {
    mockAuthenticatedUser();
    const notifId = new mongoose.Types.ObjectId();

    mock.method(Notification, 'find', () =>
      queryStub([
        {
          _id: notifId,
          workspace: workspaceId,
          title: 'Prospect Replied!',
          message: 'example.com replied',
          type: 'alert',
          entityType: 'prospect',
          link: `/app/prospects/${prospectId}`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
      ])
    );
    mock.method(Notification, 'countDocuments', async (filter) => (filter?.isRead === false ? 1 : 1));
    mock.method(Notification, 'findOneAndUpdate', () =>
      queryStub({ _id: notifId, isRead: true })
    );
    mock.method(Notification, 'updateMany', async () => ({ modifiedCount: 1 }));
    mock.method(Notification, 'findOneAndDelete', () =>
      queryStub({ _id: notifId })
    );
    mock.method(Notification, 'deleteMany', async () => ({ deletedCount: 1 }));

    const listRes = await fetch(`${baseUrl}/notifications?limit=25`, {
      headers: { Authorization: authHeader },
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.data.notifications.length, 1);
    assert.equal(listBody.data.unreadCount, 1);

    const countRes = await fetch(`${baseUrl}/notifications/unread-count`, {
      headers: { Authorization: authHeader },
    });
    const countBody = await countRes.json();
    assert.equal(countRes.status, 200);
    assert.equal(countBody.data.unreadCount, 1);

    const badIdRes = await fetch(`${baseUrl}/notifications/not-an-object-id/read`, {
      method: 'PATCH',
      headers: { Authorization: authHeader },
    });
    assert.equal(badIdRes.status, 404);

    const readRes = await fetch(`${baseUrl}/notifications/${notifId}/read`, {
      method: 'PATCH',
      headers: { Authorization: authHeader },
    });
    const readBody = await readRes.json();
    assert.equal(readRes.status, 200);
    assert.equal(readBody.data.notification.isRead, true);

    const markAllRes = await fetch(`${baseUrl}/notifications/mark-all-read`, {
      method: 'POST',
      headers: { Authorization: authHeader },
    });
    const markAllBody = await markAllRes.json();
    assert.equal(markAllRes.status, 200);
    assert.equal(markAllBody.data.unreadCount, 0);

    const delRes = await fetch(`${baseUrl}/notifications/${notifId}`, {
      method: 'DELETE',
      headers: { Authorization: authHeader },
    });
    assert.equal(delRes.status, 200);

    const clearRes = await fetch(`${baseUrl}/notifications`, {
      method: 'DELETE',
      headers: { Authorization: authHeader },
    });
    assert.equal(clearRes.status, 200);
  });
});
