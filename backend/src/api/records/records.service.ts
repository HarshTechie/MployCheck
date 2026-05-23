import { Types } from 'mongoose';

import { ROLES, RECORD_STATUS, RecordStatus, Role } from '../../config/constants';
import { Activity } from '../../models/activity.model';
import { Record as RecordModel } from '../../models/record.model';
import { User } from '../../models/user.model';
import { ApiError } from '../../utils/ApiError';
import type { CreateRecordInput, ListRecordsQuery, UpdateRecordInput } from './records.validators';

export interface PublicRecord {
  id: string;
  title: string;
  description?: string;
  category: string;
  status: string;
  ownerId: string;
  ownerName: string;
  ownerEmail?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PagedRecords {
  items: PublicRecord[];
  total: number;
  page: number;
  limit: number;
}

interface Actor {
  id: string;
  role: Role;
}

export class RecordsService {
  static async list(query: ListRecordsQuery, actor: Actor): Promise<PagedRecords> {
    const { search, status, from, to, page, limit, sort } = query;

    const filter: Record<string, unknown> = {};
    if (actor.role !== ROLES.ADMIN) {
      filter.ownerId = new Types.ObjectId(actor.id);
    }
    if (status && status !== 'ALL') filter.status = status;
    if (from || to) {
      const range: Record<string, Date> = {};
      if (from) range.$gte = new Date(from);
      if (to) range.$lte = new Date(to);
      filter.createdAt = range;
    }
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { category: rx }];
    }

    const sortSpec = parseSort(sort) ?? { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [docs, total] = await Promise.all([
      RecordModel.find(filter)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .populate({ path: 'ownerId', select: 'fullName email' }),
      RecordModel.countDocuments(filter),
    ]);

    return {
      items: docs.map((d) => toPublic(d)),
      total,
      page,
      limit,
    };
  }

  static async getById(id: string, actor: Actor): Promise<PublicRecord> {
    const doc = await RecordModel.findById(id).populate({ path: 'ownerId', select: 'fullName email' });
    if (!doc) throw ApiError.notFound('Record');
    this.assertCanAccess(doc.ownerId.toString(), actor);
    return toPublic(doc);
  }

  static async create(input: CreateRecordInput, actor: Actor): Promise<PublicRecord> {
    const ownerId = new Types.ObjectId(actor.id);
    const doc = await RecordModel.create({
      ...input,
      status: RECORD_STATUS.PENDING,
      ownerId,
    });

    await doc.populate({ path: 'ownerId', select: 'fullName email' });

    await Activity.create({
      kind: 'RECORD_CREATED',
      category: 'records',
      severity: 'info',
      actorId: ownerId,
      targetType: 'record',
      targetId: doc._id,
      targetLabel: doc.title,
      message: 'submitted a new record',
    });

    return toPublic(doc);
  }

  static async update(id: string, input: UpdateRecordInput, actor: Actor): Promise<PublicRecord> {
    const doc = await RecordModel.findById(id);
    if (!doc) throw ApiError.notFound('Record');

    const ownerIdStr = doc.ownerId.toString();
    this.assertCanAccess(ownerIdStr, actor);

    // Only admins may flip status to VERIFIED/REJECTED.
    if (input.status && input.status !== RECORD_STATUS.PENDING && actor.role !== ROLES.ADMIN) {
      throw ApiError.forbidden('Only administrators can change verification status');
    }

    // Owners can edit content fields while record is still pending.
    if (
      actor.role !== ROLES.ADMIN &&
      doc.status !== RECORD_STATUS.PENDING &&
      (input.title || input.description || input.category)
    ) {
      throw ApiError.forbidden('Cannot edit a record after it has been processed');
    }

    if (input.title) doc.title = input.title;
    if (input.description !== undefined) doc.description = input.description;
    if (input.category) doc.category = input.category;

    let activityKind: 'RECORD_VERIFIED' | 'RECORD_REJECTED' | 'RECORD_UPDATED' = 'RECORD_UPDATED';
    let severity: 'info' | 'success' | 'critical' = 'info';

    if (input.status && input.status !== doc.status) {
      doc.status = input.status as RecordStatus;
      if (input.status === RECORD_STATUS.VERIFIED) {
        doc.verifiedBy = new Types.ObjectId(actor.id);
        doc.verifiedAt = new Date();
        activityKind = 'RECORD_VERIFIED';
        severity = 'success';
      } else if (input.status === RECORD_STATUS.REJECTED) {
        doc.verifiedBy = new Types.ObjectId(actor.id);
        doc.verifiedAt = new Date();
        activityKind = 'RECORD_REJECTED';
        severity = 'critical';
      }
    }

    await doc.save();
    await doc.populate({ path: 'ownerId', select: 'fullName email' });

    await Activity.create({
      kind: activityKind,
      category: 'records',
      severity,
      actorId: new Types.ObjectId(actor.id),
      targetType: 'record',
      targetId: doc._id,
      targetLabel: doc.title,
      message:
        activityKind === 'RECORD_VERIFIED'
          ? 'verified the record'
          : activityKind === 'RECORD_REJECTED'
          ? 'rejected the record'
          : 'updated the record',
    });

    return toPublic(doc);
  }

  static async remove(id: string, actor: Actor): Promise<void> {
    const doc = await RecordModel.findById(id);
    if (!doc) throw ApiError.notFound('Record');

    // Only admins can delete; owners with PENDING records may also delete.
    const ownerIdStr = doc.ownerId.toString();
    if (actor.role !== ROLES.ADMIN && !(ownerIdStr === actor.id && doc.status === RECORD_STATUS.PENDING)) {
      throw ApiError.forbidden('Not authorized to delete this record');
    }

    await doc.deleteOne();
  }

  private static assertCanAccess(ownerId: string, actor: Actor): void {
    if (actor.role === ROLES.ADMIN) return;
    if (ownerId === actor.id) return;
    throw ApiError.forbidden('Not authorized for this record');
  }
}

function toPublic(d: any): PublicRecord {
  const owner = d.ownerId as { _id?: Types.ObjectId; toString?: () => string; fullName?: string; email?: string };
  const ownerId = owner?._id ? owner._id.toString() : String(d.ownerId);
  return {
    id: d._id.toString(),
    title: d.title,
    description: d.description,
    category: d.category,
    status: d.status,
    ownerId,
    ownerName: owner?.fullName ?? 'Unknown',
    ownerEmail: owner?.email,
    verifiedBy: d.verifiedBy?.toString(),
    verifiedAt: d.verifiedAt?.toISOString(),
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  };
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

// Force User model registration so populate() can resolve the ref.
void User;
