import { HydratedDocument, Schema, Types, model } from 'mongoose';

export interface IRefreshToken {
  userId: Types.ObjectId;
  tokenHash: string;
  userAgent?: string;
  ip?: string;
  expiresAt: Date;
  revokedAt?: Date;
  replacedById?: Types.ObjectId;
  createdAt: Date;
}

export type RefreshTokenDoc = HydratedDocument<IRefreshToken>;

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    userAgent: String,
    ip: String,
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date },
    replacedById: { type: Schema.Types.ObjectId, ref: 'RefreshToken' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// Mongo TTL — auto-prune expired records.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshToken = model<IRefreshToken>('RefreshToken', refreshTokenSchema);
