# Local Doctor MVP

Production-ready rebuild of the Claude Design export for the Local Infusion / AI Doctors Alzheimer's pilot.

## Live Site

- Production: https://local-doctor-mvp.vercel.app
- Local: http://127.0.0.1:5175
- Vercel project: `kenny-klines-projects/local-doctor-mvp`

## GitHub Workflow and Deployment Policy

- `main` is the durable source of truth for production code.
- Contributors (including Eric) work on feature/fix branches and open PRs into `main`.
- Vercel should build a **preview** deployment for each pushed branch/PR.
- Only Kenny / Chief of Staff merges to `main` should deploy production.
- Do not run manual or direct Vercel production deploys outside the GitHub `main` flow.

### Vercel Ignored Build Step

`vercel.json` sets `"ignoreCommand": "exit 1"` so Git-connected builds **do not skip** (exit `1` = continue the build). Preview branches should get a READY preview.

If a branch/PR deploy is still `CANCELED` with `errorLink = Ignored Build Step`, a Project Settings Ignored Build Step override is still winning in the Vercel UI and needs a human to clear it. Do not merge a PR just to force a production build.

## Source Material

- Claude export: `../local-doctor-mvp-export/Local Doctor MVP Website Files/`
- Temporary domain direction: `trylocaldoctor.com`
- Production scheduler on `/get-started`: Calendly inline embed, `https://calendly.com/local-doctor/virtualvisit` (`src/CalendlyEmbed.tsx`). The evaluation form is the existing Typeform (id `KwfqI59c`, `localdoctor.typeform.com/evaluation`), embedded on our own `/evaluation` page with `@typeform/embed-react` (`src/EvaluationPage.tsx`).

## What It Includes

- Patient-facing home page with intent-path routing
- Services page with a searchable, filterable grid of visits, tests, and treatments (see Services Page below)
- An individual page for each of the 12 services (seven visits, three tests, two treatments), one shared layout (see Service Pages below)
- Treatment page for Leqembi/Kisunla, with hedged drug-effect language
- How-it-works page mapped to the 13-step patient journey
- Provider referral page
- Get-started page with an embedded Calendly scheduler, a "what to expect" and "what to have handy" column, a call or text line, and four FAQs
- FAQ, resources, and pilot plan pages
- Prerendered HTML for every public route (see Prerendered HTML below), with the SPA shell as the fallback for any other path

## Page Feature Flags

Every page has a visibility flag in `src/featureFlags.ts`. A disabled page is removed from the header, footer, and in-page links, and a direct visit redirects to `/`. Meet the Team (`about`) is currently off. Contact (`contact`) is on but intentionally not linked from the footer.

- Change a default in `src/featureFlags.ts` and open a PR.
- Or override per Vercel environment with `VITE_PAGE_<KEY>=true|false` (for example `VITE_PAGE_ABOUT=true` on Preview only). Env vars are read at build time, so redeploy after changing one.
- `home` cannot be disabled; it is the redirect target.
- Hiding is not security: a disabled page's code is still in the JS bundle.

## Intent Landing Pages

Fourteen search-intent pages live in `src/landing/`: `/dementia-evaluation`, `/alzheimers-evaluation`, `/memory-evaluation`, `/alzheimers-doctor-maryland`, `/alzheimers-doctor-virginia`, `/memory-specialist-maryland`, `/memory-specialist-virginia`, `/memory-doctor-near-me`, `/dementia-neurologist`, `/alzheimers-second-opinion`, `/dementia-second-opinion`, `/dementia-test-online`, `/alzheimers-blood-test`, and `/how-is-dementia-diagnosed`.

`/memory-evaluation`, `/dementia-evaluation`, and `/alzheimers-evaluation` share one layout, `MemoryEvaluationLanding.tsx` (styles in `memoryEvaluation.css`), instead of the shared `LandingPage`: the full site header (button "Start evaluation" to `/evaluation`), a home-style hero with no form, a signs carousel, the memory evaluation service page's "what to expect" and "who it is for" sections, a collapsed FAQ, a Typeform "not sure?" embed that loads only when scrolled near, and a More care row (shared sections in `src/services/sections.tsx`). The dementia and Alzheimer's pages differ only in their FAQ and "not sure" line (`evaluationLandingContent.ts`) and use the dementia evaluation page's More care row. Their headline and subhead are fixed (no `?h=` ad swap). Their `landingPages` entries are kept for meta, sitemap, and tests, but only the h1, subhead, and `ctaLabel` are read.

