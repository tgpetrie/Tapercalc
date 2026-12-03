import Dexie from 'dexie';
import { CORE_SYMPTOMS, STARTER_ACTIVITIES } from '../compass/dailyCheckIn.js';

export const LEGACY_TABLES = ['plans', 'routes', 'restPoints', 'clinicNotes', 'revisionHistory'];
export const CHECK_IN_TABLES = ['symptomCatalog', 'dailySupportCatalog', 'dailyLogs'];
export const TABLES = [...LEGACY_TABLES, ...CHECK_IN_TABLES];

export function seedCheckInCatalogs(planIds) {
  return {
    symptomCatalog: planIds.flatMap(planId => CORE_SYMPTOMS.map((tag, order) => ({ ...tag, planId, order }))),
    dailySupportCatalog: planIds.flatMap(planId => STARTER_ACTIVITIES.map((tag, order) => ({ ...tag, planId, order }))),
  };
}

export function createCompassDb(name = 'compass-local') {
  const db = new Dexie(name);
  db.version(1).stores({
    plans: 'id, owner, label, updatedAt',
    routes: 'id, planId, [planId+status]',
    restPoints: 'id, planId, startDate',
    clinicNotes: 'id, planId, createdAt',
    revisionHistory: 'id, planId, timestamp',
  });
  db.version(2).stores({
    symptomCatalog: '[planId+id], planId',
    dailySupportCatalog: '[planId+id], planId',
    dailyLogs: '[planId+id], planId, date',
  }).upgrade(async transaction => {
    const seeded = seedCheckInCatalogs(await transaction.table('plans').toCollection().primaryKeys());
    await Promise.all(Object.entries(seeded).map(([name, rows]) => transaction.table(name).bulkAdd(rows)));
  });
  return db;
}
