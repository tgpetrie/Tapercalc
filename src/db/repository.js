import { CHECK_IN_TABLES, createCompassDb, LEGACY_TABLES, seedCheckInCatalogs, TABLES } from './compassDb.js';
import { addDays, migrate, projectFuture } from '../compass/model.js';
import { normalizeStrategy, projectRoute, strategyFromCalculator } from '../compass/route.js';
import { formulationIssue } from '../compass/measurement.js';
import { checkInCatalogs, CONTEXT_TRIGGERS, DOSE_SLOT_LABELS, INTENSITIES } from '../compass/dailyCheckIn.js';

const savedIndex = row => Number(String(row.id).split(':').at(-1)) || 0;

export const SCHEMA_VERSION = 2;
export const LOCAL_OWNER = 'guest';
export const needsCloudSync = plan => !plan.syncedRevision || plan.revision !== plan.syncedRevision;
const id = () => globalThis.crypto.randomUUID();
const encoded = (value, fallback) => JSON.stringify(value ?? fallback);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const date = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const amount = value => Number.isFinite(value) && value >= 0;
const parsed = (value, validate) => {
  if (typeof value !== 'string') return false;
  try { return validate(JSON.parse(value)); } catch { return false; }
};
const stepList = value => Array.isArray(value) && value.every(step => object(step) &&
  amount(step.dose) && (date(step.date) || text(step.relative)));
const slotMap = value => value === null || (object(value) && Object.values(value).every(amount));
const medicineList = value => value === undefined || Array.isArray(value) && value.every(entry =>
  object(entry) && text(entry.name) && typeof entry.purposeOrNotes === 'string' && typeof entry.isDependenceForming === 'boolean');
const tagList = value => Array.isArray(value) && new Set(value).size === value.length && value.every(text);
const prnList = value => Array.isArray(value) && value.every(entry =>
  object(entry) && text(entry.catalogId) && text(entry.label) && (entry.doseNote === undefined || typeof entry.doseNote === 'string')) &&
  new Set(value.map(entry => entry.catalogId)).size === value.length;
const TRIGGER_IDS = new Set(CONTEXT_TRIGGERS.map(trigger => trigger.id));
const clockTime = value => typeof value === 'string' && /^\d{2}:\d{2}$/.test(value);
const triggerList = value => tagList(value) && value.every(item => TRIGGER_IDS.has(item));
const dosesTakenMap = value => object(value) && Object.entries(value).every(([slot, time]) => DOSE_SLOT_LABELS[slot] && clockTime(time));
const interdoseList = value => Array.isArray(value) && value.every(entry => object(entry) && clockTime(entry.time) &&
  (entry.after === '' || Boolean(DOSE_SLOT_LABELS[entry.after])));
const optionalJson = (value, validate) => value === undefined || parsed(value, validate);
const catalogTag = row => text(row.label) && typeof row.isCustom === 'boolean' &&
  (row.archived === undefined || typeof row.archived === 'boolean');

