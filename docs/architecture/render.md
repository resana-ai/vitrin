# Vitrin system design

From a private résumé to a controlled share link.

[Trace a request and plan replicas](explore.html) · [Open the vector map](../images/system-design.svg) · [Open the PNG](../images/system-design.png) · [Read the deployment guide](../guide/en/deployment.md)

## Read the map

Start at **Résumé workspace**. Follow the request to the API and its stored record. The right column shows one background path. An event or a request to a connector does not establish that a provider has delivered anything.

An assistant starts with the signed-in account. The gateway checks the requested tool and permissions. A proposed action may wait for a person. Model use depends on configuration. The arrows show logical data flows and omit internal hops such as a relay or queue.

| From | To | Operation | Path |
| --- | --- | --- | --- |
| Résumé workspace | Vitrin API | HTTPS | Standard |
| Vitrin API | PostgreSQL | SQL | Standard |
| Resana Copilot | Core tool gateway | Tools | Standard |
| Core tool gateway | Vitrin API | Scoped request | Standard |
| Resana Copilot | Core model router | When needed | Conditional |
| Core tool gateway | Human review | If required | Conditional · two-way |
| PostgreSQL | Relay and consumer | Read outbox | Standard |
| Relay and consumer | Kafka | Exchange events | Standard · two-way |

## Check the deployment

Compare [the chart values](../../deploy/helm/vitrin/values.yaml) with [the workload list](system.json). The image reflects chart defaults. Review namespace overrides, replica counts and the actual rendered manifests before planning capacity.

Open `explore.html` from a complete checkout. Select **Copilot** or **Approval**, then follow a connection to inspect the neighboring component. Use the selector to move around the map with a keyboard. Bookmark the current component or use Back to retrace a path.

Under **Kubernetes**, change one replica count and check the CPU and memory totals. Each included replica adds its declared requests. Enter zero to omit a component. Restore defaults to return to the chart settings. The calculator does not change the chart or contact a cluster.

## Rebuild the diagram

Install Graphviz with the `neato` executable and Liberation Sans or Arial. Use an isolated Python environment. Run from the repository root.

```bash
python3 -m venv .diagram-venv
. .diagram-venv/bin/activate
python -m pip install defusedxml==0.7.1 diagrams==0.26.0 graphviz==0.21 resvg-py==0.6.0
neato -V
python docs/architecture/system.py
```

The [Python source](system.py) builds a Diagrams graph from the English labels and routes in [system.json](system.json). Graphviz places and routes its nodes and arrows. The renderer adds the local product mark and chart summary, refreshes `explore.html` and writes SVG and PNG files in `docs/images/`. Use `--output preview` to inspect all three exports separately.

## Inspect the workflow

[Animated tour](../images/journey.gif) · [Still illustration](../images/journey.png) · [Feature guide](../guide/en/features.md) · [AI and approvals](../guide/en/agents.md)

The illustration follows the three subjects from the interactive manual. Its highlights explain an example sequence. They do not represent activity on a running account.
