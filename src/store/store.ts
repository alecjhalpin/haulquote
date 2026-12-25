import { create } from 'zustand';
import { emptyLoad } from '../core/catalog';
import type { Actuals, Business, Customer, Job, JobStatus, Load, LostReason, Rates, Signature, Truck } from '../core/types';
import { newId } from '../lib/id';
import { db } from './db';
import {
  FREE_QUOTES, makeBackup, readBackup, readJob, readLoad, readSettings,
  type Draft, type Settings,
} from './schema';

const SETTINGS = 'settings';
const DRAFT = 'draft';
const JOB = 'job:';

interface SaveDetails {
  customer: Customer;
  notes: string;
  photos: string[];
}

interface State {
  settings: Settings;
  jobs: Record<string, Job>;
  draft: Draft;
  setLoad: (patch: Partial<Load>) => void;
  clearDraft: () => void;
  editJobLoad: (id: string) => void;
  /** Writes the draft's load back onto the job being edited. */
  applyEdit: () => string | null;
  saveNew: (d: SaveDetails) => string;
  updateDetails: (id: string, d: SaveDetails) => void;
  sign: (id: string, s: Signature) => void;
  setStatus: (id: string, status: JobStatus, reason?: LostReason) => void;
  closeOut: (id: string, a: Actuals, paid: boolean) => void;
  remove: (id: string) => void;
  setBusiness: (b: Partial<Business>) => void;
  setRates: (r: Partial<Rates>) => void;
  saveTruck: (t: Truck) => void;
  removeTruck: (id: string) => void;
  selectTruck: (id: string) => void;
  finishOnboarding: () => void;
  setPro: (pro: boolean) => void;
  markReviewAsked: () => void;
  exportBackup: () => string;
  importBackup: (text: string) => number;
}

