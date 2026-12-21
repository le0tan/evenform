# Source adoption field notes

For the consolidated implementer handoff, including committed-versus-in-progress
status and follow-up acceptance criteria, see
[Evenform 实测反馈与实现交接](IMPLEMENTER_FEEDBACK_2026-10-22.md).

An existing React 19 dashboard was adopted into a non-Vite host with Tailwind v4,
PostCSS and legacy TypeScript node resolution. Its business transport and data
calculations remained application-owned. Browser validation used synthetic data;
it is not evidence of backend integration or universal host compatibility.

## Findings and fixes

| Finding | Resolution | Boundary |
| --- | --- | --- |
| Manually collecting TSX, CSS, class metadata and notices is easy to get wrong. | `scripts/adopt-source.mjs` follows local imports, exports core CSS/bootstrap/notices, reports package requirements and protects differing host source files. | Additional pattern CSS still requires explicit selection; no package installation or host configuration changes. |
| Legacy TypeScript node resolution cannot resolve `cn/engine` through modern exports and rejects the explicit `.ts` class-table import. | Optional exporter compatibility mode provides an extensionless import and upstream type bridge. | Use only when the host cannot change module resolution; validate the actual host build. |
| A nested `calc()` in the Tabs control-height fallback triggered a host PostCSS warning. | Resolve the inset through a private CSS variable before calculating trigger height. | Public sizing tokens and primitive interactions are preserved. |
| Six auto-fit metrics became cramped before the useful content grid breakpoint; large metric typography was excessive in the inspector. | StatGroup now accepts `--ds-stat-group-columns`; Stat accepts `--ds-stat-value-size`. | Defaults stay unchanged. The product selects three desktop columns, two mobile columns and smaller inspector metrics in CSS. |
| HeaderShell retained desktop horizontal padding on a narrow screen. | Its mobile padding follows the existing AppShell cap of `min(page-padding, space-4)`. | Header/main/footer remain aligned; responsive children still belong to the application. |
| Chart animation did not follow the JavaScript reduced-motion preference. | EvenformChart disables VChart animation when the media query matches and listens for preference changes. | CSS motion and application scrolling require their own reduced-motion paths. |
| Refreshing a live chart's data released and recreated the VChart instance, flashing the loading message on every poll. | EvenformChart keeps one instance per mount and applies a new `spec` with `updateSpecSync`; only a retry or palette change recreates it. | Callers still memoise `spec`; an unchanged spec with a new identity costs one in-place update. |

## What tokens can and cannot solve

Use the semantic layer for content width, page padding, section gaps, type,
control height and category colors. Scope component tokens to the usage when
summary statistics and an inspector need different metric sizes. Keep geometry
specific to a topology (node width, horizontal flow and inspector placement) in
the product's CSS; it is not a new universal Evenform layout.

The application reused HeaderShell, StatGroup, Stat, Card, Tabs, Select,
DateRangePicker, Table, DescriptionList, StatusMessage, EmptyState and
EvenformChart. It needed composition for stage navigation, caller-scoped metrics
and asynchronous queue groups. A generic topology component is not introduced
from one consumer.

Wide topology content must have an explicit local scroll boundary and its grid
ancestors must allow shrinking (`min-width: 0` / `minmax(0, 1fr)`). Tokens alone
cannot repair an incorrect intrinsic-size boundary. Likewise, reporting absent
data as zero, stale refreshes as current, or a failed query as perpetual loading
are application state problems, not theme problems.

## Validation and remaining costs

A follow-up task-oriented review found that successful token adoption and usable
controls did not by themselves establish a readable dashboard. Six large,
equal-weight statistic cards pushed the primary diagram below the fold; an
expanded analysis competed with navigation and node details. The consumer fixed
the hierarchy using private compositions of existing components:

