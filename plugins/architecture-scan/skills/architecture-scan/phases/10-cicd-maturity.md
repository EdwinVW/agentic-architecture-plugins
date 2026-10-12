# Phase 10: CI/CD Maturity

## Goal
Determine how the codebase is built, tested, and deployed. If no CI/CD configuration
or documentation describing build/deploy process can be found anywhere in scope, this
MUST be explicitly flagged as a gap in this report — never silently omitted.

Also determine what security gates the pipeline enforces before code reaches
production: dependency/SCA vulnerability scanning, SAST, secret scanning,
container/image scanning, IaC scanning, branch protection/required reviews, and
artifact signing/provenance. Do not attempt a live CVE lookup or judge whether a tool's
findings are actually acted upon — only report whether the tooling/config is present
and wired into the pipeline (or absent).

## Inputs
- `02-navigation-map.md` (Build & Deploy Configuration Locations section; scope contract —
  skip any Directory Map row marked `In Scope: no` and anything matching an Exclusions row
  marked `Exclude: yes`)
- `04-subsystems.md`
- `03-tech-stack.md`

## Output
Write `10-cicd-maturity.md` with these sections:

```
# Phase 10: CI/CD Maturity

## Summary
<2-4 sentences: overall CI/CD maturity, or an explicit statement that no CI/CD
evidence was found>

## Pipeline Inventory
| Subsystem | CI tool/config found | Build steps | Test execution in pipeline? | Deploy mechanism | Security scans present? (SAST/SCA/secrets/container/IaC) | Location |
|---|---|---|---|---|---|---|

If no configuration is found for a subsystem, write "NONE FOUND" in that row rather
than leaving it blank or omitting the subsystem.

## Security Gates
For each subsystem/pipeline, explicitly state what was checked and what was found for
each gate type below, even if the answer is "none found" — do not silently omit a gate
type:
- **Dependency/SCA vulnerability scanning:** Dependabot, Renovate, or equivalent bot
  config; CI steps running `npm audit`/`pnpm audit`, `dotnet list package
  --vulnerable`, `pip-audit`, or third-party SCA tools (Snyk, OWASP Dependency-Check,
  Trivy, Mend/WhiteSource); SBOM generation.
- **SAST (static application security testing):** CodeQL, SonarQube, Semgrep, or
  equivalent, and whether it runs on every PR/push or only ad hoc.
- **Secret scanning:** gitleaks, trufflehog, GitHub secret scanning, or equivalent.
- **Container/image scanning:** Trivy, Grype, Docker Scout, or equivalent, for any
  Dockerfile/image build steps found.
- **IaC scanning:** checkov, tfsec, or equivalent — only applicable if
  Terraform/CloudFormation/other IaC is present in scope.
- **Branch protection & required reviews:** evidence from repo config visible in scope
  (e.g. CODEOWNERS, branch protection rules committed as code) — note if this can't be
  verified from the codebase alone (branch protection is often platform-side config,
  not a file) and flag as an open question rather than asserting absence.
- **Artifact signing/provenance:** cosign, Sigstore, SLSA provenance attestation, or
  equivalent.

## Gaps
Explicitly list: missing CI for any subsystem, no automated deployment found, no
evidence of environment promotion (dev/test/prod), no rollback mechanism found, and
any security gate from the list above that was not found, e.g. "no dependency
vulnerability scanning found for subsystem X — pipeline runs tests only" or "no secret
scanning found in any pipeline in scope".

## Positive Observations
Well-configured pipelines, good separation of build/test/deploy stages, evidence of
automated quality gates, and any security gates found (name the specific tool/config
and what it covers).
```

## Evidence Rules
Every pipeline claim must cite the actual config file (`path:line` for specific steps).
A "NONE FOUND" conclusion must state what locations were checked (standard CI config
paths for the detected tech stack, plus anything the navigation map flagged) so the gap
is verifiable, not just asserted. This applies equally to every Security Gates entry —
"none found" still requires stating what was checked.
