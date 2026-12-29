#!/usr/bin/env python3
"""Compare HTML and twbuild contracts against an Android View runtime fixture."""
import argparse
import json
import re
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

from twbuild_design_regression import html_home, walk
from twbuild_native_benchmark import commit, inputs

PKG = "dev.yhy.forestcontract"
MANIFEST = """<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="dev.yhy.forestcontract">
  <uses-sdk android:minSdkVersion="26" android:targetSdkVersion="34"/>
  <application android:label="Forest contract fixture"
      android:theme="@android:style/Theme.Material.Light.NoActionBar">
    <activity android:name=".ContractActivity" android:exported="true"/>
  </application>
</manifest>
"""
JAVA = """package dev.yhy.forestcontract;

import android.app.Activity;
import android.os.Bundle;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

public class ContractActivity extends Activity {
    private LinearLayout root;

    private int dp(int number) {
        return Math.round(number * getResources().getDisplayMetrics().density);
    }

    private TextView label(String text, String id) {
        TextView view = new TextView(this);
        view.setText(text);
        view.setContentDescription(id);
        view.setMinHeight(dp(44));
        return view;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        String mutation = getIntent().getStringExtra("mutation");
        boolean favorites = getIntent().getBooleanExtra("favorites", false);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(16), dp(12), dp(16), dp(12));

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.addView(label("forest", "contract:heading"),
            new LinearLayout.LayoutParams(0, -2, 1f));
        Button settings = new Button(this);
        settings.setText("Settings");
        settings.setContentDescription("contract:settings");
        settings.setOnClickListener(view -> {
            if ("click_noop".equals(mutation)) return;
            String route = "wrong_route".equals(mutation) ? "stats" : "settings";
            root.removeAllViews();
            root.addView(label(route, "contract:route:" + route));
        });
        header.addView(settings, new LinearLayout.LayoutParams(
            dp("settings_width_wrong".equals(mutation) ? 32 : 40), -2));
        header.setContentDescription("contract:header");
        root.addView(header, new LinearLayout.LayoutParams(-1, -2));

        LinearLayout.LayoutParams next = new LinearLayout.LayoutParams(-1, -2);
        next.topMargin = dp("gap_wrong".equals(mutation) ? 28 : 20);
        root.addView(label("This week", "contract:next"), next);

        if ("favorites_always".equals(mutation)) favorites = true;
        if ("favorites_never".equals(mutation)) favorites = false;
        if (favorites) root.addView(label("Favorites", "contract:favorites"));
        setContentView(root);
    }
}
"""


def call(*argv, **kwargs):
    return subprocess.check_output(argv, text=True, stderr=subprocess.STDOUT, timeout=45, **kwargs)


def dp_literal(value):
    match = re.fullmatch(r"(\d+)px", value)
    if not match:
        raise ValueError(f"Expected a numeric CSS pixel value: {value}")
    return int(match[1])


def html_contract(source):
    home = html_home(source)
    layout = next(n for n in walk(home) if isinstance(n.get("attrs", {}).get("style"), dict)
                  and n["attrs"]["style"].get("flex-direction") == "column")
    targets = list(walk(layout))
    binding = next(n["attrs"]["value"] for n in targets if n["tag"] == "sc-if"
                   and "Fav" in n["attrs"].get("value", ""))
    button = next(n for n in targets
                  if "Settings" in n.get("attrs", {}).get("sc-camel-on-click", ""))
    return {"gap_dp": dp_literal(layout["attrs"]["style"]["gap"]),
            "condition": binding.strip("{} "),
            "action": button["attrs"]["sc-camel-on-click"].strip("{} "),
            "button_width_dp": dp_literal(button["attrs"]["style"]["width"])}


def tree_contract(source):
    home = json.loads(source)
    layout = next(n for n in walk(home["root"]) if n["kind"] == "column"
                  and "gap" in n.get("style", {}))
    targets = list(walk(layout))
    condition = next(n["when"] for n in targets if n["kind"] == "if"
                     and "Fav" in n.get("when", ""))
    button = next(n for n in targets if "Settings" in n.get("on_click", ""))
    return {"gap_dp": dp_literal(layout["style"]["gap"]), "condition": condition,
            "action": button["on_click"], "button_width_dp": dp_literal(button["style"]["width"])}


def build_apk(temp, sdk, compiler):
    tools = sdk / "build-tools/36.0.0"
    api = sdk / "platforms/android-36/android.jar"
    src = temp / "ContractActivity.java"
    src.write_text(JAVA)
    manifest = temp / "AndroidManifest.xml"
    manifest.write_text(MANIFEST)
    out = temp / "classes"
    out.mkdir()
    call("java", "-cp", compiler, "org.eclipse.jdt.internal.compiler.batch.Main",
         "-1.8", "-proc:none", "-classpath", api, "-d", out, src)
    call(tools / "d8", "--lib", api, "--min-api", "26", "--output", temp,
         *sorted(out.rglob("*.class")))
    unsigned = temp / "unsigned.apk"
    call(tools / "aapt2", "link", "-I", api, "--manifest", manifest, "-o", unsigned)
    with zipfile.ZipFile(unsigned, "a") as apk:
        apk.write(temp / "classes.dex", "classes.dex")
    aligned = temp / "aligned.apk"
    call(tools / "zipalign", "-f", "4", unsigned, aligned)
    key = temp / "ephemeral-debug.p12"
    call("keytool", "-genkeypair", "-keystore", key, "-storepass", "fixture-only",
         "-alias", "fixture", "-keyalg", "RSA", "-keysize", "2048", "-validity", "2",
         "-dname", "CN=Local contract fixture")
    signed = temp / "fixture.apk"
    call(tools / "apksigner", "sign", "--ks", key, "--ks-pass", "pass:fixture-only",
         "--out", signed, aligned)
    return signed