function cleanBackup(backup) {
  const supported = object(backup) && [1, SCHEMA_VERSION].includes(backup.schemaVersion);
  const required = backup?.schemaVersion === 1 ? LEGACY_TABLES : TABLES;
  if (!supported || required.some(name => !Array.isArray(backup[name]))) {
    throw new Error('Choose a Compass backup with schemaVersion 1 or 2.');
  }
  if (backup.schemaVersion === 1) {
    backup = { ...backup, ...seedCheckInCatalogs(backup.plans.map(row => row?.id)), dailyLogs: [] };
  }
  const knownPlans = new Set();
  const validators = {
    plans: row => {
      const snapshot = row.snapshot;
      const valid = text(row.label) && text(row.drugName) && date(snapshot?.startDate) &&
        medicineList(row.concurrentMedications) && medicineList(snapshot.concurrentMedications) &&
        object(snapshot?.journal) && Object.entries(snapshot.journal).every(([key, value]) => date(key) && object(value)) &&
        object(snapshot?.strategy) && (snapshot.dossier === undefined || object(snapshot.dossier)) && (snapshot.timeFormat === undefined || ['12h', '24h'].includes(snapshot.timeFormat)) &&
        Array.isArray(snapshot?.events) && snapshot.events.length > 0 &&
        snapshot.events.every(event => object(event) && date(event.date) && amount(event.dose)) &&
        (!snapshot.doseLog || Array.isArray(snapshot.doseLog) && snapshot.doseLog.every(entry =>
          object(entry) && date(entry.date) && text(entry.medication) && typeof entry.time === 'string' &&
          (entry.recordedAt === undefined || typeof entry.recordedAt === 'string' && Number.isFinite(Date.parse(entry.recordedAt))))) &&
        (!snapshot.routeHistory || Array.isArray(snapshot.routeHistory) && snapshot.routeHistory.every(route =>
          object(route) && object(route.strategy) && (!route.anchor || date(route.anchor.date) && amount(route.anchor.dose)))) &&
        [null, 'tablet', 'liquid', 'compounded', 'hybrid'].includes(row.formulationType);
      if (valid) knownPlans.add(row.id);
      return valid;
    },
    routes: row => ['active', 'draft'].includes(row.status) &&
      ['linear', 'proportional', 'microtaper'].includes(row.mathMode) &&
      amount(row.stepRate) && Number.isInteger(row.intervalDays) && row.intervalDays > 0 &&
      parsed(row.slotsJson, slotMap) && parsed(row.stepsJson, stepList),
    restPoints: row => date(row.startDate) && (row.endDate === null ? row.isOpenEnded : date(row.endDate) && row.endDate >= row.startDate) &&
      typeof row.isOpenEnded === 'boolean' && amount(row.holdDoseMg) && typeof row.note === 'string' &&
      parsed(row.symptomTagsJson, value => Array.isArray(value) && value.every(text)),
    clinicNotes: row => ['explorer', 'table', 'manual'].includes(row.source) && text(row.content) && text(row.createdAt),
    revisionHistory: row => ['route_edit', 'rest_point', 'route_restoration', 'step_edit'].includes(row.eventType) &&
      text(row.summary) && text(row.timestamp),
    symptomCatalog: row => catalogTag(row) && /^#[0-9a-f]{6}$/i.test(row.colorHex) && typeof row.isUrgent === 'boolean',
    dailySupportCatalog: row => catalogTag(row) && ['prn_med', 'activity'].includes(row.type),
    dailyLogs: row => row.id === row.date && date(row.date) &&
      parsed(row.symptomIdsJson, tagList) && parsed(row.activityIdsJson, tagList) && parsed(row.prnMedEntriesJson, prnList) &&
      (!row.intensity || INTENSITIES.includes(row.intensity)) &&
      (row.window === undefined || typeof row.window === 'boolean') && typeof row.note === 'string' && text(row.updatedAt) &&
      optionalJson(row.triggerIdsJson, triggerList) && optionalJson(row.dosesTakenJson, dosesTakenMap) &&
      optionalJson(row.interdoseJson, interdoseList),
  };
  for (const name of TABLES) {
    const identifiers = new Set();
    for (const row of backup[name]) {
      const key = CHECK_IN_TABLES.includes(name) ? JSON.stringify([row?.planId, row?.id]) : row?.id;
      if (!object(row) || !text(row.id) || identifiers.has(key) ||
        (name !== 'plans' && !knownPlans.has(row.planId)) || !validators[name](row)) {
        throw new Error(`This backup contains invalid ${name} records.`);
      }
      identifiers.add(key);
    }
  }
  const catalogKeys = rows => new Set(rows.map(row => JSON.stringify([row.planId, row.id])));
  const symptomKeys = catalogKeys(backup.symptomCatalog);
  const activityKeys = catalogKeys(backup.dailySupportCatalog.filter(tag => tag.type === 'activity'));
  const prnKeys = catalogKeys(backup.dailySupportCatalog.filter(tag => tag.type === 'prn_med'));
  for (const row of backup.dailyLogs) {
    const belongs = set => id => set.has(JSON.stringify([row.planId, id]));
    if (!JSON.parse(row.symptomIdsJson).every(belongs(symptomKeys)) ||
      !JSON.parse(row.activityIdsJson).every(belongs(activityKeys)) ||
      !JSON.parse(row.prnMedEntriesJson).every(entry => belongs(prnKeys)(entry.catalogId))) {
      throw new Error('This backup contains check-ins with missing catalog entries.');
    }
  }
  return backup;
}

function unpackLog({ date, symptomIdsJson, prnMedEntriesJson, activityIdsJson, intensity, note, updatedAt, window,
  triggerIdsJson, dosesTakenJson, interdoseJson }) {
  return { date, symptomIds: JSON.parse(symptomIdsJson), prnMedEntries: JSON.parse(prnMedEntriesJson),
    activityIds: JSON.parse(activityIdsJson), intensity: intensity || '', note, updatedAt,
    ...(window === undefined ? {} : { window }),
    ...(triggerIdsJson === undefined ? {} : { triggerIds: JSON.parse(triggerIdsJson) }),
    ...(dosesTakenJson === undefined ? {} : { dosesTaken: JSON.parse(dosesTakenJson) }),
    ...(interdoseJson === undefined ? {} : { interdose: JSON.parse(interdoseJson) }) };
}
const orderedCatalog = rows => rows.length ? rows.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  .map(({ planId, order, ...tag }) => tag) : undefined;

