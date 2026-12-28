# Vitrin · AI agents

[Introduction](index.md) · [Features](features.md) · **AI agents** · [Interfaces](interfaces.md) · [Deployment](deployment.md) · [فارسی](../fa/agents.md)

Make a copy of your résumé for a support lead opening. Compare each suggested edit with the source, keep one measurable example and preview the recipient view before creating a time-limited link.

<p align="center"><img src="../figures/ai.svg" alt="Request, assistant and review" width="496"></p>

## Try this request

> Show my résumé versions in Vitrin. Help me decide which one to adapt for a support role. Keep the original private and do not publish a page.

Open Copilot and check the active account, product and workspace. Choose a record you can inspect yourself. If several records match, identify the intended one before continuing.

![Vitrin](../../images/assistant-guide.png)

## List my résumés

```mermaid
sequenceDiagram
    actor Person
    participant Run as Workflow
    participant P0 as Vitrin
    Person->>Run: vitrin_resumes
    Note over Person,Run: Check account, permissions and inputs
    Run->>P0: list_resumes
    P0-->>Run: Result or request for review
    Run-->>Person: Inspect the record and any outstanding decision
```

The diagram follows the published workflow definition. A free-form model request can choose a different route. Read the inputs and tool order below before starting.

PDF download and contact visibility are separate choices. Preview them independently. Closing a link prevents future access through that link. Files already downloaded remain with the recipient.

Preview the link as a recipient. PDF download and contact visibility are separate choices. Revoke an expired invitation and check the old link in a signed-out browser. A downloaded file remains with its recipient.

## Registered workflows

### List my résumés

`vitrin_resumes` · `resana.talent_copilot` · Tool sequence

**Inputs** —

1. `vitrin.list_resumes`

### Find openings and check my résumés

`job_search` · `resana.talent_copilot` · Tool sequence

**Inputs** `job`

1. `jaryan.search_jobs`
2. `vitrin.list_resumes`
3. `jooya.list_jooya_applications`

## Access and effects

<p align="center"><img src="../figures/access.svg" alt="Consent, scopes and restrictions" width="496"></p>

The list below describes registered tools. Product installation, consent, delegated scopes and the current role determine what a particular assistant can use. Direct product access and assistant access are checked separately.

`critical` × 8 · `outward` × 10 · `read` × 39 · `write` × 19

For a proposed change, compare the destination, contents, subject and effect with the source. Decline a stale proposal. After approval, open the resulting record in the product. For external actions, check the separate delivery or acceptance receipt.

[Interface and permission inventory](interfaces.md)

## Connect a model in Core

Configure inference on the Core service. Supply the credential through the server's secret manager. Keep it out of the browser, repository, image and logs. Free routes depend on provider capacity and the models currently in its catalogue.

```dotenv
CORE_AI_FREE_MODELS_ONLY=true
CORE_AI_OPENROUTER_DATA_COLLECTION=deny
CORE_AI_TRACE_CONTENT=false
```

For OpenRouter, provide `CORE_AI_OPENROUTER_API_KEY` on the server. Use a synthetic record and inspect the selected route, usage, cost, result and run identifier. A guided workflow may complete entirely through tools. Look for the actual inference receipt to confirm a model call.

## When a run stops

| Symptom | Next check |
| --- | --- |
| Tool unavailable | Check installation, account, scope and consent in that order. |
| Waiting for a decision | Inspect the revision, the eligible reviewer and required votes. |
| Incomplete model response | Keep the original draft. Inspect the finish reason and route capacity. |
| Unknown outcome after retry | Read the run history and target record before submitting another change. |

Inspect import and export jobs separately from the editor. Reopen the saved résumé after a worker restart. Verify a private preview remains private and a revoked link stays closed before increasing export concurrency.

[Introduction](index.md) · [Features](features.md) · **AI agents** · [Interfaces](interfaces.md) · [Deployment](deployment.md)