- Copy is in `landingContent.ts`. Titles and descriptions are in `landingMeta.ts`. Claims must come from existing site or compliance copy: no credentials, wait times, prices, outcome rates, or diagnosis/eligibility/medication promises, and no links to the LIV practice domain.
- `npm run build` prerenders each of these to `dist/<slug>/index.html` with the full page, its title, description, canonical, and Open Graph tags (see Prerendered HTML below). Vercel serves these files before the SPA rewrite. The same build writes `dist/sitemap.xml` (`src/siteMap.ts`) for `/`, `/get-started`, the intent pages, and the other public routes. `vercel.json` keeps `/sitemap.xml` and `/robots.txt` out of the SPA rewrite and serves the sitemap as `application/xml`. `public/robots.txt` points at `https://trylocaldoctor.com/sitemap.xml`.
- Evaluation pages (`/dementia-evaluation`, `/alzheimers-evaluation`, `/memory-evaluation`) use the header label **Start evaluation** and the hero label **Get an answer now**, and send every button (hero, header, sticky) to `/evaluation`, except **Or book a specialist now**, which goes to the calendar on `/get-started`. `/alzheimers-blood-test`, `/dementia-test-online` and `/how-is-dementia-diagnosed` use the same **Get an answer now** hero button and send every primary button to `/evaluation`, with **Or book a specialist now** (location `hero_book`) going to `/get-started`. The booking pages (`/alzheimers-doctor-*`, `/memory-specialist-*`, `/memory-doctor-near-me`, `/dementia-neurologist`, `/alzheimers-second-opinion`, `/dementia-second-opinion`) say **Book now** in the hero and **See open visit times** elsewhere, and go to `/get-started`. Allow-listed params (`gclid`, `gbraid`, `wbraid`, `utm_*`) are kept on both; email, phone and other params are dropped. The header button uses each evaluation-form page's primary label (**Start evaluation**, or **Get an answer now** on the three newer pages) and says **Get started** everywhere else (`headerGetStartedLabel` in `src/App.tsx`). On the booking pages that header no longer matches the page's own **See open visit times** buttons (`seeVisitTimesLabel`, which the `/evaluation` booking link also uses). The Treatments hero button says **Get started**. The homepage hero label is **Speak with a neurologist** and the homepage sticky stays **Get Started**. The hero reassurance line and facts panel use these claims only: board-certified neurologist, Maryland video visits, insurance accepted, and no referral needed. They do not promise a visit in days or a next-day appointment. That restriction applies to the intent pages only. The homepage, `/how-it-works` and `/get-started` carry approved speed copy, and `tests/landing-pages.spec.ts` no longer guards against it. The only phone link is the clinic number. `/dementia-test-online` stays informational: it says no online test is offered.
- Tracking on every intent page, `/get-started` and `/evaluation`: see Google Ads conversion tracking below. All events come from `src/analytics/tracking.ts`. SPA navigation keeps `gclid` / `utm_*` in the URL into `/get-started` and `/evaluation`. The Calendly embed receives the utm params, and the click id is written to Calendly's `salesforce_uuid` field (`src/calendlyUrl.ts`). The Typeform embed receives them as hidden fields.
- PostHog `eligibility_check_started` keeps `source_path` (the landing page) and adds `cta_location` (`hero`, `mid_page`, `closing`, `patient_path`, `caregiver_path`, `visit_times`). Nothing typed by the visitor is sent.
- `/dementia-test-online` is educational. It says no online screening tool is offered and sends people to the evaluation intake. It has no quiz and no score.
- **Changing where a landing page sends visitors:** set its funnel in `src/landing/destinations.ts` (`evaluationForm` is `{ kind: 'evaluation' }`, the on-site `/evaluation` page, shared by the evaluation and blood-test pages and the two diagnosis pages; `evaluation` is shared by the booking pages; `onlineScreening` is no longer used by a page). An `{ kind: 'external', href }` destination is still supported (https Typeform or trylocaldoctor.com only), but an external click cannot report a completion back to Google.
- Flag: `landingPages` in `src/featureFlags.ts` (`VITE_PAGE_LANDINGPAGES`).
- Tests: `tests/landing-pages.spec.ts` (desktop and mobile). `SCREENSHOT_DIR=... npx playwright test tests/landing-pages.spec.ts -g capture` saves screenshots.

