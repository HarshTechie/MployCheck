export type ActivitySeverity = 'info' | 'success' | 'warning' | 'critical';

export type ActivityKind =
  | 'RECORD_VERIFIED'
  | 'RECORD_REJECTED'
  | 'RECORD_CREATED'
  | 'RECORD_UPDATED'
  | 'USER_ADDED'
  | 'USER_DISABLED'
  | 'COMMENT_ADDED';

export type ActivityCategory = 'records' | 'users' | 'comments';

export interface ActivityActor {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface ActivityTarget {
  type: 'record' | 'user';
  id: string;
  label: string;
}

export interface ActivityEvent {
  id: string;
  kind: ActivityKind;
  category: ActivityCategory;
  severity: ActivitySeverity;
  actor: ActivityActor;
  target?: ActivityTarget;
  message: string;
  createdAt: string;
}

/** Maps each kind to the icon + tone used in the UI. */
export const ACTIVITY_VISUALS: Record<
  ActivityKind,
  { icon: string; severity: ActivitySeverity; category: ActivityCategory }
> = {
  RECORD_VERIFIED: { icon: 'task_alt',         severity: 'success',  category: 'records'  },
  RECORD_REJECTED: { icon: 'cancel',           severity: 'critical', category: 'records'  },
  RECORD_CREATED:  { icon: 'note_add',         severity: 'info',     category: 'records'  },
  RECORD_UPDATED:  { icon: 'edit_note',        severity: 'info',     category: 'records'  },
  USER_ADDED:      { icon: 'person_add',       severity: 'info',     category: 'users'    },
  USER_DISABLED:   { icon: 'person_off',       severity: 'warning',  category: 'users'    },
  COMMENT_ADDED:   { icon: 'chat_bubble_outline', severity: 'info',  category: 'comments' },
};
