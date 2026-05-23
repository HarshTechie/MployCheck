import { HydratedDocument, Schema, Types, model } from 'mongoose';

export type ActivityKind =
  | 'RECORD_VERIFIED'
  | 'RECORD_REJECTED'
  | 'RECORD_CREATED'
  | 'RECORD_UPDATED'
  | 'USER_ADDED'
  | 'USER_DISABLED'
  | 'COMMENT_ADDED';

export type ActivitySeverity = 'info' | 'success' | 'warning' | 'critical';
export type ActivityCategory = 'records' | 'users' | 'comments';

export interface IActivity {
  kind: ActivityKind;
  category: ActivityCategory;
  severity: ActivitySeverity;
  actorId: Types.ObjectId;
  targetType?: 'record' | 'user';
  targetId?: Types.ObjectId;
  targetLabel?: string;
  message: string;
  createdAt: Date;
}

export type ActivityDoc = HydratedDocument<IActivity>;

const activitySchema = new Schema<IActivity>(
  {
    kind: { type: String, required: true, index: true },
    category: { type: String, enum: ['records', 'users', 'comments'], required: true, index: true },
    severity: { type: String, enum: ['info', 'success', 'warning', 'critical'], default: 'info' },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: { type: String, enum: ['record', 'user'] },
    targetId: { type: Schema.Types.ObjectId },
    targetLabel: { type: String, maxlength: 160 },
    message: { type: String, required: true, maxlength: 280 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ createdAt: -1 });
// Auto-prune events after 90 days.
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export const Activity = model<IActivity>('Activity', activitySchema);
