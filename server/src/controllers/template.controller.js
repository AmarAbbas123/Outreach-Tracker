import { convert } from 'html-to-text';
import EmailTemplate from '../models/EmailTemplate.js';
import Prospect from '../models/Prospect.js';
import User from '../models/User.js';
import cleanEmailHtml from '../utils/cleanEmailHtml.js';
import { runTemplateEmailChecks } from '../utils/emailChecks.js';
import { seedSystemTemplates } from '../seed/seedTemplates.js';

function toSlug(input = '') {
  return String(input)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/(^-|-$)/g, '');
}

function normalizeTemplateDoc(doc) {
  if (!doc) return doc;
  const text = doc.text || doc.body || '';
  const category = doc.category || doc.campaignType || 'guest_post';
  return {
    ...doc,
    kind: doc.kind || 'user',
    category,
    campaignType: category,
    style: doc.style || 'plain',
    preheader: doc.preheader || '',
    html: doc.html || '',
    text,
    body: text,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
  };
}

// GET /templates?search=&category=&campaignType=&style=
export const listTemplates = async (req, res, next) => {
  try {
    const { search = '', category, campaignType, style, page = 1, limit = 50 } = req.query;
    const workspaceId = req.workspaceId;

    const filter = {
      workspace: workspaceId,
      $or: [{ kind: 'user' }, { kind: { $exists: false } }],
    };

    const catFilter = category || campaignType;
    if (catFilter && catFilter !== 'all') {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ category: catFilter }, { campaignType: catFilter }] },
      ];
    }

    if (style && style !== 'all') {
      filter.style = style;
    }

    if (search.trim()) {
      const regex = { $regex: search.trim(), $options: 'i' };
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ name: regex }, { subject: regex }, { text: regex }, { body: regex }] },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [rawTemplates, total] = await Promise.all([
      EmailTemplate.find(filter)
        .sort({ updatedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      EmailTemplate.countDocuments(filter),
    ]);

    const templates = rawTemplates.map(normalizeTemplateDoc);

    res.json({
      success: true,
      data: {
        templates,
        pagination: {
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /templates/gallery?category=&style=&q=
export const listGalleryTemplates = async (req, res, next) => {
  try {
    const systemCount = await EmailTemplate.countDocuments({ kind: 'system' });
    if (systemCount === 0) {
      await seedSystemTemplates();
    }

    const { category, style, q = '' } = req.query;
    const filter = { kind: 'system' };

    if (category && category !== 'all') {
      filter.category = category;
    }
    if (style && style !== 'all') {
      filter.style = style;
    }
    if (String(q).trim()) {
      const regex = { $regex: String(q).trim(), $options: 'i' };
      filter.$or = [{ name: regex }, { subject: regex }, { tags: regex }, { text: regex }];
    }

    const raw = await EmailTemplate.find(filter).sort({ createdAt: 1, name: 1 }).lean();
    res.json({
      success: true,
      data: {
        templates: raw.map(normalizeTemplateDoc),
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /templates/gallery/:slug
export const getGalleryTemplate = async (req, res, next) => {
  try {
    let tpl = await EmailTemplate.findOne({
      kind: 'system',
      slug: req.params.slug,
    }).lean();

    if (!tpl) {
      const systemCount = await EmailTemplate.countDocuments({ kind: 'system' });
      if (systemCount === 0) {
        await seedSystemTemplates();
        tpl = await EmailTemplate.findOne({
          kind: 'system',
          slug: req.params.slug,
        }).lean();
      }
    }

    if (!tpl) {
      return res.status(404).json({ success: false, message: 'Gallery template not found.' });
    }

    const normalized = normalizeTemplateDoc(tpl);
    const checks = runTemplateEmailChecks(normalized);

    res.json({
      success: true,
      data: { template: normalized, checks },
    });
  } catch (err) {
    next(err);
  }
};

// POST /templates/gallery/:slug/use
export const useGalleryTemplate = async (req, res, next) => {
  try {
    const original = await EmailTemplate.findOne({
      kind: 'system',
      slug: req.params.slug,
    }).lean();

    if (!original) {
      return res.status(404).json({ success: false, message: 'Gallery template not found.' });
    }

    const suffix = Date.now().toString(36).slice(-4);
    const copySlug = `${original.slug || toSlug(original.name)}-${suffix}`;

    const created = await EmailTemplate.create({
      workspace: req.workspaceId,
      kind: 'user',
      basedOn: original._id,
      slug: copySlug,
      name: `${original.name} (Copy)`,
      category: original.category || original.campaignType || 'guest_post',
      campaignType: original.category || original.campaignType || 'guest_post',
      style: original.style || 'plain',
      tags: original.tags || [],
      subject: original.subject,
      preheader: original.preheader || '',
      html: original.html || '',
      text: original.text || original.body || '',
      body: original.text || original.body || '',
      stats: { used: 0, replied: 0 },
    });

    res.status(201).json({
      success: true,
      data: { template: normalizeTemplateDoc(created.toObject()) },
    });
  } catch (err) {
    next(err);
  }
};

// POST /templates
export const createTemplate = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      category,
      campaignType,
      style = 'plain',
      tags = [],
      subject,
      preheader = '',
      html = '',
      text = '',
      body = '',
    } = req.body;
    const workspaceId = req.workspaceId;

    const sanitizedHtml = html ? cleanEmailHtml(html) : '';
    const resolvedText =
      (text || body || '').trim() ||
      (sanitizedHtml ? convert(sanitizedHtml, { wordwrap: 100 }) : '');
    const resolvedCategory = category || campaignType || 'guest_post';
    const resolvedSlug = toSlug(slug || name) || `template-${Date.now().toString(36)}`;

    const created = await EmailTemplate.create({
      workspace: workspaceId,
      kind: 'user',
      slug: resolvedSlug,
      name,
      category: resolvedCategory,
      campaignType: resolvedCategory,
      style,
      tags,
      subject,
      preheader,
      html: sanitizedHtml,
      text: resolvedText,
      body: resolvedText,
      stats: { used: 0, replied: 0 },
    });

    const normalized = normalizeTemplateDoc(created.toObject());
    const checks = runTemplateEmailChecks(normalized);

    res.status(201).json({ success: true, data: { template: normalized, checks } });
  } catch (err) {
    next(err);
  }
};

// GET /templates/:id
export const getTemplate = async (req, res, next) => {
  try {
    const template = await EmailTemplate.findOne({
      _id: req.params.id,
      $or: [{ workspace: req.workspaceId }, { kind: 'system' }],
    }).lean();

    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    const normalized = normalizeTemplateDoc(template);
    const checks = runTemplateEmailChecks(normalized);

    res.json({ success: true, data: { template: normalized, checks } });
  } catch (err) {
    next(err);
  }
};

// PUT /templates/:id
export const updateTemplate = async (req, res, next) => {
  try {
    const existing = await EmailTemplate.findById(req.params.id).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    if (existing.kind === 'system') {
      return res.status(403).json({
        success: false,
        message: 'Predefined system templates are read-only. Use this template to create an editable copy.',
      });
    }

    if (String(existing.workspace) !== String(req.workspaceId)) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    const updates = { ...req.body };

    if (updates.html !== undefined) {
      updates.html = cleanEmailHtml(updates.html);
    }

    if (updates.category && !updates.campaignType) {
      updates.campaignType = updates.category;
    } else if (updates.campaignType && !updates.category) {
      updates.category = updates.campaignType;
    }

    if (updates.text !== undefined) {
      updates.body = updates.text;
    } else if (updates.body !== undefined) {
      updates.text = updates.body;
    } else if (updates.html && !(existing.text || existing.body || '').trim()) {
      const derived = convert(updates.html, { wordwrap: 100 });
      updates.text = derived;
      updates.body = derived;
    }

    if (updates.slug !== undefined) {
      updates.slug = updates.slug ? toSlug(updates.slug) : toSlug(updates.name || existing.name);
    }

    const updated = await EmailTemplate.findOneAndUpdate(
      { _id: req.params.id, workspace: req.workspaceId, kind: { $ne: 'system' } },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    const normalized = normalizeTemplateDoc(updated);
    const checks = runTemplateEmailChecks(normalized);

    res.json({ success: true, data: { template: normalized, checks } });
  } catch (err) {
    next(err);
  }
};

// DELETE /templates/:id
export const deleteTemplate = async (req, res, next) => {
  try {
    const existing = await EmailTemplate.findById(req.params.id).lean();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    if (existing.kind === 'system') {
      return res.status(403).json({
        success: false,
        message: 'Predefined system templates cannot be deleted.',
      });
    }

    if (String(existing.workspace) !== String(req.workspaceId)) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    await EmailTemplate.deleteOne({ _id: existing._id, workspace: req.workspaceId });

    res.json({ success: true, message: 'Template deleted.' });
  } catch (err) {
    next(err);
  }
};

// POST /templates/:id/duplicate
export const duplicateTemplate = async (req, res, next) => {
  try {
    const original = await EmailTemplate.findOne({
      _id: req.params.id,
      $or: [{ workspace: req.workspaceId }, { kind: 'system' }],
    }).lean();

    if (!original) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    const baseText = original.text || original.body || '';
    const cat = original.category || original.campaignType || 'guest_post';
    const cloned = await EmailTemplate.create({
      workspace: req.workspaceId,
      kind: 'user',
      basedOn: original.kind === 'system' ? original._id : original.basedOn || null,
      slug: `${toSlug(original.slug || original.name)}-${Date.now().toString(36).slice(-4)}`,
      name: `${original.name} (Copy)`,
      category: cat,
      campaignType: cat,
      style: original.style || 'plain',
      tags: original.tags || [],
      subject: original.subject,
      preheader: original.preheader || '',
      html: original.html || '',
      text: baseText,
      body: baseText,
      stats: { used: 0, replied: 0 },
    });

    res.status(201).json({ success: true, data: { template: normalizeTemplateDoc(cloned.toObject()) } });
  } catch (err) {
    next(err);
  }
};

// POST /templates/:id/preview
export const previewTemplate = async (req, res, next) => {
  try {
    const { prospectId, customVars = {} } = req.body;

    const rawTemplate = await EmailTemplate.findOne({
      _id: req.params.id,
      $or: [{ workspace: req.workspaceId }, { kind: 'system' }],
    }).lean();

    if (!rawTemplate) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    const template = normalizeTemplateDoc(rawTemplate);

    let prospect = null;
    if (prospectId) {
      prospect = await Prospect.findOne({
        _id: prospectId,
        workspace: req.workspaceId,
      })
        .populate({
          path: 'campaign',
          select: 'name targetUrls client',
          populate: { path: 'client', select: 'name domain' },
        })
        .lean();
    }

    const user = req.user || (await User.findById(req.user?._id).lean());

    const contactName = prospect?.contactName || customVars.contact_name || '';
    const firstName = contactName
      ? contactName.trim().split(/\s+/)[0]
      : customVars.first_name || '';
    const domain = prospect?.domain || customVars.domain || 'example.com';
    const pageUrl = prospect?.pageUrl || customVars.page_url || `https://${domain}/article`;
    const targetUrl =
      prospect?.campaign?.targetUrls?.[0] || customVars.target_url || 'https://myclient.com';
    const clientName =
      prospect?.campaign?.client?.name || customVars.client_name || 'My Client';
    const myName = user?.name || customVars.my_name || 'Your Name';

    const resolvedVars = {
      contact_name: contactName,
      first_name: firstName,
      domain,
      page_url: pageUrl,
      target_url: targetUrl,
      client_name: clientName,
      my_name: myName,
      subject: template.subject,
      preheader: template.preheader || '',
      unsubscribe_url: customVars.unsubscribe_url || '#unsubscribe',
      ...customVars,
    };

    const warnings = [];
    const combinedRaw = `${template.subject}\n${template.preheader}\n${template.html}\n${template.text}`;
    const hasContactNameVar =
      combinedRaw.includes('{{contact_name}}') || combinedRaw.includes('{{first_name}}');

    if (hasContactNameVar && !contactName) {
      warnings.push('Missing contact name: Prospect has no contact name recorded.');
    }

    const renderWithHighlight = (input = '') => {
      let result = String(input || '');
      for (const [key, val] of Object.entries(resolvedVars)) {
        const token = `{{${key}}}`;
        if (val) {
          result = result.replaceAll(token, String(val));
        } else if (key === 'contact_name' || key === 'first_name') {
          result = result.replaceAll(token, '[MISSING: Contact Name]');
        } else if (key !== 'preheader' && key !== 'subject') {
          result = result.replaceAll(token, `[MISSING: ${key}]`);
        } else {
          result = result.replaceAll(token, '');
        }
      }
      return result;
    };

    const renderedSubject = renderWithHighlight(template.subject);
    const renderedPreheader = renderWithHighlight(template.preheader);
    const renderedText = renderWithHighlight(template.text);
    const renderedHtml = template.html ? renderWithHighlight(template.html) : '';

    const checks = runTemplateEmailChecks(template);
    const allWarnings = Array.from(new Set([...warnings, ...checks.warnings]));

    res.json({
      success: true,
      data: {
        template,
        renderedSubject,
        renderedPreheader,
        renderedText,
        renderedBody: renderedText,
        renderedHtml,
        resolvedVars,
        warnings: allWarnings,
        unknownVariables: checks.unknownVariables,
        hasMissing: allWarnings.length > 0,
      },
    });
  } catch (err) {
    next(err);
  }
};
