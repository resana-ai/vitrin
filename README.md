<p align="center"><img src="apps/web/public/reference/mark.svg" alt="Vitrin" width="64" height="64"></p>

<h1 align="center">Vitrin</h1>

<p align="center"><strong>One work history. A résumé for each opportunity.</strong></p>

Vitrin helps you tailor a résumé without losing the original. Start with your own experience, ask AI to refine a bullet and check every claim against the source. Preview the recipient’s copy and choose whether to share contact details or allow PDF downloads.

<p align="center">
<a href="docs/guide/en/features.md"><img src="docs/guide/badges/features.svg" alt="14 Guides" height="28"></a>
<a href="docs/guide/en/interfaces.md#http-operations"><img src="docs/guide/badges/interfaces.svg" alt="128 API" height="28"></a>
<a href="docs/guide/en/agents.md#registered-workflows"><img src="docs/guide/badges/agents.svg" alt="2 Workflows" height="28"></a>
<a href="docs/guide/en/interfaces.md#mcp-tools"><img src="docs/guide/badges/tools.svg" alt="76 MCP tools" height="28"></a>
<a href="docs/guide/en/deployment.md#deploy-kubernetes"><img src="docs/guide/badges/kubernetes.svg" alt="5 Workloads" height="28"></a>
</p>

<p align="center">
<a href="DEVELOPMENT.md"><img src="docs/guide/badges/python.svg" alt="Python" height="28"></a>
<a href="docs/guide/en/interfaces.md"><img src="docs/guide/badges/fastapi.svg" alt="FastAPI" height="28"></a>
<a href="docs/architecture/system.json"><img src="docs/guide/badges/postgres.svg" alt="PostgreSQL" height="28"></a>
<a href="docs/guide/en/index.md"><img src="docs/guide/badges/web.svg" alt="Next.js" height="28"></a>
</p>

<p align="center">
<a href="docs/guide/en/index.md">Start here</a> · <a href="docs/guide/en/features.md">Features</a> · <a href="docs/guide/en/agents.md">AI agents</a> · <a href="docs/guide/en/deployment.md#deploy-kubernetes">Kubernetes</a> · <a href="docs/guide/en/deployment.md#deploy-infrastructure">OpenTofu &amp; Terraform</a> · <a href="docs/guide/en/interfaces.md">API and MCP</a> · <a href="docs/explore.html">Interactive manual (open from checkout)</a>
</p>

<p align="center">
<a href="docs/guide/en/features.md">
<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/journey.png">
  <img src="docs/images/journey.gif" alt="Vitrin workflow. Write a résumé → Keep your facts right → Send a link" width="100%">
</picture>
</a>
</p>

