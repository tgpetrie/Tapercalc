import Dexie from 'dexie';

export const TABLES = ['plans', 'routes', 'restPoints', 'clinicNotes', 'revisionHistory'];

export function createCompassDb(name = 'compass-local') {
  const db = new Dexie(name);
  db.version(1).stores({
    plans: 'id, owner, label, updatedAt',
    routes: 'id, planId, [planId+status]',
    restPoints: 'id, planId, startDate',
    clinicNotes: 'id, planId, createdAt',
    revisionHistory: 'id, planId, timestamp',
  });
  return db;
}
