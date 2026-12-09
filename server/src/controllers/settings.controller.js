import bcrypt from 'bcryptjs';
import Papa from 'papaparse';
import Workspace from '../models/Workspace.js';
import User from '../models/User.js';
import Client from '../models/Client.js';
import Campaign from '../models/Campaign.js';
import Prospect from '../models/Prospect.js';
import EmailTemplate from '../models/EmailTemplate.js';
import EmailLog from '../models/EmailLog.js';
import Task from '../models/Task.js';
import Link from '../models/Link.js';
import Blacklist from '../models/Blacklist.js';
import Dataset from '../models/Dataset.js';
import DatasetRow from '../models/DatasetRow.js';
import ScrapeJob from '../models/ScrapeJob.js';
import ScrapeRecipe from '../models/ScrapeRecipe.js';
import ScrapeTask from '../models/ScrapeTask.js';
import Notification from '../models/Notification.js';
import AiUsage from '../models/AiUsage.js';

// GET /api/v1/settings/tags
export const listTags = async (req, res, next) => {
  try {
    const tags = await Prospect.aggregate([
      { $match: { workspace: req.workspaceId, tags: { $exists: true, $ne: [] } } },
      { $unwind: '$tags' },
      {
        $group: {
          _id: '$tags',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1, _id: 1 } },
      {
        $project: {
          _id: 0,
          tag: '$_id',
          count: 1,
        },
      },
    ]);

    res.json({ success: true, data: { tags } });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/settings/tags/rename
export const renameTag = async (req, res, next) => {
  try {
    const { oldTag, newTag } = req.body;
    const workspaceId = req.workspaceId;

    if (oldTag === newTag) {
      return res.status(400).json({
        success: false,
        message: 'New tag name must be different from the existing tag.',
      });
    }

    const matchingProspects = await Prospect.find({
      workspace: workspaceId,
      tags: oldTag,
    })
      .select('_id tags')
      .lean();

    if (matchingProspects.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No prospects found with tag "${oldTag}".`,
      });
    }

    const bulkOps = matchingProspects.map((p) => {
      const updatedTags = Array.from(
        new Set((p.tags || []).map((t) => (t === oldTag ? newTag : t)).filter(Boolean))
      );
      return {
        updateOne: {
          filter: { _id: p._id, workspace: workspaceId },
          update: { $set: { tags: updatedTags } },
        },
      };
    });

    await Prospect.bulkWrite(bulkOps);

    res.json({
      success: true,
      data: {
        oldTag,
        newTag,
        updatedCount: matchingProspects.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/settings/tags/delete (or DELETE with query/body)
export const deleteTag = async (req, res, next) => {
  try {
    const tag = req.body?.tag || req.query?.tag || req.params?.tag;
    if (!tag || !String(tag).trim()) {
      return res.status(400).json({ success: false, message: 'Tag name is required.' });
    }

    const cleanTag = String(tag).trim();
    const result = await Prospect.updateMany(
      { workspace: req.workspaceId, tags: cleanTag },
      { $pull: { tags: cleanTag } }
    );

    res.json({
      success: true,
      data: {
        tag: cleanTag,
        updatedCount: result.modifiedCount || 0,
      },
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/settings/export?format=json|csv&entity=all|clients|campaigns|prospects|links|tasks|blacklist
export const exportWorkspaceData = async (req, res, next) => {
  try {
    const workspaceId = req.workspaceId;
    const format = req.query.format === 'csv' ? 'csv' : 'json';
    const entity = String(req.query.entity || 'all').toLowerCase();
    const dateStamp = new Date().toISOString().substring(0, 10);

    const [
      workspace,
      clients,
      campaigns,
      prospects,
      templates,
      emailLogs,
      tasks,
      links,
      blacklist,
    ] = await Promise.all([
      Workspace.findById(workspaceId).lean(),
      Client.find({ workspace: workspaceId }).sort({ createdAt: -1 }).lean(),
      Campaign.find({ workspace: workspaceId })
        .populate('client', 'name domain')
        .sort({ createdAt: -1 })
        .lean(),
      Prospect.find({ workspace: workspaceId })
        .populate('campaign', 'name')
        .sort({ createdAt: -1 })
        .lean(),
      EmailTemplate.find({ workspace: workspaceId }).sort({ createdAt: -1 }).lean(),
      EmailLog.find({ workspace: workspaceId })
        .populate('prospect', 'domain')
        .populate('template', 'name')
        .sort({ loggedAt: -1 })
        .lean(),
      Task.find({ workspace: workspaceId })
        .populate('prospect', 'domain')
        .sort({ dueAt: 1 })
        .lean(),
      Link.find({ workspace: workspaceId })
        .populate('campaign', 'name')
        .populate('prospect', 'domain')
        .sort({ liveDate: -1 })
        .lean(),
      Blacklist.find({ workspace: workspaceId }).sort({ createdAt: -1 }).lean(),
    ]);

    if (format === 'json') {
      const payload = {
        exportedAt: new Date().toISOString(),
        workspace: workspace ? { id: workspace._id, name: workspace.name } : null,
        account: req.user
          ? {
              id: req.user._id,
              name: req.user.name,
              email: req.user.email,
              timezone: req.user.timezone,
              followUpDays: req.user.followUpDays,
            }
          : null,
        counts: {
          clients: clients.length,
          campaigns: campaigns.length,
          prospects: prospects.length,
          templates: templates.length,
          emailLogs: emailLogs.length,
          tasks: tasks.length,
          links: links.length,
          blacklist: blacklist.length,
        },
        data: {
          clients,
          campaigns,
          prospects,
          templates,
          emailLogs,
          tasks,
          links,
          blacklist,
        },
      };

      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="outreach-workspace-${dateStamp}.json"`
      );
      return res.send(JSON.stringify(payload, null, 2));
    }

    // CSV Export
    let csvRows = [];

    if (entity === 'prospects') {
      csvRows = prospects.map((p) => ({
        Domain: p.domain,
        PageURL: p.pageUrl || '',
        ContactName: p.contactName || '',
        ContactEmail: p.contactEmail || '',
        Status: p.status,
        Campaign: p.campaign?.name || '',
        List: p.listName || 'General',
        Niche: p.niche || '',
        Country: p.country || '',
        DR: p.metrics?.dr ?? 0,
        Traffic: p.metrics?.traffic ?? 0,
        Tags: (p.tags || []).join('; '),
        Notes: p.notes || '',
        CreatedAt: p.createdAt ? new Date(p.createdAt).toISOString() : '',
      }));
    } else if (entity === 'links') {
      csvRows = links.map((l) => ({
        SourceURL: l.sourceUrl,
        TargetURL: l.targetUrl || '',
        AnchorText: l.anchorText || '',
        Rel: l.rel,
        Status: l.status,
        CostUSD: l.cost ?? 0,
        LiveDate: l.liveDate ? new Date(l.liveDate).toISOString().substring(0, 10) : '',
        LostDate: l.lostDate ? new Date(l.lostDate).toISOString().substring(0, 10) : '',
        Campaign: l.campaign?.name || '',
        ProspectDomain: l.prospect?.domain || '',
        Notes: l.notes || '',
      }));
    } else if (entity === 'campaigns') {
      csvRows = campaigns.map((c) => ({
        Name: c.name,
        Client: c.client?.name || '',
        Type: c.type,
        Status: c.status,
        GoalLinks: c.goalLinks ?? 0,
        BudgetUSD: c.budget ?? 0,
        TargetURLs: (c.targetUrls || []).join('; '),
        CreatedAt: c.createdAt ? new Date(c.createdAt).toISOString() : '',
      }));
    } else if (entity === 'clients') {
      csvRows = clients.map((c) => ({
        Name: c.name,
        Domain: c.domain || '',
        Niche: c.niche || '',
        Archived: c.isArchived ? 'Yes' : 'No',
        Notes: c.notes || '',
        CreatedAt: c.createdAt ? new Date(c.createdAt).toISOString() : '',
      }));
    } else {
      // Combined workspace archive CSV
      clients.forEach((c) =>
        csvRows.push({
          RecordType: 'Client',
          ID: String(c._id),
          PrimaryTitle: c.name,
          Secondary: c.domain || '',
          Status: c.isArchived ? 'archived' : 'active',
          EmailOrURL: c.domain || '',
          Meta: c.niche || '',
          Notes: c.notes || '',
          Timestamp: c.createdAt ? new Date(c.createdAt).toISOString() : '',
        })
      );
      campaigns.forEach((c) =>
        csvRows.push({
          RecordType: 'Campaign',
          ID: String(c._id),
          PrimaryTitle: c.name,
          Secondary: c.client?.name || '',
          Status: c.status,
          EmailOrURL: (c.targetUrls || []).join(' | '),
          Meta: `Type=${c.type}; Goal=${c.goalLinks || 0}; Budget=$${c.budget || 0}`,
          Notes: '',
          Timestamp: c.createdAt ? new Date(c.createdAt).toISOString() : '',
        })
      );
      prospects.forEach((p) =>
        csvRows.push({
          RecordType: 'Prospect',
          ID: String(p._id),
          PrimaryTitle: p.domain,
          Secondary: p.campaign?.name || '',
          Status: p.status,
          EmailOrURL: p.contactEmail || p.pageUrl || '',
          Meta: `DR=${p.metrics?.dr ?? 0}; Tags=${(p.tags || []).join(';')}`,
          Notes: p.notes || '',
          Timestamp: p.createdAt ? new Date(p.createdAt).toISOString() : '',
        })
      );
      links.forEach((l) =>
        csvRows.push({
          RecordType: 'WonLink',
          ID: String(l._id),
          PrimaryTitle: l.sourceUrl,
          Secondary: l.campaign?.name || '',
          Status: l.status,
          EmailOrURL: l.targetUrl || '',
          Meta: `Rel=${l.rel}; Anchor=${l.anchorText || ''}; Cost=$${l.cost || 0}`,
          Notes: l.notes || '',
          Timestamp: l.liveDate ? new Date(l.liveDate).toISOString() : '',
        })
      );
      tasks.forEach((t) =>
        csvRows.push({
          RecordType: 'Task',
          ID: String(t._id),
          PrimaryTitle: t.title,
          Secondary: t.prospect?.domain || '',
          Status: t.isDone ? 'done' : 'open',
          EmailOrURL: '',
          Meta: `Type=${t.type}; Due=${t.dueAt ? new Date(t.dueAt).toISOString().substring(0, 10) : ''}`,
          Notes: '',
          Timestamp: t.createdAt ? new Date(t.createdAt).toISOString() : '',
        })
      );
      templates.forEach((tpl) =>
        csvRows.push({
          RecordType: 'Template',
          ID: String(tpl._id),
          PrimaryTitle: tpl.name,
          Secondary: tpl.campaignType,
          Status: 'active',
          EmailOrURL: tpl.subject,
          Meta: `Used=${tpl.stats?.used || 0}; Replied=${tpl.stats?.replied || 0}`,
          Notes: tpl.body,
          Timestamp: tpl.createdAt ? new Date(tpl.createdAt).toISOString() : '',
        })
      );
      emailLogs.forEach((em) =>
        csvRows.push({
          RecordType: 'EmailLog',
          ID: String(em._id),
          PrimaryTitle: em.subject || '(No subject)',
          Secondary: em.prospect?.domain || '',
          Status: em.direction,
          EmailOrURL: em.template?.name || '',
          Meta: '',
          Notes: em.body,
          Timestamp: em.loggedAt ? new Date(em.loggedAt).toISOString() : '',
        })
      );
      blacklist.forEach((b) =>
        csvRows.push({
          RecordType: 'Blacklist',
          ID: String(b._id),
          PrimaryTitle: b.domain,
          Secondary: '',
          Status: 'blocked',
          EmailOrURL: '',
          Meta: '',
          Notes: b.reason || '',
          Timestamp: b.createdAt ? new Date(b.createdAt).toISOString() : '',
        })
      );
    }

    const csv = Papa.unparse(csvRows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="outreach-workspace-${entity}-${dateStamp}.csv"`
    );
    return res.send(csv);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/settings/account
export const deleteAccount = async (req, res, next) => {
  try {
    const { password } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found.' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect password. Account deletion aborted.',
      });
    }

    const workspaceId = user.workspace;
    const workspaceMembersCount = workspaceId
      ? await User.countDocuments({ workspace: workspaceId })
      : 0;
    const workspaceDoc = workspaceId ? await Workspace.findById(workspaceId).lean() : null;

    const shouldDeleteWorkspaceData =
      workspaceId &&
      (String(workspaceDoc?.owner) === String(user._id) || workspaceMembersCount <= 1);

    if (shouldDeleteWorkspaceData) {
      await Promise.all([
        Client.deleteMany({ workspace: workspaceId }),
        Campaign.deleteMany({ workspace: workspaceId }),
        Prospect.deleteMany({ workspace: workspaceId }),
        EmailTemplate.deleteMany({ workspace: workspaceId }),
        EmailLog.deleteMany({ workspace: workspaceId }),
        Task.deleteMany({ workspace: workspaceId }),
        Link.deleteMany({ workspace: workspaceId }),
        Blacklist.deleteMany({ workspace: workspaceId }),
        Dataset.deleteMany({ workspace: workspaceId }),
        DatasetRow.deleteMany({ workspace: workspaceId }),
        ScrapeJob.deleteMany({ workspace: workspaceId }),
        ScrapeRecipe.deleteMany({ workspace: workspaceId }),
        ScrapeTask.deleteMany({ workspace: workspaceId }),
        Notification.deleteMany({ workspace: workspaceId }),
        AiUsage.deleteMany({ workspace: workspaceId }),
      ]);
      await Workspace.deleteOne({ _id: workspaceId });
    }

    await User.deleteOne({ _id: user._id });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });

    res.json({
      success: true,
      message: 'Your account and workspace data have been permanently deleted.',
    });
  } catch (err) {
    next(err);
  }
};
