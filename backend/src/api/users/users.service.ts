import { Types } from 'mongoose';

import { Activity } from '../../models/activity.model';
import { PublicUser, User } from '../../models/user.model';
import { ApiError } from '../../utils/ApiError';
import { hashPassword } from '../../utils/password';
import type { CreateUserInput, ListUsersQuery, UpdateUserInput } from './users.validators';

export interface PagedUsers {
  items: PublicUser[];
  total: number;
  page: number;
  limit: number;
}

export class UsersService {
  static async list(query: ListUsersQuery): Promise<PagedUsers> {
    const { search, role, status, page, limit, sort } = query;

    const filter: Record<string, unknown> = { isDeleted: false };
    if (role) filter.role = role;
    if (status) filter.status = status;

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ fullName: rx }, { userId: rx }, { email: rx }];
    }

    const sortSpec = parseSort(sort) ?? { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      User.find(filter).sort(sortSpec).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return {
      items: docs.map((d) => d.toPublicJSON()),
      total,
      page,
      limit,
    };
  }

  static async getById(id: string): Promise<PublicUser> {
    const doc = await User.findOne({ _id: id, isDeleted: false });
    if (!doc) throw ApiError.notFound('User');
    return doc.toPublicJSON();
  }

  static async create(input: CreateUserInput, actorId: string): Promise<PublicUser> {
    const dupe = await User.findOne({
      $or: [{ userId: input.userId }, { email: input.email }],
    }).lean();
    if (dupe) throw ApiError.conflict('A user with this ID or email already exists');

    const passwordHash = await hashPassword(input.password);
    const doc = await User.create({
      userId: input.userId,
      email: input.email,
      fullName: input.fullName,
      role: input.role,
      status: input.status ?? 'ACTIVE',
      avatarUrl: input.avatarUrl,
      passwordHash,
      isDeleted: false,
      createdBy: new Types.ObjectId(actorId),
    });

    await Activity.create({
      kind: 'USER_ADDED',
      category: 'users',
      severity: 'info',
      actorId: new Types.ObjectId(actorId),
      targetType: 'user',
      targetId: doc._id,
      targetLabel: doc.fullName,
      message: `added a new ${doc.role.toLowerCase()}`,
    });

    return doc.toPublicJSON();
  }

  static async update(id: string, input: UpdateUserInput, actorId: string): Promise<PublicUser> {
    const doc = await User.findOne({ _id: id, isDeleted: false });
    if (!doc) throw ApiError.notFound('User');

    if (input.email && input.email !== doc.email) {
      const taken = await User.exists({ email: input.email, _id: { $ne: doc._id } });
      if (taken) throw ApiError.conflict('Email already in use');
    }

    Object.assign(doc, input);
    await doc.save();

    if (input.status === 'INACTIVE') {
      await Activity.create({
        kind: 'USER_DISABLED',
        category: 'users',
        severity: 'warning',
        actorId: new Types.ObjectId(actorId),
        targetType: 'user',
        targetId: doc._id,
        targetLabel: doc.fullName,
        message: 'disabled an account',
      });
    }

    return doc.toPublicJSON();
  }

  /** Soft-delete — `isDeleted=true`. Hard delete is reserved for compliance flows. */
  static async remove(id: string, actorId: string): Promise<void> {
    const doc = await User.findOne({ _id: id, isDeleted: false });
    if (!doc) throw ApiError.notFound('User');
    if (doc._id.toString() === actorId) {
      throw ApiError.badRequest('You cannot delete your own account');
    }

    doc.isDeleted = true;
    doc.status = 'INACTIVE';
    await doc.save();
  }
}

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseSort(input?: string): Record<string, 1 | -1> | null {
  if (!input) return null;
  const out: Record<string, 1 | -1> = {};
  for (const part of input.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith('-')) out[trimmed.slice(1)] = -1;
    else out[trimmed] = 1;
  }
  return Object.keys(out).length ? out : null;
}
