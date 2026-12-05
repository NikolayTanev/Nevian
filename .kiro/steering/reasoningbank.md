---
inclusion: always
---

# ReasoningBank

A running memory of generalizable strategies and pitfalls learned while working
in this repo. Keep items concise, generalizable, and actionable. Refine existing
items rather than adding near-duplicates.

## Item schema

Each memory item uses this structure:

- **id**: short kebab-case identifier
- **title**: one-line summary of the lesson
- **trigger**: the situation/context where this applies
- **insight**: the generalizable strategy or pitfall
- **action**: what to do about it

## Memory Bank

### css-button-vertical-centering
- **trigger**: A button rendered as an `<a>` or inline element uses `min-height` (often with `padding: 0` vertically) and its label looks vertically off-center.
- **insight**: `min-height` alone does not vertically center text on inline/anchor elements; there is no layout context to align the label.
- **action**: Add `display: inline-flex; align-items: center; justify-content: center;` (and `line-height: 1`) to the button rule so the label centers regardless of height.

### css-aspect-ratio-in-fixed-container
- **trigger**: A component reused inside a scoped wrapper with a fixed height and `overflow: hidden` gets its bottom clipped or shows unwanted bars, especially when its base rule sets `aspect-ratio`.
- **insight**: An inherited `aspect-ratio` computes height from the element's (often wide) width, overriding the wrapper's intended height and pushing content past the clipping boundary; large `vw`/`clamp` insets add side bars.
- **action**: In the scoped override set `aspect-ratio: auto; height: 100%; min-height: 0` so the element matches the container, and tighten `vw`-based insets. Re-assert the original sizing inside media queries so the fix does not leak into other breakpoints.

### css-fixed-containing-block-transform-filter
- **trigger**: A `position: fixed` element (e.g. a dropdown/mega-menu) drifts off-center or moves as the viewport widens/zooms, and its `left`/`vw` offsets seem measured from an ancestor rather than the viewport.
- **insight**: An ancestor with `transform`, `filter`, `backdrop-filter`, `perspective`, `will-change`, or `contain` becomes the containing block for `position: fixed` descendants, so `left`/`top` (even with `vw`) are relative to that ancestor's box, not the viewport. When that ancestor is centered with a max-width, its growing side margins push the fixed child sideways.
- **action**: Center the fixed element on its real containing block with `left: 50%; transform: translateX(-50%)` (percent, not `vw`), or remove the ancestor's `backdrop-filter`/`transform`. Also note `height: 100%` collapses to 0 when any ancestor has auto height — prefer an explicit px height to match a fixed-size wrapper.

