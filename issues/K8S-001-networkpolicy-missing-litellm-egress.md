# Helm NetworkPolicy Denies Egress to LiteLLM AI Gateway

**Severity:** High
**Area:** K8s
**Evidence:**
- [deploy/helm/vitrin/templates/networkpolicy.yaml#L1-L12](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/templates/networkpolicy.yaml#L1-L12): Default-deny egress policy (`vitrin-default-deny`)
- [deploy/helm/vitrin/templates/networkpolicy.yaml#L42-L74](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/templates/networkpolicy.yaml#L42-L74): Egress rules allow only `cnpg.io/cluster: vitrin-pg` (5432), `namespace: kafka` (9092), `namespace: core` (8000), and `kube-dns` (53). No egress rule exists for LiteLLM gateway.

**Description:**
The Helm chart enforces strict default-deny Kubernetes NetworkPolicies for all components. The egress rules whitelist Postgres, Kafka, Core, and DNS, but completely omit egress rules to reach the shared LiteLLM gateway (which runs in the cluster under `litellm` or `ai-gateway` namespace or external in-country gateway).

**Impact:**
When deployed to a Kubernetes cluster enforcing NetworkPolicies, all outgoing HTTP/HTTPS calls from `vitrin-ai` or `vitrin-api` to LiteLLM will be dropped by the network plugin, completely breaking all AI features (bullet rewriting, translation, ATS checks).

**Remediation:**
Add an egress rule in `networkpolicy.yaml` allowing TCP port 443 / 8000 to the shared LiteLLM gateway namespace and service (e.g. `kubernetes.io/metadata.name: litellm`).

**Related:**
- [docs/rules/shared-ai-architecture.md §2](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/docs/rules/shared-ai-architecture.md)
- [deploy/helm/vitrin/templates/networkpolicy.yaml](file:///c:/Users/Mohammad/.antigravity-profiles/Farhad/home/Desktop/pendings/resana-pack/vitrin/deploy/helm/vitrin/templates/networkpolicy.yaml)
- [AI-003](AI-003-missing-litellm-client-and-env-vars.md)
