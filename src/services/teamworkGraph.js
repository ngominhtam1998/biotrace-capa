/**
 * BioTrace CAPA — Atlassian Teamwork Graph & Cross-Product Lineage Service
 * Executes genuine Atlassian Teamwork Graph queries via api.asUser().requestTeamworkGraph()
 * and Atlassian GraphQL GraphStore via api.asUser().requestGraph(), with deterministic
 * regulatory graph fallback when the tenant has no linked clinical CAPA issues yet.
 */

import api, { route } from '@forge/api';
import { TEAMWORK_GRAPH_QUERIES, getScenarioById } from '../core/datasets.js';

const TWG_ECHO_QUERY = `query biotrace_twgHealthCheck {
  echo(myString: "BioTrace CAPA Teamwork Graph Active")
}`;

/**
 * Probe live Atlassian Teamwork Graph connectivity via api.asUser().requestTeamworkGraph.
 */
export async function probeTeamworkGraph() {
  const started = Date.now();
  try {
    const response = await api.asUser().requestTeamworkGraph(
      TWG_ECHO_QUERY,
      {},
      'biotrace_twgHealthCheck'
    );
    const payload = await response.json();
    return {
      connected: response.ok && !payload.errors,
      endpoint: '/graphql/twg',
      status: response.status,
      latencyMs: Date.now() - started,
      echo: payload?.data?.echo || null,
      errors: payload?.errors || null
    };
  } catch (err) {
    return {
      connected: false,
      endpoint: '/graphql/twg',
      status: 0,
      latencyMs: Date.now() - started,
      echo: null,
      errors: [{ message: err?.message || 'Teamwork Graph unavailable in local context' }]
    };
  }
}

/**
 * Execute a named BioTrace Teamwork Graph query live against Atlassian Teamwork Graph / GraphStore.
 * Falls back cleanly to the deterministic ARI edge payload for the active CAPA scenario when
 * the site has no matching clinical CAPAs or when inspected in sandbox mode.
 */
export async function executeTeamworkGraphQuery({ queryId = 'curated-user-capa', scenarioId = 'capa-402', variables = {} }) {
  const template = TEAMWORK_GRAPH_QUERIES.find((q) => q.id === queryId) || TEAMWORK_GRAPH_QUERIES[0];
  const scenario = getScenarioById(scenarioId);
  const started = Date.now();

  const resolvedVars = {
    userId: variables.userId || `ari:cloud:identity::user/${scenario.capa.ownerAccountId}`,
    issueAri: variables.issueAri || scenario.capa.ari,
    pageAri: variables.pageAri || scenario.nodes.find((n) => n.type === 'SOP')?.id || '',
    capaAri: variables.capaAri || scenario.capa.ari,
    first: Number(variables.first || 25)
  };

  let liveData = null;
  let liveStatus = null;
  let liveMode = 'FALLBACK_REGULATORY_GRAPH';

  try {
    let response;
    if (template.id === 'curated-user-capa') {
      response = await api.asUser().requestTeamworkGraph(
        template.query,
        { userId: resolvedVars.userId, first: resolvedVars.first },
        'biotrace_userAssignedCapas'
      );
    } else {
      const graphqlVars =
        template.id === 'graphstore-issue-sop'
          ? { issueAri: resolvedVars.issueAri, first: resolvedVars.first }
          : template.id === 'graphstore-user-sop'
            ? { pageAri: resolvedVars.pageAri, first: resolvedVars.first }
            : { capaAri: resolvedVars.capaAri };
      response = await api.asUser().requestGraph(template.query, graphqlVars);
    }
    liveStatus = response.status;
    const json = await response.json();
    if (response.ok && json?.data && !json?.errors) {
      liveData = json.data;
      liveMode = 'LIVE_ATLASSIAN_TEAMWORK_GRAPH';
    }
  } catch {
    liveStatus = 0;
  }

  const fallbackPayload = buildDeterministicGraphPayload(template.id, scenario);

  return {
    queryId: template.id,
    title: template.title,
    endpoint: template.endpoint,
    scopeRequired: template.scopeRequired,
    query: template.query,
    variables: resolvedVars,
    mode: liveMode,
    httpStatus: liveStatus,
    latencyMs: Date.now() - started,
    data: liveData || fallbackPayload
  };
}

