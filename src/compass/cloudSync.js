import { listCloudProfiles, loadCloudState, saveCloudProfile } from './auth.js';
import { migrate } from './model.js';
import { needsCloudSync, repository } from '../db/repository.js';

const jobs = new Map();

// Share the same queue for pulls, writes and erasure. Web Locks extend it to other tabs.
export function withCloudWorkspace(owner, operation) {
  const previous = jobs.get(owner) || Promise.resolve();
  const run = previous.catch(() => {}).then(() => navigator.locks
    ? navigator.locks.request(`compass-cloud:${owner}`, operation)
    : operation());
  jobs.set(owner, run);
  return run.finally(() => {
    if (jobs.get(owner) === run) jobs.delete(owner);
  });
}

export async function downloadProfiles(owner, isCurrent) {
  if (!isCurrent()) return;
  const local = await repository.list(owner);
  const remote = await listCloudProfiles(owner);
  if (!isCurrent()) return;
  const remoteIds = new Set(remote.map(row => row.profile_id));
  for (const row of remote) {
    if (!isCurrent()) return;
    await repository.save(owner, row.profile_id, migrate(row.state), { cloudRevision: row.revision });
  }
  for (const plan of local) {
    if (!isCurrent()) return;
    if (!remoteIds.has(plan.id) && !needsCloudSync(plan)) {
      await repository.removeSyncedProfile(owner, plan.id, plan.revision);
    }
  }
  if (!local.length && !remote.length) {
    // Older clients used one row per user for both routes and shared snapshots.
    const legacy = await loadCloudState(owner);
    if (legacy && isCurrent()) await repository.save(owner, owner, migrate(legacy));
  }
}

export async function uploadProfiles(owner, isCurrent) {
  if (!isCurrent()) return;
  for (const plan of await repository.list(owner)) {
    if (!isCurrent()) return;
    if (!needsCloudSync(plan)) continue;
    const state = await repository.load(owner, plan.id, { revision: plan.revision });
    if (!state || !isCurrent()) continue;
    const revision = plan.revision || crypto.randomUUID();
    await saveCloudProfile(owner, plan.id, revision, state);
    await repository.markSynced(owner, plan.id, plan.revision, revision);
  }
}
