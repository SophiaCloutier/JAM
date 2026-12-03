# Development plan: F5 beta

Updated December 2, 2026. This replaces the F4 plan in the Git history. The beta focuses on one complete task: a beginner requests a creative activity, receives a planned invitation, and responds. [ConceptDesign.md](ConceptDesign.md) describes the implemented scope; [validation](docs/VALIDATION.md) separates recorded results from checks still needed.

## Progress since F4

| Area | Delivered in the current source | Lead / reviewer (existing team allocation) |
|---|---|---|
| Profiles and accounts | Password authentication, seven-day sessions, suggested/custom interests, typo suggestions, first-registration walkthrough, contextual help | Rachel / Estrella |
| Matching and events | Date-based requests, chosen-interest and profile fallback, related-interest matching, venue/time planning, capacity and daily limits, event confirmation/cancellation, Gemini copy with template fallback, wikiHow guides and supplies | Milin / Sophia |
| Invitations and coordination | Accept/decline/cancel confirmations, six-hour response window, live event details, polling, request and invitation history, recovery reactions | Estrella / Rachel |
| App shell and integration | Mauve/cream stationery interface, responsive layouts, profile navigation, request date picker and error guidance, MongoDB persistence, generated contracts, automated tests and demo seed tooling | Sophia / Milin |

These owners preserve the prior plan's assignments; they are not a claim that each person authored every change. The commit history and [design decisions](docs/DECISIONS.md) record implementation increments.

## Changes to the plan

The beta retains all six implemented concepts: Authenticating, Sessioning, Characterizing, Matching, EventGenerating, and Inviting. Availability and location belong to each request, not to a profile. Profiles contain interests only. Skills, proficiency questions, structured activities such as bands, history-aware matching, backfill after declines, deposits/reliability scores, and venue-owner opt-in are outside the submitted beta scope. They were previously listed as beta work; we defer them to avoid adding unsupported promises or changing the core matching rules before user research.

The response window remains six hours, with a minimum of three acceptances and an eight-hour pre-event cutoff. Dates are matched once; running matching again does not reopen a date or backfill it. Cancellation by an attendee and cancellation of an event have distinct reasons even when their status is CANCELLED. The existing Invitations and Past requests pages provide the planned personal history view. An ended accepted invitation includes a suggestion to exchange contact details in person; there is no contact-sharing database or messaging feature.

## Remaining work through F7

| When | Work and completion criterion | Lead / reviewer |
|---|---|---|
| Before submitting F5 | Deploy the submitted `main` commit to SDG, record the deployed revision, and prepare fictional accounts with requests. Keep the service-account key only in private deployment configuration. | Sophia / Milin |
| Before inviting participants | Team manually completes registration, interests, request, matching, invitation, acceptance/decline and history on the deployed version; checks keyboard navigation and phone layout. Record actual outcomes and fix blockers. | Rachel / Estrella, with all slice owners |
| F5 recording | Record a narrated journey and replace the pending beta-video entry in README with its link. Show real matching and confirmation using demo participants. | Sophia / Milin |
| F6 preparation, while finishing beta | Recruit and schedule participants; give task prompts without explaining the controls. Plan compatible fictional participants so a small pool does not obscure interaction findings. F6 is five days after the checkpoint according to the supplied brief; confirm the course deadline. | All team members |
| F6 | Run sessions on the deployed beta, record observations separately from interpretations, and prioritize confusion, failed journeys, and accessibility barriers. Do not describe seeded accounts as research participants. | All team members |
| Between F6 and F7 | Fix high-impact findings, update regression tests for changed behavior, rerun the suite and deployment walkthrough, and update designs and README to the final implementation. | Slice leads / reviewers above |
| Before F7 submission | Freeze a commit, deploy that revision, record validation evidence and remaining limitations, and submit final required artifacts using the course deadline. | Sophia / Milin |

No new feature above the beta scope is committed for F7 before F6 findings. If research reveals the six-hour deadline or lack of backfill prevents useful groups, evaluate those changes first; update concept specifications and lifecycle tests together.

## Risks and fallbacks

| Risk | Current mitigation and fallback |
|---|---|
| Too few compatible participants | Use clearly fictional demo peers, shared or related interests, and compatible dates/windows. Explain NO_MATCH; never lower the three-person minimum silently. |
| Café availability is mistaken for a booking | Venues are illustrative samples with modeled seats/hours, not reservations or partnerships. User testing is a simulation, not a real meetup booking. |
| Gemini or wikiHow unavailable | Template copy and activity steps keep planning usable; model output never decides matching. Diagnose deployment logs separately from user-flow testing. |
| Demo invitations expire before a recording | Seed pending requests shortly before recording and run matching only when ready. Use a fresh batch for a later open date; do not delete participant data. |
| Production differs from local results | Verify the platform revision and record a team walkthrough on that deployment. Earlier local results are not deployment evidence. |
| Access and privacy expectations | Backend checks ownership/admin roles. `.edu` eligibility does not verify mailbox ownership. Do not publish admin passwords or service credentials. |

The current preparation pass does not run tests or user journeys, at the team's request. Prior results remain in the validation log; new deployment and participant evidence must be recorded as it is obtained.
