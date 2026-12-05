/**
 * BioTrace CAPA — Realistic MedTech / Pharma Regulatory CAPA Datasets & Teamwork Graph Queries
 * 4 clinical/manufacturing scenarios spanning Class III infusion hardware, sterile barrier packaging,
 * IVD diagnostic reagent calibration, and a compliant Class II biosensor release.
 */

import { buildPart11Ledger } from './engine.js';

const CLOUD_ID = '9c4f2a10-7b1e-4d83-a0c2-81e53c7b4011';

function buildScenario({ id, capa, nodes, edges, signatureSteps, teamworkGraphSource }) {
  const signatures = buildPart11Ledger(capa, signatureSteps);
  return {
    id,
    capa,
    nodes,
    edges,
    signatures,
    teamworkGraphSource: teamworkGraphSource || 'Atlassian Teamwork Graph API (/graphql/twg)'
  };
}

export const REGULATORY_SCENARIOS = [
  buildScenario({
    id: 'capa-402',
    capa: {
      key: 'CAPA-402',
      ari: `ari:cloud:jira:${CLOUD_ID}:issue/40211`,
      title: 'Infusion Pump Stepper Firmware Drift Under Low-Battery Load',
      deviceFamily: 'NeuroFlow IV-900 Ambulatory Infusion Pump',
      fdaClass: 'Class III',
      site: 'Boston BioManufacturing Plant A',
      owner: 'Dr. Hannah Cho',
      ownerAccountId: '712020:a18c44e0-4021-4e9a-9f12-10482a910001',
      eventAwareDate: '2026-10-28T09:15:00Z',
      mdrReportable: true,
      mdrSubmitted: false,
      softwareImpacted: true,
      iec62304VerificationId: null,
      sopReferencedVersion: 'v2.1',
      voeStatus: 'MISSING',
      affectedLots: ['LOT-26-IV904', 'LOT-26-IV905'],
      rootCauseSummary:
        'PWM current regulator firmware v4.2.1 exhibits +6.8% bolus delivery drift when NiMH battery voltage sags below 5.1V during rapid bolus priming.',
      correctiveActionPlan:
        'Deploy closed-loop voltage compensation firmware v4.3.0, execute IEC 62304 regression OQ protocol SOP-FW-118 v2.4, and issue field safety hold on Lots IV904–IV905.'
    },
    nodes: [
      {
        id: `ari:cloud:jira:${CLOUD_ID}:issue/40211`,
        type: 'CAPA',
        code: 'CAPA-402',
        label: 'Infusion Pump Firmware Drift',
        subtitle: 'Class III · FDA MDR Window Breached (38d)',
        status: 'CRITICAL',
        layer: 0
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/884102`,
        type: 'SOP',
        code: 'SOP-FW-118',
        label: 'Infusion Firmware OQ Protocol',
        subtitle: 'Ref v2.1 · Active v2.4 (STALE)',
        activeVersion: 'v2.4',
        status: 'STALE',
        layer: 1
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/884250`,
        type: 'VOE',
        code: 'VOE-402',
        label: '30-Day Bolus Accuracy VoE',
        subtitle: 'Not Started · Missing Evidence',
        status: 'MISSING',
        layer: 1
      },
      {
        id: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-iv904`,
        type: 'DEVICE_LOT',
        code: 'LOT-26-IV904',
        label: 'IV-900 ICU Batch North',
        subtitle: '1,420 units · Hospital Field Use',
        unitsShipped: 1420,
        distributionStatus: 'FIELD_DEPLOYED',
        layer: 2
      },
      {
        id: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-iv905`,
        type: 'DEVICE_LOT',
        code: 'LOT-26-IV905',
        label: 'IV-900 Oncology Batch East',
        subtitle: '860 units · Distributor Hold',
        unitsShipped: 860,
        distributionStatus: 'DISTRIBUTOR_TRANSIT',
        layer: 2
      },
      {
        id: 'ari:cloud:identity::user/712020:a18c44e0-4021-4e9a-9f12-10482a910001',
        type: 'QA_REVIEWER',
        code: 'USR-HCHO',
        label: 'Dr. Hannah Cho',
        subtitle: 'Author · Firmware Systems Lead',
        status: 'SIGNED',
        layer: 3
      },
      {
        id: 'ari:cloud:identity::user/712020:b94f11c2-4022-4a8b-8e21-10482a910002',
        type: 'QA_REVIEWER',
        code: 'USR-MPATEL',
        label: 'Meera Patel, CQA',
        subtitle: 'QA Review · Independent Approver',
        status: 'SIGNED',
        layer: 3
      }
    ],
    edges: [
      {
        id: 'e-402-1',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/40211`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/884102`,
        relation: 'jira_issue_linked_confluence_page',
        referencedVersion: 'v2.1',
        status: 'STALE_REVISION'
      },
      {
        id: 'e-402-2',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/40211`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/884250`,
        relation: 'jira_issue_linked_confluence_page',
        status: 'BROKEN',
        issueReason: 'Verification of Effectiveness (VoE-402) protocol has zero approved test runs.'
      },
      {
        id: 'e-402-3',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/884102`,
        to: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-iv904`,
        relation: 'protocol_governs_device_lot',
        status: 'VALID'
      },
      {
        id: 'e-402-4',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/884102`,
        to: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-iv905`,
        relation: 'protocol_governs_device_lot',
        status: 'VALID'
      },
      {
        id: 'e-402-5',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/40211`,
        to: 'ari:cloud:identity::user/712020:a18c44e0-4021-4e9a-9f12-10482a910001',
        relation: 'user_contributed_to_jira_issue',
        status: 'VALID'
      },
      {
        id: 'e-402-6',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/884102`,
        to: 'ari:cloud:identity::user/712020:b94f11c2-4022-4a8b-8e21-10482a910002',
        relation: 'user_contributed_to_confluence_page',
        status: 'VALID'
      }
    ],
    signatureSteps: [
      {
        meaningOfSignature: 'Author',
        signerId: '712020:a18c44e0-4021-4e9a-9f12-10482a910001',
        signerName: 'Dr. Hannah Cho',
        signerRole: 'Firmware Systems Lead',
        signedAtUtc: '2026-11-18T14:22:10Z'
      },
      {
        meaningOfSignature: 'QA_Review',
        signerId: '712020:b94f11c2-4022-4a8b-8e21-10482a910002',
        signerName: 'Meera Patel, CQA',
        signerRole: 'Senior Quality Assurance Engineer',
        signedAtUtc: '2026-11-19T16:45:03Z'
      }
    ]
  }),

  buildScenario({
    id: 'capa-389',
    capa: {
      key: 'CAPA-389',
      ari: `ari:cloud:jira:${CLOUD_ID}:issue/38904`,
      title: 'Tyvek Sterile Barrier Peel-Strength Variance on Line 3 Sealer',
      deviceFamily: 'CardioCath Guidewire Kit (Sterile Single-Use)',
      fdaClass: 'Class II',
      site: 'Galway Cleanroom ISO-7 Facility',
      owner: 'Liam O’Connor',
      ownerAccountId: '712020:c301d9e1-3891-4d0a-9211-10482a910003',
      eventAwareDate: '2026-11-24T11:00:00Z',
      mdrReportable: false,
      mdrSubmitted: false,
      softwareImpacted: false,
      iec62304VerificationId: null,
      sopReferencedVersion: 'v3.0',
      voeStatus: 'IN_PROGRESS',
      affectedLots: ['LOT-26-CC312'],
      rootCauseSummary:
        'Rotary heat-sealer platen thermocouple #2 drifted -4.2°C after 18,000 cycles, lowering ASTM F88 peel strength near lower spec limit (1.15 N/15mm).',
      correctiveActionPlan:
        'Replace platen thermocouple assembly, tighten preventive calibration cycle from 90 to 30 days under SOP-PKG-044 v3.2, and complete 3-lot PQ peel validation.'
    },
    nodes: [
      {
        id: `ari:cloud:jira:${CLOUD_ID}:issue/38904`,
        type: 'CAPA',
        code: 'CAPA-389',
        label: 'Sterile Packaging Seal Variance',
        subtitle: 'Class II · Stale SOP & QA Conflict',
        status: 'HOLD',
        layer: 0
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/883901`,
        type: 'SOP',
        code: 'SOP-PKG-044',
        label: 'ASTM F88 Heat-Seal PQ Protocol',
        subtitle: 'Ref v3.0 · Active v3.2 (STALE)',
        activeVersion: 'v3.2',
        status: 'STALE',
        layer: 1
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/883945`,
        type: 'VOE',
        code: 'VOE-389',
        label: '3-Lot Peel-Strength Statistical VoE',
        subtitle: 'In Progress (2/3 Lots Tested)',
        status: 'IN_PROGRESS',
        layer: 1
      },
      {
        id: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-cc312`,
        type: 'DEVICE_LOT',
        code: 'LOT-26-CC312',
        label: 'CardioCath Cleanroom Batch 312',
        subtitle: '640 units · QA Quarantine Cage',
        unitsShipped: 640,
        distributionStatus: 'QA_QUARANTINE',
        layer: 2
      },
      {
        id: 'ari:cloud:identity::user/712020:c301d9e1-3891-4d0a-9211-10482a910003',
        type: 'QA_REVIEWER',
        code: 'USR-LOCONNOR',
        label: 'Liam O’Connor',
        subtitle: 'Author + Self-Signed QA (CONFLICT)',
        status: 'CONFLICT',
        layer: 3
      }
    ],
    edges: [
      {
        id: 'e-389-1',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/38904`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/883901`,
        relation: 'jira_issue_linked_confluence_page',
        referencedVersion: 'v3.0',
        status: 'STALE_REVISION'
      },
      {
        id: 'e-389-2',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/38904`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/883945`,
        relation: 'jira_issue_linked_confluence_page',
        status: 'PENDING_VOE'
      },
      {
        id: 'e-389-3',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/883901`,
        to: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-cc312`,
        relation: 'protocol_governs_device_lot',
        status: 'VALID'
      },
      {
        id: 'e-389-4',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/38904`,
        to: 'ari:cloud:identity::user/712020:c301d9e1-3891-4d0a-9211-10482a910003',
        relation: 'user_contributed_to_jira_issue',
        status: 'VALID'
      }
    ],
    signatureSteps: [
      {
        meaningOfSignature: 'Author',
        signerId: '712020:c301d9e1-3891-4d0a-9211-10482a910003',
        signerName: 'Liam O’Connor',
        signerRole: 'Packaging Process Engineer',
        signedAtUtc: '2026-11-28T09:10:00Z'
      },
      {
        meaningOfSignature: 'QA_Review',
        signerId: '712020:c301d9e1-3891-4d0a-9211-10482a910003',
        signerName: 'Liam O’Connor',
        signerRole: 'Acting QA Reviewer (Self-Approval Breach)',
        signedAtUtc: '2026-11-29T10:05:00Z'
      }
    ]
  }),

  buildScenario({
    id: 'capa-371',
    capa: {
      key: 'CAPA-371',
      ari: `ari:cloud:jira:${CLOUD_ID}:issue/37108`,
      title: 'IVD Troponin-I Reagent Calibration Curve Slope Shift at 14-Day Stability',
      deviceFamily: 'BioQuant Dx Troponin-I Cartridge',
      fdaClass: 'Class II',
      site: 'San Diego IVD Reagent Plant',
      owner: 'Dr. Sofia Reyes',
      ownerAccountId: '712020:d412e8f4-3710-4a1c-8f09-10482a910004',
      eventAwareDate: '2026-11-20T08:00:00Z',
      mdrReportable: true,
      mdrSubmitted: false,
      softwareImpacted: true,
      iec62304VerificationId: 'SWV-2026-882',
      sopReferencedVersion: 'v4.1',
      voeStatus: 'IN_PROGRESS',
      affectedLots: ['LOT-26-TR701'],
      rootCauseSummary:
        'Buffer lot pH drifted +0.18 units during cold-chain holding, causing 3.4% slope attenuation on low-concentration Troponin-I QC standards.',
      correctiveActionPlan:
        'Add dual-point pH release check to SOP-IVD-209 v4.1, update onboard calibration lookup table under SWV-2026-882, and finalize 30-day real-time stability VoE.'
    },
    nodes: [
      {
        id: `ari:cloud:jira:${CLOUD_ID}:issue/37108`,
        type: 'CAPA',
        code: 'CAPA-371',
        label: 'Diagnostic Reagent Calibration Shift',
        subtitle: 'Class II IVD · Awaiting VoE & Release Signoff',
        status: 'WARN',
        layer: 0
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/883710`,
        type: 'SOP',
        code: 'SOP-IVD-209',
        label: 'Reagent Buffer QC & Stability SOP',
        subtitle: 'Ref v4.1 · Active v4.1 (CURRENT)',
        activeVersion: 'v4.1',
        status: 'CURRENT',
        layer: 1
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/883719`,
        type: 'VOE',
        code: 'VOE-371',
        label: '30-Day Real-Time Stability VoE',
        subtitle: 'In Progress (Day 22 of 30)',
        status: 'IN_PROGRESS',
        layer: 1
      },
      {
        id: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-tr701`,
        type: 'DEVICE_LOT',
        code: 'LOT-26-TR701',
        label: 'Troponin-I Cartridge Batch 701',
        subtitle: '310 boxes · Cold Storage Hold',
        unitsShipped: 310,
        distributionStatus: 'COLD_STORAGE_HOLD',
        layer: 2
      },
      {
        id: 'ari:cloud:identity::user/712020:d412e8f4-3710-4a1c-8f09-10482a910004',
        type: 'QA_REVIEWER',
        code: 'USR-SREYES',
        label: 'Dr. Sofia Reyes',
        subtitle: 'Author · Assay Chemistry Lead',
        status: 'SIGNED',
        layer: 3
      },
      {
        id: 'ari:cloud:identity::user/712020:e519a0b2-3712-4c9e-9111-10482a910005',
        type: 'QA_REVIEWER',
        code: 'USR-DKIM',
        label: 'Daniel Kim, RAC',
        subtitle: 'QA Review · Independent Verified',
        status: 'SIGNED',
        layer: 3
      }
    ],
    edges: [
      {
        id: 'e-371-1',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/37108`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/883710`,
        relation: 'jira_issue_linked_confluence_page',
        referencedVersion: 'v4.1',
        status: 'VALID'
      },
      {
        id: 'e-371-2',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/37108`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/883719`,
        relation: 'jira_issue_linked_confluence_page',
        status: 'PENDING_VOE'
      },
      {
        id: 'e-371-3',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/883710`,
        to: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-tr701`,
        relation: 'protocol_governs_device_lot',
        status: 'VALID'
      },
      {
        id: 'e-371-4',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/37108`,
        to: 'ari:cloud:identity::user/712020:d412e8f4-3710-4a1c-8f09-10482a910004',
        relation: 'user_contributed_to_jira_issue',
        status: 'VALID'
      },
      {
        id: 'e-371-5',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/883710`,
        to: 'ari:cloud:identity::user/712020:e519a0b2-3712-4c9e-9111-10482a910005',
        relation: 'user_contributed_to_confluence_page',
        status: 'VALID'
      }
    ],
    signatureSteps: [
      {
        meaningOfSignature: 'Author',
        signerId: '712020:d412e8f4-3710-4a1c-8f09-10482a910004',
        signerName: 'Dr. Sofia Reyes',
        signerRole: 'Assay Chemistry Lead',
        signedAtUtc: '2026-11-26T15:00:00Z'
      },
      {
        meaningOfSignature: 'QA_Review',
        signerId: '712020:e519a0b2-3712-4c9e-9111-10482a910005',
        signerName: 'Daniel Kim, RAC',
        signerRole: 'Quality Compliance Lead',
        signedAtUtc: '2026-11-29T18:12:40Z'
      }
    ]
  }),

  buildScenario({
    id: 'capa-355',
    capa: {
      key: 'CAPA-355',
      ari: `ari:cloud:jira:${CLOUD_ID}:issue/35519`,
      title: 'Class II Wearable ECG Patch BLE Telemetry Packet CRC Hardening',
      deviceFamily: 'PulseGrid S2 Continuous ECG Biosensor',
      fdaClass: 'Class II',
      site: 'Zurich MedTech Engineering Center',
      owner: 'Elena Lindqvist',
      ownerAccountId: '712020:f620b1c3-3550-4f2d-8222-10482a910006',
      eventAwareDate: '2026-10-12T08:30:00Z',
      mdrReportable: false,
      mdrSubmitted: false,
      softwareImpacted: true,
      iec62304VerificationId: 'SWV-2026-740',
      sopReferencedVersion: 'v5.0',
      voeStatus: 'VERIFIED',
      affectedLots: ['LOT-26-PG208'],
      rootCauseSummary:
        'High-interference hospital telemetry environments triggered 0.4% BLE frame drops without CRC-16 retransmit acknowledgment on legacy patch revision B.',
      correctiveActionPlan:
        'Implemented CRC-16 + automatic retransmit queue in firmware v2.8.0, validated under SOP-SW-301 v5.0 & SWV-2026-740, and verified 0.00% packet loss across 500-hour clinical VoE.'
    },
    nodes: [
      {
        id: `ari:cloud:jira:${CLOUD_ID}:issue/35519`,
        type: 'CAPA',
        code: 'CAPA-355',
        label: 'Class II ECG Biosensor Release',
        subtitle: 'Grade A · Full DHF & Part 11 Verified',
        status: 'VERIFIED',
        layer: 0
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/883551`,
        type: 'SOP',
        code: 'SOP-SW-301',
        label: 'IEC 62304 BLE Verification Protocol',
        subtitle: 'Ref v5.0 · Active v5.0 (CURRENT)',
        activeVersion: 'v5.0',
        status: 'CURRENT',
        layer: 1
      },
      {
        id: `ari:cloud:confluence:${CLOUD_ID}:page/883559`,
        type: 'VOE',
        code: 'VOE-355',
        label: '500-Hour Telemetry Effectiveness VoE',
        subtitle: 'VERIFIED · 0.00% Packet Drop',
        status: 'VERIFIED',
        layer: 1
      },
      {
        id: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-pg208`,
        type: 'DEVICE_LOT',
        code: 'LOT-26-PG208',
        label: 'PulseGrid S2 Release Batch 208',
        subtitle: '2,500 units · Cleared for Ship',
        unitsShipped: 2500,
        distributionStatus: 'RELEASE_CLEARED',
        layer: 2
      },
      {
        id: 'ari:cloud:identity::user/712020:f620b1c3-3550-4f2d-8222-10482a910006',
        type: 'QA_REVIEWER',
        code: 'USR-ELINDQVIST',
        label: 'Elena Lindqvist',
        subtitle: 'Author · Embedded Clinical Lead',
        status: 'SIGNED',
        layer: 3
      },
      {
        id: 'ari:cloud:identity::user/712020:a731c2d4-3551-4e3f-9333-10482a910007',
        type: 'QA_REVIEWER',
        code: 'USR-MWEBER',
        label: 'Dr. Marcus Weber',
        subtitle: 'QA Review · Independent CQA',
        status: 'SIGNED',
        layer: 3
      },
      {
        id: 'ari:cloud:identity::user/712020:b842d3e5-3552-4a4c-8444-10482a910008',
        type: 'QA_REVIEWER',
        code: 'USR-NCHEN',
        label: 'Nadia Chen, VP RA/QA',
        subtitle: 'Regulatory Release Authority',
        status: 'SIGNED',
        layer: 3
      }
    ],
    edges: [
      {
        id: 'e-355-1',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/35519`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/883551`,
        relation: 'jira_issue_linked_confluence_page',
        referencedVersion: 'v5.0',
        status: 'VALID'
      },
      {
        id: 'e-355-2',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/35519`,
        to: `ari:cloud:confluence:${CLOUD_ID}:page/883559`,
        relation: 'jira_issue_linked_confluence_page',
        status: 'VALID'
      },
      {
        id: 'e-355-3',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/883551`,
        to: `ari:cloud:cmdb:${CLOUD_ID}:object/lot-pg208`,
        relation: 'protocol_governs_device_lot',
        status: 'VALID'
      },
      {
        id: 'e-355-4',
        from: `ari:cloud:jira:${CLOUD_ID}:issue/35519`,
        to: 'ari:cloud:identity::user/712020:f620b1c3-3550-4f2d-8222-10482a910006',
        relation: 'user_contributed_to_jira_issue',
        status: 'VALID'
      },
      {
        id: 'e-355-5',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/883551`,
        to: 'ari:cloud:identity::user/712020:a731c2d4-3551-4e3f-9333-10482a910007',
        relation: 'user_contributed_to_confluence_page',
        status: 'VALID'
      },
      {
        id: 'e-355-6',
        from: `ari:cloud:confluence:${CLOUD_ID}:page/883559`,
        to: 'ari:cloud:identity::user/712020:b842d3e5-3552-4a4c-8444-10482a910008',
        relation: 'user_contributed_to_confluence_page',
        status: 'VALID'
      }
    ],
    signatureSteps: [
      {
        meaningOfSignature: 'Author',
        signerId: '712020:f620b1c3-3550-4f2d-8222-10482a910006',
        signerName: 'Elena Lindqvist',
        signerRole: 'Embedded Clinical Firmware Lead',
        signedAtUtc: '2026-11-10T10:15:00Z'
      },
      {
        meaningOfSignature: 'QA_Review',
        signerId: '712020:a731c2d4-3551-4e3f-9333-10482a910007',
        signerName: 'Dr. Marcus Weber',
        signerRole: 'Senior Quality Assurance Manager',
        signedAtUtc: '2026-11-12T13:42:18Z'
      },
      {
        meaningOfSignature: 'Regulatory_Release',
        signerId: '712020:b842d3e5-3552-4a4c-8444-10482a910008',
        signerName: 'Nadia Chen, VP RA/QA',
        signerRole: 'VP Regulatory Affairs & Quality',
        signedAtUtc: '2026-11-14T09:05:51Z'
      }
    ]
  })
];

