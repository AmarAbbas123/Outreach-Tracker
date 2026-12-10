/**
 * Non-destructive dynamic test data seeder for any existing workspace user.
 * Usage:
 *   node --env-file=.env src/scripts/seedWorkspaceTestData.js amar.abbas@techreachpro.com
 */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Client from '../models/Client.js';
import Campaign from '../models/Campaign.js';
import Prospect from '../models/Prospect.js';
import EmailLog from '../models/EmailLog.js';
import Task from '../models/Task.js';
import Link from '../models/Link.js';
import Notification from '../models/Notification.js';

const targetEmail = (process.argv[2] || 'amar.abbas@techreachpro.com').toLowerCase().trim();

const daysAgo = (d, hrs = 10) => new Date(Date.now() - d * 24 * 60 * 60 * 1000 - hrs * 3600 * 1000);
const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000);

async function main() {
  await connectDB();

  const user = await User.findOne({ email: targetEmail });
  if (!user || !user.workspace) {
    throw new Error(`User or workspace not found for ${targetEmail}`);
  }
  const workspaceId = user.workspace;

  // 1. Clients
  const clientDefs = [
    { name: 'TechReach Cloud', domain: 'techreachpro.com', niche: 'B2B SaaS & Automation' },
    { name: 'DevStack Telemetry', domain: 'devstack.io', niche: 'Cloud Observability' },
    { name: 'FinOps Ledger', domain: 'finopsledger.co', niche: 'FinTech & Billing' },
  ];
  const clients = [];
  for (const c of clientDefs) {
    let doc = await Client.findOne({ workspace: workspaceId, domain: c.domain });
    if (!doc) {
      doc = await Client.create({
        workspace: workspaceId,
        ...c,
        notes: 'Dynamic test client workspace.',
      });
    }
    clients.push(doc);
  }

  // 2. Campaigns
  const campDefs = [
    {
      client: clients[0]._id,
      name: 'Q4 SaaS Guest Posts',
      type: 'guest_post',
      goalLinks: 12,
      budget: 2400,
      status: 'active',
      targetUrls: ['https://techreachpro.com/guides/outreach-automation'],
    },
    {
      client: clients[1]._id,
      name: 'DevOps Observability Links',
      type: 'link_insertion',
      goalLinks: 15,
      budget: 3200,
      status: 'active',
      targetUrls: ['https://devstack.io/docs/kubernetes-tracing'],
    },
    {
      client: clients[2]._id,
      name: 'Cloud FinOps Resource Pages',
      type: 'resource_page',
      goalLinks: 10,
      budget: 1400,
      status: 'active',
      targetUrls: ['https://finopsledger.co/benchmarks/cloud-spend'],
    },
    {
      client: clients[0]._id,
      name: 'AI Link Building Digital PR',
      type: 'digital_pr',
      goalLinks: 8,
      budget: 1800,
      status: 'paused',
      targetUrls: ['https://techreachpro.com/research/state-of-outreach'],
    },
  ];
  const campaigns = [];
  for (let i = 0; i < campDefs.length; i++) {
    const c = campDefs[i];
    let doc = await Campaign.findOne({ workspace: workspaceId, name: c.name });
    if (!doc) {
      doc = await Campaign.create({
        workspace: workspaceId,
        ...c,
        startDate: daysAgo(25 - i * 4),
      });
    }
    campaigns.push(doc);
  }

  // 3. 40 Prospects across 25 days and all 9 stages
  const sites = [
    ['cloudengineering.io', 'Maya Lin', 'SaaS', 74, 'link_live'],
    ['k8sweekly.dev', 'Daniel Brooks', 'DevOps', 81, 'link_live'],
    ['saasgrowthhub.com', 'Rachel Kim', 'Marketing', 68, 'link_live'],
    ['devtoolsdigest.org', 'Lucas Meyer', 'DevTools', 79, 'link_live'],
    ['finopsinsider.co', 'Hannah Patel', 'FinTech', 66, 'link_live'],
    ['srejournal.net', 'Omar Farooq', 'Cloud', 77, 'link_live'],
    ['apifirstblog.com', 'Chloe Bennett', 'APIs', 71, 'link_live'],
    ['infraweekly.io', 'Noah Alvarez', 'DevOps', 83, 'link_live'],
    ['b2bscale.co', 'Sophia Park', 'SaaS', 64, 'agreed'],
    ['modernstack.dev', 'Ethan Wright', 'DevTools', 72, 'agreed'],
    ['cloudnativenews.com', 'Priya Nair', 'Cloud', 76, 'agreed'],
    ['productled.io', 'Liam Scott', 'SaaS', 69, 'negotiating'],
    ['observabilityhub.com', 'Elena Silva', 'DevOps', 73, 'negotiating'],
    ['telemetrypost.dev', 'Marcus Reed', 'Cloud', 65, 'negotiating'],
    ['growthstack.co', 'Nora Hansen', 'Marketing', 61, 'negotiating'],
    ['devworkflow.io', 'David Chen', 'DevTools', 70, 'replied'],
    ['saasmetrics.org', 'Aria Foster', 'SaaS', 75, 'replied'],
    ['cloudcostguide.com', 'Julian Price', 'FinTech', 63, 'replied'],
    ['kubeblog.net', 'Zoe Turner', 'DevOps', 67, 'replied'],
    ['engleadership.io', 'Owen Kelly', 'SaaS', 80, 'replied'],
    ['datapiper.dev', 'Claire Adams', 'AI & Data', 62, 'followup_sent'],
    ['secopsdaily.com', 'Victor Cruz', 'Security', 74, 'followup_sent'],
    ['platformeng.org', 'Grace Cole', 'Cloud', 69, 'followup_sent'],
    ['billingops.co', 'Henry Ward', 'FinTech', 58, 'followup_sent'],
    ['aistackweekly.com', 'Leah Morales', 'AI & Data', 77, 'followup_sent'],
    ['techfoundry.io', 'Caleb Grant', 'SaaS', 60, 'email_sent'],
    ['codereviewblog.dev', 'Mila Novak', 'DevTools', 68, 'email_sent'],
    ['cloudbench.org', 'Dylan Ross', 'Cloud', 55, 'email_sent'],
    ['revopsdigest.com', 'Tessa Blake', 'Marketing', 64, 'email_sent'],
    ['devopsradar.io', 'Isaac Bell', 'DevOps', 71, 'email_sent'],
    ['microsaashub.co', 'Ruby Ortiz', 'SaaS', 52, 'email_sent'],
    ['edgecompute.dev', 'Felix Stone', 'Cloud', 73, 'contact_found'],
    ['finscaletoday.com', 'Nadia Khan', 'FinTech', 59, 'contact_found'],
    ['buildpipeline.io', 'Gavin Shaw', 'DevTools', 66, 'contact_found'],
    ['promptcraft.org', 'Iris Jenkins', 'AI & Data', 61, 'contact_found'],
    ['netsecnotes.com', 'Leo Bryant', 'Security', 63, 'new'],
    ['saassprint.io', 'Hazel Perry', 'SaaS', 48, 'new'],
    ['cloudopsreview.net', 'Milo Fisher', 'Cloud', 54, 'new'],
    ['growthopsdaily.co', 'Sienna Long', 'Marketing', 57, 'lost'],
    ['legacyitblog.com', 'Victor Hayes', 'IT', 44, 'lost'],
  ];

  const createdProspects = [];
  for (let i = 0; i < sites.length; i++) {
    const [domain, contactName, niche, dr, status] = sites[i];
    const camp = campaigns[i % campaigns.length];
    const dayAge = Math.max(0, 24 - Math.floor((i * 24) / sites.length));
    const createdAt = daysAgo(dayAge, (i % 6) + 2);
    let doc = await Prospect.findOne({ workspace: workspaceId, domain });
    if (!doc) {
      const emailSlug = contactName.split(' ')[0].toLowerCase().replace(/[^a-z]/g, '');
      const isContacted = [
        'email_sent',
        'followup_sent',
        'replied',
        'negotiating',
        'agreed',
        'link_live',
        'lost',
      ].includes(status);

      doc = await Prospect.create({
        workspace: workspaceId,
        campaign: camp._id,
        domain,
        pageUrl: `https://${domain}/resources/cloud-guide`,
        contactName: status === 'new' ? '' : contactName,
        contactEmail: status === 'new' ? '' : `${emailSlug}@${domain}`,
        niche,
        listName: i % 2 === 0 ? 'SaaS Tier-1 List' : 'DevOps Editorial List',
        country: ['United States', 'United Kingdom', 'Canada', 'Germany'][i % 4],
        metrics: { dr, traffic: 8500 + i * 2400 },
        tags: ['high-dr', niche.toLowerCase()],
        status,
        statusHistory: [
          { status: 'new', changedAt: createdAt, changedBy: user._id },
          ...(status !== 'new'
            ? [{ status, changedAt: daysAgo(Math.max(0, dayAge - 1)), changedBy: user._id }]
            : []),
        ],
        lastContactedAt: isContacted ? daysAgo(Math.max(0, dayAge - 1)) : undefined,
        createdAt,
        updatedAt: createdAt,
      });
    }
    createdProspects.push({ doc, dayAge, camp });
  }

  // 4. Daily EmailLog wave across the last 24 days
  const existingLogCount = await EmailLog.countDocuments({ workspace: workspaceId });
  if (existingLogCount < 10) {
    const emailLogs = [];
    const replySnippets = [
      'Hi Maseeh! Happy to include your benchmark study in our upcoming DevOps roundup. Please send over your draft outline and target anchor.',
      'Thanks for reaching out — we accept guest contributions for DR 70+ technical guides. What topics do you have in mind?',
      'This Kubernetes monitoring guide fits our editorial calendar well. Can you share a quick Google Doc draft by Thursday?',
      'Looks solid! We can add a contextual link inside our FinOps comparison post if you include a data chart.',
    ];
    for (let i = 0; i < createdProspects.length; i++) {
      const { doc, dayAge } = createdProspects[i];
      if (
        ['email_sent', 'followup_sent', 'replied', 'negotiating', 'agreed', 'link_live', 'lost'].includes(
          doc.status
        )
      ) {
        emailLogs.push({
          workspace: workspaceId,
          prospect: doc._id,
          direction: 'outbound',
          subject: `Quick resource idea for ${doc.domain}`,
          body: `Hi ${doc.contactName?.split(' ')[0] || 'there'}, loved your recent article on ${doc.domain} and wanted to share a technical benchmark piece.`,
          loggedAt: daysAgo(dayAge, (i % 5) + 1),
          loggedBy: user._id,
        });
        if (doc.status === 'followup_sent') {
          emailLogs.push({
            workspace: workspaceId,
            prospect: doc._id,
            direction: 'outbound',
            subject: `Re: Quick resource idea for ${doc.domain}`,
            body: 'Floating this back to the top of your inbox in case you missed my note earlier this week.',
            loggedAt: daysAgo(Math.max(0, dayAge - 2), 3),
            loggedBy: user._id,
          });
        }
      }
      if (['replied', 'negotiating', 'agreed', 'link_live'].includes(doc.status)) {
        emailLogs.push({
          workspace: workspaceId,
          prospect: doc._id,
          direction: 'inbound',
          subject: `Re: Quick resource idea for ${doc.domain}`,
          body: replySnippets[i % replySnippets.length],
          loggedAt: daysAgo(Math.max(0, dayAge - 1), (i % 4) + 1),
          loggedBy: user._id,
        });
      }
    }
    await EmailLog.insertMany(emailLogs);
  }

  // 5. Won Links across rel attributes (dofollow, nofollow, sponsored, ugc)
  const livePros = createdProspects.filter((x) => x.doc.status === 'link_live');
  const relCycle = ['dofollow', 'dofollow', 'dofollow', 'dofollow', 'dofollow', 'nofollow', 'sponsored', 'ugc'];
  const costCycle = [0, 0, 180, 0, 220, 0, 250, 0];
  for (let i = 0; i < livePros.length; i++) {
    const { doc, camp, dayAge } = livePros[i];
    const exists = await Link.findOne({ workspace: workspaceId, prospect: doc._id });
    if (!exists) {
      await Link.create({
        workspace: workspaceId,
        campaign: camp._id,
        prospect: doc._id,
        sourceUrl: `https://${doc.domain}/articles/cloud-scale-guide-${i + 1}`,
        targetUrl: camp.targetUrls[0] || 'https://techreachpro.com/',
        anchorText: i % 2 === 0 ? 'outreach automation benchmarks' : 'cloud observability guide',
        rel: relCycle[i % relCycle.length],
        cost: costCycle[i % costCycle.length],
        liveDate: daysAgo(Math.max(0, dayAge - 2), 2),
        status: 'live',
        notes: 'Verified live editorial placement.',
      });
    }
  }

  // 6. Tasks (Today, Overdue, Upcoming)
  const taskCount = await Task.countDocuments({ workspace: workspaceId });
  if (taskCount < 4) {
    await Task.insertMany([
      {
        workspace: workspaceId,
        prospect: createdProspects[8]?.doc._id,
        title: 'Send finalized guest draft to b2bscale.co',
        dueAt: new Date(),
        type: 'follow_up',
        isDone: false,
      },
      {
        workspace: workspaceId,
        prospect: createdProspects[11]?.doc._id,
        title: 'Confirm anchor text placement with productled.io',
        dueAt: new Date(),
        type: 'manual',
        isDone: false,
      },
      {
        workspace: workspaceId,
        prospect: createdProspects[15]?.doc._id,
        title: 'Follow up with David Chen at devworkflow.io',
        dueAt: daysAgo(1),
        type: 'follow_up',
        isDone: false,
      },
      {
        workspace: workspaceId,
        prospect: createdProspects[9]?.doc._id,
        title: 'Verify live canonical URL on modernstack.dev',
        dueAt: daysFromNow(2),
        type: 'manual',
        isDone: false,
      },
    ]);
  }

  // 7. Header Notifications
  const notifCount = await Notification.countDocuments({ workspace: workspaceId });
  if (notifCount < 3) {
    await Notification.insertMany([
      {
        workspace: workspaceId,
        user: user._id,
        title: 'Prospect Replied!',
        message: 'k8sweekly.dev replied: Happy to include your benchmark study in our DevOps roundup.',
        type: 'alert',
        entityType: 'prospect',
        entityId: createdProspects[1]?.doc._id,
        link: `/app/prospects/${createdProspects[1]?.doc._id}`,
        isRead: false,
        createdAt: new Date(Date.now() - 8 * 60 * 1000),
      },
      {
        workspace: workspaceId,
        user: user._id,
        title: 'Backlink Won!',
        message: 'Verified dofollow placement live on cloudengineering.io (DR 74)',
        type: 'create',
        entityType: 'link',
        link: '/app/links',
        isRead: false,
        createdAt: new Date(Date.now() - 42 * 60 * 1000),
      },
      {
        workspace: workspaceId,
        user: user._id,
        title: 'Campaign Launched',
        message: 'Campaign "DevOps Observability Links" is active and tracking 15 goal links.',
        type: 'create',
        entityType: 'campaign',
        entityId: campaigns[1]._id,
        link: `/app/campaigns/${campaigns[1]._id}`,
        isRead: false,
        createdAt: new Date(Date.now() - 3 * 3600 * 1000),
      },
      {
        workspace: workspaceId,
        user: user._id,
        title: 'Leads Imported',
        message: 'Imported 40 SaaS & DevOps prospects into your workspace pipeline.',
        type: 'create',
        entityType: 'prospect',
        link: '/app/prospects',
        isRead: true,
        createdAt: daysAgo(1),
      },
    ]);
  }

  const summary = await Promise.all([
    Client.countDocuments({ workspace: workspaceId }),
    Campaign.countDocuments({ workspace: workspaceId }),
    Prospect.countDocuments({ workspace: workspaceId }),
    EmailLog.countDocuments({ workspace: workspaceId }),
    Link.countDocuments({ workspace: workspaceId }),
    Task.countDocuments({ workspace: workspaceId, isDone: false }),
    Notification.countDocuments({ workspace: workspaceId, isRead: false }),
  ]);

  console.log('Seeded test data for', targetEmail, '(workspace', String(workspaceId) + '):', {
    clients: summary[0],
    campaigns: summary[1],
    prospects: summary[2],
    emailLogs: summary[3],
    links: summary[4],
    openTasks: summary[5],
    unreadNotifications: summary[6],
  });

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
