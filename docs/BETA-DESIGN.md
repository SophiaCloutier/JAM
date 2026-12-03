# Beta interface and journeys

Updated December 2, 2026 from the current source. This supplements the original F3 visual study and [concept design](../ConceptDesign.md); it describes implemented decisions, not results of a new usability evaluation.

## Visual design

The interface uses a mauve and cream stationery theme, with restrained blue, green, and rose accents. Shared tokens in `web/style.css` define color, spacing conventions and typography: DM Sans for controls/body text, Lora for headings, and Nanum Pen Script for the JAM wordmark. Suggested interests use the shared mosaic palette. Browser font fallbacks remain available when Google Fonts cannot load.

The home page foregrounds two tasks: Request a JAM and Invitations. The envelope motif and count indicate incoming invitations; the profile menu holds interests, request history, navigation, sign-out, and admin controls when authorized. Invitation cards group When and Where, activity guidance, supplies, response deadline, and actions. Filled buttons identify primary actions; outlined and text buttons provide secondary actions. Waiting illustrations and delivery animation accompany state changes; reduced-motion styles are present.

Responsive CSS stacks panels and activity details on narrow screens. Visible focus styles, a skip link, labelled navigation, native modal dialogs, status/error announcements, and keyboard controls are implemented. These are design provisions, not a claim of completed accessibility or real-phone testing.

## Interaction journeys

| Journey | Implemented path and feedback |
|---|---|
| Join and choose interests | Create an account with a `.edu` email and 10–128 character password → optional five-step tour → Interests. Choose suggested or custom tags; typo suggestions and the 12-interest limit appear beside the task. Later sign-ins do not replay the tour. |
| Request a specific activity | Request a JAM → choose a date at least two Boston calendar days away → free-time window → interest → Near/Within → submit. The form explains invalid input, disables closed dates and unreachable distances, and shows the waiting request. |
| Explore interests | Choose Surprise me. Matching considers the interests copied from the profile at submission; later profile edits do not alter that request. |
| Receive and accept | Matching plans a real event record and delivers an invitation. Home/inbox poll every 15 seconds. Open Invitations → review time, sample venue, guide/steps and supplies → Count me in → confirm. Three acceptances confirm the event; the card displays its current status/count. |
| Decline or cancel | Decline a pending invitation or cancel an accepted attendance through a confirmation dialog explaining consequences. The response is final. Event cancellation is distinguished by its reason and explanatory copy. |
| Recover from no match | Request history explains no group or no venue; the user can choose another eligible date. Each date is matched once, so an early admin run closes it to further requests. |
| Return later | Profile navigation opens Past requests; Invitations separates active cards from past invitations. Ended accepted cards suggest exchanging contact information in person. |

## Concept implementation map

| Concept | Source | Behavioral evidence available |
|---|---|---|
| Authenticating | `src/concepts/Authenticating.ts` | `tests/http.test.ts`: registration eligibility, duplicates, correct/incorrect login |
| Sessioning | `src/concepts/Sessioning.ts` | `tests/http.test.ts`: missing/forged/expired/logged-out sessions and admin restrictions |
| Characterizing | `src/concepts/Characterizing.ts` | `tests/characterizing.test.ts`: profile creation and interest variants |
| Matching | `src/concepts/Matching.ts` | `tests/matching.test.ts`: request constraints, stages, outcomes, ownership and date closure |
| EventGenerating | `src/concepts/EventGenerating.ts` | `tests/event-generating.test.ts`, `tests/event-planner.test.ts`: planning and lifecycle |
| Inviting | `src/concepts/Inviting.ts` | `tests/inviting.test.ts`: response rules, expiry, cancellation and idempotency |

Reactions in `src/compositions/` connect these independent concepts. `tests/full-journey.test.ts` covers HTTP/reaction integration and interrupted-work recovery; `tests/concept-boundaries.test.ts` checks concept independence. See [validation](VALIDATION.md) for historical results and limits. The API document retains its existing filename, `generated/jam-alpha.md`, but is generated from the current specifications.