/**
 * Enrich active Jira issue context via Jira REST API v3 when running inside jira:issuePanel.
 */
export async function fetchLiveJiraIssueSummary(issueKey) {
  if (!issueKey) return null;
  try {
    const res = await api.asUser().requestJira(
      route`/rest/api/3/issue/${issueKey}?fields=summary,status,assignee,updated,issuetype`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return {
      key: data.key,
      id: data.id,
      summary: data.fields?.summary || '',
      status: data.fields?.status?.name || 'Open',
      assignee: data.fields?.assignee?.displayName || 'Unassigned',
      updated: data.fields?.updated || new Date().toISOString()
    };
  } catch {
    return null;
  }
}

/**
 * Enrich active Confluence SOP page revision via Confluence REST API v2 inside confluence:contentBylineItem.
 */
export async function fetchLiveConfluencePageSummary(pageId) {
  if (!pageId) return null;
  try {
    const res = await api.asUser().requestConfluence(
      route`/wiki/api/v2/pages/${pageId}`,
      { headers: { Accept: 'application/json' } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return {
      id: data.id,
      title: data.title || '',
      versionNumber: data.version?.number || 1,
      status: data.status || 'current'
    };
  } catch {
    return null;
  }
}

/**
 * Post valid Jira ADF v1 DHF Traceability Matrix comment to a live Jira CAPA issue.
 */
export async function postJiraDossierComment(issueKey, adfBody) {
  if (!issueKey) {
    return { posted: false, reason: 'No active Jira issue key in context.' };
  }
  try {
    const res = await api.asUser().requestJira(
      route`/rest/api/3/issue/${issueKey}/comment`,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ body: adfBody })
      }
    );
    const data = await res.json().catch(() => ({}));
    return {
      posted: res.ok,
      status: res.status,
      commentId: data?.id || null
    };
  } catch (err) {
    return { posted: false, reason: err?.message || 'Failed to post Jira ADF comment' };
  }
}

export function buildDeterministicGraphPayload(queryId, scenario) {
  const sopNodes = scenario.nodes.filter((n) => n.type === 'SOP' || n.type === 'VOE');
  const lotNodes = scenario.nodes.filter((n) => n.type === 'DEVICE_LOT');
  const userNodes = scenario.nodes.filter((n) => n.type === 'QA_REVIEWER');

  if (queryId === 'curated-user-capa') {
    return {
      atlassianUserAssignedJiraWorkItems: {
        edges: [
          {
            node: {
              id: scenario.capa.ari,
              key: scenario.capa.key,
              title: scenario.capa.title,
              status: { name: scenario.capa.voeStatus === 'VERIFIED' ? 'QA Released' : 'CAPA Investigation' }
            }
          }
        ],
        pageInfo: { hasNextPage: false, endCursor: null }
      }
    };
  }

  if (queryId === 'graphstore-issue-sop') {
    return {
      graphStore: {
        jiraIssueLinkedConfluencePage: {
          edges: sopNodes.map((n) => ({
            node: {
              id: n.id,
              code: n.code,
              title: n.label,
              version: {
                referenced: scenario.capa.sopReferencedVersion,
                active: n.activeVersion || 'v1.0',
                status: n.status
              }
            }
          }))
        }
      }
    };
  }

  if (queryId === 'graphstore-user-sop') {
    return {
      graphStore: {
        userContributedToConfluencePageInverse: {
          edges: userNodes.map((u) => ({
            node: {
              id: u.id,
              name: u.label,
              role: u.subtitle,
              status: u.status
            }
          }))
        }
      }
    };
  }

  return {
    graphStore: {
      cypherQueryV2: {
        edges: lotNodes.map((lot) => ({
          node: {
            columns: [
              { key: 'c.ari', value: { ari: scenario.capa.ari } },
              { key: 's.ari', value: { ari: sopNodes[0]?.id || null } },
              { key: 'l.ari', value: { ari: lot.id, code: lot.code, unitsShipped: lot.unitsShipped } }
            ]
          }
        }))
      }
    }
  };
}
