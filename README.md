# BioTrace CAPA

**FDA 21 CFR Part 11 & ISO 13485 CAPA Change-Control, Design History File Traceability & Atlassian Teamwork Graph Regulatory Control Tower**

![BioTrace CAPA Cover](./media/cover_1200x675.png)

> **Codegeist 2026 Submission**  
> **Primary Category:** Apps for Specialized Industries (MedTech, Pharma, Clinical Quality & Regulated Manufacturing)  
> **Bonus Category:** Best Apps with Teamwork Graph Integration  
> **Program Eligibility:** **Runs on Atlassian Eligible** (100% Forge-hosted `nodejs22.x` compute + `@forge/kvs` storage · **0 external egress**)

- **Live Interactive Sandbox (GitHub Pages):** [https://ngominhtam1998.github.io/biotrace-capa/](https://ngominhtam1998.github.io/biotrace-capa/)
- **Production Atlassian Forge App ID:** `ari:cloud:ecosystem::app/1057ec49-481d-458f-a7cc-e87da8cbf343` (v2.1.0 · Installed live on Jira & Confluence)
- **License:** MIT ([LICENSE](./LICENSE)) · **Privacy & Data Residency:** [PRIVACY.md](./PRIVACY.md)

---

## Why BioTrace CAPA Exists

Medical device, IVD, and pharmaceutical engineering teams manage Corrective and Preventive Actions (CAPAs) and Nonconformance Reports (NCRs) in Jira while maintaining controlled Standard Operating Procedures (SOPs) and IQ/OQ/PQ validation protocols in Confluence. When a Jira CAPA still references a superseded SOP revision (`v2.1` vs active `v2.4`), lacks statistical Verification of Effectiveness (VoE), misses the statutory **30-day FDA 21 CFR 803.50 MDR reporting window**, or suffers an unverified post-signature edit, teams face FDA Form 483 observations, warning letters, and multi-million-dollar Class III device recalls.

**BioTrace CAPA** turns Jira and Confluence into an audit-ready, zero-egress regulatory control tower powered by **Atlassian Teamwork Graph** and deterministic **FIPS 180-4 SHA-256** electronic signature verification.

---

## Key Capabilities

### 1. Atlassian Teamwork Graph Multi-Hop Blast-Radius Traversal
- Connects directly to Atlassian Teamwork Graph via `api.asUser().requestTeamworkGraph()` (`/graphql/twg`) and Atlassian GraphStore (`api.asUser().requestGraph()`, `jiraIssueLinkedConfluencePage`, `userContributedToConfluencePageInverse`, `cypherQueryV2`).
- Declares **10 granular, least-privilege Teamwork Graph scopes** in `manifest.yml`:
  `read:graph:issue:jira`, `read:graph:project:jira`, `read:graph:issue-status:jira`, `read:graph:issue-remote-link:jira`, `read:graph:version:jira`, `read:graph:page:confluence`, `read:graph:space:confluence`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:assets-object:atlassian`.
- Runs deterministic multi-hop BFS/DFS lineage traversal across **Jira CAPAs ↔ Confluence SOPs/VoEs ↔ Manufacturing Device Lots ↔ Atlassian QA Reviewers** to detect:
  - Orphaned CAPAs with zero linked controlled SOPs
  - Stale Confluence SOP revision drift (`v2.1` referenced vs `v2.4` active)
  - Missing or incomplete Verification of Effectiveness (VoE)
  - Overdue 30-day FDA MDR reporting windows (`21 CFR 803.50`)
  - Exact field blast radius across manufacturing lots and deployed clinical units

### 2. FDA 21 CFR Part 11 Cryptographic E-Signature Chain & Live Tamper Simulator
- Pure-JS deterministic **FIPS 180-4 SHA-256** hash chaining (`prevHash` + canonicalized signature payload + bound `recordDigest`) running identically across Forge `nodejs22.x` and Custom UI.
- Enforces **5 strict Part 11 invariants**:
  1. Genesis & hash-chain continuity (`21 CFR 11.50`)
  2. Controlled CAPA payload digest binding (`21 CFR 11.70`) — live **"Simulate 1-Byte Record Tamper"** button flips 1 byte in `correctiveActionPlan` and immediately breaks the chain (`TAMPER_DETECTED` → `FDA_RECALL_HOLD`)
  3. Signer independence (`Author != QA_Review` & `Author != Regulatory_Release` under `21 CFR 11.100`)
  4. Monotonic immutable UTC timestamps (`21 CFR 11.10(e)`)
  5. Complete signature role coverage (`Author`, `QA_Review`, `Regulatory_Release`)

### 3. 7-Clause FDA / ISO 13485 / IEC 62304 Readiness Gate
Evaluates every CAPA deterministically (`0–100`, Grade `A–F`, `RELEASE_READY` / `CAPA_HOLD` / `FDA_RECALL_HOLD`):

| Clause | Standard | Weight | Regulatory Gate Control |
| --- | --- | ---: | --- |
| `21 CFR 820.100` | FDA QSR / QMSR | 18 | Documented Root Cause & Corrective Action Plan |
| `ISO 13485 §7.3.9` | ISO 13485:2016 | 16 | Design History File & Confluence SOP Revision Currency |
| `ISO 13485 §8.5.2` | ISO 13485:2016 | 16 | Statistical Verification of Effectiveness (VoE) Closure |
| `21 CFR 11.50` | FDA 21 CFR Part 11 | 16 | Tamper-Evident SHA-256 E-Signature Hash Chain |
| `21 CFR 11.100` | FDA 21 CFR Part 11 | 12 | Signer Independence (`QA != Author`) & Unique Identity |
| `21 CFR 803.50` | FDA MDR Reporting | 12 | 30-Day Medical Device Reporting Window Compliance |
| `IEC 62304 §5.5` | IEC 62304 | 10 | Software / Firmware Traceability & Blast-Radius Containment |

### 4. FDA Inspection Readiness Dossier & Jira ADF v1 Export
- One-click generation of an inspection-ready **Markdown DHF Traceability Dossier** and valid **Jira Atlassian Document Format (ADF v1)** JSON matrix persisted in `@forge/kvs` and postable straight onto Jira CAPA issues.

---

## Built-In MedTech & Pharma Scenarios

| Scenario | Device / Product | Gate Verdict | Score | Highlighted Detection |
| --- | --- | --- | ---: | --- |
| **CAPA-402** | NeuroFlow IV-900 Infusion Pump (Class III) | `FDA_RECALL_HOLD` | 40/100 (F) | Stale SOP `v2.1→v2.4`, missing VoE, 38d overdue MDR, **2,280 field units** |
| **CAPA-389** | CardioCath Sterile Guidewire Kit (Class II) | `CAPA_HOLD` | 56/100 (D) | **Author == QA self-approval breach** (`21 CFR 11.100`), stale ASTM F88 SOP |
| **CAPA-371** | BioQuant Dx Troponin-I IVD Cartridge (Class II) | `CAPA_HOLD` | 84/100 (B) | Active 15-day MDR countdown, pending 30-day stability VoE & VP release |
| **CAPA-355** | PulseGrid S2 Continuous ECG Biosensor (Class II) | `RELEASE_READY` | 100/100 (A) | All 7 clauses passed, 3 independent SHA-256 signatures — ready for 1-byte tamper demo |

---

## Screenshots

| Blast-Radius Teamwork Graph | ISO 13485 Clause Gate |
| --- | --- |
| ![Teamwork Graph Blast Radius](./media/01_teamwork_graph_blast_radius.png) | ![ISO 13485 Clause Gate](./media/02_capa_iso13485_clause_gate.png) |

| 21 CFR Part 11 Tamper Simulator | Teamwork Graph GraphQL Explorer |
| --- | --- |
| ![Part 11 Tamper Detection](./media/03_part11_tamper_detected.png) | ![Teamwork Graph Explorer](./media/04_teamwork_graph_graphql.png) |

---

## Forge Architecture & Zero-Egress Security

- **Forge Modules (`manifest.yml`):**
  - `jira:globalPage` (`biotrace-control-tower`)
  - `jira:issuePanel` (`biotrace-capa-panel`)
  - `confluence:globalPage` (`biotrace-confluence-tower`)
  - `confluence:contentBylineItem` (`biotrace-sop-byline`)
  - `trigger` (`biotrace-regulatory-trigger` listening to `avi:jira:updated:issue` and `avi:confluence:updated:page`)
- **Runtime:** `nodejs22.x` (`arm64`, 256 MB)
- **Storage:** `@forge/kvs` tenant-isolated storage
- **External Network Egress:** **None (`permissions.external` absent — verified `Runs on Atlassian` eligible)**

---

## Local Verification & Forge Deployment

```bash
# Install dependencies (zero heavy frontend bundlers)
npm install

# Build Custom UI (static/dashboard-ui/ + docs/), run all 20 Node.js tests & validate manifest.yml
npm run verify

# Official Atlassian Forge lint (0 errors, 0 warnings)
forge lint

# Deploy to production & install on Jira + Confluence
forge deploy -e production --non-interactive
forge install --non-interactive --confirm-scopes -e production -p jira -s <your-site>.atlassian.net
forge install --non-interactive --confirm-scopes -e production -p confluence -s <your-site>.atlassian.net
```