function parse(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function loadAll(): Pick<State, 'settings' | 'jobs' | 'draft'> {
  const jobs: Record<string, Job> = {};
  for (const key of db.keys()) {
    if (!key.startsWith(JOB)) continue;
    const job = readJob(parse(db.get(key)));
    // Unreadable rows stay in the database untouched instead of being thrown away.
    if (job) jobs[job.id] = job;
  }
  const draft = parse(db.get(DRAFT)) as Partial<Draft> | null;
  const editing = typeof draft?.editing === 'string' && jobs[draft.editing] ? draft.editing : null;
  return {
    settings: readSettings(parse(db.get(SETTINGS))),
    jobs,
    draft: { load: readLoad(draft?.load), editing },
  };
}

export const useStore = create<State>((set, get) => {
  const putSettings = (patch: Partial<Settings>) => {
    const settings = { ...get().settings, ...patch };
    db.set(SETTINGS, JSON.stringify(settings));
    set({ settings });
  };
  const putDraft = (draft: Draft) => {
    db.set(DRAFT, JSON.stringify(draft));
    set({ draft });
  };
  const putJob = (id: string, patch: Partial<Job>) => {
    const old = get().jobs[id];
    if (!old) return;
    const job = { ...old, ...patch, updatedAt: Date.now() };
    db.set(JOB + id, JSON.stringify(job));
    set({ jobs: { ...get().jobs, [id]: job } });
  };

  return {
    ...loadAll(),
    setLoad: (patch) => putDraft({ ...get().draft, load: { ...get().draft.load, ...patch } }),
    clearDraft: () => putDraft({ load: emptyLoad(), editing: null }),
    editJobLoad: (id) => {
      const job = get().jobs[id];
      if (job) putDraft({ load: job.load, editing: id });
    },
    applyEdit: () => {
      const { load, editing } = get().draft;
      if (!editing) return null;
      // A changed load is a changed price, so an earlier signature no longer covers it.
      putJob(editing, { load, signature: null });
      get().clearDraft();
      return editing;
    },
    saveNew: ({ customer, notes, photos }) => {
      const { settings, draft, jobs } = get();
      const now = Date.now();
      const job: Job = {
        id: newId(), number: settings.nextNumber, createdAt: now, updatedAt: now, status: 'quoted',
        customer, notes, load: draft.load, truck: activeTruck(settings), rates: settings.rates, photos,
        signature: null, actuals: null, lostReason: null, closedAt: null,
      };
      db.set(JOB + job.id, JSON.stringify(job));
      set({ jobs: { ...jobs, [job.id]: job } });
      putSettings({ nextNumber: settings.nextNumber + 1, quotesUsed: settings.quotesUsed + 1 });
      get().clearDraft();
      return job.id;
    },
    updateDetails: (id, d) => putJob(id, d),
    sign: (id, signature) => {
      const status = get().jobs[id]?.status === 'quoted' ? 'booked' : undefined;
      putJob(id, { signature, ...(status ? { status } : {}) });
    },
    setStatus: (id, status, reason) =>
      putJob(id, {
        status,
        lostReason: status === 'lost' ? (reason ?? null) : null,
        ...(status === 'quoted' || status === 'booked' || status === 'lost'
          ? { closedAt: null, actuals: null }
          : { closedAt: get().jobs[id]?.closedAt ?? Date.now() }),
      }),
    closeOut: (id, actuals, paid) =>
      putJob(id, {
        actuals,
        status: paid ? 'paid' : 'done',
        closedAt: get().jobs[id]?.closedAt ?? Date.now(),
      }),
    remove: (id) => {
      db.remove(JOB + id);
      const { [id]: _gone, ...jobs } = get().jobs;
      set({ jobs });
      if (get().draft.editing === id) get().clearDraft();
    },
    setBusiness: (b) => putSettings({ business: { ...get().settings.business, ...b } }),
    setRates: (r) => putSettings({ rates: { ...get().settings.rates, ...r } }),
    saveTruck: (t) => {
      const { trucks } = get().settings;
      const known = trucks.some((x) => x.id === t.id);
      putSettings({
        trucks: known ? trucks.map((x) => (x.id === t.id ? t : x)) : [...trucks, t],
        activeTruckId: known ? get().settings.activeTruckId : t.id,
      });
    },
    removeTruck: (id) => {
      const trucks = get().settings.trucks.filter((t) => t.id !== id);
      if (!trucks.length) return;
      const active = get().settings.activeTruckId;
      putSettings({ trucks, activeTruckId: active === id ? trucks[0]!.id : active });
    },
    selectTruck: (id) => putSettings({ activeTruckId: id }),
    finishOnboarding: () => putSettings({ onboarded: true }),
    setPro: (pro) => {
      if (pro !== get().settings.pro) putSettings({ pro });
    },
    markReviewAsked: () => putSettings({ askedForReview: true }),
    exportBackup: () => makeBackup(get().settings, Object.values(get().jobs)),
    importBackup: (text) => {
      const incoming = readBackup(text);
      const now = get().settings;
      const jobs = { ...get().jobs };
      for (const j of incoming.jobs) {
        const mine = jobs[j.id];
        if (mine && mine.updatedAt >= j.updatedAt) continue;
        jobs[j.id] = j;
        db.set(JOB + j.id, JSON.stringify(j));
      }
      set({ jobs });
      putSettings({
        ...incoming.settings,
        onboarded: true,
        // Pro comes from the App Store, never from a file.
        pro: now.pro,
        quotesUsed: Math.max(now.quotesUsed, incoming.settings.quotesUsed),
        nextNumber: Math.max(now.nextNumber, incoming.settings.nextNumber, ...Object.values(jobs).map((j) => j.number + 1)),
      });
      return incoming.jobs.length;
    },
  };
});

export const activeTruck = (s: Settings): Truck =>
  s.trucks.find((t) => t.id === s.activeTruckId) ?? s.trucks[0]!;

export const freeLeft = (s: Settings): number => Math.max(0, FREE_QUOTES - s.quotesUsed);
export const canSave = (s: Settings): boolean => s.pro || freeLeft(s) > 0;
