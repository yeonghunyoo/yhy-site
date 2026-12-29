---
title: twbuild — A plugin that implements iOS, Android, and backend platforms all at once
source: { file: handoff-agent.ko.pdf, hash: 16e199f736e81d03a42f4e0efbd4f9ab03fafdf53a13a11f7518a6368e42c135, parser: pdf-unpdf, pages: 5 }
---

<!-- rag-translate: from=handoff-agent.ko.md sha=f7488f9081aa58ec model=@cf/google/gemma-4-26b-a4b-it — 자동 번역(pnpm rag:translate). 원문을 고치면 다시 돌린다. 손으로 고쳐 굳히려면 이 줄을 지운다 -->

<!-- page:1 -->

## Overview

twbuild (2026.09 ~ · Claude Code Plugin · Python MCP) is a plugin based on Claude Design's handoff package that implements three platforms—iOS, Android, and backend—simultaneously.

The starting question: If everything is already decided, why not develop all three platforms at once? And if those "decisions" are refined outputs expressed in numerical values, can we guarantee implementation consistency simply by having agents translate them into their respective languages?

## Plugin Composition

- Built MCP servers for design refinement, backend infrastructure spec interviews, and intermediate artifact management.
- Intermediate artifacts are generated in platform-specific languages (e.g., Swift, Kotlin) and passed to the agents.
- A Python-based MCP proposes and assembles OpenAPI-based backend specs to generate documentation.
- Three agents: Platform (iOS, Android, backend).

## Workflow

1. Design — Create app design prototypes using Claude Design.
2. Screen Refinement — Refine HTML screens into per-screen layout trees, text, icons, and transition tables.
3. Server Infrastructure — Interview regarding topic, features, and expected scale to select infrastructure configuration.
4. API Contract — Define app and server APIs based on the data required by the screens.
5. Common File Generation — Deliver API definitions, design tokens, text, and icons as files.
6. Development & Verification — Three agents develop the code; a program verifies consistency, and once a human approves, the code is merged.

## Case Study 1: Designing Rules for UI/UX Implementation Consistency

Problem: The HTML exported by Claude Design was a browser-based prototype, containing too much unrefined data to pass directly to implementation agents.

- Five screens were merged into a single 917-line file using state branching.
- All formatting was inline (166 styles, 0 classes), meaning there was no concept of reusable components.
- Prototype decorations not present in actual apps were mixed in (fake status bars, home indicators, smartphone frames, runtime JS).

Approach: Markdown-based "prose" soft guides struggle to produce consistent results. Instead, I generate quantified documents and artifacts through a code-based pipeline, allowing agents to develop autonomously based on these outputs. Each agent has access to platform development knowledge and the intermediate artifacts produced by the pipeline.

## Implementation 1: handoff Package Refinement — HTML → Layout Tree → Native

The same elements (gap 20, text, color, behavior) are transferred from HTML → Tree → SwiftUI/Compose. The example shows the header of the Forest home screen.

- ① Claude Design HTML (design/project/forest.dc.html): Flex column with inline style (gap:20px), title "forest", greeting, and settings button.
- ② Server-generated Layout Tree (design/derived/layout/home.json): kind: column · gap: 20px, text: Strings.Home.forest, color: DesignTokens.Color.Accent._300, button: on_click openSettings.
- ③ SwiftUI implemented by iOS agent (HomeView.swift): VStack(spacing: 20), Text(Strings.Home.forest), Palette.accent300, Button(action: model.openSettings).
- ④ Compose implemented by Android agent (HomeScreen.kt): Column(Arrangement.spacedBy(20.dp)), Text(Strings.Home.forest), Palette.accent300, IconButton(onClick = model::openSettings).

<!-- page:2 -->

## Refinement Results in Numbers

The goal of refinement is consistency verification. I transform what humans used to compare visually into quantifiable metrics that programs can count.

- Structure: One 917-line file → 4 per-screen trees (320, 242, 150, 103 lines).
- Colors: 119 literals → 0.
- Naming: Text · Icons · Behavior → 80 text items · 10 icons · 25 handlers · 31 components.
- Prototype decorations not present in the app (fake status bars, home indicators, phone frames, runtime JS) are excluded from the tree.
- The playing screen is classified as `type: modal` overlay, resulting in 4 trees — the extractor treats overlays as components rather than separate screens.

## Why twbuild uses layout trees: measured change detection

twbuild (commit `3cf54da`) extracted eight trees, including the shell and overlays, from Forest's 57,331-byte `design/forest.dc.html` (commit `2542568`). Home had 32 nodes, two conditional branches and the `openSettings` action. The shell had slots for Home, Sound and Stats.

Changing only the settings button binding to `openSettingsProbe` altered exactly one node, `n.home.column0.row0.box1`. No nodes were added or removed, and the other seven tree hashes stayed the same. Appending a non-UI HTML comment changed none of the eight hashes.

Changing the Home gap from 20px to 28px affected only `n.home.column0`. Changing the favorites visibility condition affected only `n.home.column0.if2`. Both runs left the other seven tree hashes unchanged.