export const TEAMWORK_GRAPH_QUERIES = [
  {
    id: 'curated-user-capa',
    title: 'Curated Query: User Assigned CAPA Work Items',
    endpoint: 'api.asUser().requestTeamworkGraph() -> /graphql/twg',
    scopeRequired: 'read:graph:issue:jira, read:graph:user:atlassian',
    query: `query biotrace_userAssignedCapas($userId: ID!, $first: Int!) {
  atlassianUserAssignedJiraWorkItems(userId: $userId, first: $first) {
    edges {
      node {
        ... on JiraWorkItem {
          id
          title
          status { name }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`
  },
  {
    id: 'graphstore-issue-sop',
    title: 'GraphStore Relationship: jira_issue_linked_confluence_page',
    endpoint: 'api.asUser().requestGraph() -> /gateway/api/graphql',
    scopeRequired: 'read:graph:issue:jira, read:graph:page:confluence',
    query: `query biotrace_issueLinkedSopPages($issueAri: ID!, $first: Int!) {
  graphStore {
    jiraIssueLinkedConfluencePage(id: $issueAri, first: $first) {
      edges {
        node {
          id
          ... on ConfluencePage {
            title
            version { number }
          }
        }
      }
    }
  }
}`
  },
  {
    id: 'graphstore-user-sop',
    title: 'GraphStore Relationship: user_contributed_to_confluence_page',
    endpoint: 'api.asUser().requestGraph() -> /gateway/api/graphql',
    scopeRequired: 'read:graph:user:atlassian, read:graph:page:confluence',
    query: `query biotrace_sopContributors($pageAri: ID!, $first: Int!) {
  graphStore {
    userContributedToConfluencePageInverse(id: $pageAri, first: $first) {
      edges {
        node {
          id
          ... on AtlassianAccountUser {
            name
            accountId
          }
        }
      }
    }
  }
}`
  },
  {
    id: 'cypher-blast-radius',
    title: 'Persisted Cypher Traversal: Multi-Hop CAPA -> SOP -> Device Lot Blast Radius',
    endpoint: 'api.asUser().requestGraph() -> /gateway/api/graphql (cypherQueryV2)',
    scopeRequired: 'read:graph:issue:jira, read:graph:page:confluence, read:graph:assets-object:atlassian',
    query: `query biotrace_cypherBlastRadius($capaAri: ID!) {
  graphStore {
    cypherQueryV2(
      query: "MATCH (c:JiraWorkItem {ari: $capaAri})-[r1:jira_issue_linked_confluence_page]->(s:ConfluencePage) OPTIONAL MATCH (s)-[r2:protocol_governs_device_lot]->(l:AssetsObject) RETURN c.ari, s.ari, l.ari"
      params: { capaAri: $capaAri }
    ) {
      edges {
        node { columns { key value { ... on GraphStoreCypherQueryV2AriValue { ari } } } }
      }
    }
  }
}`
  }
];

export function getScenarioById(id) {
  return REGULATORY_SCENARIOS.find((s) => s.id === id || s.capa.key === id) || REGULATORY_SCENARIOS[0];
}
