from __future__ import annotations

import argparse
import json
import re
import tempfile
from html import escape
from pathlib import Path

import resvg_py
from defusedxml import ElementTree
from diagrams import Diagram, Edge, Node

ROOT = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1440, 908
PANEL_W, PANEL_H = 372, 137
X, Y = (241, 720, 1199), (205, 442, 679)
GLYPHS = {
    "users": (
        "M3 20v-1a6 6 0 0 1 6-6h1a6 6 0 0 1 6 6v1 M13 7a4 4 0 1 1-8 0 4 4 0"
        " 0 1 8 0 M17 4a3 3 0 0 1 0 6 M18 14q4 1 4 6"
    ),
    "api": "M8 5 2 12l6 7M16 5l6 7-6 7M14 3l-4 18",
    "database": (
        "M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6 M3 12a9 3.5 0 0 0 18 0"
    ),
    "event": "M2 4h9v6H2zM13 14h9v6h-9z M15 7h6l-3-3 M21 7l-3 3 M9 17H3l3 3 M3 17l3-3",
    "worker": (
        "M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2 M16.9 16.9l2.2 2.2"
        " M4.9 19.1l2.2-2.2 M16.9 7.1l2.2-2.2 M5 12a7 7 0 1 0 14 0 7 7 0 1"
        " 0-14 0 M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0"
    ),
    "bot": (
        "M12 7V3H9 M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2 M8 12v3 M16 12v3 M1 12v3 M23 12v3"
    ),
    "shield": "M12 2Q7 5 3 5v6q0 7 9 11 9-4 9-11V5q-4 0-9-3z M8 12l3 3 5-6",
    "calendar": "M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 15l3 3 5-5",
    "link": "M9 15l6-6 M10 7l3-3a5 5 0 0 1 7 7l-3 3 M14 17l-3 3a5 5 0 0 1-7-7l3-3",
    "search": "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M15 15l6 6",
    "camera": "M2 6h13v12H2z M15 10l7-4v12l-7-4",
    "gateway": "M3 4h6v6H3zM3 14h6v6H3zM15 9h6v6h-6z M9 7h3v10H9M12 12h3",
    "model": "M12 2 2 7l10 5 10-5z M2 12l10 5 10-5 M2 17l10 5 10-5",
    "chart": "M12 2 21 6v12l-9 4-9-4V6z M3 6l9 5 9-5 M12 11v11 M7 4l10 5",
}


class ServiceMap(Diagram):
    def render(self):
        self.dot.render(engine="neato", neato_no_op=2, format="svg", view=False, quiet=False)


def point(node):
    col, row = node["at"]
    return X[col], Y[row]


def text(value, x, y, size=18, color="#d0d3d7", weight=400, anchor="start", tracking=0):
    return (
        f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" '
        f'text-anchor="{anchor}" letter-spacing="{tracking}" fill="{color}">{escape(value)}</text>'
    )


def icon(code, x, y, color, size=30):
    return (
        f'<g transform="translate({x} {y}) scale({size / 24:.4f})" fill="none" stroke="{color}" '
        f'stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65">'
        f'<path d="{GLYPHS[code]}"/></g>'
    )


