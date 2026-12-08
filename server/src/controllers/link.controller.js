import Papa from 'papaparse';
import Link from '../models/Link.js';
import Campaign from '../models/Campaign.js';
import Prospect from '../models/Prospect.js';
import { logNotification } from '../utils/notification.js';

const POPULATE_LINK = [
  {
    path: 'campaign',
    select: 'name type client',
    populate: { path: 'client', select: 'name domain' },
  },
  {
    path: 'prospect',
    select: 'domain contactName contactEmail pageUrl status',
  },
];

function getStartDateFromRange(range) {
  const now = new Date();
  if (range === '7d') return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  if (range === '30d') return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  if (range === '90d') return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  if (range === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  return null;
}

async function buildLinkFilter(workspaceId, queryParams) {
  const { status, campaign, client, rel, range, from, to, q } = queryParams;
  const filter = { workspace: workspaceId };

  if (status && status !== 'all') {
    filter.status = status;
  }

  if (rel && rel !== 'all') {
    filter.rel = rel;
  }

  if (campaign && campaign !== 'all') {
    filter.campaign = campaign;
  } else if (client && client !== 'all') {
    const clientCampaigns = await Campaign.find({
      workspace: workspaceId,
      client,
    })
      .select('_id')
      .lean();
    filter.campaign = { $in: clientCampaigns.map((c) => c._id) };
  }

  // Date filtering on liveDate
  const dateFilter = {};
  if (from) {
    const parsedFrom = new Date(from);
    if (!Number.isNaN(parsedFrom.getTime())) {
      dateFilter.$gte = parsedFrom;
    }
  } else if (range && range !== 'all') {
    const start = getStartDateFromRange(range);
    if (start) dateFilter.$gte = start;
  }

  if (to) {
    const parsedTo = new Date(to);
    if (!Number.isNaN(parsedTo.getTime())) {
      parsedTo.setHours(23, 59, 59, 999);
      dateFilter.$lte = parsedTo;
    }
  }

  if (Object.keys(dateFilter).length > 0) {
    filter.liveDate = dateFilter;
  }

  if (q && q.trim()) {
    const safeRegex = { $regex: q.trim(), $options: 'i' };
    filter.$or = [
      { sourceUrl: safeRegex },
      { targetUrl: safeRegex },
      { anchorText: safeRegex },
      { notes: safeRegex },
    ];
  }

  return filter;
}

// GET /api/v1/links
export const listLinks = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const filter = await buildLinkFilter(req.workspaceId, req.query);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [links, total, statsAgg] = await Promise.all([
      Link.find(filter)
        .populate(POPULATE_LINK)
        .sort({ liveDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Link.countDocuments(filter),
      Link.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalCount: { $sum: 1 },
            liveCount: {
              $sum: { $cond: [{ $eq: ['$status', 'live'] }, 1, 0] },
            },
            pendingCount: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            lostCount: {
              $sum: { $cond: [{ $eq: ['$status', 'lost'] }, 1, 0] },
            },
            totalCost: { $sum: '$cost' },
          },
        },
      ]),
    ]);

    const agg = statsAgg[0] || {
      totalCount: 0,
      liveCount: 0,
      pendingCount: 0,
      lostCount: 0,
      totalCost: 0,
    };

    const avgCost =
      agg.totalCount > 0 ? Math.round((agg.totalCost / agg.totalCount) * 100) / 100 : 0;

    res.json({
      success: true,
      data: {
        links,
        stats: {
          total: agg.totalCount,
          liveCount: agg.liveCount,
          pendingCount: agg.pendingCount,
          lostCount: agg.lostCount,
          totalCost: Math.round(agg.totalCost * 100) / 100,
          avgCost,
        },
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

// POST /api/v1/links
export const createLink = async (req, res, next) => {
  try {
    const {
      campaign,
      prospect,
      sourceUrl,
      targetUrl,
      anchorText,
      rel,
      cost,
      liveDate,
      lostDate,
      status,
      notes,
    } = req.body;
    const workspaceId = req.workspaceId;

    const campaignDoc = await Campaign.findOne({
      _id: campaign,
      workspace: workspaceId,
    }).select('_id name');

    if (!campaignDoc) {
      return res.status(400).json({ success: false, message: 'Valid campaign is required.' });
    }

    let prospectId;
    if (prospect) {
      const prospectDoc = await Prospect.findOne({
        _id: prospect,
        workspace: workspaceId,
      }).select('_id');
      if (!prospectDoc) {
        return res.status(400).json({ success: false, message: 'Invalid prospect selected.' });
      }
      prospectId = prospectDoc._id;
    }

    const effectiveStatus = status || 'live';
    const created = await Link.create({
      workspace: workspaceId,
      campaign: campaignDoc._id,
      prospect: prospectId,
      sourceUrl,
      targetUrl: targetUrl || '',
      anchorText: anchorText || '',
      rel: rel || 'dofollow',
      cost: cost ?? 0,
      liveDate: liveDate ? new Date(liveDate) : new Date(),
      lostDate:
        effectiveStatus === 'lost'
          ? lostDate
            ? new Date(lostDate)
            : new Date()
          : null,
      status: effectiveStatus,
      notes: notes || '',
    });

    const populated = await Link.findById(created._id).populate(POPULATE_LINK).lean();

    logNotification({
      workspace: workspaceId,
      user: req.user?._id,
      type: 'create',
      entityType: 'link',
      entityId: created._id,
      title: 'Backlink Won!',
      message: `Won backlink logged: ${sourceUrl}`,
      link: '/app/links',
    });

    res.status(201).json({ success: true, data: { link: populated } });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/v1/links/:id
export const updateLink = async (req, res, next) => {
  try {
    const workspaceId = req.workspaceId;
    const existing = await Link.findOne({
      _id: req.params.id,
      workspace: workspaceId,
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Won link not found.' });
    }

    const updates = { ...req.body };

    if (updates.campaign) {
      const campDoc = await Campaign.findOne({
        _id: updates.campaign,
        workspace: workspaceId,
      }).select('_id');
      if (!campDoc) {
        return res.status(400).json({ success: false, message: 'Invalid campaign.' });
      }
    }

    if (updates.prospect !== undefined) {
      if (!updates.prospect) {
        updates.prospect = null;
      } else {
        const prospectDoc = await Prospect.findOne({
          _id: updates.prospect,
          workspace: workspaceId,
        }).select('_id');
        if (!prospectDoc) {
          return res.status(400).json({ success: false, message: 'Invalid prospect.' });
        }
      }
    }

    if (updates.liveDate) {
      updates.liveDate = new Date(updates.liveDate);
    }

    if (updates.status === 'lost') {
      updates.lostDate = updates.lostDate
        ? new Date(updates.lostDate)
        : existing.lostDate || new Date();
    } else if (updates.status === 'live' || updates.status === 'pending') {
      updates.lostDate = null;
    } else if (updates.lostDate !== undefined) {
      updates.lostDate = updates.lostDate ? new Date(updates.lostDate) : null;
    }

    const link = await Link.findOneAndUpdate(
      { _id: req.params.id, workspace: workspaceId },
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate(POPULATE_LINK)
      .lean();

    res.json({ success: true, data: { link } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/v1/links/:id
export const deleteLink = async (req, res, next) => {
  try {
    const deleted = await Link.findOneAndDelete({
      _id: req.params.id,
      workspace: req.workspaceId,
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Won link not found.' });
    }

    res.json({ success: true, message: 'Won link deleted.' });
  } catch (err) {
    next(err);
  }
};

// GET /api/v1/links/export
export const exportLinksCsv = async (req, res, next) => {
  try {
    const filter = await buildLinkFilter(req.workspaceId, req.query);
    const links = await Link.find(filter)
      .populate(POPULATE_LINK)
      .sort({ liveDate: -1, createdAt: -1 })
      .lean();

    const rows = links.map((l) => ({
      SourceURL: l.sourceUrl || '',
      TargetURL: l.targetUrl || '',
      AnchorText: l.anchorText || '',
      Rel: l.rel || 'dofollow',
      Status: l.status || 'live',
      CostUSD: l.cost ?? 0,
      LiveDate: l.liveDate ? new Date(l.liveDate).toISOString().substring(0, 10) : '',
      LostDate: l.lostDate ? new Date(l.lostDate).toISOString().substring(0, 10) : '',
      Campaign: l.campaign?.name || '',
      Client: l.campaign?.client?.name || '',
      ProspectDomain: l.prospect?.domain || '',
      Notes: l.notes || '',
    }));

    const csv = Papa.unparse(rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="won-links.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
};
