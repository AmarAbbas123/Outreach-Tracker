/**
 * Demo Seed Script (Phase 1 Part 10)
 *
 * Populates a complete demo workspace with:
 * - Demo owner user + workspace (demo@outreachtracker.io / DemoPass123!)
 * - 1 Client, 2 Campaigns, 50 Prospects across all stages
 * - 3 Email Templates, sample EmailLogs, Tasks (today, overdue, upcoming, done)
 * - Sample Won Links (live, pending, lost), Blacklist entries
 * - 1 Messy Dataset ready in Data Cleaning
 *
 * Usage (from server/ directory):
 *   npm run seed
 * Or from repo root:
 *   npm run seed
 */

import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Workspace from '../models/Workspace.js';
import User from '../models/User.js';
import Client from '../models/Client.js';
import Campaign from '../models/Campaign.js';
import Prospect, { PROSPECT_STATUSES } from '../models/Prospect.js';
import EmailTemplate from '../models/EmailTemplate.js';
import EmailLog from '../models/EmailLog.js';
import Task from '../models/Task.js';
import Link from '../models/Link.js';
import Blacklist from '../models/Blacklist.js';
import Dataset from '../models/Dataset.js';
import DatasetRow from '../models/DatasetRow.js';
import { seedSystemTemplates } from '../seed/seedTemplates.js';

const DEMO_EMAIL = process.env.SEED_EMAIL || 'demo@outreachtracker.io';
const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'DemoPass123!';
const DEMO_NAME = 'Alex Morgan';

