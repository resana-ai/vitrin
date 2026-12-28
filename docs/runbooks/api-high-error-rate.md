# Runbook: Vitrin API High Error Rate

## Alert Name
`VitrinApiHighErrorRate`

## Severity
Critical

## Description
Fires when the HTTP 5xx error rate for `vitrin-api`, measured at the gateway, exceeds 1% over 2 minutes.

## Diagnosis
1. Check Argo CD application status for the environment:
   ```bash
   argocd app get vitrin-production
   ```
2. Inspect `vitrin-api` pod logs in the `vitrin` namespace:
   ```bash
   kubectl logs -n vitrin -l app.kubernetes.io/component=api --tail=100
   ```
3. Check CloudNativePG cluster health:
   ```bash
   kubectl cnpg status vitrin-pg -n vitrin
   ```
4. Check that Resana Core answers (`core_refused` and `ai_unavailable` in the logs) and that Kafka is reachable from `vitrin-relay`.

## Mitigation
1. If a new release caused it, set the image tag of the version before: [deployment.md](deployment.md).
2. If Core does not answer, wait for Core: what needs it answers 503 and nothing is lost.
3. If database connections run out, scale `vitrin-pg-pooler`.