### css-hide-element-reclaim-reserved-space
- **trigger**: You `display: none` an absolutely/fixed-positioned element (e.g. a footer bar or overlay) but a gap or dead space remains where it used to be.
- **insight**: Out-of-flow elements don't reserve their own space; sibling elements often reserve it manually via `bottom`/`top`/`padding` insets. Hiding the element alone leaves that reserved gap behind.
- **action**: When hiding such an element, also shrink the inset/padding on whatever element reserved space for it (e.g. reduce a neighboring container's `bottom`) so the layout closes the gap.

### css-scale-anchor-corner
- **trigger**: A CSS `scale()` zoom crops or pushes a specific edge/corner out of view, and you want a chosen corner to stay fixed while the rest expands.
- **insight**: The point that stays put under `scale()` is the `transform-origin`; any accompanying `translate()` in the same transform shifts content and defeats the anchor, causing the crop.
- **action**: Set `transform-origin` to the corner to anchor (e.g. `100% 0` for top-right) and use a pure `scale()` with no translate, so content expands away from that corner (e.g. toward bottom-left).

### react-reuse-component-not-copy-markup
- **trigger**: User asks to copy a section/element "one-to-one" from one page into another in a component-based app (React/Vue/etc).
- **insight**: Rendering the existing component in the new page is a more faithful and maintainable "copy" than duplicating its markup, but only works if the new entry point already loads the same styles (shared CSS import, Tailwind pipeline) and the component's hooks/assets resolve.
- **action**: Import and render the original component at the target location; first confirm the target's entry file imports the needed stylesheet (e.g. `index.css`) so classes/utilities apply, then build to verify shared hooks/assets bundle correctly. The component may carry baked-in context styling (background color, `::after`/`::before` gradient overlays) that clashes with the new page — override these with a page-scoped selector (e.g. `.scratch-page .band`) instead of editing the shared rule, and remember to match pseudo-element gradients too, not just the base background.

### css-force-image-to-solid-color
- **trigger**: An `<img>`/SVG logo with a baked-in dark (or fixed) color is unreadable on its background, and you can't swap in a recolored asset.
- **insight**: `filter: brightness(0) invert(1)` collapses any image to a solid white silhouette (use `brightness(0)` alone for black); combined filters can recolor an image without editing it. Per-logo targeting is easy when items expose a `data-*` attribute (e.g. `img[data-logo="jira"]`).
- **action**: Apply the filter scoped to the specific image (via its `data-*` attr or class), typically on `:hover` or wherever the default treatment breaks readability, rather than changing the shared image styling for all items.
- **caveat**: A CSS `filter` recolors the ENTIRE image uniformly — it cannot recolor just part (e.g. whiten a wordmark while keeping a colored icon). When only part must change, edit the SVG source directly: change the `fill` on the specific path(s) (e.g. the wordmark letters from `#101214` to `#fff`) and leave the icon paths untouched, then remove any now-redundant hover filter.

### css-bento-grid-template-areas
- **trigger**: Recreating a "bento" / mixed-size card grid where cards span different numbers of columns/rows (e.g. one wide card, one tall card spanning two rows).
- **insight**: `grid-template-areas` expresses the spans declaratively and readably — repeat an area name across cells to span it — which is far easier to get right than juggling `grid-column`/`grid-row: span N` per card.
- **row-height pitfall**: Do NOT size rows with an unbounded `vh` (e.g. `minmax(220px, 44vh)`) — as the viewport/zoom grows, `vh` has no upper cap and the whole grid scales toward infinity. Instead define a capped unit like `--bento-unit: clamp(240px, 24vw, 340px)` and derive proportional rows with `calc()` (e.g. rows `unit / (unit/2) / (unit/2) / unit` makes quad rows half-height while a 2-row-spanning card equals one full unit). This keeps exact ratios AND bounds the size.
- **action**: Name each card an area, lay out the ASCII grid in `grid-template-areas`, assign `grid-area` per card, and for a user-populated layout leave an empty flex media region in each card with the label pinned via a bottom-padded footer. Collapse to one column at small widths with `grid-template-areas: none; grid-auto-rows: ...; grid-area: auto`.
- **connected variant**: For touching cards with hairline dividers and rounded corners ONLY on the outer 4 corners of the whole grid: set the grid `gap: 1px` with a light `background` (the gap bleeds through as divider lines), move `border` + `border-radius` + `overflow: hidden` + `box-shadow` onto the grid container, and strip per-card `border`/`border-radius`/`box-shadow`. `overflow: hidden` clips the inner square corners while the container radius rounds the outer ones; box-shadow on the container is not clipped.

### css-multi-edge-fade-and-bleed
- **trigger**: You want a preview/panel to look "cut off" and fade to the background on TWO edges at once (e.g. right + bottom), like a Framer bento card, without shrinking the content to fit.
- **insight**: A single `mask-image` gradient only fades one direction. Layer two gradients and combine with `mask-composite: intersect` (plus `-webkit-mask-composite: source-in`) so only the region opaque in BOTH masks stays visible — fading the other two edges. Fading to transparent reveals the container's background, so on a black page it reads as "fade to black". To get the cut-off, absolutely-position the inner panel anchored top-left with `height: auto` (and a `min-width`) inside an `overflow: hidden` card so extra rows/columns spill past and clip.
- **action**: Put the fade mask on the media wrapper (not the label), keep the card label as a separate absolutely-positioned element above the fade with its own z-index so it stays fully readable.
- **short-container caveat**: The aggressive bleed (`min-height: calc(100% + Npx)` pushing content past the edge) only looks good when the container is tall enough. In a short card it shoves the key content (e.g. a chart) out of view. There, instead FIT the panel to the container (`height: 100%`) and apply only a soft edge fade (mask stop ~85-90%, not 60-66%) so content stays visible with just a gentle blend at the very edge.

### port-vanilla-animation-to-react
- **trigger**: Turning a standalone HTML/CSS/JS animation (often click-triggered, with global class names) into a component that lives inside an existing app/page.
- **insight**: Direct copy risks global CSS leakage (bare classes like `.odd`/`.even`), keyframe-name collisions, and a trigger model (onclick) that doesn't fit a showcase context. The CSS transition/animation timings are the valuable part — preserve them; replace only the trigger and scope.
- **action**: Prefix every class and rename `@keyframes` to component-scoped names; dedupe repeated SVG/markup into a data array rendered by a small sub-component; drive looping with an `IntersectionObserver` (run only in view) plus chained timers matching the animation duration, toggling an `is-active` class rather than relying on click/`animationend`; add a `prefers-reduced-motion` branch that holds a calm end state; rebuild to confirm it bundles.

### css-loop-reset-flash
- **trigger**: A looping (or re-triggered) animation flashes an element for a single frame at the moment it resets — often when a previously faded-out child snaps back to its "ready"/visible state for the next cycle.
- **insight**: On reset, base styles reapply simultaneously: a parent may transition its opacity 1→0 over a few ms while a child group instantly returns to `opacity: 1`, so for one frame parent×child are both visible. The tiny (e.g. `1ms`) parent transition is enough to cause the overlap.
- **action**: Make the parent hide instantly (`transition: opacity 0s`) and delay the child's return-to-visible until after the parent is hidden (`transition: opacity 0s <delay>ms`), so the "ready" state is only restored while the parent already masks it.

### css-mixed-logo-row-sizing
- **trigger**: A row of brand logos mixes wide wordmarks (e.g. servicenow, Microsoft, Jira) with square/compact icons (e.g. Azure); with a fixed square size the wordmarks look tiny while the square icon fills its box.
- **insight**: Constraining logos to a fixed `width` + `height` square forces wide-viewBox wordmarks to shrink their glyphs to fit the height-limited square. Sizing by a shared HEIGHT with `width: auto` makes every logo render at the same cap height regardless of aspect ratio.
- **action**: Use a flex row and set the images to `height: <clamp>; width: auto; object-fit: contain` with a `max-width` cap so a very wide wordmark can't dominate. This is the same pattern marquee logo strips use.

### svg-node-graph-aligned-to-html-chips
- **trigger**: Building a small "flow/routing" diagram — HTML node chips connected by lines — that must stay aligned as the container resizes.
- **insight**: Position the chips with percentage `left/top` and draw the connectors in an SVG whose `viewBox="0 0 100 100"` with `preserveAspectRatio="none"` uses the SAME percentage coordinate space, so line endpoints and chips line up automatically at any size. `vector-effect: non-scaling-stroke` keeps stroke/dash width constant despite the stretch.
- **action**: End each connector a few units under the chip so the chip's solid background hides the join. Give each line its own origin height so segments don't overlap. For rounded right-angle elbows under `preserveAspectRatio="none"`, quadratic corners need a SMALLER x-radius than y-radius (≈ ratio of height:width) or they look stretched. Tuck-under + per-line origins + asymmetric corner radii = clean result.

### css-resize-panel-without-moving-centered-content
- **trigger**: You need to grow/shrink an absolutely-positioned panel on one side (e.g. extend it further down) but its centered content must stay visually in place.
- **insight**: Content centered with `justify-content: center` recenters whenever the box height changes, so moving the `bottom` inset drags the rows with it. The centered position depends on `(paddingTop + boxHeight - paddingBottom)`.
- **action**: When you change an inset by ΔH to resize the box, add the same ΔH to the padding on that side (reduce `bottom` by ΔH → increase `padding-bottom` by ΔH). The content area and its center stay constant while the panel edge extends.

### promote-sandbox-page-to-main-vite
- **trigger**: Promoting a sandbox/"scratch" page to become the primary page in a multi-page Vite app, replacing the old landing.
- **insight**: The swap is more than repointing one entry: the old page's entry (`main.jsx`), the multi-page `rollupOptions.input` map, page-relative links (e.g. brand `href="/scratch.html"` → `/`), and the initial inline `<style>`/theme-color in the host HTML all need updating, or you get a redundant duplicate page, a load-flash, or dead links.
- **action**: Repoint the main entry to render the new root + its CSS; remove the now-redundant page from `rollupOptions.input` and delete its `.html`/entry files; delete the unreferenced old root component; fix page-relative links to `/`; align the host HTML's inline background/theme-color to the new page. When two variants of a feature exist (e.g. a mailto-only form vs an API-backed one), carry over the one with real working integration. Build to confirm the other pages still emit.

### form-fetch-falls-back-to-mailto-is-cors
- **trigger**: A contact/lead form that POSTs to an API "isn't working" — it silently opens the email app (mailto fallback) instead of submitting, especially in local dev.
- **insight**: The `try { fetch(API) } catch { mailto }` pattern swallows CORS failures: if the current origin isn't in the API's allowlist the browser blocks the request, `fetch` throws, and the catch runs the fallback — looking like a form bug when the request never reached the server. Same code works on the production origin (which IS allowlisted), so "it worked before" usually means it was tested on the deployed domain.
- **action**: Check the API's CORS allowed-origins list (e.g. SAM `AllowedOrigins` / Lambda `ALLOWED_ORIGIN`) against the current origin+PORT. Vite defaults to 5173/4173; if the allowlist only has :8080, run dev/preview on the allowed port (`vite --port 8080 --strictPort`) or add the dev port and redeploy. Also verify form field `name`s match what the backend reads (e.g. backend read `improve` but the field was `goal`, so that value was silently dropped).

### gsap-scrollto-vs-css-smooth-and-anchor-offset
- **trigger**: Adding GSAP `ScrollToPlugin` smooth scrolling for in-page anchor/nav links.
- **insight**: GSAP animates scroll by setting the scroll position every frame; if CSS `html { scroll-behavior: smooth }` is also set, the browser re-animates each of those per-frame jumps and the motion becomes janky/laggy — the two smoothers fight. A sticky/fixed header also makes targets land underneath it unless you offset.
- **action**: Set `scroll-behavior: auto` when GSAP owns scrolling. Register the plugin once (`gsap.registerPlugin(ScrollToPlugin)`), delegate one document click listener for `a[href]` whose href contains `#` (accept `#x` and `/#x`, skip links to other pages by checking the part before `#` is empty or `/`), `preventDefault`, then `gsap.to(window, { scrollTo: { y: target, offsetY: headerHeight }, ease })`. Honor `prefers-reduced-motion` with `duration: 0`, and `history.pushState` the hash.

### audit-all-links-after-page-to-section
- **trigger**: A standalone page (e.g. `/contact.html`) is converted into an on-page section (e.g. `#contact`); some buttons still navigate away to the old URL instead of scrolling to the section.
- **insight**: CTAs to that destination are scattered across many components — top nav, mobile nav, hero, dropdown/mega-menu cards, footer, AND decorative bits like a mock browser toolbar icon. Fixing the obvious nav button leaves several stragglers that each surface one at a time in review.
- **action**: After the conversion, grep the whole codebase for the old target (`/contact.html`) and repoint every occurrence to the anchor (`#contact`) in one pass, rather than fixing them reactively as they're spotted. Then verify the anchor is handled by the smooth-scroll interceptor.

### scripted-demo-premise-must-hold
- **trigger**: A multi-phase scripted product demo (timeline of screens driven by a `phase` counter) contains a step that contradicts its own premise — e.g. a "I forgot my password" flow that shows the user typing their password to authenticate.
- **insight**: These demos accrete screens for visual richness, so a borrowed real-world screen can smuggle in a contradictory premise. Usually the contradiction traces back to the demo mixing two incompatible stories (self-service recovery vs. admin-performed action); picking one story deletes the impossible screen instead of patching it. Copy elsewhere (adjacent panes, the closing message, progress step labels) is usually already leaning toward one of the two stories — follow that.
- **action**: Write out the phase→screen table first, name the premise, then delete offending phases rather than editing them. Renumber in one pass: the durations array, every `phase === N` / `phase >= N` gate, the click-phase list driving the fake cursor, the scene-mode ternary, and the progress-step index math. Check the CSS does not key off phase numbers (`[data-phase="6"]`) or removed-pane modifiers before deleting. Leave now-unused CSS in place if its rules are grouped with shared selectors. Also fix the flavor copy the removed premise left behind (e.g. Authenticator saying "Approve sign in" when nothing is signing in) and audit sibling components for the same contradiction.

### static-site-form-to-google-sheet
- **trigger**: A static (GitHub Pages) site needs to collect structured form answers (survey/poll) and the user asks for "a CSV file".
- **insight**: A static page can't write files. An Apps Script web app bound to a Google Sheet (`appendRow`) is the CSV equivalent (File → Download → CSV) and matches the existing contact-form pattern (POST `text/plain` JSON to skip the CORS preflight). Sheets evaluates strings starting with `= + - @` as formulas, so free text is a formula-injection risk. Separately, a `<fieldset>` with `border-top` draws the line THROUGH its `<legend>`, which ruins question dividers.
- **action**: Ship `google/<name>/Code.gs` + README, validate option codes against an allowlist server-side, cap lengths, prefix risky free text with `'`, wrap `appendRow` in `LockService`, store one 0/1 column per multi-choice option so COUNTIF/SUM summaries are trivial. Wire `VITE_<NAME>_ENDPOINT` into `.env.example` and the Pages workflow secrets. For question groups use `div role="group"/"radiogroup"` + `aria-labelledby` instead of fieldset/legend when dividers are needed.

### gsap-line-draw-autoround
- **trigger**: SVG connector lines "draw" with a GSAP `strokeDashoffset` tween on paths using `pathLength="1"` + `stroke-dasharray: 1`, but they pop in fully instead of growing along the path.
- **insight**: GSAP rounds px CSS values to whole pixels by default (`autoRound`). With `pathLength="1"` the offset only spans 1 -> 0, so every in-between value rounds to 0 or 1 and the line jumps from hidden to fully drawn. Screenshots at rest states hide this; only sampling mid-tween reveals it.
- **action**: Pass `autoRound: false` on the dashoffset tween (or use a real path length instead of `pathLength="1"`). Verify by reading the computed `stroke-dashoffset` mid-draw and expecting fractional values. Draw the line first, then reveal the card it points to, so the flow reads left to right.

### gsap-scrub-with-autoplay-segment
- **trigger**: A scroll-scrubbed story has a transition that looks broken when the user stops mid-way (e.g. an element half-moved and half-faded), and the user wants it to "finish on its own" once a point is passed.
- **insight**: Scrubbed tweens freeze wherever scrolling stops. A separate paused, time-based timeline that the scrubbed timeline's `onUpdate` plays when its playhead crosses a threshold (and reverses when it drops back below) completes by itself while the rest stays scroll-led. Each property must belong to only ONE of the two timelines, or they fight when scrubbing back.
- **action**: Move every tween of that transition into the auto-play timeline, toggle `play()`/`reverse()` on a threshold flag, and verify by scrolling just past the threshold, stopping, and checking the end state. For an Apple-style "overshoot and settle", don't hand-draw curves or chain two tweens (both read as slow or kinked): write a damped-spring ease from `response`/`dampingFraction` (x = 1 - e^(-ζω0 t)(cos ωd t + ζω0/ωd sin ωd t)), set the tween duration to the spring's settle time (ln(1000)/(ζω0)), and use ζ≈0.75 for the axis that should overshoot and ζ=1 for the others.

### gsap-scrubbed-hide-tween-sticks
- **trigger**: In a scrubbed GSAP timeline, an element that is only ever hidden late (e.g. a pending spinner swapped for a check mark at the end) is already invisible at the start, even though `tl.time(0)` "should" show it.
- **insight**: A `fromTo({autoAlpha: 1}, {autoAlpha: 0, immediateRender: false})` that is the element's ONLY tween can leave its end state applied after ScrollTrigger renders the timeline forward during refresh; rewinding does not restore it. Elements that were shown earlier by another tween are fine, which makes the bug look random. The element reports `opacity: 0; visibility: hidden` inline from frame one.
- **action**: Drive such one-way toggles from the playhead in `onUpdate` (set `style.opacity` from `tl.time()` vs the switch time) instead of a hide tween. Verify by walking the story with the wheel and listing every marker's visible state, then scrolling back up to confirm it reverts.

### gsap-pinreparent-breaks-react-events
- **trigger**: A ScrollTrigger pin uses `pinReparent: true` around React content, and clicks inside it (real or `el.click()` from story code) silently do nothing while pinned. Example: a "go back to Home" `.click()` in `onToggle` never switched the view.
- **insight**: `pinReparent` moves the pinned element to `<body>`, outside the React root. React 18 handles events with listeners on the root container, so events from the moved subtree never reach React handlers. The DOM click fires but no state changes. Code that relies on simulated clicks fails only while pinned, which makes the bug look random.
- **action**: To drive React state from GSAP code, pass the state setter out through a ref prop (set it in `useEffect`) and call it directly instead of clicking DOM nodes. To verify, dispatch real mouse events over CDP while pinned and read a `data-*` attribute that reflects the state. Also note that visitor clicks are dead while pinned, so the preview is not interactive during the pin.

### gsap-pinreparent-resize-while-pinned
- **trigger**: A ScrollTrigger pin with `pinType: 'fixed'` + `pinReparent: true` under ScrollSmoother goes blank (black page) after a window resize while the pin is active, and only comes back after scrolling above the pin.
- **insight**: After the refresh, ScrollTrigger re-pins using bounds measured while ScrollSmoother's content transform is reset, so the fixed `top` becomes viewport offset + scroll distance (thousands of px off screen). Separately, `_reparent` copies every computed style inline when moving to `<body>` and restores that snapshot (`_stOrig`) when moving back, so CSS variables set on the pin while it's pinned (e.g. a fit scale) are thrown away.
- **action**: On `refreshInit`, if the pin sits in `<body>`, call `trigger.revert(true, true)` first and only then set size variables. On `refresh`, if `trigger.isActive`, set `pin.style.top` from the known pin position (e.g. the `start` center offset minus half the height) and `left` from `trigger.spacer.getBoundingClientRect().left`. To verify, wheel into the pin with Playwright, call `setViewportSize`, and check that the pin's rect top is still on screen.

### gsap-shared-vars-object-callbacks
- **trigger**: Several GSAP timelines are created from one shared config object (`const timed = {...}; gsap.timeline(timed)` twice), and an `onComplete`/`onUpdate` set later via `eventCallback()` fires the wrong logic for one of them.
- **insight**: `eventCallback(name, fn)` writes into the timeline's `vars`, and GSAP keeps a reference to the object you passed instead of copying it. Timelines built from the same object share one `vars`, so the last `eventCallback` overwrites the callback for all of them. The symptom looks like a logic bug, e.g. a closure check like `waiting === entry` that is never true.
- **action**: Give each timeline its own object (`gsap.timeline({ ...timed })`). When a callback seems to fire for the wrong instance, log a value from its closure (e.g. `chain.progress()`) inside the callback to see which instance it belongs to.

### css-remove-font-code-pre-ua-default
- **trigger**: Removing a font (e.g. monospace) site-wide by deleting `font-family` declarations, but some text still renders in it.
- **insight**: The browser's default stylesheet gives `<code>`, `<pre>`, `<kbd>` and `<samp>` a monospace font. Deleting the author `font-family` makes them fall back to that default instead of the page font.
- **action**: Set `font-family: inherit` on any `code`/`pre` that should match body text. To verify, walk the DOM in Playwright and list text elements whose computed `fontFamily` matches `/mono|consolas|menlo/i`.

### svg-connectors-measured-from-card-rects
- **trigger**: Drawing connector lines between HTML cards whose heights vary (wrapping text, changing content), so a fixed viewBox or percentage coordinates won't line up.
- **insight**: Measuring each card's `getBoundingClientRect()` relative to the shared container and building the SVG paths from those numbers keeps the endpoints on the card edges at any width. A `ResizeObserver` on the container plus a `useLayoutEffect` on content changes covers both resize and data swaps. A rounded right-angle elbow is `H mid-r Q mid y1 mid y1±r V y2∓r Q mid y2 mid+r y2 H x2`, with r capped at half the vertical and horizontal distance.
- **action**: Put the SVG absolutely at the container's top-left with `width`/`height` set to the container size and `z-index` under the cards. Draw the active route with a separate `pathLength="1"` path and a dashoffset animation, keyed so it remounts and redraws when the selection changes. To verify, compare each path's `getPointAtLength(0)` and end point with the card edges. Hide the lines once the layout stacks into one column.

### green-glow-audit-computed-styles
- **trigger**: The user wants a decorative effect (e.g. green glows) removed "everywhere", but the CSS has thousands of lines and many legacy rules that may not render.
- **insight**: Grepping CSS finds dead rules and misses colours written another way (`color-mix`, named vars). Scanning computed styles in the browser (`backgroundImage` radial gradients, `boxShadow` with blur, `filter: blur`, including `::before`/`::after`) on every live page lists exactly what's visible.
- **action**: Run the scan, remove only the rules behind the hits, then rescan until the list is empty.
