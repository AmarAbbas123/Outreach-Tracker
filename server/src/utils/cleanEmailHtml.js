import sanitizeHtml from 'sanitize-html';

const EMAIL_TAGS = [
  ...sanitizeHtml.defaults.allowedTags,
  'html',
  'head',
  'meta',
  'title',
  'style',
  'body',
  'img',
  'center',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'span',
  'div',
  'h1',
  'h2',
  'h3',
];

export const cleanEmailHtml = (html = '') => {
  if (!html) return '';
  return sanitizeHtml(html, {
    allowedTags: EMAIL_TAGS,
    allowedAttributes: {
      '*': [
        'style',
        'class',
        'align',
        'valign',
        'width',
        'height',
        'bgcolor',
        'border',
        'cellpadding',
        'cellspacing',
        'role',
        'lang',
        'dir',
      ],
      a: ['href', 'target', 'title'],
      img: ['src', 'alt', 'width', 'height'],
      meta: ['charset', 'name', 'content'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowProtocolRelative: false,
    allowVulnerableTags: true,
  });
};

export default cleanEmailHtml;