| Private composition | Reused building blocks | Candidate library follow-up |
| --- | --- | --- |
| Compact operational summary | One Card, StatGroup/Stat and contextual Hint; exceptional values lead, inventory detail is secondary. | A documented recipe may be enough. Distinguish an operational status strip from six equally prominent dashboard tiles. |
| Selected-item inspector | Card header/body, Badge, Tabs, Stat and DescriptionList; an explicit selection link moves focus into the inspector. | Compare against DetailLayout in other consumers before introducing another general pattern. Selection identity, focus target and metadata grouping need an application-owned contract. |
| Responsive interface comparison | Desktop Table; narrow screens render each method identity with its three associated Stat values from the same data. | Consider a responsive comparison recipe. Horizontal reachability alone is insufficient when scrolling hides the identity column. |
| Progressive analysis disclosure | A native details/summary with Badge, retaining an estimated total and partial-data warning when collapsed. | Explain when analytical detail should follow the primary task. Accordion is appropriate when a coordinated collection is needed; a single disclosure does not require a new primitive. |

The same review found that a successful collection status had been displayed as
healthy even when the service error rate was critical. The consumer now derives
health separately and prioritizes failed/missing metrics. Badge color cannot
infer business health from a transport or collection status. These are consumer
findings and recipes, not proposed universal topology or monitoring APIs.

Surface changes also need a text-pair check: the consumer's new muted canvas
exposed a light-theme muted-foreground/canvas contrast of about 4.34:1. A local
mapping to the existing neutral-600 raised that pair to 7.15:1; the existing dark
pair measured 5.83:1. Review this pairing when documenting muted reading surfaces.
This consumer override does not change the shared palette or establish a full
contrast audit.

The adoption fixture checks a copied core host without optional calendar
dependencies, source collision protection, then calendar CSS/package/license
inclusion. The real host also passed its production build and TypeScript checks.
Browser review covered light/dark, compact/comfortable and 375/390px screens,
pipeline and inspector selection, calendar dismissal, keyboard selection,
loading, empty, failure and recovery with mock responses. Record host-specific
details and screenshots in the consuming repository, not this public library.

