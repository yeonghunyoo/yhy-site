# Forest native implementation benchmark

The layout evidence JSON records deterministic changes in twbuild output. This separate benchmark measures how the input representation affects native code generation for Forest Home.

## Run

From the repository root in WSL:

```bash
python3 apps/site/scripts/rag-eval/twbuild_native_benchmark.py \
  --twbuild ~/projects/twbuild --forest ~/projects/forest-app \
  --out /tmp/forest-native-ab --model sonnet --repeats 3 --execute
```

Omit `--execute` to measure input bytes without calling Claude. The run uses the existing Claude login, one turn without tools per case, the same prompt per platform, and a seeded order. Three input variants × two platforms × three repeats gives 18 calls. Retain the run-level counts, actual model IDs and generated source for inspection. Compare median input and output tokens by platform and variant. Count uncached input, cache creation and cache reads separately; their sum is total input volume. A one-turn run measures source generation. Multi-turn implementation, tool calls, retries and build fixes need separate timing and token totals.

| Input | Actual UTF-8 bytes |
|---|---:|
| Full Forest handoff HTML | 57,331 |
| Home markup sliced out of that HTML | 3,691 |
| Home layout tree from twbuild | 14,118 |

The Home tree is smaller than the full handoff and larger than the Home-only HTML. All eight serialized trees together total 83,840 bytes. Bytes are not model tokens. Use the Home-only control to see how much of any benefit comes from limiting scope and how much comes from the representation. Scoped HTML excludes the prototype script, and the tree adds explicit metadata. Report this scope difference alongside results.

## Native visual and behavior evaluation

Build each generated implementation in a common SwiftUI or Compose host. Record compile failures in the denominator. Use the same emulator or simulator, viewport, safe areas, font settings, theme, locale, test data and animation state for each variant. Capture the original Forest prototype and rendered outputs for both favorite states.

- Record visibility of the favorites area with the condition true and false. Verify the settings button invokes the intended action.
- Compare header and favorites regions against the prototype at matching logical dimensions. Record vertical gap and key element bounds in logical pixels, and use matching screenshot crops to inspect color, text and alignment differences. Set the tolerance before looking at outputs.
- Report the number of successful builds and passed checks per platform, along with any mismatches. Keep screenshots as evidence and retain the fixture settings so another tester can reproduce the comparison.

The Claude run needs a current Claude session. The Codex alternative is independent. The native check needs runnable app variants on Android and a Mac with Xcode for iOS. The Forest checkout used for the input measurement contains the handoff, but no native app targets.



## Codex alternative

Add `--engine codex --model gpt-6-luna` to use the logged-in WSL Codex CLI. This variant uses a shorter task focused on the Home heading, greeting, settings and favorites. Keep its results separate from Claude agent benchmarks. For Codex, reported input tokens already include cached input tokens, which are listed separately in the raw usage. Each case uses a fresh session and read-only sandbox. The pilot results are in `twbuild-layout-evidence.json` under `codex_native_generation_pilot`.

## Second-turn edit

Use the initial Codex output directory containing both `*-home_tree-1` source files:

```bash
python3 -B apps/site/scripts/rag-eval/twbuild_incremental_benchmark.py \
  --twbuild ~/projects/twbuild --forest ~/projects/forest-app \
  --baseline /tmp/yhy-twbuild-codex-pilot --out /tmp/forest-native-second-turn
```

The runner initializes one conversation per platform with the same baseline source, then forks each conversation for four variants: updated full HTML, updated Home HTML, updated Home tree, and the field-level delta computed from the changed twbuild node. Every variant requests the entire source with only the outer gap updated. The comparison checks the target value and whether any other source line changed. Run-level usage records total input, cached input and output tokens. Source equivalence here is a text comparison, independent of native build and screen verification.

## Android runtime contract comparison

`twbuild_android_contract.py` compiles a small native Android Views fixture with an ECJ compiler JAR and Android SDK build tools 36. It needs a dedicated booted emulator, Android 36 SDK and JDK tools. It creates a temporary signing key and uninstalls only its own fixture app on completion.

```bash
python3 -B apps/site/scripts/rag-eval/twbuild_android_contract.py \
  --twbuild ~/projects/twbuild --forest ~/projects/forest-app \
  --sdk ~/Android/Sdk --compiler /path/to/eclipse-jdt-core.jar \
  --serial emulator-5562 --out /tmp/forest-contract-result.json
```

Each path independently extracts the same three contract fields. Both use the same judgment rules against observations from the Android accessibility tree and a real tap. Known cases comprise two valid states and five deliberately wrong implementations. Keep the expected label, the observation, and both verdicts separately to identify false positives or missed faults.

To test cross-platform reuse, run the same cases in runnable Forest Compose and SwiftUI hosts. Map platform-native measurements and interaction results into the same observation shape. Add a fourth requirement to both approaches, record the rules and adapters that need edits, and compare maintenance work at the same detection threshold. The Android fixture alone does not establish that a separate tree is necessary or that application code adheres to every design rule.


### Separate-tree ablation: add a new rule and revise the handoff

The HTML-only extractor reads the original handoff and a synthetic revision before any twbuild module is imported. It takes the observed settings button bounds from Android and reads the target width from the HTML attribute. The twbuild path reads the same width from the generated node. Extraction differs, while the device observations and comparison code are shared.

Two new controlled cases test a fourth contract rule. One fixture renders a 32dp button against the original 40px design. The other changes the design to 48px and leaves the installed fixture at 40dp. This second case tests whether a design update can refresh the expectation without patching the native checker or requiring a separately maintained layout tree. The controlled fixture maps one logical source pixel to one Android dp. This is an Android-only result and places no bound on work to integrate a different design framework or a native iOS host.
