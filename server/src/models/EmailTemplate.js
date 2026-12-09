import mongoose from 'mongoose';

export const TEMPLATE_CATEGORIES = [
  'guest_post',
  'broken_link',
  'resource_page',
  'link_insertion',
  'digital_pr',
  'follow_up',
  'thank_you',
  'partnership',
  'newsletter',
  'other',
  'general',
];

export const TEMPLATE_STYLES = ['plain', 'simple_html', 'designed_html'];

const emailTemplateSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      default: null,
      index: true,
    },
    kind: {
      type: String,
      enum: ['system', 'user'],
      default: 'user',
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: TEMPLATE_CATEGORIES,
      default: 'guest_post',
    },
    // Preserved alias so existing clients & queries reading campaignType remain compatible
    campaignType: {
      type: String,
      enum: TEMPLATE_CATEGORIES,
      default: 'guest_post',
    },
    style: {
      type: String,
      enum: TEMPLATE_STYLES,
      default: 'plain',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    preheader: {
      type: String,
      trim: true,
      default: '',
    },
    html: {
      type: String,
      default: '',
    },
    text: {
      type: String,
      default: '',
    },
    // Legacy plain-text body field preserved for seamless migration of old templates
    body: {
      type: String,
      default: '',
    },
    basedOn: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EmailTemplate',
      default: null,
    },
    stats: {
      used: {
        type: Number,
        default: 0,
        min: 0,
      },
      replied: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
  },
  { timestamps: true }
);

emailTemplateSchema.pre('save', function syncLegacyAndCategoryFields(next) {
  if (!this.category && this.campaignType) {
    this.category = this.campaignType;
  } else if (this.category) {
    this.campaignType = this.category;
  }
  if (!this.text && this.body) {
    this.text = this.body;
  } else if (this.text && !this.body) {
    this.body = this.text;
  }
  next();
});

emailTemplateSchema.index({ kind: 1, slug: 1 });
emailTemplateSchema.index({ workspace: 1, name: 1 });
emailTemplateSchema.index({ workspace: 1, category: 1 });

export default mongoose.model('EmailTemplate', emailTemplateSchema);