Existing hosts still need to align aliases, Tailwind v4/PostCSS, preference keys,
head/static asset handling, their own distribution notices and optional CSS.
The exporter remains an adoption aid, with a versioned hash manifest and
read-only integrity check; see the [upgrade workflow](getting-started.md#reproduce-and-review-a-source-upgrade).
It is not an installable package or an automatic merge system. SSR, arbitrary bundlers and every chart animation mode remain outside
this field test. The new chart media-query path has build/static coverage here;
the dashboard deliberately disables chart animation even without that preference.

## Contribution comparison follow-up

A collapsed analysis can still be unreadable when expanded. One consumer's
horizontal strip assigned equal weight to counted contributions and excluded
context, truncated identities, and repeated the same inclusion caveat per item.
The private replacement composes Stat, Badge and Table into contribution rows:
full identities, aligned values, a common percentage scale, and owner-specific
context behind native disclosures. A single largest-contribution cue is enough;
more colors or another chart library were unnecessary.

Token configuration controls scale and density, while the consumer must establish
which observations contribute and which are context. Distinguish unknown values
from measured zero; hide unknown tracks and retain explicit numeric values for
tiny contributions. Label a sum of stage quantiles accurately rather than implying
it is a measured end-to-end quantile. Consider documenting this comparison recipe
before proposing a universal component API. Business data, sources and screenshots
remain in the consuming repository.

## Whole-page review: overlooked data and validation states

A second pass found consumer issues beyond visual hierarchy. Formatting timestamps
to hours/minutes before assigning chart coordinates loses identity for sub-minute
or multi-day samples. A consumer recipe should preserve raw time coordinates,
format sparse ticks with units, retain exact dated table values, distinguish no
samples from measured zero, and show a point for one observation. These needs fit
EvenformChart plus a Table and a small availability Badge; no new chart primitive
was required.

The existing DateRangePicker `isInvalid`/`errorMessage` contract was sufficient for
invalid query windows. Keep field validation distinct from network failure/retry.
Similarly, metadata and prominent health badges must share one consumer-owned
state calculation. Local layout of existing Stat definitions can align values
beneath wrapped labels without fixing label heights or replacing the component.
These are adoption recipes and consumer responsibilities, not defects attributed
to the underlying primitives.

## Composition bars and shared outlines

One consumer replaced repeated percentage tracks with a single stacked composition
bar and compact exact values. It reuses EvenformChart and Stat/Table, preserves
source order and progressively disclosed context, and omits a fake full bar when
the known sum is zero or unavailable. Tiny segments retain their true width; the
exact list carries identities and numbers without tiny interactive targets.

Adjacent same-category segments needed a token-based separator. The chart bridge
now resolves `--ds-chart-bar-separator-width` (default 0px) and
`--ds-chart-bar-separator-color` (fallback `--card`) at the chart instance, converting
the color to sRGB for the bar theme. Data palettes and existing line charts keep
their prior behavior. In the consuming host, using a palette-key object directly
in the mark spec produced an unintended stroke; the final implementation uses
the supported theme bridge and does not retain that attempted configuration.

Nested compositions also need one owner for their outer outline. A consumer's
component-layer zero radius/ring rule was overridden by the Card's utility layer.
Use intentional className utility overrides for an embedded Card, preserve its
header/content primitives, and let the outer workspace clip the shared contour.
Check anchor and disclosure focus feedback after introducing clipping. This
requires no global change to Card rounding.

## Linking a composition to an existing selection

A consumer can reuse its existing selection identity across a diagram, a
composition bar and exact-value rows. Resolve the relationship from the same
normalized contributions used to draw the bar: a selected item may contribute
directly or be context included in a parent contribution. Show that distinction
instead of attributing the entire parent value to the selected child.

This recipe composes EvenformChart, Stat, Badge and Table. A noninteractive,
token-colored outline can mark the true proportional segment while the exact
list provides full names, values and selection text. Do not inflate tiny values
into click targets or invent a segment for unknown/zero shares. Existing tokens
are sufficient; this does not establish a need for a generic linked-chart API.

Preserve the user's reading position and focus. An outer disclosure can retain
its state while its summary identifies the relationship. Reveal the selected
child's context when that relationship changes, and respect a manual close on
data refresh. Recompute ownership when data availability changes or the user
switches pipelines. Keep business identities and screenshots in the consumer.

A follow-up required selection in both directions. The consumer reused Button
for proportional segment hit areas, complete contribution rows, and disclosed
child controls, all calling the same application selection callback. Keep the
exact list as the larger alternative for tiny segments; never expand the data
geometry. A segment selects its contributing owner, while a child control selects
the child. Related-owner highlighting is distinct from `aria-pressed` selection.

Do not wrap Stat's definition-list structure in a button: an empty positioned
Button with a complete accessible name can be a sibling of the visible content.
Keep nested disclosures outside that hit area. Button's utility `outline-none`
overrides component-layer outlines, so a separate noninteractive selection marker
or pseudo-element can preserve chart highlighting. Match the primitive's exact
active modifier when intentionally removing its press translation from a chart
hit area. These were consumer composition fixes; the existing Button contract
did not require a library change.

## Separating a workspace from its inspector

One consumer's shared outer frame produced repeated horizontal bands meeting a
continuous inspector divider. A better fit for these independent reading tasks
was two Card surfaces separated by the existing panel-gap token. Keep a single
outline per surface, and let the common heading and tabs establish their shared
context. The diagram and its analysis stay together inside one surface; they do
not each need another Card. Remove repeated selection rows when an existing
summary already identifies the same selection, retaining a reachable detail link
in the toolbar.

Internal boundaries follow reading needs: spacing can separate an inspector's
heading and summary metrics, while trend or table separators still help compare
values. Native disclosure focus outlines need a local inset treatment when a Card
clips overflow. An anchor-focus wrapper can share the Card radius without adding
another visible border. Existing Card, spacing and radius tokens covered this
case; no generic workspace API or global Card styling change was necessary.

## Implementer follow-up: executable contracts

The follow-up retains the earlier compatibility, Stat, HeaderShell and chart
changes. The current source exporter adds companion-style entry metadata,
read-only hash checking, compatibility transformation provenance, and notice
conflict preflight. Its isolated fixtures exercise the basic control/layout path,
the optional calendar export, and legacy node-resolution typechecking. See
[getting started](getting-started.md) for source/private ownership and upgrades.

The [operational review composition](compositions.md#operational-review-one-selection-several-views)
uses anonymous synthetic work units, one selection source, independent panels,
responsive comparison, context disclosures and minimum-width selection
with real contribution percentages. It remains Showcase code; it is not a new
shared business API.

The chart follow-up now tests real mark geometry/colors, initial and dynamic
reduced motion, running-animation interruption and release/listener cleanup.
It also fixed a color-probe issue that could resolve chart palette/boundary
colors to inherited text. The targeted chart coverage is horizontal stacked
bars plus a coexisting line and automatic categorical palette; no other chart
family is implied. See [chart regression](charts.md#lifecycle-and-bar-boundary-regression).

A separate actual-CSS contrast matrix records the insufficient existing
muted-foreground/muted baseline. The opt-in reading role fixes that pair locally,
with selected text using its paired foreground. It does not change all palettes
or certify arbitrary host overrides. Commands and evidence boundaries are in
[development](development.md#implementer-feedback-regression).

## Readable selection and colored surfaces follow-up

A later consumer follow-up found no additional missing primitive. Existing
Button, Card, Stat, Badge and Table can express readable contribution selection,
parallel entry comparison and a shared inspector. The actionable library work is
a runnable composition and explicit integration contracts:

- Adjust hit-area width independently of real contribution data, explain the
  adjusted width, and keep a shared exact-data/selection model.
- Filter mutually exclusive entries before resolving shared containment; keep
  those product rules outside public chart and layout APIs.
- Distinguish absent entities (disabled placeholder) from existing records with
  null observations (inspectable), including zero/all-unknown empty states.
- Intentionally override default utilities for selected background, border and
  alignment, then verify computed styles.
- Resolve available category tokens and measure status Badge text over its
  actual composited selected surface. Keep category identity and severity separate.

The [operational review recipe](compositions.md#readable-contribution-strip)
now exercises these cases with synthetic data. The previous proportional bar's
subpixel click overlay is removed from that example; EvenformChart's real-data
proportional rendering contract remains unchanged. This follow-up adds no public
ContributionStrip, topology API, palette shade or global severity adjustment.

## Batch review workspace built from scratch

A second consumer built a complete batch submission, progress and result-review
application on a source-first adoption (React 19, Vite, TanStack Query). The
adopted files never drifted from the manifest. The costs were two primitive
defects, adoption tooling, and the host not knowing what upstream already ships.

| Finding | Resolution | Boundary |
| --- | --- | --- |
| A Dialog opened from a Sheet or Dialog ignored presses outside it. Base UI draws no visible backdrop for a nested dialog and dismisses a modal only on its own (transparent) backdrop, which had no z-index and sat under the parent popup on the overlay layer. The consumer wrapped every nested dialog to force a visible backdrop. | The transparent modal backdrop is lifted to `--ds-layer-overlay` for Dialog, Sheet and AlertDialog portals. Outside press and Escape close only the nested dialog. | No visible backdrop is added for nested dialogs; that remains Base UI's choice. |
| An icon-only CopyButton rendered its text status faces (label, copying, copied) inside a 28px button, so the text spilled over the neighbouring "open URL" action. | FeedbackButton icon sizes keep only the status icon visible; labels stay in the accessible name and the live region. | Text sizes are unchanged. |
| Adding Select, Switch, Kbd and DropdownMenu later meant copying files and editing manifest hashes by hand, because a new export replaced the manifest. | `adopt-source --add` merges into the recorded entries, styles, `--into` and compatibility mode. | It refuses when adopted files differ from the checkout; add from the recorded revision or upgrade first. |
| The host rebuilt about fifteen things Evenform already had: OptionSelect, FilterBar/FilterChip, DataTable sort headers, PaginationControls, Countdown, Timeline, Prose, CodeBlock, ImagePreview, Collapsible, ExpandableText, Badge/Tag (seven local chip styles) and the starter header with its theme menu. | Every export writes `evenform-catalog.md` (upstream modules by task, adopted vs available, `--add` command); getting-started gives an agent-instruction snippet that points at it. | The catalog is generated from `docs/components.md`; it does not judge fit for a task. |
| Six `!important` widths on Sheet/Dialog, although `--ds-sheet-max-width` / `--ds-dialog-max-width` already work without them. | Documented next to the Sheet/Dialog guidance in DESIGN.md and in the host snippet. | No new `size` prop. |
| A FormSection used as an independent panel needed a floated legend to keep the fieldset border from cutting through it. | `FormSection surface`. Without a description the title sits `--ds-card-gap` above the fields, as in Card; with one, the description keeps `--ds-panel-gap`. | Card-like boundary only; no new spacing scale. |
| A horizontal KPI band needed hand-written separators, padding resets and media queries for the first stat of each row. | `StatGroup divided`. | Existing column/value-size tokens still apply. |
| Small text used literal 11/12/13px and ordered outcome colors used ad hoc `color-mix` values. | DESIGN.md maps small text to `--ds-text-label` / `--ds-text-caption`; new `--ds-*-subtle` and `--ds-neutral-mark(-subtle)` give secondary non-text marks. | Marks always need a text label; they do not replace chart category colors. |

Kept in the product, not promoted from a single consumer: a stacked outcome bar
whose legend filters the table, entry rows that open detail dialogs, a truncated
URL with open/copy actions, polling controls with a countdown ring, a JSON tree
viewer, and a schema-agnostic structured-output renderer. Revisit when a second
product needs the same contract.

`npm run verify:adoption` covers `--add` and the catalog;
`node scripts/verify-adoption-feedback.mjs` (with the dev server running) checks
nested dismissal from a Sheet and a Dialog, the icon CopyButton hit area, overlay
width tokens, FormSection surface (including the title-to-fields gap with and
without a description) and divided StatGroup in light/dark, both densities and a
390px viewport.

## Four consumers compared

Four products now run on source adoptions: a workflow visualiser with SSR, a
batch submission and review app, a trajectory review site, and a static review
site. None of them patched an adopted file, so every gap appeared as product
code. A pattern was promoted when at least two products rebuilt it, it carried
no business meaning, and existing APIs could not express it. Two of the products
come from the same team, so overlap between only those two counts for less.

| Rebuilt in products | Promoted as | Boundary |
| --- | --- | --- |
| Range summary + page size + previous / "n of N" / next, in three products; DataTablePagination needed a TanStack instance and PaginationControls is a page-number list. | `PaginationBar`; DataTablePagination now renders it and gains the range summary. | Page state, slicing and URL persistence stay in the product. |
| react-markdown output restyled element by element in two products. | Prose styles raw blockquote, code, pre, table, img, hr, nested and task lists; `ProseTable` for wide tables. | No Markdown dependency or sanitising; recipe in components.md. |
| A JSON/YAML payload viewer with int64-safe parsing and token colours borrowed from chart categories, and a collapsible JSON tree. Previously deferred until a second consumer. | `--ds-syntax-*` tokens, JSON highlighting in CodeBlock, `JsonTree`, `lib/json`. | Read-only; YAML detection and schema-aware rendering stay in products. |
| Truncated IDs and URLs with copy and open actions in three products. Previously deferred. | `Identifier`. | Display formatting such as host + path is passed as `display`. |
| Icon-only buttons named by native `title` or a local Button + Tooltip wrapper. | `IconButton`. | — |
| Value · count · share rows toggling a filter, and a stacked outcome bar whose legend filters. Previously deferred. | `FacetList`, `ProportionBar`. | Plain HTML/CSS, not charts. OR/AND rules and count bases stay in products. |
| Selectable record rows with hover/selected/focus states and a status edge in four products. | `ListRow`. | Other controls sit outside the row. |
| Lifecycle status dots (queued, running, done, failed, cancelled) with local colour maps in three products. | `StatusDot`. | Business status to tone mapping stays in products. |

Kept in products: a visx Gantt engine and an explanatory timeline diagram, a
screenshot frame scrubber (one domain), polling controls (one full
implementation; compose Countdown), a select trigger prefix label and an inline
glossary toggletip (one product each).

Two products adopted before `evenform-catalog.md` existed and rebuilt modules
that already shipped: a toast, an image zoom dialog, direct clipboard writes and
segmented controls made of pressed Buttons. That is an adoption gap, addressed by
re-exporting with the catalog rather than by new APIs.

## Patched adopted files and repeated legends

After the four-consumer comparison, the most active product (a batch review and
operations-metrics app) kept shipping on its pre-comparison pin. It was the first
consumer to patch adopted files, which breaks `adopt-source --check` and would be
lost on the next `--overwrite`. Every patch was a library defect, so all three are
now upstream:

| Patched in the product | Upstream | Boundary |
| --- | --- | --- |
| A tooltip pinned with `lockAfterClick` vanished, or kept the previous values, after every in-place `updateSpecSync` (each poll): VChart keeps the lock but not the tooltip it showed. | EvenformChart records the pinned dimension and shows it again after each update; a second click releases it. | Opt-in through the spec; the chart never pins on its own. |
| Hovering a second chart hid the first chart's pinned tooltip. | The chart runtime turns off VChart's `uniqueTooltip`. | Unpinned tooltips still hide on pointer-out. |
| Selected text in Tooltip was invisible on its inverted surface. | Tooltip sets inverted selection colours. | — |

Two further gaps needed workarounds rather than patches:

| Worked around in the product | Upstream | Boundary |
| --- | --- | --- |
| Linking a cursor across charts on one timeline found VChart instances through `VChart.InstanceManager`, a `.evenform-chart-canvas` selector and a MutationObserver on `aria-busy`. | `onChart` hands over the instance after the first render and `null` before release. | Linked timelines themselves stay in the product (one consumer). |
| Right-aligned numeric DataTable columns needed `nth-child` rules and an override of the internal sort-button class, because TableHead's `text-left` utility wins over component CSS. | Column `meta.align` aligns header, sort button and cells. | Number formatting stays in the product. |

Hand-made colour keys appeared in three products (service categories over a
pipeline diagram, tag states and deployment roles in the trajectory site,
interactive metric legends) and three times in this repository's own Showcase.
`Legend` covers swatch or line markers, an optional muted detail, and toggle
entries whose press event carries modifier keys. The status and series colour
map ProportionBar already used moved to `lib/data-color` and is shared. Grafana-
style isolate/add rules, mean/peak legend tables and filtering the spec remain
product code.

The same product had added two more hand-written paginations and kept local
URL, JSON and outcome-bar components that `PaginationBar`, `Identifier`,
`JsonTree` and `ProportionBar` now cover. That is an adoption gap, closed by
upgrading its pin, not by new APIs. Still kept in products: sort headers for
plain Tables (one product, seven views), a select trigger prefix label, polling
controls and slider tick marks (one product each).
