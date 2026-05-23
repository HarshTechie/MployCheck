export type RecordStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface VerificationRecord {
  id: string;
  title: string;
  category: string;
  status: RecordStatus;
  ownerId: string;
  ownerName: string;
  ownerEmail?: string;
  verifiedBy?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecordsQuery {
  search?: string;
  status?: RecordStatus | 'ALL';
  page: number;
  limit: number;
  sort?: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
