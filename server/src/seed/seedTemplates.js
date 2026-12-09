import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { convert } from 'html-to-text';
import EmailTemplate from '../models/EmailTemplate.js';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'templates');

export const SYSTEM_TEMPLATES = [
  {
    slug: 'guest-post-pitch',
    name: 'Guest post pitch',
    category: 'guest_post',
    style: 'plain',
    tags: ['pitch', 'guest-post', 'first-contact'],
    subject: 'Guest post idea for {{domain}}',
    preheader: 'Quick article pitch tailored for {{domain}} readers',
  },
  {
    slug: 'guest-post-pitch-simple',
    name: 'Guest post pitch with article ideas',
    category: 'guest_post',
    style: 'simple_html',
    tags: ['pitch', 'guest-post', 'first-contact', 'html'],
    subject: 'Guest post idea for {{domain}}',
    preheader: 'Three tailored article ideas for {{domain}}',
  },
  {
    slug: 'guest-post-follow-up',
    name: 'Guest post follow-up',
    category: 'guest_post',
    style: 'plain',
    tags: ['follow-up', 'guest-post'],
    subject: 'Re: Guest post idea for {{domain}}',
    preheader: 'Checking in on my guest post pitch for {{domain}}',
  },
  {
    slug: 'broken-link-report',
    name: 'Broken link report',
    category: 'broken_link',
    style: 'plain',
    tags: ['broken-link', '404', 'first-contact'],
    subject: 'Quick heads-up: broken link on {{domain}}',
    preheader: 'Found a 404 link on {{page_url}}',
  },
  {
    slug: 'broken-link-replacement',
    name: 'Broken link with suggested replacement',
    category: 'broken_link',
    style: 'simple_html',
    tags: ['broken-link', 'replacement', 'html'],
    subject: 'Broken link fix + replacement for {{domain}}',
    preheader: 'Suggested replacement resource for your broken outbound link',
  },
  {
    slug: 'resource-page-suggestion',
    name: 'Resource page suggestion',
    category: 'resource_page',
    style: 'plain',
    tags: ['resource-page', 'curation'],
    subject: 'Resource suggestion for {{domain}}',
    preheader: 'Free guide that fits your resource roundup on {{domain}}',
  },
  {
    slug: 'link-insertion-request',
    name: 'Link insertion request',
    category: 'link_insertion',
    style: 'simple_html',
    tags: ['link-insertion', 'citation', 'html'],
    subject: 'Supporting data for your {{domain}} article',
    preheader: 'Original benchmark metrics for {{page_url}}',
  },
  {
    slug: 'expert-quote-pitch',
    name: 'Expert quote pitch',
    category: 'digital_pr',
    style: 'plain',
    tags: ['digital-pr', 'quote', 'journalist'],
    subject: 'Expert quote / benchmark data for {{domain}}',
    preheader: 'Attributed founder commentary & data for your upcoming coverage',
  },
  {
    slug: 'gentle-follow-up-day-3',
    name: 'Gentle follow-up (day 3)',
    category: 'follow_up',
    style: 'plain',
    tags: ['follow-up', 'day-3'],
    subject: 'Re: Quick follow-up — {{domain}}',
    preheader: 'Floating this back to the top of your inbox',
  },
  {
    slug: 'final-follow-up-day-7',
    name: 'Final follow-up (day 7)',
    category: 'follow_up',
    style: 'plain',
    tags: ['follow-up', 'breakup', 'day-7'],
    subject: 'Closing the loop on {{domain}}',
    preheader: 'Final check-in before closing this thread',
  },
  {
    slug: 'thank-you-link-live',
    name: 'Thank you, the link is live',
    category: 'thank_you',
    style: 'simple_html',
    tags: ['thank-you', 'relationship', 'link-live'],
    subject: 'Thank you for featuring {{client_name}} on {{domain}}!',
    preheader: 'Appreciate the feature — sharing it with our audience today',
  },
  {
    slug: 'partnership-introduction',
    name: 'Partnership introduction',
    category: 'partnership',
    style: 'simple_html',
    tags: ['partnership', 'collab', 'co-marketing'],
    subject: 'Content partnership idea: {{client_name}} × {{domain}}',
    preheader: 'Co-marketing & research collaboration opportunity',
  },
  {
    slug: 'content-update-newsletter',
    name: 'Content update newsletter',
    category: 'newsletter',
    style: 'designed_html',
    tags: ['newsletter', 'digest', 'designed'],
    subject: 'New benchmarks & guides from {{client_name}}',
    preheader: 'Original research roundup you can cite on {{domain}}',
  },
  {
    slug: 'announcement-with-button',
    name: 'Announcement with button',
    category: 'newsletter',
    style: 'designed_html',
    tags: ['announcement', 'launch', 'designed'],
    subject: 'New study just published by {{client_name}}',
    preheader: 'Exclusive data & charts now live for {{domain}}',
  },
];

export async function seedSystemTemplates() {
  for (const t of SYSTEM_TEMPLATES) {
    const html = await fs.readFile(path.join(DIR, `${t.slug}.html`), 'utf8');
    const text = convert(html, { wordwrap: 100 });
    await EmailTemplate.updateOne(
      { kind: 'system', slug: t.slug },
      {
        $set: {
          ...t,
          campaignType: t.category,
          kind: 'system',
          workspace: null,
          html,
          text,
          body: text,
        },
      },
      { upsert: true }
    );
  }

  // Ensure any pre-existing user templates with legacy `body` have `text` populated
  await EmailTemplate.updateMany(
    {
      kind: 'user',
      $or: [{ text: '' }, { text: { $exists: false } }],
      body: { $exists: true, $ne: '' },
    },
    [{ $set: { text: '$body', category: { $ifNull: ['$category', '$campaignType'] } } }]
  ).catch(() => {
    // Fallback if server uses older Mongo update pipeline syntax
  });
}

// Allow running directly: node --env-file=.env src/seed/seedTemplates.js
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  const { connectDB } = await import('../config/db.js');
  const mongoose = (await import('mongoose')).default;
  await connectDB();
  await seedSystemTemplates();
  console.log(`Seeded ${SYSTEM_TEMPLATES.length} predefined system templates.`);
  await mongoose.disconnect();
}
