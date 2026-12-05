# Codegeist 2026 — Devpost Submission Copy (`BioTrace CAPA`)

> **Manager Handoff Notes:**
> - **YouTube Upload Target:** `@tamngo-b1s` (`media/biotrace_capa_demo_1080p.mp4`, 152.1s / 2:32, 1080p 30fps, -14.0 LUFS, -1.5 dBFS peak)
> - **Thumbnail / Cover Image:** `media/cover_1200x675.png` (1200×675)
> - **Gallery Screenshots (5 × 1280×720):**
>   1. `media/01_teamwork_graph_blast_radius.png`
>   2. `media/02_capa_iso13485_clause_gate.png`
>   3. `media/03_part11_tamper_detected.png`
>   4. `media/04_teamwork_graph_graphql.png`
>   5. `media/05_fda_dossier_adf_export.png`
> - **Primary Track:** **Apps for Specialized Industries** ($15,000 / $8,000 / $5,000)
> - **Bonus Track:** **Best Apps with Teamwork Graph Integration** ($1,500 × 6)
> - **Runs on Atlassian Eligible:** YES (Verified by `forge deploy -e production` — v2.1.0, 0 external egress!)

---

## Project Name
`BioTrace CAPA`

## Tagline (<= 200 chars)
FDA 21 CFR Part 11 & ISO 13485 CAPA change-control, Design History File traceability & Atlassian Teamwork Graph regulatory control tower — 100% Runs on Atlassian with zero egress.

## Public Links
- **GitHub Repository (MIT):** `https://github.com/ngominhtam1998/biotrace-capa`
- **Live Interactive Sandbox (GitHub Pages):** `https://ngominhtam1998.github.io/biotrace-capa/`
- **GitHub Release (`v1.0.0` with 1080p Demo MP4):** `https://github.com/ngominhtam1998/biotrace-capa/releases/tag/v1.0.0`
- **Atlassian Forge App ID (Production v2.1.0):** `ari:cloud:ecosystem::app/1057ec49-481d-458f-a7cc-e87da8cbf343`
- **Live Jira Production Install:** `https://ngominhtam1998.atlassian.net/jira/apps/1057ec49-481d-458f-a7cc-e87da8cbf343/3da9f10f-f308-43a1-9688-b749b45291db`
- **Live Confluence Production Install:** `https://ngominhtam1998.atlassian.net/wiki/apps/1057ec49-481d-458f-a7cc-e87da8cbf343/3da9f10f-f308-43a1-9688-b749b45291db/biotrace-capa`
- **Privacy Policy:** `https://github.com/ngominhtam1998/biotrace-capa/blob/main/PRIVACY.md`
- **Demo Video (YouTube):** `<INSERT @tamngo-b1s YOUTUBE URL AFTER UPLOAD>`

---

## Built With (Tags)
`atlassian-forge`, `teamwork-graph`, `jira`, `confluence`, `graphql`, `nodejs`, `javascript`, `svg`, `fda-21-cfr-part-11`, `iso-13485`, `runs-on-atlassian`

---

## Full Project Story (Paste into Devpost "About the project")

### Inspiration
MedTech, IVD diagnostics, and pharmaceutical quality teams already live in Jira and Confluence—tracking Corrective and Preventive Actions (CAPAs) and Nonconformance Reports (NCRs) in Jira while authoring Standard Operating Procedures (SOPs) and IQ/OQ/PQ validation protocols in Confluence. Yet regulatory traceability breaks silently between products:

- A Class III infusion pump CAPA still cites **SOP-FW-118 v2.1** after QA approved **v2.4** in Confluence.
- Statistical **Verification of Effectiveness (VoE)** sits incomplete while affected field lots remain in hospital circulation.
- An engineer accidentally self-approves their own CAPA under **QA Review**, violating **21 CFR 11.100** signer independence.
- A **30-day FDA 21 CFR 803.50 Medical Device Reporting (MDR)** clock quietly crosses Day 31 without filing.
- Regulated organizations cannot ship sensitive Design History File (DHF) records to third-party AI clouds due to strict data-residency and compliance boundaries.

We built **BioTrace CAPA** to solve all five problems natively inside Atlassian Cloud—powered by **Atlassian Teamwork Graph** and 100% **Runs on Atlassian** eligible with **zero external network egress**.

### What it does
BioTrace CAPA deploys across **Jira (`jira:globalPage`, `jira:issuePanel`)**, **Confluence (`confluence:globalPage`, `confluence:contentBylineItem`)**, and asynchronous Forge **Triggers (`avi:jira:updated:issue`, `avi:confluence:updated:page`)** to provide five integrated clinical quality capabilities:

