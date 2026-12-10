import EmailLog from '../models/EmailLog.js';
import EmailTemplate from '../models/EmailTemplate.js';
import Prospect from '../models/Prospect.js';
import Task from '../models/Task.js';
import { logNotification } from '../utils/notification.js';

const POPULATE_PROSPECT = [
  {
    path: 'campaign',
    select: 'name type targetUrls client',
    populate: { path: 'client', select: 'name domain' },
  },
  { path: 'statusHistory.changedBy', select: 'name email' },
];

// GET /prospects/:id/emails
export const listProspectEmails = async (req, res, next) => {
  try {
    const prospect = await Prospect.findOne({
      _id: req.params.id,
      workspace: req.workspaceId,
    })
      .select('_id domain')
      .lean();

    if (!prospect) {
      return res.status(404).json({ success: false, message: 'Prospect not found.' });
    }

    const emails = await EmailLog.find({
      workspace: req.workspaceId,
      prospect: prospect._id,
    })
      .populate('template', 'name campaignType')
      .populate('loggedBy', 'name email')
      .sort({ loggedAt: 1, createdAt: 1 })
      .lean();

    res.json({ success: true, data: { emails } });
  } catch (err) {
    next(err);
  }
};

// POST /prospects/:id/emails/sent
export const markEmailSent = async (req, res, next) => {
  try {
    const { templateId, subject, body, followUpDays, idempotencyKey } = req.body;
    const workspaceId = req.workspaceId;

    const prospect = await Prospect.findOne({
      _id: req.params.id,
      workspace: workspaceId,
    });

    if (!prospect) {
      return res.status(404).json({ success: false, message: 'Prospect not found.' });
    }

    // 1. Idempotency checks (prevent duplicate logs on double-click or retry)
    if (idempotencyKey) {
      const existingByKey = await EmailLog.findOne({
        workspace: workspaceId,
        prospect: prospect._id,
        idempotencyKey,
      })
        .populate('template', 'name campaignType')
        .populate('loggedBy', 'name email')
        .lean();

      if (existingByKey) {
        const currentProspect = await Prospect.findById(prospect._id)
          .populate(POPULATE_PROSPECT)
          .lean();
        return res.json({
          success: true,
          data: {
            emailLog: existingByKey,
            prospect: currentProspect,
            task: null,
            deduplicated: true,
          },
        });
      }
    }

    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
    const existingRecent = await EmailLog.findOne({
      workspace: workspaceId,
      prospect: prospect._id,
      direction: 'outbound',
      subject: subject.trim(),
      body: body.trim(),
      loggedAt: { $gte: sixtySecondsAgo },
    })
      .populate('template', 'name campaignType')
      .populate('loggedBy', 'name email')
      .lean();

    if (existingRecent) {
      const currentProspect = await Prospect.findById(prospect._id)
        .populate(POPULATE_PROSPECT)
        .lean();
      return res.json({
        success: true,
        data: {
          emailLog: existingRecent,
          prospect: currentProspect,
          task: null,
          deduplicated: true,
        },
      });
    }

    // 2. Resolve optional template in workspace
    let templateDoc = null;
    if (templateId) {
      templateDoc = await EmailTemplate.findOne({
        _id: templateId,
        workspace: workspaceId,
      });
    }

    const now = new Date();

    // 3. Create outbound EmailLog (with duplicate-key safeguard for concurrent double clicks)
    let createdLog;
    try {
      createdLog = await EmailLog.create({
        workspace: workspaceId,
        prospect: prospect._id,
        template: templateDoc?._id || null,
        direction: 'outbound',
        subject: subject.trim(),
        body: body.trim(),
        loggedAt: now,
        loggedBy: req.user?._id || null,
        idempotencyKey: idempotencyKey || null,
      });
    } catch (err) {
      if (err.code === 11000 && idempotencyKey) {
        const existing = await EmailLog.findOne({
          workspace: workspaceId,
          prospect: prospect._id,
          idempotencyKey,
        })
          .populate('template', 'name campaignType')
          .populate('loggedBy', 'name email')
          .lean();

        const currentProspect = await Prospect.findById(prospect._id)
          .populate(POPULATE_PROSPECT)
          .lean();

        return res.json({
          success: true,
          data: {
            emailLog: existing,
            prospect: currentProspect,
            task: null,
            deduplicated: true,
          },
        });
      }
      throw err;
    }

    // 4. Calculate next follow-up date from Settings (or explicit override)
    const effectiveFollowUpDays =
      followUpDays !== undefined ? followUpDays : req.user?.followUpDays ?? 3;
    const nextFollowUpAt =
      effectiveFollowUpDays > 0
        ? new Date(now.getTime() + effectiveFollowUpDays * 24 * 60 * 60 * 1000)
        : null;

    // 5. Update prospect status, history, and timestamps
    let nextStatus = prospect.status;
    if (prospect.status === 'new' || prospect.status === 'contact_found') {
      nextStatus = 'email_sent';
    } else if (prospect.status === 'email_sent') {
      nextStatus = 'followup_sent';
    }

    prospect.lastContactedAt = now;
    if (nextFollowUpAt) {
      prospect.nextFollowUpAt = nextFollowUpAt;
    }

    if (nextStatus !== prospect.status) {
      prospect.status = nextStatus;
      prospect.statusHistory.push({
        status: nextStatus,
        changedAt: now,
        changedBy: req.user?._id,
      });
    }

    await prospect.save();

    // 6. Close older pending follow-ups for this prospect & create next follow-up task
    let followUpTask = null;
    if (nextFollowUpAt) {
      await Task.updateMany(
        {
          workspace: workspaceId,
          prospect: prospect._id,
          type: 'follow_up',
          isDone: false,
        },
        {
          $set: { isDone: true, doneAt: now },
        }
      );

      followUpTask = await Task.create({
        workspace: workspaceId,
        prospect: prospect._id,
        title: `Follow up with ${prospect.domain}${
          prospect.contactName ? ` (${prospect.contactName})` : ''
        }`,
        dueAt: nextFollowUpAt,
        type: 'follow_up',
        isDone: false,
      });
    }

    // 7. Increment template usage stats
    if (templateDoc) {
      await EmailTemplate.updateOne(
        { _id: templateDoc._id },
        { $inc: { 'stats.used': 1 } }
      );
    }

    const [populatedLog, populatedProspect] = await Promise.all([
      EmailLog.findById(createdLog._id)
        .populate('template', 'name campaignType')
        .populate('loggedBy', 'name email')
        .lean(),
      Prospect.findById(prospect._id).populate(POPULATE_PROSPECT).lean(),
    ]);

    res.status(201).json({
      success: true,
      data: {
        emailLog: populatedLog,
        prospect: populatedProspect,
        task: followUpTask,
        deduplicated: false,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /prospects/:id/emails/reply
export const logEmailReply = async (req, res, next) => {
  try {
    const {
      subject,
      body,
      templateId,
      nextStatus = 'replied',
      idempotencyKey,
    } = req.body;
    const workspaceId = req.workspaceId;

    const prospect = await Prospect.findOne({
      _id: req.params.id,
      workspace: workspaceId,
    });

    if (!prospect) {
      return res.status(404).json({ success: false, message: 'Prospect not found.' });
    }

    // Idempotency checks
    if (idempotencyKey) {
      const existingByKey = await EmailLog.findOne({
        workspace: workspaceId,
        prospect: prospect._id,
        idempotencyKey,
      })
        .populate('template', 'name campaignType')
        .populate('loggedBy', 'name email')
        .lean();

      if (existingByKey) {
        const currentProspect = await Prospect.findById(prospect._id)
          .populate(POPULATE_PROSPECT)
          .lean();
        return res.json({
          success: true,
          data: {
            emailLog: existingByKey,
            prospect: currentProspect,
            closedTasksCount: 0,
            deduplicated: true,
          },
        });
      }
    }

    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
    const existingRecent = await EmailLog.findOne({
      workspace: workspaceId,
      prospect: prospect._id,
      direction: 'inbound',
      body: body.trim(),
      loggedAt: { $gte: sixtySecondsAgo },
    })
      .populate('template', 'name campaignType')
      .populate('loggedBy', 'name email')
      .lean();

    if (existingRecent) {
      const currentProspect = await Prospect.findById(prospect._id)
        .populate(POPULATE_PROSPECT)
        .lean();
      return res.json({
        success: true,
        data: {
          emailLog: existingRecent,
          prospect: currentProspect,
          closedTasksCount: 0,
          deduplicated: true,
        },
      });
    }

    // Find template to credit reply stats: explicit templateId or most recent outbound email's template
    let resolvedTemplateId = null;
    if (templateId) {
      const tpl = await EmailTemplate.findOne({
        _id: templateId,
        workspace: workspaceId,
      }).select('_id');
      resolvedTemplateId = tpl?._id || null;
    }

    const latestOutbound = await EmailLog.findOne({
      workspace: workspaceId,
      prospect: prospect._id,
      direction: 'outbound',
    })
      .sort({ loggedAt: -1 })
      .lean();

    if (!resolvedTemplateId && latestOutbound?.template) {
      resolvedTemplateId = latestOutbound.template;
    }

    const resolvedSubject =
      subject?.trim() ||
      (latestOutbound?.subject
        ? `Re: ${latestOutbound.subject.replace(/^Re:\s*/i, '')}`
        : `Re: Outreach to ${prospect.domain}`);

    const now = new Date();

    const createdLog = await EmailLog.create({
      workspace: workspaceId,
      prospect: prospect._id,
      template: resolvedTemplateId,
      direction: 'inbound',
      subject: resolvedSubject,
      body: body.trim(),
      loggedAt: now,
      loggedBy: req.user?._id || null,
      idempotencyKey: idempotencyKey || null,
    });

    // Update prospect status -> replied (or requested stage) and clear pending follow-up timestamp
    if (prospect.status !== nextStatus) {
      prospect.status = nextStatus;
      prospect.statusHistory.push({
        status: nextStatus,
        changedAt: now,
        changedBy: req.user?._id,
      });
    }
    prospect.nextFollowUpAt = null;
    await prospect.save();

    // Cancel / close open follow-up tasks for that prospect
    const closedTasksResult = await Task.updateMany(
      {
        workspace: workspaceId,
        prospect: prospect._id,
        type: 'follow_up',
        isDone: false,
      },
      {
        $set: { isDone: true, doneAt: now },
      }
    );

    // Update template reply stats
    if (resolvedTemplateId) {
      await EmailTemplate.updateOne(
        { _id: resolvedTemplateId, workspace: workspaceId },
        { $inc: { 'stats.replied': 1 } }
      );
    }

    const [populatedLog, populatedProspect] = await Promise.all([
      EmailLog.findById(createdLog._id)
        .populate('template', 'name campaignType')
        .populate('loggedBy', 'name email')
        .lean(),
      Prospect.findById(prospect._id).populate(POPULATE_PROSPECT).lean(),
    ]);

    logNotification({
      workspace: workspaceId,
      user: req.user?._id,
      type: 'alert',
      entityType: 'prospect',
      entityId: prospect._id,
      title: 'Prospect Replied!',
      message: `${prospect.domain} replied: ${resolvedSubject}`,
      link: `/app/prospects/${prospect._id}`,
    });

    res.status(201).json({
      success: true,
      data: {
        emailLog: populatedLog,
        prospect: populatedProspect,
        closedTasksCount: closedTasksResult.modifiedCount || 0,
        deduplicated: false,
      },
    });
  } catch (err) {
    next(err);
  }
};
