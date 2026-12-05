# Privacy & Data Residency Policy — BioTrace CAPA

**Effective Date:** December 5, 2026  
**Publisher:** Ngo Minh Tam (`ngominhtam1998`)  
**App Architecture:** 100% Atlassian Forge Hosted (**Runs on Atlassian** Eligible — Zero External Egress)

## 1. Zero External Data Egress
BioTrace CAPA executes exclusively on Atlassian Forge managed infrastructure (`nodejs22.x` runtime) and persists state strictly inside Atlassian-managed Key-Value Storage (`@forge/kvs`).

- **Zero external HTTP calls (`permissions.external` is intentionally absent from `manifest.yml`).**
- **Zero external LLM, analytics, telemetry, or third-party cloud APIs.**
- **Zero customer Protected Health Information (PHI) or patient identifiers are collected or transmitted outside the customer's Atlassian Cloud site.**

## 2. Data Accessed Within Atlassian Cloud
BioTrace CAPA requests least-privilege scopes to evaluate Quality Management System (QMS) traceability across Jira and Confluence:

- **Teamwork Graph API (`read:graph:issue:jira`, `read:graph:project:jira`, `read:graph:issue-status:jira`, `read:graph:issue-remote-link:jira`, `read:graph:version:jira`, `read:graph:page:confluence`, `read:graph:space:confluence`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:assets-object:atlassian`):** Reads graph relationships linking CAPA/NCR Jira work items, Confluence SOP/Validation Protocols, Atlassian reviewers, and asset objects in the active user's permission context.
- **Jira & Confluence APIs (`read:jira-work`, `write:jira-work`, `read:page:confluence`, `read:confluence-content.summary`, `read:me`):** Reads CAPA metadata and SOP versions, and posts FDA Design History File (DHF) Traceability Matrix ADF comments only when explicitly triggered by an authorized user.
- **App Storage (`storage:app`):** Stores deterministic compliance scores, hash-chained 21 CFR Part 11 electronic signature manifests, and audit trail snapshots scoped strictly to the tenant installation inside `@forge/kvs`.

## 3. Data Retention & Deletion
All data stored in `@forge/kvs` resides within Atlassian's tenant-isolated storage lifecycle and is deleted automatically upon app uninstallation per Atlassian Forge data residency policies. Users may also clear stored evaluation snapshots from within the app at any time.

## 4. Security & Regulatory Posture
Electronic signature chains computed by BioTrace CAPA use deterministic FIPS 180-4 SHA-256 hash chaining (`prevHash + recordPayload`) to provide tamper-evident verification aligned with FDA 21 CFR Part 11 (§11.50 & §11.100) and ISO 13485 §8.5.2 change-control workflows. Final regulatory release decisions remain the responsibility of the customer's Quality Assurance & Regulatory Affairs unit.

## 5. Contact
For privacy, security, or regulatory documentation inquiries, open an issue at [github.com/ngominhtam1998/biotrace-capa](https://github.com/ngominhtam1998/biotrace-capa).
