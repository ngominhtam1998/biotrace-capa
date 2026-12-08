/**
 * BioTrace CAPA — Atlassian Forge Backend Resolver & Regulatory Event Trigger
 * 100% Forge-hosted nodejs22.x compute & @forge/kvs storage (zero external egress).
 */

import ResolverPkg from '@forge/resolver';
const Resolver = ResolverPkg.default || ResolverPkg;
import {
  REGULATORY_SCENARIOS,
  TEAMWORK_GRAPH_QUERIES,
  getScenarioById
} from './core/datasets.js';
import {
  computeRecordDigest,
  createPart11SignatureEntry,
  evaluateCapaCase
} from './core/engine.js';
import {
  appendTriggerEvent,
  getCustomSignatures,
  getRecentTriggerEvents,
  saveCustomSignatures,
  saveEvaluationSnapshot
} from './services/storage.js';
import {
  executeTeamworkGraphQuery,
  fetchLiveConfluencePageSummary,
  fetchLiveJiraIssueSummary,
  postJiraDossierComment,
  probeTeamworkGraph
} from './services/teamworkGraph.js';

const resolver = new Resolver();

async function hydrateScenario(scenario) {
  const customSigs = await getCustomSignatures(scenario.id);
  if (Array.isArray(customSigs) && customSigs.length > 0) {
    return { ...scenario, signatures: customSigs };
  }
  return scenario;
}

resolver.define('getDashboardState', async ({ context }) => {
  const issueKey = context?.extension?.issue?.key || null;
  const contentId = context?.extension?.content?.id || null;

  const [twgProbe, liveIssue, livePage, recentEvents, hydratedScenarios] = await Promise.all([
    probeTeamworkGraph(),
    fetchLiveJiraIssueSummary(issueKey),
    fetchLiveConfluencePageSummary(contentId),
    getRecentTriggerEvents(),
    Promise.all(REGULATORY_SCENARIOS.map(hydrateScenario))
  ]);

  const evaluations = hydratedScenarios.map((sc) =>
    evaluateCapaCase(sc, {
      teamworkGraphSource: twgProbe.connected
        ? 'Live Atlassian Teamwork Graph (/graphql/twg)'
        : 'Atlassian Teamwork Graph Schema (Tenant Regulatory Graph)'
    })
  );

  return {
    runtime: 'ATLASSIAN_FORGE_HOSTED',
    runsOnAtlassian: true,
    context: {
      moduleKey: context?.moduleKey || 'biotrace-control-tower',
      cloudId: context?.cloudId || null,
      issueKey,
      contentId,
      liveIssue,
      livePage
    },
    teamworkGraphProbe: twgProbe,
    queries: TEAMWORK_GRAPH_QUERIES,
    evaluations,
    recentEvents
  };
});

resolver.define('evaluateCapa', async ({ payload }) => {
  const scenarioId = payload?.scenarioId || 'capa-402';
  const simulateTamper = Boolean(payload?.simulateTamper);
  const scenario = await hydrateScenario(getScenarioById(scenarioId));
  const evaluation = evaluateCapaCase(scenario, { simulateTamper });

  await saveEvaluationSnapshot(scenario.id, {
    capaKey: evaluation.capa.key,
    score: evaluation.compliance.score,
    grade: evaluation.compliance.grade,
    gateDecision: evaluation.compliance.gateDecision,
    part11Status: evaluation.part11Audit.status,
    tampered: evaluation.tampered
  });

  return evaluation;
});

resolver.define('queryTeamworkGraph', async ({ payload }) => {
  return await executeTeamworkGraphQuery({
    queryId: payload?.queryId || 'curated-user-capa',
    scenarioId: payload?.scenarioId || 'capa-402',
    variables: payload?.variables || {}
  });
});

resolver.define('recordESignature', async ({ payload, context }) => {
  const scenarioId = payload?.scenarioId || 'capa-402';
  const scenario = await hydrateScenario(getScenarioById(scenarioId));
  const existing = scenario.signatures || [];
  const prevHash = existing.length > 0 ? existing[existing.length - 1].entryHash : '0'.repeat(64);
  const recordDigest = computeRecordDigest(scenario.capa);

  const nextEntry = createPart11SignatureEntry({
    sequence: existing.length + 1,
    meaningOfSignature: payload?.meaningOfSignature || 'Regulatory_Release',
    signerId: payload?.signerId || context?.accountId || '712020:qa-release-authority',
    signerName: payload?.signerName || 'Nadia Chen, VP RA/QA',
    signerRole: payload?.signerRole || 'VP Regulatory Affairs & Quality',
    signedAtUtc: new Date().toISOString(),
    recordDigest,
    prevHash
  });

  const updatedSignatures = [...existing, nextEntry];
  await saveCustomSignatures(scenario.id, updatedSignatures);

  return evaluateCapaCase({ ...scenario, signatures: updatedSignatures });
});

resolver.define('resetSignatures', async ({ payload }) => {
  const scenarioId = payload?.scenarioId || 'capa-402';
  const base = getScenarioById(scenarioId);
  await saveCustomSignatures(base.id, base.signatures);
  return evaluateCapaCase(base);
});

resolver.define('postJiraDossier', async ({ payload, context }) => {
  const scenarioId = payload?.scenarioId || 'capa-402';
  const issueKey = payload?.issueKey || context?.extension?.issue?.key || null;
  const scenario = await hydrateScenario(getScenarioById(scenarioId));
  const evaluation = evaluateCapaCase(scenario);
  return await postJiraDossierComment(issueKey, evaluation.dossier.adf);
});

export const handler = resolver.getDefinitions();

/**
 * Asynchronous Forge Trigger for Jira CAPA & Confluence SOP mutation auditing.
 */
export async function onRegulatoryEvent(event) {
  const eventType = event?.eventType || 'avi:regulatory:unknown';
  const entityId =
    event?.issue?.key ||
    event?.content?.id ||
    event?.issue?.id ||
    'unknown-entity';

  const record = {
    eventType,
    entityId: String(entityId),
    observedAtUtc: new Date().toISOString(),
    action: eventType.includes('confluence')
      ? 'SOP revision change flagged for Teamwork Graph stale-link recheck'
      : 'CAPA work item change flagged for Part 11 digest re-verification'
  };

  await appendTriggerEvent(record);
  return { ok: true, recorded: record };
}