def native_graph(data):
    nodes, edges = data["nodes"], data["edges"]
    with tempfile.TemporaryDirectory() as scratch:
        name = str(Path(scratch) / "topology")
        with ServiceMap(
            "",
            filename=name,
            show=False,
            outformat="svg",
            curvestyle="spline",
            graph_attr={
                "bgcolor": "transparent",
                "margin": "0",
                "pad": "0",
                "splines": "line",
                "notranslate": "true",
                "outputorder": "edgesfirst",
            },
            node_attr={
                "fixedsize": "true",
                "shape": "box",
                "style": "filled,rounded",
                "margin": "0",
                "width": str(PANEL_W / 72),
                "height": str(PANEL_H / 72),
                "penwidth": "1.55",
            },
            edge_attr={"arrowsize": "0.9", "penwidth": "2"},
        ) as graph:
            components = {}
            for code, item in nodes.items():
                x, y = point(item)
                focal = code in {"api", "gateway"}
                components[code] = Node(
                    label="",
                    nodeid=code,
                    pos=f"{x},{-y}!",
                    pin="true",
                    tooltip=item["title"],
                    fillcolor="#1d2023" if focal else "#121416",
                    color="#b3b7bf" if focal else "#40454b",
                )
            for edge in edges:
                a, b = edge["from"], edge["to"]
                optional = edge.get("optional", False)
                graph.connect(
                    components[a],
                    components[b],
                    Edge(
                        forward=True,
                        reverse=edge.get("return", False),
                        color="#aaafb8" if optional else "#f4f5f6",
                        style="dashed" if optional else "solid",
                        tooltip=edge["label"],
                    ),
                )
        source = ElementTree.parse(name + ".svg")
        svg = source.getroot()
        for element in svg.iter():
            element.tag = element.tag.split("}")[-1]
        groups = {k: {} for k in ("node", "edge")}
        for group in svg.findall(".//g"):
            kind = group.get("class")
            if kind not in groups:
                continue
            key = group.findtext("title")
            parts = [
                ElementTree.tostring(el, encoding="unicode")
                for el in group.iter()
                if el.tag in ("path", "polygon", "polyline", "rect", "ellipse")
            ]
            if not parts:
                message = "Missing Graphviz geometry for " + str(key)
                raise ValueError(message)
            groups[kind][key] = "".join(parts)
        if len(groups["node"]) != len(nodes) or len(groups["edge"]) != len(edges):
            message = "Incomplete system graph"
            raise ValueError(message)
        return groups


def service_panel(id_, data, graph):
    x, y = point(data)
    title, lines = data["title"], data["lines"]
    if len(title) > 26 or any(len(s) > 38 for s in lines):
        message = f"Use a shorter service label for {title}"
        raise ValueError(message)
    desc = title + ". " + ". ".join(lines)
    bright = id_ in {"api", "gateway"}
    return "".join(
        [
            (
                f'<g id="node-{id_}" class="service" tabindex="0" role="group" '
                f'aria-label="{escape(desc)}">'
            ),
            f"<title>{escape(desc)}</title>",
            graph["node"][id_],
            icon(data["icon"], x - 161, y - 47, "#fafafa", 27),
            text(title, x - 119, y - 24, 23, "#ffffff", 700),
            text(lines[0], x - 160, y + 10, 18, "#e1e3e6" if bright else "#c6c9cf"),
            text(lines[1], x - 160, y + 37, 18, "#c6c9cf"),
            "</g>",
        ]
    )


def link(edge, nodes, graph):
    a, b = edge["from"], edge["to"]
    x1, y1 = point(nodes[a])
    x2, y2 = point(nodes[b])
    x, y = (x1 + x2) / 2, (y1 + y2) / 2
    if x1 == x2:
        x += 17
    elif y1 == y2:
        y -= 14
    else:
        x += 87
        y -= 10
    return (
        f'<g id="route-{a}-{b}"><title>{escape(edge["label"])}</title>'
        + graph["edge"][a + "->" + b]
        + text(edge["label"], x, y, 16, "#c8cbd0", 400, "start" if x1 == x2 else "middle")
        + "</g>"
    )


def logo(path):
    logo_svg = path.read_text()
    if re.search(r"(?i)(?:script|foreignObject|href\s*=|\bon\w+\s*=|[\u0600-\u06ff])", logo_svg):
        message = "Use an English, self-contained product mark"
        raise ValueError(message)
    w, h = map(float, re.search(r'viewBox="0 0 ([0-9.]+) ([0-9.]+)"', logo_svg).groups())
    content = logo_svg[logo_svg.index(">") + 1 : logo_svg.rindex("</svg>")]
    return f'<g transform="translate(55 35) scale({55 / max(w, h):.5f})">{content}</g>'


