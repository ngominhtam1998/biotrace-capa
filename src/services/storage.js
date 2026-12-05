/**
 * BioTrace CAPA — Tenant-Isolated @forge/kvs Storage Service
 * 100% Runs on Atlassian storage (zero external database or egress).
 */

import { kvs } from '@forge/kvs';

const KEY_EVAL_PREFIX = 'biotrace:eval:';
const KEY_SIG_PREFIX = 'biotrace:sigs:';
const KEY_EVENTS = 'biotrace:events:recent';

export async function saveEvaluationSnapshot(scenarioId, summary) {
  try {
    await kvs.set(`${KEY_EVAL_PREFIX}${scenarioId}`, {
      ...summary,
      persistedAt: new Date().toISOString()
    });
    return true;
  } catch {
    return false;
  }
}

export async function getEvaluationSnapshot(scenarioId) {
  try {
    return (await kvs.get(`${KEY_EVAL_PREFIX}${scenarioId}`)) || null;
  } catch {
    return null;
  }
}

export async function saveCustomSignatures(scenarioId, signatures) {
  try {
    await kvs.set(`${KEY_SIG_PREFIX}${scenarioId}`, signatures);
    return true;
  } catch {
    return false;
  }
}

export async function getCustomSignatures(scenarioId) {
  try {
    return (await kvs.get(`${KEY_SIG_PREFIX}${scenarioId}`)) || null;
  } catch {
    return null;
  }
}

export async function appendTriggerEvent(eventRecord) {
  try {
    const existing = (await kvs.get(KEY_EVENTS)) || [];
    const next = [eventRecord, ...existing].slice(0, 20);
    await kvs.set(KEY_EVENTS, next);
    return next;
  } catch {
    return [];
  }
}

export async function getRecentTriggerEvents() {
  try {
    return (await kvs.get(KEY_EVENTS)) || [];
  } catch {
    return [];
  }
}
