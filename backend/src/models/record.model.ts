import { HydratedDocument, Schema, Types, model } from 'mongoose';

import { RECORD_STATUS_VALUES, RecordStatus } from '../config/constants';

export interface IRecord {
  title: string;
  description?: string;
  category: string;
  status: RecordStatus;
  ownerId: Types.ObjectId;
  metadata?: Record<string, unknown>;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type RecordDoc = HydratedDocument<IRecord>;

const recordSchema = new Schema<IRecord>(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 },
    category: { type: String, required: true, trim: true, maxlength: 60, index: true },
    status: { type: String, enum: RECORD_STATUS_VALUES, default: 'PENDING', index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    metadata: { type: Schema.Types.Mixed },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

recordSchema.index({ title: 'text', description: 'text', category: 'text' });
recordSchema.index({ status: 1, createdAt: -1 });
recordSchema.index({ ownerId: 1, createdAt: -1 });

export const Record = model<IRecord>('Record', recordSchema);