This gives SwiftUI and Compose a shared design contract and tells both teams which screen and node to review after a design change. The experiment tests change detection. It did not measure model tokens or visual parity, which require separate agent runs or screenshot and interaction comparisons. Raw results are kept in `scripts/rag-eval/twbuild-layout-evidence.json`.

## Codex pilot: full HTML, Home HTML and Home tree

The experiment reused the existing Forest Claude Design handoff. twbuild generated the tree. The Codex CLI default model (gpt-6-luna, low reasoning) generated one native source file for the Home heading, greeting, settings button and conditional favorites. Each input ran once on SwiftUI and Compose, six runs total. This was a single-turn generation task, separate from the full plugin pipeline.

| Model input | SwiftUI input tokens | Compose input tokens |
| --- | ---: | ---: |
| Full HTML | 31,030 | 31,031 |
| Home-only HTML | 13,937 | 13,938 |
| Home layout tree | 15,486 | 15,487 |

The tree used about 50% fewer input tokens than full HTML and about 11% more than Home-only HTML. The full-HTML reduction cannot be attributed to the tree format alone. Every generated file contained spacing of 20 and a settings action. Both tree outputs kept the original `showFavHero` condition. Among Home-only HTML outputs, Compose kept it. Replication, native builds, screenshots and interactions remain unverified.

## Incremental edit token measurement

One baseline conversation per platform held the same generated source and was forked for four variants. Each follow-up requested only a change of the outer Home spacing from 20 to 28. The supplied design was the full HTML, Home HTML, Home tree or the 98-byte node property delta. Each combination ran once using gpt-6-luna with low reasoning.

| Follow-up input | SwiftUI input tokens | Compose input tokens | Mean |
| --- | ---: | ---: | ---: |
| Full HTML | 46,067 | 46,277 | 46,172 |
| Home HTML | 28,974 | 29,184 | 29,079 |
| Home tree | 30,522 | 30,732 | 30,627 |
| Node property delta | 27,930 | 28,140 | 28,035 |

The Home tree used about 50% fewer input tokens than full HTML during initial generation, but about 34% fewer when supplied for this follow-up. The node delta used about 39% fewer than resending full HTML and about 4% fewer than resending Home HTML. All eight outputs changed only the intended line. The reported input includes prior context and cached tokens. Cache hits varied, so these percentages do not measure cost savings. Visual parity and other edit types were not tested.

## Runtime test: direct HTML checks vs. tree-based checks

The Forest Home HTML DOM and twbuild tree independently produced the same contract: outer gap 20, favorites visibility from `showFavHero`, and settings action `openSettings`. A native Android View test app ran on an API 36 emulator. Accessibility bounds and visibility were inspected, and the button was tapped to observe the route.

Both approaches accepted the two correct runs and caught all five planted faults: spacing 20→28 (53→74 device pixels), favorites always visible, favorites always hidden, wrong settings route, and no settings action. The methods tied on this small contract. Comparing rule reuse or maintenance cost across real iOS and Android implementations requires more tests. This was a test fixture, separate from Forest's actual Compose and SwiftUI app rendering.

A separate-tree ablation extracted the HTML contract before importing twbuild. Both methods added a button-width rule. Both rejected a 32dp app button with a 40px design, and a 40dp app button after the design changed to 48px. Including these two additional cases, both methods agreed on two normal runs and seven injected faults. A separate layout tree was not required for this tested contract.

## Implementation 2: Server Generates Common Resources as Platform Constant Files

The same content is generated side-by-side in Swift and Kotlin within `shared/generated/` (e.g., `Strings.swift`, `Strings.kt`, "generated by the server; never edit"). Similarly, `ApiRoutes`, `Screens`, `DesignTokens`, and `Icons` are also generated in both languages.

## Result: Performance Verification — Comparison Before and After Handoff Package Refinement

The cost incurred by the agent to create the same screen decreased, and the output became closer to the design. Measured 8 times for iOS and 8 times for Android (16 times total).

| | Original HTML (57KB) | Refined Layout Tree |
| --- | --- | --- |
| Tokens (Avg) | 90.5k | 55.1k (−39%) |
| Screen Fidelity | Out of 8 runs with this input, 7 times the screen changed arbitrarily — conditional areas were always displayed, and random colors were used instead of specified ones | The only omissions were attributes not included in the tree by the extractor → subsequently improved to a lossless method that includes all style attributes |

I compared the results by having the same model implement the same screen while only changing the input. Since fidelity is the priority when a design is finalized, I chose to adopt the refined tree.

<!-- page:3 -->

## UI / UX Implementation Fidelity Comparison

From left to right, each image shows: Refined Tree · Direct HTML Conversion · Interactive Prototype.

- Onboarding — Button position and margins differ from the prototype in the direct HTML conversion.
- Home — Mismatch in the bottom recommendation mixing layout and image styles.
- Sound — UI breaks when the timer dropdown is opened.
- Records — Bottom SafeArea and alignment are implemented differently from the intention.
- Others — Button touch areas, bottom sheet handle dragging, and scroll indicator visibility issues.

