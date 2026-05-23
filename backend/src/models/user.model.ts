import { HydratedDocument, Schema, Types, model } from 'mongoose';

import {
  ROLE_VALUES,
  Role,
  USER_STATUS,
  UserStatus,
} from '../config/constants';
import { verifyPassword } from '../utils/password';

export interface IUser {
  userId: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  status: UserStatus;
  avatarUrl?: string;
  lastLoginAt?: Date;
  isDeleted: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMethods {
  comparePassword(plain: string): Promise<boolean>;
  toPublicJSON(): PublicUser;
}

export type UserDoc = HydratedDocument<IUser, IUserMethods>;

export interface PublicUser {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  status: UserStatus;
  avatarUrl?: string;
  lastLoginAt?: string;
  createdAt: string;
}

// Schema typed as <DocType, Model, Methods>. We use `any` for the model
// slot so we don't have to satisfy Mongoose 8's 7-parameter `Model<...>`
// generic — schema-driven inference handles the rest.
const userSchema = new Schema<IUser, any, IUserMethods>(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 32,
      match: /^[a-zA-Z0-9._-]{3,32}$/,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: { type: String, required: true, select: false },
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    role: { type: String, enum: ROLE_VALUES, required: true, index: true },
    status: { type: String, enum: Object.values(USER_STATUS), default: USER_STATUS.ACTIVE, index: true },
    avatarUrl: { type: String },
    lastLoginAt: { type: Date },
    isDeleted: { type: Boolean, default: false, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

userSchema.index({ fullName: 'text', userId: 'text', email: 'text' });
userSchema.index({ role: 1, status: 1 });

userSchema.method('comparePassword', function (this: UserDoc, plain: string): Promise<boolean> {
  return verifyPassword(plain, this.passwordHash);
});

userSchema.method('toPublicJSON', function (this: UserDoc): PublicUser {
  return {
    id: this._id.toString(),
    userId: this.userId,
    email: this.email,
    fullName: this.fullName,
    role: this.role,
    status: this.status,
    avatarUrl: this.avatarUrl,
    lastLoginAt: this.lastLoginAt?.toISOString(),
    createdAt: this.createdAt.toISOString(),
  };
});

export const User = model('User', userSchema);