**1** [Write a résumé](docs/guide/en/features.md#topic-write-resume) · **2** [Keep your facts right](docs/guide/en/features.md#topic-confirm-facts) · **3** [Send a link](docs/guide/en/features.md#topic-share-link)

### Inside Vitrin

Tell a stronger career story without inventing a single fact. Build a Persian or English résumé, tailor it to an opening and publish a professional page.

[![Vitrin home in dark mode](docs/images/resana-dark.png)](docs/guide/en/index.md)

## Start with a real task

### Share the right résumé with one reader

Make a copy of your résumé for a support lead opening. Compare each suggested edit with the source, keep one measurable example and preview the recipient view before creating a time-limited link.

**[Choose which résumé to open before tailoring a copy for a job.](docs/guide/en/features.md#topic-write-resume)**

![Choose which résumé to open before tailoring a copy for a job.](docs/images/workspace.png)

### Follow the workflow

<p align="center"><img src="docs/guide/figures/guide-write-resume.svg" alt="Write a résumé" width="624"></p>

| Step | Guide | How to check your work |
| --- | --- | --- |
| 1 | [Write a résumé](docs/guide/en/features.md#topic-write-resume) | Look for Saved next to the language switch before moving to another section. |
| 2 | [Keep your facts right](docs/guide/en/features.md#topic-confirm-facts) | Compare the résumé with your approved facts. Removing a fact leaves existing text intact. |
| 3 | [Send a link](docs/guide/en/features.md#topic-share-link) | Preview the link as a recipient. Revoke it and confirm that the page is no longer available. |

**[Edit a résumé beside its live preview and keep other versions intact.](docs/guide/en/features.md#topic-write-resume)**

![Edit a résumé beside its live preview and keep other versions intact.](docs/images/workflow.png)

> [!TIP]
> **The preview contains only selected contact fields.** Preview the link as a recipient. PDF download and contact visibility are separate choices. Revoke an expired invitation and check the old link in a signed-out browser. A downloaded file remains with its recipient.

The first-party assistant has separate permissions for reading and writing facts and starting imports. Those scopes stay private to the first-party assistant. Review the underlying document before confirming an imported statement.

**[Check each proposed edit against the original sentence before accepting or rejecting it.](docs/guide/en/features.md#topic-match-job)**

![Check each proposed edit against the original sentence before accepting or rejecting it.](docs/images/detail.png)

### Keep the evidence behind each edit

Confirm a role, a project or a skill once and reuse it across résumés. Before restoring a version, open its preview and check what changed. You can revisit the earlier wording without losing sight of the source.

**[Review work history and project details before using them in a résumé.](docs/guide/en/features.md#topic-confirm-facts)**

![Review work history and project details before using them in a résumé.](docs/images/page.png)

## AI agents and human review

<p>
<a href="docs/guide/en/agents.md"><img src="docs/guide/badges/copilot.svg" alt="AI assistant" height="28"></a>
<a href="docs/guide/en/agents.md#access-and-effects"><img src="docs/guide/badges/permissions.svg" alt="Permissions" height="28"></a>
</p>

Open Copilot in the relevant account. Try this request against a record you can inspect.

<p align="center"><img src="docs/guide/figures/ai.svg" alt="Request, assistant and review in Vitrin" width="624"></p>

> [!NOTE]
> Show my résumé versions in Vitrin. Help me decide which one to adapt for a support role. Keep the original private and do not publish a page.

Choose **List my résumés** in the workflow guide. The registered agent is `resana.talent_copilot`. This sequence uses registered tools. PDF download and contact visibility are separate choices. Preview them independently. Closing a link prevents future access through that link. Files already downloaded remain with the recipient.

<details>
<summary>Trace the agent’s tool calls</summary>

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

</details>

> [!IMPORTANT]
> Check the active account and workspace before confirming a proposal. If a tool stops at a permission or approval step, inspect the saved record before retrying.

[![The Vitrin AI guide and example request](docs/images/assistant-guide.png)](docs/guide/en/agents.md)

> [!CAUTION]
> A recipient can keep a downloaded copy after a link expires. Preview the recipient view and check download and contact permissions separately.

**[Compare two revisions and preview the earlier résumé before restoring it.](docs/guide/en/features.md#topic-write-resume)**

![Compare two revisions and preview the earlier résumé before restoring it.](docs/images/context.png)

## System design

Vitrin keeps private drafts and shareable versions separate. Review imported facts and check exactly which version a shared link opens. Compare a Jaryan posting with the selected version. Jooya can reuse that version for a reviewed application. Check completed Masir work before adding it to career facts.

[![Vitrin system architecture, components and data flow](docs/images/system-design.png)](docs/images/system-design.svg)

Open the [architecture explorer](docs/architecture/explore.html) in your checkout. Select a service to follow the request, trace a Copilot review or change replica counts to see how Kubernetes resource requests change.

[Open the vector diagram](docs/images/system-design.svg) · [Diagram source](docs/architecture/system.py) · [Components and data paths](docs/architecture/system.json) · [Rendering instructions](docs/architecture/render.md)

<details>
<summary>Trace an individual request</summary>

```mermaid
flowchart LR
  U["Résumé owner"] --> W["Experience and evidence"]
  W --> P["Vitrin API"]
  P --> C["Confirmed facts"]
  C --> S[("A private résumé or share link")]
  U -. "Connected workflow" .-> A["Resana Copilot"]
  A --> G["Core identity and tool policy"]
  G --> P
  A -. "Optional inference" .-> M["Model router"]
  S --> V["Résumé versions"]
```

</details>

**128 documented HTTP operations** · **76 MCP tools** · **2 guided workflows** · **14 feature guides**

Use the [interface inventory](docs/guide/en/interfaces.md) to identify the operation and its product. The [interactive reference](apps/web/public/reference/index.html) includes the exported request and response definitions. A registered tool still needs the relevant user's access and an enabled product.

## Install with Docker

<p>
<a href="docs/guide/en/deployment.md#deploy-docker"><img src="docs/guide/badges/docker.svg" alt="Docker Compose" height="28"></a>
</p>

Run these commands in a checkout of this repository with Docker, Compose v2 and Make available. Start Core first. Register the client and callback, then configure the server credential, a new session secret and a distinct PostgreSQL password. Use a fictional résumé when trying imports, suggestions and exports.

```bash
set -eu
test -f .env || cp .env.example .env
make dev
```

Open [the development site](http://localhost:3320). Reserve the published host ports `3320`, `5435`, `9095`, `9320`, `9645` when running the complete development stack. Use the same Compose project when reading the logs.

```bash
docker compose ps
docker compose logs --tail=60 web api worker
```

[Deployment guide](docs/guide/en/deployment.md) · [First workflow](docs/guide/en/features.md) · [Developer setup](DEVELOPMENT.md)

## Kubernetes and Helm

<p>
<a href="docs/guide/en/deployment.md#deploy-kubernetes"><img src="docs/guide/badges/helm.svg" alt="Helm" height="28"></a>
</p>

<p align="center"><img src="docs/guide/figures/kubernetes.svg" alt="Vitrin Helm chart and 5 workloads" width="624"></p>

The [vitrin chart](deploy/helm/vitrin/Chart.yaml) describes 5 application components. Inspect its [values](deploy/helm/vitrin/values.yaml) and render a preview before selecting an environment.

```bash
set -eu
umask 077
chart=deploy/helm/vitrin
helm lint "$chart"
preview=$(mktemp)
helm template vitrin "$chart" --namespace resana > "$preview"
grep '^kind:' "$preview" | sort | uniq -c
printf 'Review %s locally\n' "$preview"
```

| Chart key | Enabled | Replicas | CPU request | Memory request | Autoscaling |
| --- | --- | --- | --- | --- | --- |
| `components.web` | Yes | 3 | 100m | 192Mi | HPA 3–10 |
| `components.api` | Yes | 3 | 250m | 256Mi | HPA 3–20 |
| `components.relay` | Yes | 1 | 50m | 128Mi | Off |
| `components.worker` | Yes | 2 | 100m | 192Mi | Off |
| `components.consumer` | Yes | 1 | 50m | 128Mi | Off |

At the chart minimum, 10 application pods request 1.35 CPU cores and 1,984 MiB of RAM. [Compare replica counts](docs/explore.html?lang=en#kubernetes) in the downloaded guide and export the estimate as JSON.

The table shows requests per replica and the chart’s autoscaling range. A dash means the value is unspecified. KEDA workloads require its operator and event sources.

> [!WARNING]
> Allow capacity for data services, system pods and overlapping replicas during a rollout. Keep cluster credentials and production values out of the checkout.

Inspect import and export jobs separately from the editor. Reopen the saved résumé after a worker restart. Verify a private preview remains private and a revoked link stays closed before increasing export concurrency.

## Ansible release checks

<p>
<a href="docs/guide/en/deployment.md#deploy-ansible"><img src="docs/guide/badges/ansible.svg" alt="Ansible" height="28"></a>
</p>

Use [the release playbook](deploy/ansible/release.yml) from the product checkout. The initial check leaves the cluster unchanged. Prepare an absolute, private values file for your target environment.

```bash
python3.13 -m venv .release-venv
. .release-venv/bin/activate
python -m pip install ansible==13.8.0
ansible-galaxy collection list kubernetes.core
helm version --short
ansible-playbook -i localhost, deploy/ansible/release.yml --check
```

[Review values, rollout and recovery](docs/guide/en/deployment.md) before enabling an install. Choose a single owner for a release. Check the existing state before switching tools.

## OpenTofu, Terraform and GitOps

<p>
<a href="docs/guide/en/deployment.md#deploy-infrastructure"><img src="docs/guide/badges/tofu.svg" alt="OpenTofu" height="28"></a>
<a href="deploy/cloud/preview/main.tf"><img src="docs/guide/badges/terraform.svg" alt="Terraform" height="28"></a>
<a href="docs/guide/en/deployment.md#deploy-vagrant"><img src="docs/guide/badges/vagrant.svg" alt="Vagrant" height="28"></a>
<a href="docs/guide/en/deployment.md#deploy-flux"><img src="docs/guide/badges/flux.svg" alt="Flux GitOps" height="28"></a>
</p>

<p align="center"><img src="docs/guide/figures/infrastructure.svg" alt="OpenTofu, Helm and Terraform" width="624"></p>

Compare a local render of the vitrin chart with the Helm provider. Install Python 3.10+, Helm 3 and one of the two supported engines. Pick one command and set the preview Kubernetes version to match your target.

```bash
python3 deploy/cloud/run.py preview tofu --kube-version 1.35.0
python3 deploy/cloud/run.py preview terraform --kube-version 1.35.0
```

The sample chart renders **32 Kubernetes objects** without test hooks. Open the [OpenTofu guide](docs/explore.html?lang=en&engine=tofu#infrastructure) or [Terraform guide](docs/explore.html?lang=en&engine=terraform#infrastructure) in the checkout to compare the JSON counts, then review the plan with the release owner.

| Path | What it does |
| --- | --- |
| [OpenTofu and Terraform](deploy/cloud/preview/main.tf) | Compare resources by kind with a provider plan. The preview has no writable release. |
| [Remote state](deploy/cloud/release/main.tf) | Prepare a separate stage, review the Kubernetes namespace and lock state before applying a plan. |
| [Vagrant lab](deploy/cloud/Vagrantfile) | Package the chart at HEAD. Compare both engines in an isolated Ubuntu or Debian guest. |
| [Flux GitOps](deploy/cloud/run.py) | Generate a suspended HelmRelease for a reviewed Git source and a namespace-scoped values Secret. |

### Verify a release from GitHub and GHCR

<p>
<a href="docs/releases.md"><img src="docs/guide/badges/ghcr.svg" alt="GHCR" height="28"></a>
<a href=".github/workflows/release.yml"><img src="docs/guide/badges/signatures.svg" alt="Signatures" height="28"></a>
</p>

[Download the release package](https://github.com/resana-ai/vitrin/releases) · [Browse GitHub Packages](https://github.com/orgs/resana-ai/packages)

Before rolling out Vitrin, match the signed container images to the Helm chart and Git commit. The [release guide](docs/releases.md) lists the image paths, checksums and verification commands.

[Follow the release, VM and GitOps instructions](docs/guide/en/deployment.md) · [Explore the interactive guide](docs/explore.html#infrastructure)

## Explore the guides

[![Vitrin interactive manual in dark mode](docs/images/manual-dark.png)](docs/explore.html)

Open `docs/explore.html` from the checkout in your browser. Select a numbered part of the illustration, search for a feature with **Ctrl+K** and follow its links to the relevant API and agent tools. The Markdown editions work directly in the repository.

[English guides](docs/guide/en/index.md) · [Workflow steps](docs/guide/en/agents.md) · [API inventory](docs/guide/en/interfaces.md)

[Docker Compose](docs/guide/en/deployment.md#deploy-docker) · [Helm](docs/guide/en/deployment.md#deploy-kubernetes) · [Ansible](docs/guide/en/deployment.md#deploy-ansible) · [OpenTofu and Terraform](docs/guide/en/deployment.md#deploy-infrastructure) · [Vagrant](docs/guide/en/deployment.md#deploy-vagrant) · [Flux](docs/guide/en/deployment.md#deploy-flux)