![Fidelity Comparison — Three implementations of Forest Home screen](/media/e01ce69ecfb49f69058cb1a55cd61a8b.jpg)

![Fidelity Comparison — Three implementations of Forest Onboarding screen](/media/dce88fe12844e7e502663278a5b5d68c.jpg)

![Fidelity Comparison — Three implementations of Forest Sound List screen](/media/2c212bd31d9585a5d7556d2ae91bc485.jpg)

![Fidelity Comparison — Three implementations of Forest Playback screen timer dropdown](/media/95cf8c8aff1d7d36c40e735a9cef347a.jpg)

![Fidelity Comparison — Three implementations of Forest Mix Volume sheet](/media/b7f6040dfebd453dd832180628b213c6.jpg)

## Case Study 2: Creating Backend Infrastructure Specification Documents

Problem: Backend infrastructure configuration is variable depending on key features, expected user scale, budget, etc., which felt cumbersome; an interview process was needed to assist this. This was also to identify user needs and avoid excessive server configurations.

Approach: The agent proposes an appropriate infrastructure combination in an easy-to-read table based on features and interviews, and the user either selects a predefined combination or discusses freely to configure the backend specification.

Implementation — A 4-step infrastructure decision interview, where each step must be completed before moving to the next:

1. Stack — Narrow down and select from 2–3 candidates for platform and backend language.
2. Scale — User enters approximate expected MAU · DAU.
3. Filtering Candidates — Out of 12 combinations, only 5 matching that scale remain.
4. Pricing Lookup — Reads only the official pricing pages. Fetched fresh every time without caching.

<!-- page:4 -->

## API Specification Generation

Once the infrastructure is determined, the system reads the screen HTML and development documents, extracts endpoints from the data required by each screen, and generates an `openapi.yaml` draft. The design handoff package determines the scope of the design.

Example of the forest API draft: It only contains the data required by the 4 design screens (onboarding · home · sound · stats) and shared components. Scope not created due to absence in design:

- No Login/Signup screens → Create an account via anonymous device registration and issue a JWT (POST `/auth/device`, `registerDevice`).
- No extended music browsing UI → Provide only the catalog and download URLs.
- No payment/subscription purchase screens → Subscription status is read-only; management and history are redirected to external links.

## Result: Infrastructure Candidate Comparison Table

A comparison table organized by monthly upper limit (lowest to highest), including monthly cost, verification date, dependency, and pros/cons, is provided directly in the session. Based on a small scale (MAU 10,000 · DAU 1,000), the costs for candidate combinations were re-read on 2026-09-04. The list is sorted by the lowest monthly upper limit; if upper limits are equal, the one with the lower lower limit comes first.

| id | db | auth | hosting | Monthly Cost | Verification Date | Dependency |
| --- | --- | --- | --- | --- | --- | --- |
| aws-serverless | DynamoDB | Cognito | Lambda + API GW | $0-5 | 2026-09-04 | High |
| vps-docker | PostgreSQL (Self-hosted) | Self-hosted JWT | VPS (Hetzner) | $4-10 | 2026-09-04 | Low |
| firebase | Firestore | Firebase Auth | Cloud Run | $0-10 | 2026-09-04 | High |
| railway | PostgreSQL (Railway) | Self-hosted JWT | Railway | $5-25 | 2026-09-04 | Low |
| supabase-fly | PostgreSQL (Supabase) | Supabase Auth | Fly.io | $0-30 | 2026-09-04 | Medium |

Once the interview is complete, a summary table is provided to the user in the session before moving to the next step.

When backend modifications are required after implementation, or if modifications are made arbitrarily, a process of submitting a report to the user was established — it was determined that it is more efficient for the agent to complete the loop quickly and summarize the changes to trigger the next loop, rather than letting the agent decide arbitrarily and looping multiple times. Reason for the report: Since the agent's autonomy creates differences, it is difficult to strictly enforce everything, and it is natural that additional requirements may arise even if written according to the design.

## Case Study 3: Premise for Public Deployment — Not Leaking Secrets into the Pipeline

Problem: Environments where API keys and sensitive information could be exposed to cloud sessions and public repositories — once read, they are loaded into the context and remain in the repository history.

Implementation: Manage sensitive values only via environment variables to prevent direct exposure of values, and use hooks to block direct access to files containing sensitive values.

Result: 0 secrets read by the LLM during development, and 0 secrets in the public repository of the generated project — values were handled exclusively through environment variables. Once the builder agents produce the output, the user is guided to manually input actual sensitive information (certificates, keys, etc.).

Examples of Agent Guidance:

- REPLACE_WITH_D1_DATABASE_ID in wrangler.toml → Replace with the actual ID created via `npx wrangler d1 create forest`
- JWT_SECRET is only added as a Worker secret → `npx wrangler secret put JWT_SECRET` (32+ bytes random) → Only a placeholder remains in the repository
- Apply remote migration before deployment → `npx wrangler d1 migrations apply forest --remote`

<!-- page:5 -->

The service being built with this tool is Forest (a sound mixing-focused meditation app).
