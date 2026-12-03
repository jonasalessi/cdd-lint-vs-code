---
name: security-audit
description: Threat-model and audit CDD Lint (cdd-lint-vscode), a commit range or a PR for exploitable behaviour. Covers the surfaces a VS Code extension that runs a linter binary actually has, being a hostile workspace (files, file names, cdd.config.yaml), the binary discovery and the cdd.binaryPath setting, the cdd processes it runs, the managed binary download, checksum and archive extraction, the CI and release workflows with the Marketplace token, and the npm dependencies. Use for a dedicated security review, when post-audit or pr-audit asks for it, or when a change touches src/install, src/binary, src/analysis/runCddCheck.ts, src/config, the workspace-trust capabilities, scripts/fetch-cdd.mjs or a workflow.
metadata:
  author: Jonas Alessi
  reference: Entry point for the security-audit mode of the pipeline skill from the same set
  version: a1f89ff
---

# Security audit

This skill is an entry point. The procedure lives in the `pipeline` skill,
so that the project profile is built before the audit starts.

Run the `pipeline` skill with the arguments `security-audit` followed by
the scope you were given: a PR number, a commit range, or nothing for the
whole repository.

Do not audit from this file, and do not read the procedure directly
without the pipeline: the audit needs the profile from pipeline Step 0.
