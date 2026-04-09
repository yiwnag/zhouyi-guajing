import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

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

const RUNTIME_DIR = path.join(process.cwd(), ".runtime");
const READING_DIR = path.join(RUNTIME_DIR, "readings");
const LEAD_FILE = path.join(RUNTIME_DIR, "leads.json");

async function ensureRuntimeDir() {
  await mkdir(READING_DIR, { recursive: true });
}

export async function saveReading(reading: DivinationReading) {
  await ensureRuntimeDir();
  await writeFile(
    path.join(READING_DIR, `${reading.id}.json`),
    JSON.stringify(reading, null, 2),
    "utf-8",
  );
}

export async function getReading(id: string) {
  try {
    await ensureRuntimeDir();
    const content = await readFile(path.join(READING_DIR, `${id}.json`), "utf-8");
    return JSON.parse(content) as DivinationReading;
  } catch {
    return null;
  }
}

async function loadLeads() {
  try {
    await ensureRuntimeDir();
    const content = await readFile(LEAD_FILE, "utf-8");
    return JSON.parse(content) as LeadSubmission[];
  } catch {
    return [];
  }
}

export async function saveLead(lead: LeadSubmission) {
  const existing = await loadLeads();
  existing.unshift(lead);
  await writeFile(LEAD_FILE, JSON.stringify(existing, null, 2), "utf-8");
}

export async function getLeadCount() {
  const leads = await loadLeads();
  return leads.length;
}
