/* eslint-disable no-console */
import { Types } from 'mongoose';

import { ROLES, RECORD_STATUS_VALUES, USER_STATUS } from '../config/constants';
import { connectDb, disconnectDb } from '../config/db';
import { Activity } from '../models/activity.model';
import { Record as RecordModel, RecordDoc } from '../models/record.model';
import { RefreshToken } from '../models/refreshToken.model';
import { User, UserDoc } from '../models/user.model';
import { hashPassword } from '../utils/password';

const SEED_USERS = [
  {
    userId: 'admin',
    email: 'admin@verifyflow.dev',
    fullName: 'Site Administrator',
    role: ROLES.ADMIN,
    password: 'Admin123!',
  },
  {
    userId: 'neha.k',
    email: 'neha.k@verifyflow.dev',
    fullName: 'Neha Kumar',
    role: ROLES.USER,
    password: 'Neha1234!',
  },
  {
    userId: 'raj.m',
    email: 'raj.m@verifyflow.dev',
    fullName: 'Raj Mehta',
    role: ROLES.USER,
    password: 'Raj12345!',
  },
  {
    userId: 'priya.s',
    email: 'priya.s@verifyflow.dev',
    fullName: 'Priya Shah',
    role: ROLES.USER,
    password: 'Priya123!',
  },
];

const CATEGORIES = [
  'KYC',
  'Address Proof',
  'Income Verification',
  'Employment History',
  'Education',
  'Reference Check',
];

const TITLES = [
  'Passport scan',
  'Aadhaar verification',
  'PAN card check',
  'Utility bill upload',
  'Form-16 review',
  'Bank statement audit',
  'Employer reference',
  'Degree certificate',
  'Internship letter',
  'Salary slip',
  'Rental agreement',
  'Driving license',
];

function randomItem<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomDateWithin(daysBack: number): Date {
  const now = Date.now();
  return new Date(now - Math.floor(Math.random() * daysBack * 86_400_000));
}

async function wipe(): Promise<void> {
  await Promise.all([
    User.deleteMany({}),
    RecordModel.deleteMany({}),
    Activity.deleteMany({}),
    RefreshToken.deleteMany({}),
  ]);
}

async function seedUsers(): Promise<{ admin: { _id: Types.ObjectId }; users: Array<{ _id: Types.ObjectId; fullName: string; role: string }> }> {
  const docs = [];
  for (const u of SEED_USERS) {
    const passwordHash = await hashPassword(u.password);
    docs.push({
      userId: u.userId,
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      status: USER_STATUS.ACTIVE,
      passwordHash,
      isDeleted: false,
    });
  }
  const created = (await User.insertMany(docs)) as unknown as UserDoc[];
  const admin = created.find((u: UserDoc) => u.role === ROLES.ADMIN)!;
  const users = created.map((u: UserDoc) => ({ _id: u._id, fullName: u.fullName, role: u.role }));
  return { admin, users };
}

async function seedRecords(owners: Array<{ _id: Types.ObjectId }>): Promise<Array<{ _id: Types.ObjectId; title: string; status: string; ownerId: Types.ObjectId }>> {
  const docs = Array.from({ length: 32 }, () => {
    const status = randomItem(RECORD_STATUS_VALUES);
    const owner = randomItem(owners);
    return {
      title: randomItem(TITLES),
      category: randomItem(CATEGORIES),
      status,
      ownerId: owner._id,
      createdAt: randomDateWithin(30),
      updatedAt: randomDateWithin(7),
      ...(status === 'VERIFIED' ? { verifiedAt: randomDateWithin(5) } : {}),
    };
  });
  const created = (await RecordModel.insertMany(docs)) as unknown as RecordDoc[];
  return created.map((d: RecordDoc) => ({ _id: d._id, title: d.title, status: d.status, ownerId: d.ownerId }));
}

async function seedActivity(
  admin: { _id: Types.ObjectId },
  users: Array<{ _id: Types.ObjectId; fullName: string }>,
  records: Array<{ _id: Types.ObjectId; title: string; status: string; ownerId: Types.ObjectId }>,
): Promise<void> {
  const events = [];

  // Per-record events
  for (const r of records.slice(0, 14)) {
    const actor = users.find((u) => u._id.equals(r.ownerId)) ?? users[0];
    const created = new Date(Date.now() - Math.floor(Math.random() * 6 * 3600 * 1000));
    events.push({
      kind: 'RECORD_CREATED',
      category: 'records',
      severity: 'info',
      actorId: actor._id,
      targetType: 'record',
      targetId: r._id,
      targetLabel: r.title,
      message: 'submitted a new record',
      createdAt: created,
    });
    if (r.status === 'VERIFIED') {
      events.push({
        kind: 'RECORD_VERIFIED',
        category: 'records',
        severity: 'success',
        actorId: admin._id,
        targetType: 'record',
        targetId: r._id,
        targetLabel: r.title,
        message: 'verified the record',
        createdAt: new Date(created.getTime() + 30 * 60_000),
      });
    } else if (r.status === 'REJECTED') {
      events.push({
        kind: 'RECORD_REJECTED',
        category: 'records',
        severity: 'critical',
        actorId: admin._id,
        targetType: 'record',
        targetId: r._id,
        targetLabel: r.title,
        message: 'rejected the record',
        createdAt: new Date(created.getTime() + 30 * 60_000),
      });
    }
  }

  // User events
  for (const u of users.slice(1, 4)) {
    events.push({
      kind: 'USER_ADDED',
      category: 'users',
      severity: 'info',
      actorId: admin._id,
      targetType: 'user',
      targetId: u._id,
      targetLabel: u.fullName,
      message: 'added a new user',
      createdAt: new Date(Date.now() - Math.random() * 5 * 86_400_000),
    });
  }

  await Activity.insertMany(events);
}

async function main(): Promise<void> {
  await connectDb();
  console.log('[seed] wiping existing data…');
  await wipe();

  console.log('[seed] inserting users…');
  const { admin, users } = await seedUsers();

  console.log('[seed] inserting records…');
  const records = await seedRecords(users);

  console.log('[seed] inserting activity feed…');
  await seedActivity(admin, users, records);

  console.log('\n[seed] done. Credentials:');
  for (const u of SEED_USERS) {
    console.log(`  ${u.role.padEnd(5)}  userId=${u.userId.padEnd(8)}  password=${u.password}`);
  }
  console.log('');

  await disconnectDb();
}

main().catch(async (err) => {
  console.error('[seed] failed:', err);
  await disconnectDb().catch(() => undefined);
  process.exit(1);
});
