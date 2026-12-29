# Vitrin Helm Chart Does Not Declare resana-service Umbrella Dependency

**Severity:** Medium
**Area:** K8s
**Evidence:**
- [deploy/helm/vitrin/Chart.yaml#L1-L17](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/Chart.yaml#L1-L17): No `dependencies` block declared
- [deploy/helm/vitrin/templates/_helpers.tpl#L4-L49](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/templates/_helpers.tpl#L4-L49): Manually duplicates `resana-service.*` helper templates

**Description:**
Handbook §11 specifies that product Helm charts must depend on the standardized `resana-service` common library/umbrella chart to ensure uniform pod security standards, label definitions, probe configurations, and observability setups across all 17 Resana services. The Vitrin chart contains no `dependencies:` section in `Chart.yaml` and instead copy-pastes helper definitions manually.

**Impact:**
Diverges from organization-wide Helm maintenance standards. Platform-wide updates to security contexts, ingress routing annotations, or telemetry hooks will not automatically propagate to Vitrin.

**Remediation:**
Declare `dependencies:` in `deploy/helm/vitrin/Chart.yaml` referencing `resana-service` (from repository `https://charts.resana.ai` or internal OCI registry). Refactor templates to leverage shared subchart helpers.

**Related:**
- [docs/rules/engineering-handbook.md §11.1](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/engineering-handbook.md)
