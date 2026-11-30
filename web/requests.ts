import { api } from './api';
import { copy } from './copy';
import type { Invitation } from '../shared/types';

export type RequestView = {
  request: string;
  date: string;
  start: number;
  end: number;
  selected: string;
  location: string;
  radius: number;
  status: string;
  reason: string;
};

/** Requests still in play: waiting for matching or matched into a group. */
export const isOpen = (r: RequestView) => r.status === 'PENDING' || r.status === 'MATCHED';

/** The user's requests (newest first) and the dates whose matching has already run. */
export async function loadRequests() {
  const pool = await api<{ pool: { requests: string }; closed: { dates: string } }>('/requests/mine');
  return {
    requests: JSON.parse(pool.pool.requests) as RequestView[],
    closed: JSON.parse(pool.closed.dates) as string[],
  };
}

export async function activeInvitationCount() {
  const { inbox } = await api<{ inbox: { invitations: string } }>('/invitations/mine');
  return (JSON.parse(inbox.invitations) as Invitation[]).filter(i => i.active).length;
}

/** Admin data, or null for anyone who is not an admin. */
export async function loadAdminEvents() {
  try {
    const result = await api<{ admin: { events: string } }>('/admin/events');
    return JSON.parse(result.admin.events) as Array<{ event: string; title: string; status: string }>;
  } catch {
    return null;
  }
}

export function pretty(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function clock(time: number) {
  return new Date(time).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/New_York',
  });
}

export function unmatchedMessage(r: RequestView) {
  const reasons = copy.request.unmatched;
  return (reasons[r.reason] ?? reasons.other)(pretty(r.date));
}