## Call-back request form

The main ask on the paid landing pages is "Talk with our care team", a short call-back form (`src/callback/CallbackForm.tsx`, styles in `callback.css`): name, phone, best time to call (morning, afternoon, evening), for me or for a loved one, state (Maryland or Virginia), and an optional short note. Calendly stays as the second option and the clinic `tel:` link stays on every page.

- **Where it shows:** `/lp/a`, `/lp/b`, `/lp/c` (so the three evaluation URLs the ad split sends to). No intent landing page shows it in its hero any more: the six older pages (`/dementia-neurologist`, `/alzheimers-second-opinion`, `/dementia-second-opinion`, `/dementia-test-online`, `/alzheimers-blood-test`, `/how-is-dementia-diagnosed`) moved to the main-site layout with a compact hero (headline, one paragraph, four bullets, primary button, call button) that fits a 390x844 phone screen, the same `isMemoryRedesignSlug` layout as the memory and Alzheimer's doctor pages. Their lower page uses the Typeform "not sure" embed and the Calendly path on `/get-started`. `/api/callback` stays in place. The split routing in `middleware.ts` is paused (`LP_SPLIT_ENABLED` in `src/lp/split.ts` is false), so the three evaluation URLs serve the normal page; set the flag to true to turn it back on. `/lp/b` no longer loads Calendly by itself: the scheduler opens when the visitor taps "Pick a time for a video visit". The state radio is preselected from the page or the ad campaign (Virginia ads preselect Virginia) and can be changed.
- **Endpoint:** `POST /api/callback` (`api/callback.ts`, a Vercel Function). Validation and limits are shared with the form in `src/callback/callbackRequest.ts`. It rejects other origins, oversize bodies and bad fields, silently drops honeypot hits, and never writes a lead to the logs. It answers 503 when no delivery channel is configured, so a lead is never reported as saved when it was not.
- **Delivery (env vars, server side only):** at least one of email through Resend (`RESEND_API_KEY` and `CALLBACK_EMAIL_FROM`, to `CALLBACK_EMAIL_TO`, default `hello@trylocaldoctor.com`), a webhook (`CALLBACK_WEBHOOK_URL`, Slack incoming webhook compatible), or a private Vercel Blob copy (`BLOB_READ_WRITE_TOKEN`). Email and webhook are the notifications, Blob is the stored record. A request counts as received when any one of them worked. The email subject carries state, time of day and who it is for, never a name or number. The body also lists the page, test version and the ad click params (`gclid`, `utm_*`) so a log can feed an offline import later.
- **Tracking:** after the endpoint accepts the form, `trackCallbackRequest()` sends GA4 `callback_request_submit` (params `page_path`, `lp_variant`, `form_name` only) and the Google Ads conversion `AW-18413556843/8Ej9CNz-7cMdEOuoosxE` ("LD - Callback request submit"), once per page session. No name, phone, note, time, state or who-it-is-for reaches either tag. Mark `callback_request_submit` as a key event in GA4 for reporting only, and do not also import it into Ads.
- **Consent and copy:** the form carries a line that Local Doctor may call or text the number provided, and links the privacy policy. Copy follows the landing page rules: no speed or availability words, no online diagnosis, no drug names, no credential claim in the form itself (it never says "board-certified", so it is safe for Virginia visitors), and no em dash.
- **Privacy notes:** the form has the `ph-no-capture` class so PostHog autocapture and replay skip it. Keep GA4 "Form interactions" off (see Google Analytics 4). The note field asks visitors to keep medical details for the call. Email and Slack are not HIPAA safe channels by default, and a name and phone number alongside a memory evaluation page is health related. Confirm with counsel and use a vendor that signs a BAA before real volume.
- Tests: `tests/callback-form.spec.ts` (form, validation, success and failure, conversion with no personal data, mobile), `tests/callback-api.spec.ts` (the function with stubbed channels), and the `callback_request_submit` cases in `tests/tracking.spec.ts`.

## Services Page

`/services` (`src/services/`) lists every visit, test, and treatment as a card, with a search box and Visits / Treatments / Tests filters. Its header and footer links sit between How it works and Treatments.

