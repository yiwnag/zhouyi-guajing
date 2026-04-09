import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { DivinationReading } from "@/lib/divination";

export type LeadSubmission = {
  id: string;
  name: string;
  contact: string;
  originalQuestion: string;
  consent: boolean;
  note?: string;
  source: "home" | "result";
  createdAt: string;
};

const RUNTIME_DIR = process.env.ZHOUYI_RUNTIME_DIR || path.join(process.cwd(), ".runtime");
const READING_DIR = path.join(RUNTIME_DIR, "readings");
const LEAD_FILE = path.join(RUNTIME_DIR, "leads.json");
const DATABASE_FILE = path.join(RUNTIME_DIR, "zhouyi.sqlite");

let database: DatabaseSync | null = null;
let initializationPromise: Promise<DatabaseSync> | null = null;

function sanitizeReading(reading: DivinationReading): DivinationReading {
  if (reading.mode !== "ritual" || !Array.isArray(reading.ritualSteps)) {
    return reading;
  }

  const stepsByLine = new Map<number, DivinationReading["ritualSteps"]>();

  for (const step of reading.ritualSteps) {
    const current = stepsByLine.get(step.lineIndex) ?? [];
    current.push(step);
    stepsByLine.set(step.lineIndex, current);
  }

  const normalizedSteps = Array.from(stepsByLine.entries())
    .sort(([left], [right]) => left - right)
    .flatMap(([, steps]) => {
      let currentStalks = 49;

      return [...steps]
        .sort((left, right) => left.changeIndex - right.changeIndex)
        .map((step) => {
          const handLeft = Number.isFinite(step.handLeft) && step.handLeft > 0
            ? step.handLeft
            : Math.max(6, Math.floor(currentStalks * 0.45));
          const handRight =
            Number.isFinite(step.handRight) && step.handRight > 0
              ? step.handRight
              : Math.max(1, currentStalks - handLeft - 1);
          const remainder =
            Number.isFinite(step.remainder) && step.remainder > 0
              ? step.remainder
              : 4;
          const computedStalksAfter =
            currentStalks - (step.changeIndex === 1 ? remainder + 1 : remainder);
          const stalksAfter =
            Number.isFinite(step.stalksAfter) && step.stalksAfter > 0
              ? step.stalksAfter
              : computedStalksAfter;

          currentStalks = stalksAfter;

          return {
            ...step,
            handLeft,
            handRight,
            remainder,
            stalksAfter,
          };
        });
    });

  return {
    ...reading,
    ritualSteps: normalizedSteps,
  };
}

async function ensureRuntimeDir() {
  await mkdir(READING_DIR, { recursive: true });
}

async function loadLegacyReadings() {
  try {
    const entries = await readdir(READING_DIR, { withFileTypes: true });
    const files = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".json"));
    const readings = await Promise.all(
      files.map(async (file) => {
        const content = await readFile(path.join(READING_DIR, file.name), "utf-8");
        return JSON.parse(content) as DivinationReading;
      }),
    );
    return readings;
  } catch {
    return [];
  }
}

async function loadLegacyLeads() {
  try {
    const content = await readFile(LEAD_FILE, "utf-8");
    return JSON.parse(content) as LeadSubmission[];
  } catch {
    return [];
  }
}

async function migrateLegacyData(db: DatabaseSync) {
  const readingCount =
    (db.prepare("SELECT COUNT(*) as count FROM readings").get() as { count: number }).count ?? 0;
  const leadCount =
    (db.prepare("SELECT COUNT(*) as count FROM leads").get() as { count: number }).count ?? 0;

  if (readingCount === 0) {
    const legacyReadings = await loadLegacyReadings();
    const insertReading = db.prepare(`
      INSERT OR IGNORE INTO readings (
        id,
        question,
        mode,
        created_at,
        primary_name,
        changed_name,
        payload
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const reading of legacyReadings) {
      insertReading.run(
        reading.id,
        reading.question,
        reading.mode,
        reading.createdAt,
        reading.primaryName,
        reading.changedName,
        JSON.stringify(reading),
      );
    }
  }

  if (leadCount === 0) {
    const legacyLeads = await loadLegacyLeads();
    const insertLead = db.prepare(`
      INSERT OR IGNORE INTO leads (
        id,
        name,
        contact,
        original_question,
        note,
        consent,
        source,
        created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const lead of legacyLeads) {
      insertLead.run(
        lead.id,
        lead.name,
        lead.contact,
        lead.originalQuestion,
        lead.note ?? "",
        lead.consent ? 1 : 0,
        lead.source,
        lead.createdAt,
      );
    }
  }
}

async function initializeDatabase() {
  if (database) return database;
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    await ensureRuntimeDir();

    const db = new DatabaseSync(DATABASE_FILE);
    db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS readings (
        id TEXT PRIMARY KEY,
        question TEXT NOT NULL,
        mode TEXT NOT NULL,
        created_at TEXT NOT NULL,
        primary_name TEXT NOT NULL,
        changed_name TEXT NOT NULL,
        payload TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_readings_created_at ON readings(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_readings_mode ON readings(mode);

      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        contact TEXT NOT NULL,
        original_question TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        consent INTEGER NOT NULL,
        source TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_leads_source ON leads(source);
    `);

    await migrateLegacyData(db);

    database = db;
    return db;
  })();

  return initializationPromise;
}

export async function saveReading(reading: DivinationReading) {
  const db = await initializeDatabase();
  db.prepare(`
    INSERT OR REPLACE INTO readings (
      id,
      question,
      mode,
      created_at,
      primary_name,
      changed_name,
      payload
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    reading.id,
    reading.question,
    reading.mode,
    reading.createdAt,
    reading.primaryName,
    reading.changedName,
    JSON.stringify(reading),
  );
}

export async function updateReading(
  id: string,
  updater: (reading: DivinationReading) => DivinationReading,
) {
  const current = await getReading(id);

  if (!current) {
    return null;
  }

  const next = updater(current);
  await saveReading(next);
  return next;
}

export async function getReading(id: string) {
  const db = await initializeDatabase();
  const row = db
    .prepare("SELECT payload FROM readings WHERE id = ? LIMIT 1")
    .get(id) as { payload?: string } | undefined;

  if (!row?.payload) {
    return null;
  }

  return sanitizeReading(JSON.parse(row.payload) as DivinationReading);
}

export async function saveLead(lead: LeadSubmission) {
  const db = await initializeDatabase();
  db.prepare(`
    INSERT OR REPLACE INTO leads (
      id,
      name,
      contact,
      original_question,
      note,
      consent,
      source,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    lead.id,
    lead.name,
    lead.contact,
    lead.originalQuestion,
    lead.note ?? "",
    lead.consent ? 1 : 0,
    lead.source,
    lead.createdAt,
  );
}

export async function getLeadCount() {
  const db = await initializeDatabase();
  const row = db
    .prepare("SELECT COUNT(*) as count FROM leads")
    .get() as { count: number } | undefined;

  return row?.count ?? 0;
}

export async function getStorageHealth() {
  const db = await initializeDatabase();
  const readingRow = db
    .prepare("SELECT COUNT(*) as count FROM readings")
    .get() as { count: number } | undefined;
  const leadRow = db
    .prepare("SELECT COUNT(*) as count FROM leads")
    .get() as { count: number } | undefined;

  return {
    runtimeDir: RUNTIME_DIR,
    databaseFile: DATABASE_FILE,
    readings: readingRow?.count ?? 0,
    leads: leadRow?.count ?? 0,
  };
}
