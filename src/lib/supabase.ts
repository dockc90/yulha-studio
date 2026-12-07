import { ShortsProject } from '../types';

/**
 * Cloud sync client for Yulha Studio.
 * All persistence now goes through /api/projects backed by Cloudflare D1 (yulha-studio-db).
 * Existing function names are preserved for backward compatibility across UI components.
 */

export const isSupabaseConfigured = (): boolean => true;

export const supabase = null;

export function toValidUUID(id: string): string {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (uuidRegex.test(id)) return id;

  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return `a1b2c3d4-e5f6-4a7b-8c9d-${hex.padEnd(12, '0').slice(0, 12)}`;
}

// 1. Fetch saved projects from server (Cloudflare D1)
export async function fetchProjectsFromSupabase(): Promise<ShortsProject[] | null> {
  try {
    const res = await fetch('/api/projects');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.projects)) {
        return data.projects;
      }
    }
  } catch (e) {
    console.warn('Failed to fetch projects from /api/projects:', e);
  }
  return null;
}

// 2. Save/Sync project to server (Cloudflare D1)
export async function saveProjectToSupabase(
  project: ShortsProject,
  syncCodeOverride?: string
): Promise<boolean> {
  try {
    const activeSyncCode =
      syncCodeOverride ||
      (typeof window !== 'undefined' ? localStorage.getItem('untold_paired_sync_code') : null);
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...project,
        sync_code: activeSyncCode || undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      return Boolean(data.success);
    }
  } catch (e) {
    console.warn('Failed to save project to /api/projects:', e);
  }
  return false;
}

// 3. Delete project from server (Cloudflare D1)
export async function deleteProjectFromSupabase(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/projects?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch (e) {
    console.warn('Failed to delete project from /api/projects:', e);
  }
  return false;
}

// 4. Create 6-digit Sync Code for Mobile <-> PC instant sync (persisted in Cloudflare D1)
export async function createSyncCodeOnServer(projects: ShortsProject[]): Promise<string | null> {
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_sync_code', projects }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.syncCode || null;
    }
  } catch (e) {
    console.warn('createSyncCodeOnServer error:', e);
  }
  return null;
}

// 5. Fetch projects by 6-digit Sync Code (from Cloudflare D1)
export async function fetchProjectsBySyncCode(code: string): Promise<ShortsProject[] | null> {
  try {
    const res = await fetch(`/api/projects?sync_code=${encodeURIComponent(code)}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.projects)) {
        return data.projects;
      }
    }
  } catch (e) {
    console.warn('fetchProjectsBySyncCode error:', e);
  }
  return null;
}

// 6. Cloud Draft Auto-Save (persisted in Cloudflare D1)
export async function saveDraftToServer(project: ShortsProject): Promise<boolean> {
  try {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'draft', project }),
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

// 7. Fetch active draft from server (from Cloudflare D1)
export async function fetchDraftFromServer(): Promise<ShortsProject | null> {
  try {
    const res = await fetch('/api/projects?type=draft');
    if (res.ok) {
      const data = await res.json();
      return data.draft || null;
    }
  } catch (e) {
    return null;
  }
  return null;
}