- The list, prices, photos, and hidden search keywords are in `src/services/servicesData.ts`. Photos are in `public/assets/services/`.
- Prices and "with or without insurance" are the wording from the approved design. Like every other claim they need clinical and legal review before paid traffic.
- Every card says **Book now** and opens its service's own page (the `slug` in `servicesData.ts`), which has the real booking buttons. A card click logs nothing, because it is not a booking yet; the booking click is logged on the page. A card with no `slug` would instead open `/get-started` and log `cta_click` with the label `Book now` and location `service_card`, but every service has a page today. The closing button and the no-results button also say **Book now**, open `/get-started`, and log the locations `services_closing` and `services_empty`.
- Search and filter state is local to the page and starts empty, so the prerendered HTML and the hydrated page match.
- Flag: `services` in `src/featureFlags.ts` (`VITE_PAGE_SERVICES`). Tests: `tests/services-page.spec.ts`.

## Service Pages

Each of the 12 services has its own page at `/services/<slug>`: the visits `memory-evaluation`, `concentration-difficulty`, `dementia-evaluation`, `neurologist-visit`, `brain-fog-evaluation`, `cognitive-evaluation`, and `alzheimers-evaluation`; the tests `alzheimers-blood-test`, `alzheimers-genetic-testing`, and `brain-mri`; and the treatments `leqembi` and `kisunla`. They read like a consumer product page: a hero with the service photo, price, and a **Book now** button, ending in a row of green trust pills (low, transparent cost; board certified clinicians; no hidden fees; available now, from your home), then what to expect, who it is for, FAQ, a "Not sure this care is right for you?" card, more care, and a sticky **Book now** bar on phones. Every booking button goes to the calendar on `/get-started`.