def render(data, mark):
    nodes, edges = data["nodes"], data["edges"]
    graph = native_graph(data)
    title = data["name"] + "  /  System design"
    rows = [
        (
            f'<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" '
            f'viewBox="0 0 {WIDTH} {HEIGHT}" lang="en" role="img" aria-labelledby="name summary">'
        ),
        (
            f'<title id="name">{escape(title)}</title>'
            f'<desc id="summary">{escape(data["subtitle"])}</desc>'
        ),
        (
            "<style>.service:hover>path,.service:focus>path{stroke:#fff;stroke-width:2.6px}"
            ".service:focus{outline:none}</style>"
        ),
        '<rect width="100%" height="100%" fill="#090a0b"/>',
        '<g font-family="Liberation Sans,Arial,sans-serif">',
        logo(mark),
        text(title, 132, 57, 30, "#fafafa", 700, tracking=-0.55),
        text(data["subtitle"], 132, 88, 19, "#bcc1c8"),
        '<path d="M966 66h49" stroke="#f4f5f6" stroke-width="2"/>',
        text("Data flow", 1025, 72, 17),
        '<path d="M1144 66h49" stroke="#aaafb8" stroke-width="2" stroke-dasharray="6 5"/>',
        text("Conditional path", 1203, 72, 17),
    ]
    rows.extend(link(edge, nodes, graph) for edge in edges)
    rows.extend(service_panel(key, node, graph) for key, node in nodes.items())
    resources = data["workloads"]
    enabled = [name for name, spec in resources.items() if spec["enabled"]]
    unavailable = [name for name in resources if name not in enabled]
    workloads = "   /   ".join(enabled)
    rows += [
        '<path d="M55 789h1330" stroke="#41454a"/>',
        icon("chart", 55, 814, "#e4e7ec", 30),
        text("Kubernetes", 101, 838, 22, "#fafafa", 700),
        text(data["chart"], 55, 874, 18, "#b6bac1"),
        text(
            f"Enabled in chart defaults   ·   {len(enabled)} of {len(resources)}",
            350,
            835,
            18,
            "#f1f3f6",
            700,
        ),
        text(workloads, 350, 873, 18, "#c6c9cf"),
    ]
    if unavailable:
        rows.append(
            text(
                "Off by default   ·   " + ", ".join(unavailable),
                1384,
                835,
                17,
                "#b6bac1",
                anchor="end",
            )
        )
    rows.append("</g></svg>")
    result = "".join(rows)
    ElementTree.fromstring(result)
    return result


def explorer(data, svg, source):
    page = source.read_text()
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    regions = [
        ('<div id="map">', "</div>", svg),
        ('<script type="application/json" id="architecture">', "</script>", payload),
    ]
    for start, end, content in regions:
        before, found, rest = page.partition(start)
        _, closed, after = rest.partition(end)
        if not found or not closed or start in after:
            message = f"Check the explorer template in {source}"
            raise ValueError(message)
        page = before + start + content + end + after
    return page


def export(data, mark, out, page_source, page_dest):
    out.mkdir(exist_ok=True, parents=True)
    svg = render(data, mark)
    (out / "system-design.svg").write_text(svg + "\n")
    page_dest.write_text(explorer(data, svg, page_source))
    png = resvg_py.svg_to_bytes(svg_string=svg, zoom=1.5)
    (out / "system-design.png").write_bytes(png)


if __name__ == "__main__":
    p = argparse.ArgumentParser(
        description="Rebuild the product architecture with Diagrams and Graphviz."
    )
    p.add_argument("--output", type=Path, help="Write the three exports to a preview folder")
    args = p.parse_args()
    settings = json.loads((ROOT / "system.json").read_text())
    export(
        settings,
        ROOT.parents[1] / settings["mark"],
        args.output or ROOT.parent / "images",
        ROOT / "explore.html",
        (args.output or ROOT) / "explore.html",
    )
