import Blacklist from '../models/Blacklist.js';
import normalizeDomain from '../utils/normalizeDomain.js';

function cleanBlacklistDomain(rawInput) {
  const value = String(rawInput || '').trim().toLowerCase();
  if (!value) return '';
  const domainPart =
    value.includes('@') && !value.includes('://') ? value.split('@').pop() : value;
  return normalizeDomain(domainPart);
}

// GET /api/v1/blacklist?q=
export const listBlacklist = async (req, res, next) => {
  try {
    const { q = '' } = req.query;
    const filter = { workspace: req.workspaceId };

    if (q && q.trim()) {
      const regex = { $regex: q.trim(), $options: 'i' };
      filter.$or = [{ domain: regex }, { reason: regex }];
    }

    const blacklist = await Blacklist.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, data: { blacklist } });
  } catch (err) {
    next(err);
  }
};

// POST /api/v1/blacklist
export const addBlacklist = async (req, res, next) => {
  try {
    const normalized = cleanBlacklistDomain(req.body.domain);
    if (!normalized || !normalized.includes('.')) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid domain name (e.g. spamdomain.com).',
      });
    }

    const existing = await Blacklist.findOne({
      workspace: req.workspaceId,
      domain: normalized,
    }).lean();

    if (existing) {
      return res.status(400).json({
        success: false,
        message: `"${normalized}" is already in the workspace blacklist.`,
      });
    }

    const entry = await Blacklist.create({
      workspace: req.workspaceId,
      domain: normalized,
      reason: req.body.reason?.trim() || '',
    });

    res.status(201).json({ success: true, data: { entry } });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'This domain is already blacklisted.',
      });
    }
    next(err);
  }
};

// DELETE /api/v1/blacklist/:id
export const deleteBlacklist = async (req, res, next) => {
  try {
    const deleted = await Blacklist.findOneAndDelete({
      _id: req.params.id,
      workspace: req.workspaceId,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Blacklist entry not found.',
      });
    }

    res.json({ success: true, message: 'Domain removed from blacklist.' });
  } catch (err) {
    next(err);
  }
};
