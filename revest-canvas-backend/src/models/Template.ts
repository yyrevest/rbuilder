import { Schema, model, Document } from 'mongoose';

export interface IComponent {
  [key: string]: any;
}

export interface IPageData {
  page: number;
  components: IComponent[] | Record<string, IComponent>;
}

export interface ITemplate extends Document {
  template_name: string;
  template_id: string;
  data: IPageData[];
  createdAt: Date;
  updatedAt: Date;
}

// Page data schema - components can be either array or object
const PageDataSchema = new Schema({
  page: { type: Number, required: [true, 'Page number is required'], min: [1, 'Page number must be at least 1'] },
  components: {
    type: Schema.Types.Mixed,
    required: [true, 'Components is required'],
    default: {},
    validate: {
      validator: function(components: any) {
        // Allow both array and object formats
        return Array.isArray(components) || (typeof components === 'object' && components !== null);
      },
      message: 'Components must be either an array or an object'
    }
  }
}, { _id: false });

const TemplateSchema = new Schema<ITemplate>(
  {
    template_name: { type: String, required: [true, 'Template name is required'], minlength: [1, 'Template name must be at least 1 character long'], maxlength: [120, 'Template name cannot exceed 120 characters'], trim: true },
    template_id: { type: String, required: [true, 'Template ID is required'], unique: true },
    data: { type: [PageDataSchema], required: [true, 'Data array is required'], default: [] }
  },
  {
    timestamps: true,
    toJSON: {
      transform: function(_doc: any, ret: any) {
        ret.id = ret._id;
        if (ret.__v !== undefined) {
          delete ret.__v;
        }
        return ret;
      },
    },
  }
);

// Create indexes
TemplateSchema.index({ template_name: 1 }, { unique: true });
TemplateSchema.index({ template_id: 1 }, { unique: true });
TemplateSchema.index({ updatedAt: -1 });

// Pre-save middleware to ensure unique constraint
TemplateSchema.pre('save', async function(next) {
  if (this.isModified('template_name') || this.isModified('template_id')) {
    const TemplateModel = this.constructor as any;

    // Check template_name uniqueness
    if (this.isModified('template_name')) {
      const existingName = await TemplateModel.findOne({
        template_name: this.template_name,
        _id: { $ne: this._id },
      });

      if (existingName) {
        const error = new Error(`Template with name '${this.template_name}' already exists`);
        return next(error);
      }
    }

    // Check template_id uniqueness
    if (this.isModified('template_id')) {
      const existingId = await TemplateModel.findOne({
        template_id: this.template_id,
        _id: { $ne: this._id },
      });

      if (existingId) {
        const error = new Error(`Template with ID '${this.template_id}' already exists`);
        return next(error);
      }
    }
  }
  next();
});

export default model<ITemplate>('Template', TemplateSchema);