1. **Atlassian Teamwork Graph Blast-Radius & Lineage Map:** Executes multi-hop BFS/DFS traversal across Jira CAPAs, Confluence SOPs/VoEs, manufacturing device lots, and Atlassian QA reviewers—surfacing orphaned CAPAs, stale SOP revision drift (`v2.1 → v2.4`), missing VoE proof, overdue 30-day FDA MDR windows, and exact impacted field unit counts on an interactive layered SVG lineage graph with clickable ARI node inspection.
2. **7-Clause FDA / ISO 13485 / IEC 62304 Readiness Gate:** Scores every change control deterministically (`0–100`, Grade `A–F`, `RELEASE_READY` / `CAPA_HOLD` / `FDA_RECALL_HOLD`) across `21 CFR 820.100`, `ISO 13485 §7.3.9`, `ISO 13485 §8.5.2`, `21 CFR 11.50`, `21 CFR 11.100`, `21 CFR 803.50`, and `IEC 62304 §5.5` with prioritized P0/P1 remediation checklists across four realistic clinical datasets (`CAPA-402` Infusion Pump Firmware Drift, `CAPA-389` Sterile Packaging Seal Variance, `CAPA-371` Troponin-I IVD Calibration, and `CAPA-355` Grade A ECG Biosensor Release).
3. **FDA 21 CFR Part 11 Cryptographic E-Signature Ledger & Live Tamper Simulator:** Binds each controlled CAPA snapshot into a deterministic **FIPS 180-4 SHA-256** hash chain (`Author → QA_Review → Regulatory_Release`), enforcing genesis continuity, `Author != QA` independence, and monotonic UTC timestamps. Clicking **"Simulate 1-Byte Record Tamper"** injects a silent 1-byte post-signature mutation into Grade A `CAPA-355` and immediately shatters the SHA-256 digest binding (`TAMPER_DETECTED` → `FDA_RECALL_HOLD`).
4. **Teamwork Graph GraphQL Explorer:** Inspects and executes real Atlassian Teamwork Graph queries (`api.asUser().requestTeamworkGraph('/graphql/twg')` curated queries + GraphStore `jiraIssueLinkedConfluencePage`, `userContributedToConfluencePageInverse`, and `cypherQueryV2` multi-hop blast-radius traversals) alongside our `manifest.yml` declaring **10 official granular `read:graph:*` scopes**.
5. **FDA Inspection Readiness Dossier & Jira ADF v1 Export:** Generates complete Markdown DHF Traceability Dossiers and valid **Jira Atlassian Document Format (ADF v1)** tables persisted in `@forge/kvs` and postable directly as Jira CAPA issue comments.

### How we built it
- **Atlassian Forge Native Architecture (`nodejs22.x`, `arm64`, `@forge/api`, `@forge/kvs`, `@forge/resolver`):** Zero external API calls (`permissions.external` intentionally absent), passing `forge lint` with `0` errors and `0` warnings and verified **`Runs on Atlassian` eligible** upon production deployment (`v2.1.0`).
- **Genuine Teamwork Graph API Integration:** Uses `@forge/api` `api.asUser().requestTeamworkGraph()` and `api.asUser().requestGraph()` with 10 least-privilege granular Teamwork Graph scopes (`read:graph:issue:jira`, `read:graph:project:jira`, `read:graph:issue-status:jira`, `read:graph:issue-remote-link:jira`, `read:graph:version:jira`, `read:graph:page:confluence`, `read:graph:space:confluence`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:assets-object:atlassian`), with deterministic regulatory graph fallback when evaluated in a fresh site or standalone sandbox.
- **Shared Deterministic Core Engine (`src/core/engine.js`):** Pure ES modules with zero external runtime dependencies—including a pure-JS FIPS 180-4 SHA-256 implementation verified byte-for-byte against Node.js `node:crypto`—shared 1:1 between the Forge Lambda backend and the zero-dependency Custom UI / GitHub Pages sandbox.

### Challenges we ran into
- **Granular Teamwork Graph & Cross-Product Scope Precision:** Atlassian's Forge linter strictly distinguishes v2 Confluence REST scopes (`read:page:confluence`), async trigger scopes (`read:confluence-content.summary`), and Teamwork Graph per-object scopes (`read:graph:*`). Validating against live `forge lint` and `@forge/manifest`'s `getTeamworkGraphScopes()` catalog ensured 0 warnings and clean simultaneous installation onto both Jira and Confluence.
- **Deterministic Offline-Safe Cryptographic Hashing:** Rather than depending on origin-restricted browser `crypto.subtle` or external crypto bundles, we implemented pure FIPS 180-4 SHA-256 directly in our shared engine and verified exact digest parity across Node.js and browser runtimes.

### Accomplishments that we're proud of
- **Zero-Defect Production Verification:** `forge lint` reports `No issues found.`, production deploy v2.1.0 is verified **`Runs on Atlassian` eligible**, and the app is installed live on both Jira and Confluence (`ngominhtam1998.atlassian.net`).
- **20/20 Automated Tests & Zero-Error Browser QA:** Full Node.js test coverage of Teamwork Graph BFS/DFS traversal, stale SOP detection, MDR deadline breaches, 1-byte SHA-256 tamper detection, signer independence, ADF v1 generation, and `@forge/manifest` validation—paired with Headless Chrome QA confirming `0` console errors, `0` page errors, `0` failed requests, and `0px` horizontal overflow at both `1440×900` and `1280×720`.

### What's next for BioTrace CAPA
- **Atlassian Rovo Agent Integration:** Expose BioTrace CAPA's deterministic Teamwork Graph blast-radius evaluator and 7-clause FDA readiness scorer as read-only Rovo Actions for QA directors asking *"Which field lots are blocked by stale SOPs this week?"*
- **Automated eMDR Form 3500A XML Draft Export:** Generate FDA ESG-compatible MedWatch eMDR XML packages directly inside Forge when `21 CFR 803.50` thresholds trigger.
- **EU MDR / Annex II Technical Documentation Mapping:** Extend the clause gate engine to cover EU MDR 2017/745 Post-Market Surveillance (PMS) and PSUR periodic reporting.