def hierarchy(adb):
    xml = adb("exec-out", "uiautomator", "dump", "/dev/tty")
    match = re.search(r"<\?xml.*?</hierarchy>", xml, re.S)
    if not match:
        raise RuntimeError("Missing emulator accessibility snapshot")
    return {n.get("content-desc"): n for n in ET.fromstring(match[0]).iter("node")
            if n.get("content-desc")}


def bounds(node):
    return [int(v) for v in re.findall(r"\d+", node.get("bounds"))]


def check(contract, observed, dpi):
    expected_gap = int(contract["gap_dp"] * dpi / 160 + 0.5)
    expected_width = int(contract["button_width_dp"] * dpi / 160 + 0.5)
    expected_favorites = { "showFavHero": observed["favorites_input"] }[contract["condition"]]
    expected_route = {"openSettings": "settings"}[contract["action"]]
    return sorted(name for name, pair in {
        "gap": (observed["gap_px"], expected_gap),
        "button_width": (observed["button_width_px"], expected_width),
        "favorites": (observed["favorites_visible"], expected_favorites),
        "click": (observed["route"], expected_route),
    }.items() if pair[0] != pair[1])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("twbuild", "forest", "sdk", "compiler", "out"):
        parser.add_argument("--" + name, required=True, type=Path)
    parser.add_argument("--serial", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"emulator-\d+", args.serial):
        parser.error("use a dedicated Android emulator")
    forest = args.forest.resolve()
    twbuild = args.twbuild.resolve()
    html = (forest / "design/forest.dc.html").read_text()
    anchor = 'sc-camel-on-click="{{ openSettings }}" style="width:40px;'
    assert html.count(anchor) == 1
    revised = html.replace(anchor, anchor.replace("40px", "48px"), 1)

    # Prove the HTML path works before the twbuild package is imported.
    assert "twbuild" not in sys.modules
    direct, direct_revised = html_contract(html), html_contract(revised)
    assert "twbuild" not in sys.modules

    sources = inputs(twbuild, forest)
    with tempfile.TemporaryDirectory(prefix="forest-revised-design-") as mock:
        design = Path(mock) / "design"
        styles = design / "_ds/fixture"
        styles.mkdir(parents=True)
        (design / "forest.dc.html").write_text(revised)
        (styles / "styles.css").write_text(next((forest / "design").glob("_ds/*/styles.css")).read_text())
        revised_sources = inputs(twbuild, Path(mock))
    contracts = {
        "original": {"html_dom": direct, "twbuild_tree": tree_contract(sources["home_tree"])},
        "revised": {"html_dom": direct_revised, "twbuild_tree": tree_contract(revised_sources["home_tree"])},
    }
    assert direct["button_width_dp"] == 40 and direct_revised["button_width_dp"] == 48

    def adb(*command):
        return call("adb", "-s", args.serial, *command)

    dpi = int(re.findall(r"\d+", adb("shell", "wm", "density"))[-1])
    report = {"forest_commit": commit(args.forest), "twbuild_commit": commit(args.twbuild),
              "target": "Android native Java View fixture", "api": adb("shell", "getprop", "ro.build.version.sdk").strip(),
              "density_dpi": dpi, "contracts": contracts, "cases": []}
    cases = [
        ("clean_true", "none", True, []),
        ("clean_false", "none", False, []),
        ("gap_wrong", "gap_wrong", True, ["gap"]),
        ("favorites_always", "favorites_always", False, ["favorites"]),
        ("favorites_never", "favorites_never", True, ["favorites"]),
        ("wrong_route", "wrong_route", True, ["click"]),
        ("click_noop", "click_noop", True, ["click"]),
        ("settings_width_wrong", "settings_width_wrong", True, ["button_width"]),
        ("design_width_bump_stale", "none", True, ["button_width"]),
    ]
    with tempfile.TemporaryDirectory(prefix="forest-runtime-contract-") as work:
        apk = build_apk(Path(work), args.sdk, args.compiler)
        if "package:" + PKG in adb("shell", "pm", "list", "packages", PKG):
            raise RuntimeError("Fixture package already present; use a fresh emulator")
        adb("install", apk)
    try:
        for name, mutation, state, truth in cases:
            adb("shell", "am", "force-stop", PKG)
            adb("shell", "am", "start", "-W", "-n", PKG + "/.ContractActivity",
                "--es", "mutation", mutation, "--ez", "favorites", str(state).lower())
            before = hierarchy(adb)
            top = bounds(before["contract:header"])
            following = bounds(before["contract:next"])
            hit = bounds(before["contract:settings"])
            adb("shell", "input", "tap", str((hit[0] + hit[2]) // 2), str((hit[1] + hit[3]) // 2))
            after = hierarchy(adb)
            route = next((x.split(":")[-1] for x in after if x.startswith("contract:route:")), None)
            observed = {"gap_px": following[1] - top[3], "button_width_px": hit[2] - hit[0],
                        "favorites_input": state,
                        "favorites_visible": "contract:favorites" in before, "route": route}
            version = "revised" if name == "design_width_bump_stale" else "original"
            row = {"case": name, "design": version, "oracle_failures": truth, "observed": observed,
                   "contract_failures": {name: check(contract, observed, dpi)
                                         for name, contract in contracts[version].items()}}
            print(json.dumps(row), flush=True)
            report["cases"].append(row)
            args.out.write_text(json.dumps(report, indent=2) + "\n")
        assert all(all(got == row["oracle_failures"] for got in row["contract_failures"].values())
                   for row in report["cases"])
    finally:
        adb("uninstall", PKG)


if __name__ == "__main__":
    main()
