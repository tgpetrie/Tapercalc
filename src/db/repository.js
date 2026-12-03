import { createCompassDb, TABLES } from './compassDb.js';
import { addDays, migrate, projectFuture } from '../compass/model.js';
import { normalizeStrategy, projectRoute, strategyFromCalculator } from '../compass/route.js';
import { formulationIssue } from '../compass/measurement.js';

export const SCHEMA_VERSION = 1;
export const LOCAL_OWNER = 'guest';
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

function cleanBackup(backup) {
  if (!object(backup) || backup.schemaVersion !== SCHEMA_VERSION || TABLES.some(name => !Array.isArray(backup[name]))) {
    throw new Error('Choose a Compass backup with schemaVersion 1.');
  }
  const knownPlans = new Set();
  const validators = {
    plans: row => {
      const snapshot = row.snapshot;
      const valid = text(row.label) && text(row.drugName) && date(snapshot?.startDate) &&
        medicineList(row.concurrentMedications) && medicineList(snapshot.concurrentMedications) &&
        object(snapshot?.journal) && Object.entries(snapshot.journal).every(([key, value]) => date(key) && object(value)) &&
        object(snapshot?.strategy) && Array.isArray(snapshot?.events) && snapshot.events.length > 0 &&
        snapshot.events.every(event => object(event) && date(event.date) && amount(event.dose)) &&
        (!snapshot.doseLog || Array.isArray(snapshot.doseLog) && snapshot.doseLog.every(entry =>
          object(entry) && date(entry.date) && text(entry.medication) && typeof entry.time === 'string')) &&
        (!snapshot.routeHistory || Array.isArray(snapshot.routeHistory) && snapshot.routeHistory.every(route =>
          object(route) && object(route.strategy) && (!route.anchor || date(route.anchor.date) && amount(route.anchor.dose)))) &&
        [null, 'tablet', 'liquid', 'compounded'].includes(row.formulationType);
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
    revisionHistory: row => ['route_edit', 'rest_point', 'route_restoration'].includes(row.eventType) &&
      text(row.summary) && text(row.timestamp),
  };
  for (const name of TABLES) {
    const identifiers = new Set();
    for (const row of backup[name]) {
      if (!object(row) || !text(row.id) || identifiers.has(row.id) ||
        (name !== 'plans' && !knownPlans.has(row.planId)) || !validators[name](row)) {
        throw new Error(`This backup contains invalid ${name} records.`);
      }
      identifiers.add(row.id);
    }
  }
}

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

    async load(owner, planId) {
      return db.transaction('r', tables, async () => {
        const plan = await db.plans.get(planId);
        if (!plan || plan.owner !== owner) return null;
        const [rests, notes, revisions] = await Promise.all(['restPoints', 'clinicNotes', 'revisionHistory']
          .map(name => db[name].where('planId').equals(planId).toArray()));
        const events = [...plan.snapshot.events, ...rests.map(rest => ({
          ...rest.event, kind: 'hold', date: rest.startDate, dose: rest.holdDoseMg,
          ...(rest.isOpenEnded ? { endsOn: rest.endDate } : {}),
          isOpenEnded: rest.isOpenEnded, symptomTags: JSON.parse(rest.symptomTagsJson), note: rest.note,
        }))].sort((a, b) => a.date.localeCompare(b.date) || (a.index ?? 0) - (b.index ?? 0));
        return migrate({ ...plan.snapshot, events, profileLabel: plan.label,
          concurrentMedications: plan.concurrentMedications ?? plan.snapshot.concurrentMedications,
          clinicNotes: notes.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
          revisionHistory: revisions.sort((a, b) => a.timestamp.localeCompare(b.timestamp)) });
      });
    },

    async save(owner, planId, state) {
      const timestamp = new Date().toISOString();
      const form = state.strategy.formulation;
      const { clinicNotes = [], revisionHistory = [], concurrentMedications = [], profileLabel, events, ...snapshot } = state;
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
        const oldRoutes = await db.routes.where('planId').equals(planId).toArray();
        const oldCreated = new Map(oldRoutes.map(route => [route.id, route.createdAt]));
        await Promise.all(related.map(name => db[name].where('planId').equals(planId).delete()));
        await Promise.all([
          db.plans.put({ id: planId, owner, label: profileLabel || state.medication, drugName: state.medication,
            concurrentMedications,
            formulationType: form?.type || null, concentrationMgPerMl: form?.concentration ?? null,
            syringeSizeMl: form?.syringeSize ?? null, syringeGradMl: form?.graduation ?? null,
            targetDoseMg: state.strategy.targetDose, updatedAt: timestamp, snapshot }),
          db.routes.bulkPut(routes.map(route => ({ ...route, createdAt: oldCreated.get(route.id) ?? route.createdAt }))),
          db.restPoints.bulkPut(rests),
          db.clinicNotes.bulkPut(clinicNotes.map(note => ({ ...note, planId }))),
          db.revisionHistory.bulkPut(revisionHistory.map((entry, index) => ({ ...entry, planId, id: `${planId}:revision:${index}` }))),
        ]);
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
        const plans = (await db.plans.where('owner').equals(owner).toArray()).map(({ owner, ...plan }) => plan);
        const ids = plans.map(plan => plan.id);
        const children = await Promise.all(related.map(name => db[name].where('planId').anyOf(ids).toArray()));
        return { schemaVersion: SCHEMA_VERSION, plans, ...Object.fromEntries(related.map((name, index) => [name, children[index]])) };
      });
    },

    async importBackup(owner, backup) {
      cleanBackup(backup);
      const ids = new Map(backup.plans.map(plan => [plan.id, id()]));
      await db.transaction('rw', tables, async () => {
        await db.plans.bulkAdd(backup.plans.map(plan => ({ ...plan, id: ids.get(plan.id), owner })));
        await Promise.all(related.map(name => db[name].bulkAdd(backup[name].map(row =>
          ({ ...row, planId: ids.get(row.planId), id: name === 'routes' ? `${ids.get(row.planId)}:${row.status}` : id() })))));
      });
      return [...ids.values()];
    },
  };
}

export const repository = createRepository();