- **One layout, content as data.** `src/services/ServicePage.tsx` is the only layout. Each page's words are one entry in `src/services/servicePages.ts`; its name, price, and hero image come from its card in `servicesData.ts`, so the Services card and the page cannot show different pictures or prices. A page adds a facts table by filling in `details`: the drug facts on Leqembi and Kisunla, an "At a glance" table on each test page. Treatment pages also fill in `safety` and `honest` (the "What to expect, honestly" card under the hero); visit and test pages leave them out. There is no options or care team section on any page.
- **Adding the next service:** add its slug to `servicePageSlugs`, add its entry to `servicePages`, set `slug` on its card in `servicesData.ts`, and add its name to other pages' `moreCare` lists if wanted. Routing (`src/routes.ts`), head tags (`src/pageHead.ts`), the sitemap, and prerendering pick it up from the slug list. The tests loop over the same list.
- **Shared wording:** `availabilityLine` ("Appointments tomorrow"), `priceNote`, `bookLabel`, and `bookingHash` are exported from `servicePages.ts` and used on every page. Change them there. The visit and test pages also share `visitBand` and a few FAQ answers (coverage, family, 911) in that file.
- **Where the visit pages' words come from:** the existing site. The Dementia and Alzheimer's evaluation pages follow their landing pages (`src/landing/landingContent.ts`), the Neurologist visit uses the site's own wording for who you see and what to have ready, and Cognitive evaluation uses the "history, a cognitive screen, medication review, and a plan" description from the treatment pages. Concentration difficulty and Brain fog evaluation have no existing site copy, so they stay with the causes the site already names (sleep, stress, mood, medications, thyroid or vitamin B12, hearing, infections) and make no claim about attention disorders or their medicines (a test checks for this). No page states a visit length.
- **Test pages are research based, and need clinical review.** The site never says how each test is done, so these pages use the site's own facts (the pTau217 test is reviewed with a neurologist by video and can be requested before a visit; genetic testing and MRI are ordered by the neurologist; ordered tests happen at a local lab or imaging center) plus general facts from the Alzheimer's Association (alz.org medical tests), the FDA's May 2025 blood test announcement, and Cleveland Clinic's APOE page. They say what a test is and is not (no single test diagnoses Alzheimer's; blood tests are for people with symptoms; APOE shows risk and is not routine; an MRI mainly rules out other causes). The Mayo Clinic Laboratories APOE page could not be read, so nothing comes from it. **Left out on purpose:** turnaround time, which lab runs each test, who signs the order, what "from $25" covers, any FDA-clearance claim for Local Doctor's own test, and a named assay. Confirm these with the clinical team before paid traffic. The MRI "often about 30 to 60 minutes" figure comes from general patient-education sources and varies by center.
- **Drug facts come from /treatments.** Route, MRI schedule, stopping rule, and ARIA rates are written exactly as in the Treatments comparison table, and `tests/service-pages.spec.ts` compares the two so they cannot drift. The pages say treatment can stop once amyloid is minimal on PET, give no slowing percentage (only "a real, moderate slowing"), and keep the "24/7 triage line" from the design (confirm that service is staffed before paid traffic).
- **Left out on purpose:** the mockups' sample patient reviews, "Clinician name" portrait cards, and empty "What to expect" photo slots. Nothing invented ships. Add real reviews, clinician names and photos, or step photos by extending the content type and layout when they are approved.
- **Treatment photos:** Leqembi, Kisunla, and `/treatments` share `public/assets/services/treatments.webp` with `fit: 'cover'`. Cut-outs on plain backdrops (such as the blood test tubes) use `fit: 'contain'` and can set `frame` in `servicesData.ts` to match the picture's backdrop color so the bars beside the picture show no edge. Sample a new image's backdrop before setting `frame`.
- **Where booking buttons land:** the shared `bookingHash` in `servicePages.ts` (`'book'`) sends every booking button on every service page (hero, band, help, and the phone bar) to the calendar section of `/get-started` (`/get-started#book`) instead of its top. Set it to `''` to open the top of the page again. Direct visits scroll natively and in-app navigation scrolls after the page renders, the same way the FAQ's "book" links work. Click tracking is unchanged (`cta_destination` stays `/get-started`).
- **Search handling:** a page whose slug is also a landing page (`/memory-evaluation`, `/dementia-evaluation`, `/alzheimers-evaluation`, `/alzheimers-blood-test`) would compete with it for the same search, and it reuses that page's vetted copy. So those four set `meta.noindex` in `servicePages.ts`: they carry `noindex, follow`, have no canonical, and are left out of `sitemap.xml`. They still work for people who reach them from the Services page or a link. The other eight pages are indexed and listed. A test enforces the rule (noindex exactly when a landing page has the same name); to hand a topic to the service page, remove its `noindex` and retire or redirect the landing page.
- **Tracking:** booking buttons log `cta_click` with `service_hero`, `service_band`, `service_help`, or `service_more_care` (a More care card for a service with no page, which none are today), and the phone bar uses `sticky_mobile`. Links keep `gclid` and `utm_*`. Opening another service page, including from a Services card, is not a booking and logs nothing, so a visitor clicks **Book now** twice: once on the card, once on the page.
- **Hero and spacing:** the hero has only 8px above its top row, so that row sits just under the header: the "All services" link and the category label (the eyebrow) share one line (over the photo and the heading from 760px up, side by side on a phone). Every section under the hero has half the shared `--section-pad` above and below (20% more, 0.6, for "What to expect" and "Who it is for") (`.service-page[data-service] .section` in `servicePage.css`, so the Memory evaluation landing page is not affected).
- **Typeform in the "Not sure this care is right for you?" section:** it replaces the call-back form there (the booking and phone options stay below it). It is Typeform's live embed for form `01M64J1XGXT19BH7GGWPKJ243K` (`eligibilityFormId` in `servicePages.ts`, component `src/services/TypeformEmbed.tsx`), a direct child of the section with no card or wrapper. Like the memory landing pages' copy of this form it loads when the section is near the screen and uses the same script address, so the script is never added twice. The "Call back" bar scrolls to the section (`#callback`). The rule in `App.css` that hides the site header and footer for a live embed applies only to `/evaluation`. **Not measured:** this embed has no start or submit callbacks and no ad-param hidden fields, so submissions are not reported to GA4 or Google Ads. Tests swap the script for a stand-in (`tests/typeformStub.ts`).
- **Sticky bar:** it anchors on the whole hero, not the Book now button. On a phone the button starts below the first screen, and the bar's observer only reacts when its anchor changes visibility, so a jump that skips the button would never show it.
- **Removed sections:** an earlier version had a "Visit options" section (an options card with trust checks and, on the treatment pages, the intake visit's "30-60 min") and a "Your care team" section. Both are gone from every page, along with the `service_options` and `service_care_team` booking buttons. The treatment pages' "How to get started" link now scrolls to the steps section, and the "What to expect, honestly" card stays under the hero. With the "30-60 min" gone, no service page states a visit length (How it works and the intent pages say "about 1 hour").
- **Region:** the service pages no longer say "Video visits for patients located in Maryland" (the rest of the site says Maryland or Virginia). The Leqembi and Kisunla "Who it is for" lists still have the bullet "You are located in Maryland." from the original mockup; change it in `treatmentFit` in `servicePages.ts` if that should read Maryland or Virginia.
- **Not the intent pages:** the ad landing pages (`/memory-evaluation`, `/dementia-evaluation`, and so on, which send to the intake or evaluation form) are separate pages from their `/services/<slug>` twins, which send to `/get-started#book`. See Search handling above.
- **Photos:** each service's photo is in `public/assets/services/` (WebP for the seven visits, the Kisunla bag, JPEG for the three tests). The Concentration difficulty photo was pre-cropped to 4:3 so its top edge (glasses and face) stays in frame. Confirm the photos' licenses before paid traffic.
- Flag: the `services` flag also turns these pages off (a hidden service page is skipped by the prerender and redirects home). Tests: `tests/service-pages.spec.ts`.

## Prerendered HTML

`npm run build` renders every public route to static HTML at build time, so the first response already has the page text, H1, title, description, and canonical. Google's ads crawler and any visitor without JavaScript see the full page. The app then hydrates that HTML, so the Typeform embed, the `/evaluation` flow, and all tracking work as before.

- Steps: `vite build` (client, with a manifest), `vite build --ssr src/entry-server.tsx` (to `dist-server/`), then `node scripts/prerender.mjs`, which writes `dist/<path>/index.html` per route and keeps the empty shell as `dist/app-shell.html`.
- Routes: every enabled page in `src/routes.ts` (`prerenderLocations`), each blog post, and each intent landing page. A page that is off in `src/featureFlags.ts` (Meet the Team today) is not prerendered and still redirects to `/`.
- Head tags for each route come from `pageHead()` in `src/pageHead.ts`, which `usePageMeta` in `App.tsx` also uses after in-app navigation. Titles and descriptions live in `src/pageMeta.ts` and `src/landing/landingMeta.ts`.
- `vercel.json` rewrites any path without a prerendered file to `/app-shell.html`, which renders in the browser as before.
- Hydration rules: the first render in the browser must match the HTML. Anything that depends on the visitor's URL or screen (query params, `matchMedia`) uses the hooks in `src/hydration.ts`, which return the build-time value during hydration and the real one right after. Do not read `window` while rendering.
- A CTA tapped before the app hydrates still carries `gclid` / `utm_*` to `/get-started` and `/evaluation` (`src/earlyClicks.ts`).
- Code splitting: the Typeform page (`src/EvaluationPage.tsx`), the legal documents (`src/legal/LegalPages.tsx`), and `posthog-js` load in their own chunks (`src/routePages.ts`, `src/analytics/posthog.ts`). The prerendered HTML links a route's chunk and CSS so it loads in parallel.
- Tests: `npm run test:prerender` builds, serves `dist` the way Vercel does (`scripts/serve-dist.mjs`), and runs the whole suite plus `tests-prerender/` against it. `npm run test:e2e` still runs against the dev server.

## Prototype Boundaries

- Claims need clinical/legal review before paid traffic.
- Booking uses a Calendly inline embed on `/get-started`. Confirm that Calendly will sign a BAA, what it stores, and who owns follow-up before paid traffic.
- The site does not diagnose, prescribe, or guarantee eligibility or treatment.

## Google Ads conversion tracking

Vite SPA, so the browser env prefix is `VITE_` (not `NEXT_PUBLIC_`). The tag is injected into `index.html` at build time, and every prerendered page and the SPA fallback shell are built from that file. `src/main.tsx` also installs the tag if a build did not, using the same script-element pattern as the Calendly embed.

| Env var | Purpose |
| --- | --- |
| `VITE_GOOGLE_ADS_ID` | Google tag id. Production builds default to `AW-18413556843` when this is unset. Set to `off` to omit the tag. A value has to be present at **build** time. |
| `VITE_GOOGLE_ADS_LEAD_LABEL` | Optional override for the visit-booked label. Defaults to `KA47CJbG9LAdEOuoosxE`. Set to `off` to disable. |
| `VITE_GOOGLE_ADS_PHONE_LABEL` | Optional override for the phone-tap label. Defaults to `gJr-CJnG9LAdEOuoosxE`. Set to `off` to disable. |

All other labels live in one map, `ADS_CONVERSIONS` in `src/analytics/tracking.ts`. A label that is empty, malformed or starts with `PLACEHOLDER` skips the Ads call and still sends the GA4 event.

| Event | GA4 event | Ads conversion (`AW-18413556843/...`) | Fires |
| --- | --- | --- | --- |
| `visit_booked` | `visit_booked` and `generate_lead` | `KA47CJbG9LAdEOuoosxE`, 300 USD | Calendly `calendly.event_scheduled` only. Never from Typeform. |
| `phone_tap` | `phone_tap` and `phone_click` (every tap) | `gJr-CJnG9LAdEOuoosxE` | Click on the clinic `tel:` link, any page. |
| `cta_click` | `cta_click` (every click) | `A54CCNK03bUdEOuoosxE` | Booking or evaluation button click. Params: `page_path`, `cta_location`, `cta_label` (the real button text), `cta_destination`. |
| `calendly_viewed` | `calendly_viewed` | none (GA4 only) | Calendly `calendly.event_type_viewed`. |
| `calendly_time_selected` | `calendly_time_selected` | `CqZ_CKDm17UdEOuoosxE` | Calendly `calendly.date_and_time_selected`. |
| `evaluation_started` | `evaluation_started` | `r0XvCNW03bUdEOuoosxE` | Typeform `onStarted`, or the first `onQuestionChanged`. |
| `evaluation_submitted` | `evaluation_submitted` | `vOMaCO613bUdEOuoosxE`, 100 USD | Typeform `onSubmit`. Does not fire the booking label. |
| `engaged_visit` | `engaged_visit` | `DTk2CPG13bUdEOuoosxE` | Once per session, after 45 seconds visible and 50 percent scroll. |

Each Ads conversion is sent at most once per page session. GA4 `visit_booked`, `generate_lead` and the evaluation, Calendly and engaged events are deduped the same way; `cta_click` and `phone_click` report every action. Only these params are ever sent: `page_path`, `cta_location`, `cta_label`, `cta_destination`, `booking_source`, `form_name`, `send_to`, and `value`/`currency` where configured. No enhanced conversions, no user-provided data, and no consent mode. The Calendly and Typeform callbacks never read the invitee, the answers or a response id. Calendly messages are only accepted from `https://calendly.com`.

Notes:

- **Tag:** `gtag/js?id=AW-18413556843` and `gtag('config', 'AW-18413556843')` in the built `index.html` (`vite.config.ts`). When GA4 is enabled, that same snippet adds its `gtag('config', ...)` and still loads `gtag.js` once.
- **Page views:** the tag's first `config` hit sends a page location that keeps Google click ids and `utm_*` and drops every other query param, including anything with `@`. Later in-app navigations send `page_view` with `page_path` only.
- The bare Ads named events (`cta_click`, `phone_click`, `generate_lead` sent without a label) were dropped. Ads now only gets labeled conversions.

Tests: `tests/tracking.spec.ts` (planner, labels, dedupe, no answer data), `tests/conversion-flow.spec.ts` (browser flow), `tests/google-ads.spec.ts`.

## Google Analytics 4

GA4 rides on the same gtag snippet as Google Ads. Production builds default to measurement id `G-PR7CJ8TK79` when `VITE_GA_MEASUREMENT_ID` is unset. Code is in `src/analytics/googleAnalytics.ts` (install, sanitized page location, and in-app page views) and `src/analytics/googleAnalyticsConfig.ts` (id resolution). The shared HTML snippet and the `page_location` sanitizer live with the Ads code so the two tags cannot drift.

| Env var | Purpose |
| --- | --- |
| `VITE_GA_MEASUREMENT_ID` | GA4 measurement id. Production builds default to `G-PR7CJ8TK79` when this is unset. Set to `off`, `false`, or `0` to omit GA4. A value has to be present at **build** time. |

What it sends (no names, emails, phone numbers, dates of birth, diagnoses, free-text answers, or Typeform response ids):

- **First hit:** `gtag('config', 'G-PR7CJ8TK79', { page_location })` in the built `index.html`. `page_location` uses the Ads sanitizer: Google click ids (`gclid`, `gbraid`, `wbraid`, and the other ad params) and `utm_*` stay; every other query param is dropped, including anything with `@`.
- **In-app navigations:** `page_view` with `send_to` set to the measurement id and `page_path` only, same rules as the Ads SPA page view. The first load does not send a second page view.
- **Events:** GA4 receives the event names in the Google Ads table above (`visit_booked`, `generate_lead`, `phone_tap`, `phone_click`, `cta_click`, `calendly_*`, `evaluation_*`, `engaged_visit`) with `send_to` set to the measurement id. Mark `visit_booked` / `generate_lead`, `phone_tap` and `evaluation_submitted` as key events in GA4. Do not also import those GA4 key events into Ads as conversions, to avoid double counting.
- **`/get-started` and `/evaluation`:** a path-only page view is allowed. This code does not send `form_start` or `form_submit` and does not read field values. The scheduler and the evaluation form are third-party iframes.

Enhanced measurement is configured in the GA4 property, not in this repo. gtag.js has no config flag that turns those events off. In Admin → Data streams → the web stream → Enhanced measurement:

- Turn **Form interactions** off so GA4 does not collect `form_start` / `form_submit`.
- Under Page views → advanced settings, turn **Page changes based on browser history events** off. The site sends its own route `page_view`. Leaving the history listener on double-counts those routes and can send the raw URL, including query params the sanitizer removed.

`VITE_GA_MEASUREMENT_ID` is inlined at build time. Set it on Vercel for Production and Preview only when the id should differ from the default, then redeploy. This repo does not change Vercel env.

Tests: `tests/google-analytics.spec.ts`.

## PostHog analytics

Browser analytics via `posthog-js`, set up with the PostHog wizard. Code is in `src/analytics/posthog.ts` (init and events). It is separate from the Google Ads and GA4 tags above.

| Env var | Purpose |
| --- | --- |
| `VITE_POSTHOG_KEY` | PostHog project token (public). Without it PostHog does not start, so local dev and CI send nothing. |
| `VITE_POSTHOG_HOST` | PostHog ingestion host for the project's region. |

Both are inlined at **build** time, so set them on Vercel for Production and Preview and redeploy after a change. Keep real values in an untracked `.env` (see `.env.example`).

What it does:

- Captures pageviews (including in-app navigation), full autocapture, unhandled errors, heatmaps, and session replay on every route, including `/get-started` and `/evaluation`. Inputs and form text are unmasked (`maskAllInputs: false`, password inputs stay masked), iframes are not blocked, URLs keep query strings (`gclid`, `utm_*`), and `person_profiles` is set to `'identified_only'`. Session recording also requires "Record user sessions" to be switched on in the PostHog project settings.
- `capture_pageview` is pinned to `'history_change'`: a pageview on first load and on every path change. Query-only and hash-only changes do not send one.
- The Calendly scheduler on `/get-started`, the evaluation form on `/evaluation`, and the site-wide chatbot are separate cross-origin iframes, so PostHog cannot read what visitors type into them.
- Uses memory-only persistence: no cookies or localStorage, so every page load is a new anonymous visitor. There is no `identify()` call.
- Sends one custom event, `eligibility_check_started`, with `source_path` and the button's `cta_location` (never anything the visitor typed) when a visitor clicks a call-to-action button (`trackCtaClick` in `src/App.tsx`). The Calendly booking and phone-click events stay in the Google Ads code only. PostHog autocapture records `tel:` link clicks.

Tests: `tests/posthog.spec.ts`. The Playwright dev server points PostHog at `/__posthog` on itself (`playwright.config.ts`), so test runs never reach a real project. The browser tests mask `navigator.webdriver` and the headless client hints because posthog-js ignores bots.

## Chatbot

A hosted AI chat agent (served from `forms.mylocalinfusion.com`) is added by `src/chatbot.ts`, not by `index.html`. It never loads on `/get-started` or `/evaluation` (and `html[data-chatbot-hidden]` hides it if it was already loaded before an in-app navigation there). On desktop it loads after window load. On phones (max width 680px) it waits for a 700px scroll or 30 seconds so it does not cover the hero reassurance line. To change the agent, replace the embed URL in `src/chatbot.ts`. Appearance and greeting are set on the agent itself.

Tests: `tests/chatbot-embed.spec.ts`. `playwright.config.ts` blocks the chatbot host in the test browser, so test runs never reach the live agent.

## Commands

```bash
npm install
npm run dev
npm run build
npm run lint
```
