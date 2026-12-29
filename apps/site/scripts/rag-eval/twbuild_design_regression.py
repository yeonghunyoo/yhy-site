#!/usr/bin/env python3
"""Test where twbuild localizes design changes and where layout hashes miss them."""
import argparse
import difflib
import hashlib
import json
import re
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path

VOID = set("area base br col embed hr img input link meta param source track wbr".split())


class Dom(HTMLParser):
    """Independent HTML baseline: normalize attributes and inline CSS order."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = {"tag": "#document", "attrs": {}, "children": []}
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = self.add(tag, attrs)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.add(tag, attrs)

    def add(self, tag, attrs):
        normalized = dict(attrs)
        if "style" in normalized and normalized["style"]:
            css = normalized["style"]
            props = [part.split(":", 1) for part in css.split(";") if ":" in part]
            # Preserve order when duplicate keys make cascade order meaningful.
            names = [key.strip() for key, _ in props]
            if len(names) == len(set(names)):
                normalized["style"] = {key.strip(): value.strip() for key, value in props}
        node = {"tag": tag, "attrs": normalized, "children": []}
        self.stack[-1]["children"].append(node)
        return node

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i]["tag"] == tag:
                del self.stack[i:]
                return

    def handle_data(self, data):
        if data.strip():
            self.stack[-1]["children"].append({"tag": "#text", "text": " ".join(data.split())})


def html_home(text):
    parser = Dom()
    parser.feed(text)
    return next(node for node in walk(parser.root)
                if node["tag"] == "sc-if" and node["attrs"].get("value") == "{{ isHome }}")


def walk(node):
    yield node
    for child in node.get("children", []):
        yield from walk(child)


def replace_one(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Fixture anchor is no longer unique: {old!r}")
    return text.replace(old, new, 1)


def changed_lines(before, after):
    diff = difflib.unified_diff(before.splitlines(), after.splitlines(), n=0)
    return sum(line.startswith(("+", "-")) and not line.startswith(("+++", "---")) for line in diff)


def flat_changes(old, new, prefix=""):
    if isinstance(old, dict) and isinstance(new, dict):
        return [change for key in sorted(old.keys() | new.keys())
                for change in flat_changes(old.get(key), new.get(key), f"{prefix}.{key}".lstrip("."))]
    if old != new:
        return [{"field": prefix, "before": old, "after": new}]
    return []


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--twbuild", required=True, type=Path)
    parser.add_argument("--forest", required=True, type=Path)
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    sys.path.insert(0, str(args.twbuild.resolve() / "server"))
    from twbuild import tokens, tree
    from twbuild_native_benchmark import commit

    d = args.forest / "design"
    path = d / "forest.dc.html"
    html = path.read_bytes().decode()
    css = next(d.glob("_ds/*/styles.css")).read_text()
    tm = tree.TokenMap(tokens.tokens(css))

    def layouts(text, token_map=tm):
        markup, script, frame = tree.split(text)
        specs = tree.detect_screens(markup, script)
        return {s["id"]: tree.layout(markup, s, specs, token_map, frame=frame) for s in specs}

    base = layouts(html)
    base_dom = html_home(html)
    svg_anchor = re.search(r'<svg width="14" height="14"[^>]*><path d="M7 4\.5v15', html)[0]
    spacing = "display:flex;flex-direction:column;gap:20px;min-height:100%"
    settings = 'sc-camel-on-click="{{ openSettings }}" style="width:40px;'
    cases = [
        ("home_spacing", spacing, spacing.replace("20px", "28px"), "semantic_home"),
        ("settings_action", "{{ openSettings }}", "{{ openSettingsProbe }}", "semantic_home"),
        ("favorite_visibility_binding", "{{ showFavHero }}", "{{ showFavHeroProbe }}", "semantic_home"),
        ("greeting_binding", "{{ greeting }}</span></div>", "{{ greetingProbe }}</span></div>", "semantic_home"),
        ("recommended_heading", ">추천 믹싱</span>", ">추천 음악 믹싱</span>", "semantic_home"),
        ("spaces_in_css", spacing, "display: flex; flex-direction: column; gap: 20px; min-height: 100%", "equivalent_home"),
        ("css_property_order", spacing, "min-height:100%;gap:20px;flex-direction:column;display:flex", "equivalent_home"),
        ("quote_style", 'style="' + spacing + '"', "style='" + spacing + "'", "equivalent_home"),
        ("html_comment", settings, settings, "equivalent_home"),
        ("svg_path_geometry", svg_anchor, svg_anchor.replace("M7 4.5v15", "M8 4.5v15"), "layout_hash_limit"),
        ("js_predicate_value", "showFavHero: s.favorites.length > 0,", "showFavHero: s.favorites.length > 1,", "layout_hash_limit"),
        ("insert_same_kind_sibling", '    <div style="flex:1;min-height:14px"></div>', '    <div style="flex:1;min-height:13px"></div>\n    <div style="flex:1;min-height:14px"></div>', "position_id_limit"),
    ]
    report = {"twbuild_commit": commit(args.twbuild), "forest_commit": commit(args.forest),
              "input_sha256": hashlib.sha256(html.encode()).hexdigest(), "cases": []}
    for name, old, new, group in cases:
        if name == "html_comment":
            changed = replace_one(html, '      <div ' + old, '      <!-- non-UI internal note -->\n      <div ' + new)
        else:
            changed = replace_one(html, old, new)
        updated = layouts(changed)
        assert updated.keys() == base.keys(), name
        screens = [key for key in base if base[key]["hash"] != updated[key]["hash"]]
        node_diff = tree.diff_ids(base["home"]["root"], updated["home"]["root"])
        prev_nodes = {node["id"]: node for node in walk(base["home"]["root"])}
        next_nodes = {node["id"]: node for node in walk(updated["home"]["root"])}
        fields = {node_id: flat_changes(
            {k: v for k, v in prev_nodes[node_id].items() if k != "children"},
            {k: v for k, v in next_nodes[node_id].items() if k != "children"},
        ) for node_id in node_diff["changed"]}
        row = {"case": name, "group": group, "source_changed_lines": changed_lines(html, changed),
               "normalized_home_dom_changed": base_dom != html_home(changed),
               "twbuild_changed_screens": screens, "twbuild_home_nodes": node_diff,
               "twbuild_changed_fields": fields}
        if group == "semantic_home":
            assert screens == ["home"] and len(fields) == 1 and row["normalized_home_dom_changed"], row
        if group == "equivalent_home":
            assert not screens and not any(node_diff.values()) and not row["normalized_home_dom_changed"], row
        report["cases"].append(row)

    # Use the actual deterministic generators, not simulated Swift/Kotlin outputs.
    token_cases = [
        ("accent_color", "--color-accent-300: #ffc6a5;", "--color-accent-300: #33aabb;",
         "accent300", r"twHex: 0x([A-F0-9]{6})", r"Color\(0xFF([A-F0-9]{6})\)", "33AABB"),
        ("spacing_token", "--space-1: 4.4px;", "--space-1: 5.5px;",
         "s1", r"CGFloat = ([0-9.]+)", r"= ([0-9.]+)\.dp", "5.5"),
    ]
    report["token_codegen"] = []
    baseline_tokens = tokens.tokens(css)
    def generated_groups(source):
        groups = {}
        group = None
        for line in source.splitlines():
            declaration = re.match(r"    (?:enum|object) (\w+) \{", line)
            if declaration:
                group = declaration[1]
                groups[group] = {}
            value = re.match(r"        (?:static let|val|const val) (\w+)(?:: \w+)? = (.+)", line)
            if group and value:
                assert value[1] not in groups[group], (group, value[1])
                groups[group][value[1]] = value[2]
        return groups

    swift_groups = generated_groups(tokens.swift(baseline_tokens))
    kotlin_groups = generated_groups(tokens.kotlin(baseline_tokens, "test.forest"))
    scalar_count = {"color": 0, "dimension": 0}
    for group in tokens.GROUPS:
        for key, entry in baseline_tokens[group].items():
            kind = entry["kind"]
            if kind not in scalar_count:
                continue
            name = tokens.ident(key)
            swift_value = swift_groups[group.capitalize()][name]
            kotlin_value = kotlin_groups[group.capitalize()][name]
            if kind == "color":
                swift_match = re.fullmatch(r"SwiftUI.Color\(twHex: 0x([0-9A-F]{6})(?:, alpha: ([0-9.]+))?\)", swift_value)
                kotlin_match = re.fullmatch(r"androidx.compose.ui.graphics.Color\(0x([0-9A-F]{2})([0-9A-F]{6})\)", kotlin_value)
                assert swift_match and kotlin_match
                assert swift_match[1] == kotlin_match[2] == entry["hex"][1:].upper()
                alpha = float(swift_match[2]) if swift_match[2] else 1.0
                assert alpha == entry["alpha"]
                assert int(kotlin_match[1], 16) == round(alpha * 255)
            else:
                assert kotlin_value.endswith(".dp")
                assert float(swift_value) == float(kotlin_value.removesuffix(".dp")) == entry["px"]
            scalar_count[kind] += 1
    report["baseline_codegen_parity"] = scalar_count
    print("Generated token parity:", scalar_count)
    for name, old, new, constant, swift_pattern, kotlin_pattern, expected in token_cases:
        updated_css = replace_one(css, old, new)
        tk = tokens.tokens(updated_css)
        swift_before, swift_after = tokens.swift(baseline_tokens), tokens.swift(tk)
        kt_before, kt_after = tokens.kotlin(baseline_tokens, "test.forest"), tokens.kotlin(tk, "test.forest")

        def changed_declarations(before, after):
            before_values = {x.strip() for x in before.splitlines() if re.search(r"\b(?:let|val)\s+\w+\s*[:=]", x)}
            after_values = {x.strip() for x in after.splitlines() if re.search(r"\b(?:let|val)\s+\w+\s*[:=]", x)}
            return sorted(after_values - before_values)

        swift_changed = changed_declarations(swift_before, swift_after)
        kt_changed = changed_declarations(kt_before, kt_after)
        assert len(swift_changed) == len(kt_changed) == 1, (swift_changed, kt_changed)
        assert constant in swift_changed[0] and constant in kt_changed[0]
        assert re.search(swift_pattern, swift_changed[0])[1] == expected
        assert re.search(kotlin_pattern, kt_changed[0])[1] == expected
        layout_updated = layouts(html, tree.TokenMap(tk))
        drift_probes = {}
        cfg = {"platforms": ["ios", "android"], "app": {"name": "Forest", "id": "test.forest"}}
        with tempfile.TemporaryDirectory(prefix="twbuild-token-drift-") as temp:
            temp_root = Path(temp)
            source_css = temp_root / tokens.CSS
            source_css.parent.mkdir(parents=True)
            source_css.write_text(css)
            old_files = {name: (temp_root / name).read_text() for name in tokens.write(temp, cfg)}
            assert tokens.drift(temp, cfg) == []
            source_css.write_text(updated_css)
            assert set(tokens.drift(temp, cfg)) == set(old_files)
            tokens.write(temp, cfg)
            assert tokens.drift(temp, cfg) == []
            for platform, suffix in (("ios", ".swift"), ("android", ".kt")):
                stale_name = next(name for name in old_files if name.endswith(suffix))
                stale = temp_root / stale_name
                correct = stale.read_text()
                stale.write_text(old_files[stale_name])
                assert tokens.drift(temp, cfg) == [stale_name]
                drift_probes[platform + "_stale"] = tokens.drift(temp, cfg)
                stale.write_text(correct)
                assert tokens.drift(temp, cfg) == []
        report["token_codegen"].append({
            "case": name, "source_before": old, "source_after": new,
            "swift_declarations_changed": swift_changed, "kotlin_declarations_changed": kt_changed,
            "changed_layout_hashes": [key for key in base if base[key]["hash"] != layout_updated[key]["hash"]],
            "stale_file_probes": drift_probes,
        })
    args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    for row in report["cases"]:
        print(row["case"], "line", row["source_changed_lines"],
              "dom", row["normalized_home_dom_changed"], "tree", row["twbuild_changed_screens"],
              "nodes", {k: len(v) for k, v in row["twbuild_home_nodes"].items()})
    for row in report["token_codegen"]:
        print(row)


if __name__ == "__main__":
    main()