const NICHES = ['SaaS', 'DevTools', 'Marketing', 'Cloud', 'FinTech', 'Security', 'AI & Data'];
const COUNTRIES = ['United States', 'United Kingdom', 'Canada', 'Germany', 'Australia'];
const TAG_POOL = ['guest-post', 'high-dr', 'resource-page', 'editorial', 'b2b', 'tier-1'];

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI environment variable is missing.');
  }

  await connectDB();

  // Remove previous demo user & workspace if re-seeding
  const existingUser = await User.findOne({ email: DEMO_EMAIL.toLowerCase() });
  if (existingUser?.workspace) {
    const wsId = existingUser.workspace;
    await Promise.all([
      Client.deleteMany({ workspace: wsId }),
      Campaign.deleteMany({ workspace: wsId }),
      Prospect.deleteMany({ workspace: wsId }),
      EmailTemplate.deleteMany({ workspace: wsId }),
      EmailLog.deleteMany({ workspace: wsId }),
      Task.deleteMany({ workspace: wsId }),
      Link.deleteMany({ workspace: wsId }),
      Blacklist.deleteMany({ workspace: wsId }),
      Dataset.deleteMany({ workspace: wsId }),
      DatasetRow.deleteMany({ workspace: wsId }),
      Workspace.deleteOne({ _id: wsId }),
    ]);
    await User.deleteOne({ _id: existingUser._id });
    console.log('Cleaned up prior demo workspace');
  }

  // 1. User & Workspace
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, salt);

  const user = await User.create({
    name: DEMO_NAME,
    email: DEMO_EMAIL.toLowerCase(),
    passwordHash,
    role: 'owner',
    timezone: 'UTC',
    signature: `Best regards,\n${DEMO_NAME}\nHead of Link Acquisition · OutreachTracker`,
    followUpDays: 3,
  });

  const workspace = await Workspace.create({
    name: 'Acme Link Agency Workspace',
    owner: user._id,
  });

  user.workspace = workspace._id;
  await user.save();

  const workspaceId = workspace._id;

  // 2. 1 Client
  const client = await Client.create({
    workspace: workspaceId,
    name: 'Acme Cloud SaaS',
    domain: 'acmecloud.io',
    niche: 'B2B Cloud & DevOps',
    notes: 'Focus on DR 45+ SaaS, DevOps, and cloud architecture publications.',
  });

  // 3. 2 Campaigns
  const campaign1 = await Campaign.create({
    workspace: workspaceId,
    client: client._id,
    name: 'Q4 SaaS Guest Posts',
    type: 'guest_post',
    targetUrls: [
      'https://acmecloud.io/guides/kubernetes-monitoring',
      'https://acmecloud.io/blog/cloud-cost-optimization',
    ],
    goalLinks: 15,
    budget: 3500,
    startDate: daysAgo(21),
    status: 'active',
  });

  const campaign2 = await Campaign.create({
    workspace: workspaceId,
    client: client._id,
    name: 'Developer Resource Pages',
    type: 'resource_page',
    targetUrls: ['https://acmecloud.io/tools/latency-benchmark'],
    goalLinks: 10,
    budget: 1200,
    startDate: daysAgo(14),
    status: 'active',
  });

  // 4. Seed 14 Predefined System Templates + 3 Workspace Email Templates
  await seedSystemTemplates();
  const templates = await EmailTemplate.insertMany([
    {
      workspace: workspaceId,
      kind: 'user',
      name: 'Guest Post Pitch — Editorial',
      category: 'guest_post',
      campaignType: 'guest_post',
      style: 'plain',
      subject: 'Guest article idea for {{domain}}',
      text: 'Hi {{first_name}},\n\nI have been following {{domain}} and really enjoyed your recent coverage.\n\nI would love to contribute an original deep-dive guide that complements {{client_name}} and fits your editorial audience.\n\nHappy to share 3 topic outlines if you are open to guest contributions.\n\nBest,\n{{my_name}}',
      body: 'Hi {{first_name}},\n\nI have been following {{domain}} and really enjoyed your recent coverage.\n\nI would love to contribute an original deep-dive guide that complements {{client_name}} and fits your editorial audience.\n\nHappy to share 3 topic outlines if you are open to guest contributions.\n\nBest,\n{{my_name}}',
      stats: { used: 18, replied: 6 },
    },
    {
      workspace: workspaceId,
      kind: 'user',
      name: 'Follow-Up #1 — Gentle Bump',
      category: 'follow_up',
      campaignType: 'follow_up',
      style: 'plain',
      subject: 'Re: Guest article idea for {{domain}}',
      text: 'Hi {{first_name}},\n\nJust floating this back to the top of your inbox in case it got buried. Would love to send over those topic drafts for {{domain}} whenever you have a moment.\n\nThanks,\n{{my_name}}',
      body: 'Hi {{first_name}},\n\nJust floating this back to the top of your inbox in case it got buried. Would love to send over those topic drafts for {{domain}} whenever you have a moment.\n\nThanks,\n{{my_name}}',
      stats: { used: 9, replied: 3 },
    },
    {
      workspace: workspaceId,
      kind: 'user',
      name: 'Resource Page Addition',
      category: 'resource_page',
      campaignType: 'resource_page',
      style: 'plain',
      subject: 'Resource suggestion for {{domain}}',
      text: 'Hi {{first_name}},\n\nI noticed your resource roundup at {{page_url}} and thought our free benchmark guide ({{target_url}}) might be a useful reference for your readers.\n\nEither way, keep up the great list!\n\nCheers,\n{{my_name}}',
      body: 'Hi {{first_name}},\n\nI noticed your resource roundup at {{page_url}} and thought our free benchmark guide ({{target_url}}) might be a useful reference for your readers.\n\nEither way, keep up the great list!\n\nCheers,\n{{my_name}}',
      stats: { used: 12, replied: 4 },
    },
  ]);

  // 5. 50 Prospects distributed across both campaigns and all stages
  const stageWeights = [
    'new',
    'new',
    'contact_found',
    'contact_found',
    'email_sent',
    'email_sent',
    'followup_sent',
    'replied',
    'negotiating',
    'agreed',
    'link_live',
    'lost',
  ];

  const prospectDocs = [];
  for (let i = 1; i <= 50; i++) {
    const campaign = i <= 30 ? campaign1 : campaign2;
    const status = stageWeights[(i - 1) % stageWeights.length];
    const domain = `pub${String(i).padStart(2, '0')}-${
      NICHES[(i - 1) % NICHES.length].toLowerCase().replace(/[^a-z]/g, '')
    }.com`;
    const firstName = ['Sam', 'Elena', 'Marcus', 'Priya', 'Liam', 'Nora', 'David', 'Sofia'][
      (i - 1) % 8
    ];
    const hasContact = status !== 'new';
    const contactedStatuses = [
      'email_sent',
      'followup_sent',
      'replied',
      'negotiating',
      'agreed',
      'link_live',
    ];
    const wasContacted = contactedStatuses.includes(status);

    const history = [{ status: 'new', changedAt: daysAgo(20 - (i % 10)), changedBy: user._id }];
    if (status !== 'new') {
      history.push({ status, changedAt: daysAgo(Math.max(1, 10 - (i % 8))), changedBy: user._id });
    }

    prospectDocs.push({
      workspace: workspaceId,
      campaign: campaign._id,
      domain,
      pageUrl: `https://${domain}/blog/cloud-guide-${i}`,
      contactName: hasContact ? `${firstName} Taylor` : '',
      contactEmail: hasContact ? `${firstName.toLowerCase()}@${domain}` : '',
      niche: NICHES[(i - 1) % NICHES.length],
      listName: campaign._id.equals(campaign1._id) ? 'SaaS Editorial List' : 'Dev Resource Targets',
      country: COUNTRIES[(i - 1) % COUNTRIES.length],
      metrics: {
        dr: 35 + ((i * 7) % 52),
        traffic: 4500 + i * 1850,
      },
      tags: [TAG_POOL[i % TAG_POOL.length], TAG_POOL[(i + 2) % TAG_POOL.length]],
      notes: `Seeded demo prospect #${i} (${PROSPECT_STATUSES.includes(status) ? status : 'new'}).`,
      status,
      statusHistory: history,
      lastContactedAt: wasContacted ? daysAgo((i % 7) + 1) : undefined,
      nextFollowUpAt:
        status === 'email_sent' || status === 'followup_sent' ? daysFromNow((i % 5) - 1) : undefined,
    });
  }

  const createdProspects = await Prospect.insertMany(prospectDocs);

  // 6. Sample EmailLogs for contacted & replied prospects
  const emailLogsToInsert = [];
  for (const p of createdProspects) {
    if (
      ['email_sent', 'followup_sent', 'replied', 'negotiating', 'agreed', 'link_live'].includes(
        p.status
      )
    ) {
      emailLogsToInsert.push({
        workspace: workspaceId,
        prospect: p._id,
        template: templates[0]._id,
        direction: 'outbound',
        subject: `Guest article idea for ${p.domain}`,
        body: `Hi ${p.contactName?.split(' ')[0] || 'there'}, reaching out about contributing a technical guide to ${p.domain}.`,
        loggedAt: daysAgo(5),
        loggedBy: user._id,
      });
    }
    if (['replied', 'negotiating', 'agreed', 'link_live'].includes(p.status)) {
      emailLogsToInsert.push({
        workspace: workspaceId,
        prospect: p._id,
        template: templates[0]._id,
        direction: 'inbound',
        subject: `Re: Guest article idea for ${p.domain}`,
        body: `Thanks for reaching out! We are open to quality guest contributions — please send over 2-3 outline ideas.`,
        loggedAt: daysAgo(2),
        loggedBy: user._id,
      });
    }
  }
  if (emailLogsToInsert.length > 0) {
    await EmailLog.insertMany(emailLogsToInsert);
  }

  // 7. Sample Tasks (today, overdue, upcoming, done)
  const sentProspects = createdProspects.filter(
    (p) => p.status === 'email_sent' || p.status === 'followup_sent'
  );
  const taskDocs = [
    {
      workspace: workspaceId,
      prospect: sentProspects[0]?._id,
      title: `Follow up with ${sentProspects[0]?.domain || 'editor'}`,
      dueAt: new Date(), // Today
      type: 'follow_up',
      isDone: false,
    },
    {
      workspace: workspaceId,
      prospect: sentProspects[1]?._id,
      title: `Overdue follow-up for ${sentProspects[1]?.domain || 'partner site'}`,
      dueAt: daysAgo(2), // Overdue
      type: 'follow_up',
      isDone: false,
    },
    {
      workspace: workspaceId,
      prospect: sentProspects[2]?._id,
      title: `Check draft approval on ${sentProspects[2]?.domain || 'publication'}`,
      dueAt: daysFromNow(3), // Upcoming
      type: 'manual',
      isDone: false,
    },
    {
      workspace: workspaceId,
      prospect: createdProspects[0]._id,
      title: 'Verify editorial guidelines before pitching',
      dueAt: daysAgo(1),
      type: 'manual',
      isDone: true,
      doneAt: daysAgo(1),
    },
  ];
  await Task.insertMany(taskDocs);

  // 8. Sample Won Links (live, pending, lost)
  const liveProspects = createdProspects.filter((p) => p.status === 'link_live');
  const linkDocs = liveProspects.map((p, idx) => ({
    workspace: workspaceId,
    campaign: p.campaign,
    prospect: p._id,
    sourceUrl: `https://${p.domain}/articles/cloud-observability-best-practices`,
    targetUrl: 'https://acmecloud.io/guides/kubernetes-monitoring',
    anchorText: idx % 2 === 0 ? 'Kubernetes monitoring guide' : 'cloud cost optimization',
    rel: idx % 3 === 0 ? 'nofollow' : 'dofollow',
    cost: idx % 2 === 0 ? 150 : 0,
    liveDate: daysAgo(idx + 1),
    status: 'live',
    notes: 'Published and verified.',
  }));

  linkDocs.push(
    {
      workspace: workspaceId,
      campaign: campaign1._id,
      sourceUrl: 'https://cloudweekly-demo.org/editorial/devops-stack',
      targetUrl: 'https://acmecloud.io/blog/cloud-cost-optimization',
      anchorText: 'Acme Cloud',
      rel: 'dofollow',
      cost: 200,
      liveDate: daysAgo(12),
      lostDate: daysAgo(2),
      status: 'lost',
      notes: 'Removed during site redesign',
    },
    {
      workspace: workspaceId,
      campaign: campaign2._id,
      sourceUrl: 'https://devtools-index.io/monitoring-resources',
      targetUrl: 'https://acmecloud.io/tools/latency-benchmark',
      anchorText: 'latency benchmark tool',
      rel: 'dofollow',
      cost: 0,
      liveDate: daysFromNow(2),
      status: 'pending',
      notes: 'Scheduled for Friday publish',
    }
  );
  await Link.insertMany(linkDocs);

  // 9. Sample Blacklist entries
  await Blacklist.insertMany([
    { workspace: workspaceId, domain: 'pbn-network.example', reason: 'Low-quality PBN network' },
    { workspace: workspaceId, domain: 'spamlinks.invalid', reason: 'Paid link farm — do not contact' },
  ]);

  // 10. 1 Messy Dataset ready in Data Cleaning
  const datasetColumns = [
    { id: 'col_0_url', name: 'Website URL', type: 'text', order: 0, hidden: false },
    { id: 'col_1_name', name: 'Full Name', type: 'text', order: 1, hidden: false },
    { id: 'col_2_email', name: 'Work Email', type: 'text', order: 2, hidden: false },
    { id: 'col_3_niche', name: 'Category', type: 'text', order: 3, hidden: false },
    { id: 'col_4_dr', name: 'DR', type: 'number', order: 4, hidden: false },
  ];

  const messyDataset = await Dataset.create({
    workspace: workspaceId,
    name: 'Messy Apollo Export (Demo)',
    originalFileName: 'messy-prospects-demo.csv',
    sheetName: 'Sheet1',
    columns: datasetColumns,
    rowCount: 6,
    status: 'ready',
    steps: [{ label: 'Uploaded messy-prospects-demo.csv (6 rows)', rowsAffected: 6, byAI: false }],
    createdBy: user._id,
  });

  const messyRows = [
    {
      col_0_url: 'https://www.techblog-alpha.com/articles/top-tools?utm=apollo',
      col_1_name: '  sarah connor ',
      col_2_email: 'SARAH@TECHBLOG-ALPHA.COM',
      col_3_niche: '  saas ',
      col_4_dr: '64',
    },
    {
      col_0_url: 'http://cloudinsider.io/write-for-us',
      col_1_name: 'mike ross',
      col_2_email: 'mike@cloudinsider.io',
      col_3_niche: 'Cloud',
      col_4_dr: '58',
    },
    {
      col_0_url: 'techblog-alpha.com',
      col_1_name: 'Sarah Connor',
      col_2_email: 'sarah@techblog-alpha.com',
      col_3_niche: 'SaaS',
      col_4_dr: '64',
    },
    {
      col_0_url: 'https://www.devtoolsdaily.net/news',
      col_1_name: 'Emma Watson',
      col_2_email: '',
      col_3_niche: 'DEVTOOLS',
      col_4_dr: '71',
    },
    {
      col_0_url: '  finopsweekly.org/about ',
      col_1_name: 'John Carter',
      col_2_email: 'john@finopsweekly.org',
      col_3_niche: 'finops',
      col_4_dr: '49',
    },
    {
      col_0_url: 'https://pbn-network.example/links',
      col_1_name: 'Spam Bot',
      col_2_email: 'bot@pbn-network.example',
      col_3_niche: 'General',
      col_4_dr: '18',
    },
  ];

  await DatasetRow.insertMany(
    messyRows.map((cells, index) => ({
      dataset: messyDataset._id,
      workspace: workspaceId,
      index,
      cells,
      original: cells,
      isDeleted: false,
    }))
  );

  console.log('\nDemo seed completed successfully:');
  console.log(`  Email:     ${DEMO_EMAIL}`);
  console.log(`  Password:  ${DEMO_PASSWORD}`);
  console.log('  Created:   1 client, 2 campaigns, 50 prospects, 3 templates, emails, tasks, links, blacklist, and 1 messy cleaning dataset.\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
