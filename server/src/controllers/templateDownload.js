import EmailTemplate from '../models/EmailTemplate.js';
import Prospect from '../models/Prospect.js';
import User from '../models/User.js';

function wrapPlainTextAsHtml(subject, text) {
  const escapedSubject = String(subject || 'Outreach Email')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const paragraphs = String(text || '')
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;">${p
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\n/g, '<br>')}</p>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapedSubject}</title>
</head>
<body style="margin:0;padding:24px;background-color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#222222;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
    <tr>
      <td>
        ${paragraphs}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// GET /api/v1/templates/:id/download?prospect=
export const downloadTemplateHtml = async (req, res, next) => {
  try {
    const template = await EmailTemplate.findOne({
      _id: req.params.id,
      $or: [{ workspace: req.workspaceId }, { kind: 'system' }],
    }).lean();

    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found.' });
    }

    let html =
      template.html && template.html.trim()
        ? template.html
        : wrapPlainTextAsHtml(template.subject, template.text || template.body || '');

    if (req.query.prospect) {
      const prospect = await Prospect.findOne({
        _id: req.query.prospect,
        workspace: req.workspaceId,
      })
        .populate({
          path: 'campaign',
          select: 'name targetUrls client',
          populate: { path: 'client', select: 'name domain' },
        })
        .lean();

      if (prospect) {
        const user = req.user || (await User.findById(req.user?._id).lean());
        const contactName = (prospect.contactName || '').trim();
        const firstName = contactName ? contactName.split(/\s+/)[0] : '';
        const vars = {
          first_name: firstName,
          contact_name: contactName,
          domain: prospect.domain || '',
          page_url: prospect.pageUrl || (prospect.domain ? `https://${prospect.domain}` : ''),
          target_url: prospect.campaign?.targetUrls?.[0] || '',
          client_name: prospect.campaign?.client?.name || '',
          my_name: user?.name || '',
          subject: template.subject || '',
          preheader: template.preheader || '',
          unsubscribe_url: '#unsubscribe',
        };
        for (const [k, v] of Object.entries(vars)) {
          html = html.replaceAll(`{{${k}}}`, v ?? '');
        }
      }
    } else {
      // Fill {{subject}} & {{preheader}} even when downloading raw placeholder file
      html = html
        .replaceAll('{{subject}}', template.subject || '')
        .replaceAll('{{preheader}}', template.preheader || '');
    }

    const rawSlug = (template.slug || template.name || 'email-template')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const fileName = rawSlug || 'email-template';

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}.html"`);
    res.send(html);
  } catch (err) {
    next(err);
  }
};