function makeRoute(planId, status, strategy, steps, timestamp) {
  const s = normalizeStrategy(strategy);
  return {
    id: `${planId}:${status}`, planId, status,
    mathMode: s.distribution === 'micro' ? 'microtaper' : s.shape === 'linear' ? 'linear' : 'proportional',
    stepRate: s.shape === 'linear' ? s.amount : s.percent,
    intervalDays: s.intervalDays,
    slotsJson: encoded(s.slots, null), stepsJson: encoded(steps, []), createdAt: timestamp,
  };
}

export function createRepository(db = createCompassDb()) {
  const related = TABLES.filter(name => name !== 'plans');
  const tables = TABLES.map(name => db[name]);
  return {
    list: owner => db.plans.where('owner').equals(owner).reverse().sortBy('updatedAt'),

    async load(owner, planId, expected) {
      return db.transaction('r', tables, async () => {
        const plan = await db.plans.get(planId);
        if (!plan || plan.owner !== owner) return null;
        if (expected && plan.revision !== expected.revision) return null;
        const [rests, notes, revisions, symptoms, supports, logs] = await Promise.all(['restPoints', 'clinicNotes', 'revisionHistory', ...CHECK_IN_TABLES]
          .map(name => db[name].where('planId').equals(planId).toArray()));
        const events = [...plan.snapshot.events, ...rests.map(rest => ({
          ...rest.event, kind: 'hold', date: rest.startDate, dose: rest.holdDoseMg,
          ...(rest.isOpenEnded ? { endsOn: rest.endDate } : {}),
          isOpenEnded: rest.isOpenEnded, symptomTags: JSON.parse(rest.symptomTagsJson), note: rest.note,
        }))].sort((a, b) => a.date.localeCompare(b.date) || (a.index ?? 0) - (b.index ?? 0));
        return migrate({ ...plan.snapshot, events, profileLabel: plan.label,
          symptomCatalog: orderedCatalog(symptoms),
          dailySupportCatalog: orderedCatalog(supports),
          dailyLogs: Object.fromEntries(logs.map(row => [row.date, unpackLog(row)])),
          concurrentMedications: plan.concurrentMedications ?? plan.snapshot.concurrentMedications,
          clinicNotes: notes.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
          // Entries saved in the same millisecond keep the order they were written in.
          revisionHistory: revisions.sort((a, b) => a.timestamp.localeCompare(b.timestamp) || savedIndex(a) - savedIndex(b)) });
      });
    },

    async save(owner, planId, state, { cloudRevision } = {}) {
      const timestamp = new Date().toISOString();
      const form = state.strategy.formulation;
      const { clinicNotes = [], revisionHistory = [], concurrentMedications = [], profileLabel, events,
        symptomCatalog, dailySupportCatalog, dailyLogs, ...snapshot } = { ...state, ...checkInCatalogs(state) };
      const ordered = events.map((event, index) => ({ ...event, index }));
      snapshot.events = ordered.filter(event => event.kind !== 'hold');
      const future = projectFuture(state);
      const routes = [];
      if (state.routePlanned) routes.push(makeRoute(planId, 'active', state.strategy, [...future.steps, ...(future.relativeSteps || [])], timestamp));
      if (state.calculatorDraft?.inputs) {
        const input = state.calculatorDraft.inputs;
        const strategy = strategyFromCalculator(input);
        const start = Number(input.start);
        const rate = strategy.shape === 'linear' ? strategy.amount : strategy.percent;
        if (Number.isInteger(strategy.intervalDays) && strategy.intervalDays > 0 && amount(rate)) {
          const steps = date(input.startDate) && input.target !== '' && !formulationIssue(strategy, start)
            ? projectRoute(start, strategy, input.startDate, null, { decimals: 3 }).steps : [];
          routes.push(makeRoute(planId, 'draft', strategy, steps, timestamp));
        }
      }
      const rests = ordered.filter(event => event.kind === 'hold').map(event => ({
        id: `${planId}:rest:${event.index}`, planId, startDate: event.date,
        endDate: event.isOpenEnded ? event.endsOn || null : addDays(event.date, event.lengthDays || 0),
        isOpenEnded: Boolean(event.isOpenEnded), holdDoseMg: event.dose,
        symptomTagsJson: encoded(event.symptomTags, []), note: event.note || '', event,
      }));
      return db.transaction('rw', tables, async () => {
        const existing = await db.plans.get(planId);
        if (existing && existing.owner !== owner) throw new Error('This profile belongs to another workspace.');
        if (cloudRevision && existing && (needsCloudSync(existing) || existing.syncedRevision === cloudRevision)) return;
        const sync = owner === LOCAL_OWNER ? {} : {
          revision: cloudRevision || id(),
          syncedRevision: cloudRevision || existing?.syncedRevision,
        };
        const oldRoutes = await db.routes.where('planId').equals(planId).toArray();
        const oldCreated = new Map(oldRoutes.map(route => [route.id, route.createdAt]));
        await Promise.all(related.map(name => db[name].where('planId').equals(planId).delete()));
        await Promise.all([
          db.plans.put({ id: planId, owner, label: profileLabel || state.medication, drugName: state.medication,
            concurrentMedications,
            formulationType: form?.type || null, concentrationMgPerMl: form?.concentration ?? null,
            syringeSizeMl: form?.syringeSize ?? null, syringeGradMl: form?.graduation ?? null,
            targetDoseMg: state.strategy.targetDose, updatedAt: timestamp, snapshot, ...sync }),
          db.routes.bulkPut(routes.map(route => ({ ...route, createdAt: oldCreated.get(route.id) ?? route.createdAt }))),
          db.restPoints.bulkPut(rests),
          db.clinicNotes.bulkPut(clinicNotes.map(note => ({ ...note, planId }))),
          db.revisionHistory.bulkPut(revisionHistory.map((entry, index) => ({ ...entry, planId, id: `${planId}:revision:${index}` }))),
          db.symptomCatalog.bulkPut(symptomCatalog.map((tag, order) => ({ ...tag, planId, order }))),
          db.dailySupportCatalog.bulkPut(dailySupportCatalog.map((tag, order) => ({ ...tag, planId, order }))),
          db.dailyLogs.bulkPut(Object.values(dailyLogs).map(log => ({
            id: log.date, planId, date: log.date, symptomIdsJson: encoded(log.symptomIds, []),
            prnMedEntriesJson: encoded(log.prnMedEntries, []), activityIdsJson: encoded(log.activityIds, []),
            intensity: log.intensity || null, note: log.note, updatedAt: log.updatedAt,
            ...(log.window === undefined ? {} : { window: log.window }),
            ...(log.triggerIds?.length ? { triggerIdsJson: encoded(log.triggerIds, []) } : {}),
            ...(log.dosesTaken && Object.keys(log.dosesTaken).length ? { dosesTakenJson: encoded(log.dosesTaken, {}) } : {}),
            ...(log.interdose?.length ? { interdoseJson: encoded(log.interdose, []) } : {}),
          }))),
        ]);
      });
    },

    async markSynced(owner, planId, savedRevision, cloudRevision) {
      await db.transaction('rw', db.plans, async () => {
        const plan = await db.plans.get(planId);
        if (plan?.owner === owner && plan.revision === savedRevision) {
          await db.plans.update(planId, { revision: cloudRevision, syncedRevision: cloudRevision });
        }
      });
    },

    async removeSyncedProfile(owner, planId, revision) {
      await db.transaction('rw', tables, async () => {
        const plan = await db.plans.get(planId);
        if (!plan || plan.owner !== owner || plan.revision !== revision || needsCloudSync(plan)) return;
        await Promise.all(related.map(name => db[name].where('planId').equals(planId).delete()));
        await db.plans.delete(planId);
      });
    },

    async erase(owner) {
      return db.transaction('rw', tables, async () => {
        const ids = await db.plans.where('owner').equals(owner).primaryKeys();
        await Promise.all(related.map(name => db[name].where('planId').anyOf(ids).delete()));
        await db.plans.bulkDelete(ids);
      });
    },

    async exportBackup(owner) {
      return db.transaction('r', tables, async () => {
        const plans = (await db.plans.where('owner').equals(owner).toArray())
          .map(({ owner, revision, syncedRevision, ...plan }) => plan);
        const ids = plans.map(plan => plan.id);
        const children = await Promise.all(related.map(name => db[name].where('planId').anyOf(ids).toArray()));
        return { schemaVersion: SCHEMA_VERSION, plans, ...Object.fromEntries(related.map((name, index) => [name, children[index]])) };
      });
    },

    async importBackup(owner, rawBackup) {
      const backup = cleanBackup(rawBackup);
      const ids = new Map(backup.plans.map(plan => [plan.id, id()]));
      await db.transaction('rw', tables, async () => {
        await db.plans.bulkAdd(backup.plans.map(({ revision, syncedRevision, ...plan }) =>
          ({ ...plan, id: ids.get(plan.id), owner, ...(owner === LOCAL_OWNER ? {} : { revision: id() }) })));
        await Promise.all(related.map(name => db[name].bulkAdd(backup[name].map(row =>
          ({ ...row, planId: ids.get(row.planId), id: name === 'routes' ? `${ids.get(row.planId)}:${row.status}`
            : CHECK_IN_TABLES.includes(name) ? row.id
              // Positional ids (plan:revision:3) move to the new plan so same-millisecond entries keep their order.
              : typeof row.id === 'string' && row.id.startsWith(`${row.planId}:`) ? `${ids.get(row.planId)}${row.id.slice(row.planId.length)}`
              : id() })))));
      });
      return [...ids.values()];
    },
  };
}

export const repository = createRepository();
