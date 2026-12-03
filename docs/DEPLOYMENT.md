# SDG beta deployment

Public app: [https://jam.mit-sdg.dev/](https://jam.mit-sdg.dev/)

## Preparation record

- Source branch: `main` in `SophiaCloutier/JAM`.
- Latest remote source pulled during preparation: `0c27718` (already up to date).
- Submission documentation and demo tooling: local, uncommitted changes, per the user's instruction. No commit or push was made.
- Requested deployment target: existing `main` revision `0c27718`; submitted to SDG on December 2, 2026; build in progress. Local changes are not included in that revision. Do not treat the public URL alone as proof that it runs the submitted revision.
- New test results: none; tests and app walkthroughs are reserved for the team at its request.
- Build: `bun run build` succeeded during preparation (Bun 1.4.2, Vite 8.3.4). This was compilation, not a user-flow test.
- Demo data: twelve fictional peers created through the public API on December 2, with pending requests for December 4, 2026. Matching and invitation responses were left untouched. Private credentials are in the operator's ignored `tmp/` manifest.
- SDG environment: Vertex project `jamm-516219`, region `global`, model `gemini-3.8-flash`, and private service-account JSON saved. `ADMIN_EMAILS` is configured for the team operator. Existing MongoDB storage and public origin were preserved.
- Beta video: intentionally pending; add the recording link to README.

## Deploy the submitted revision

1. Commit and push the final source/documentation to `main`. In SDG, select the JAM app and ensure **Settings → Branch** is `main` (the older deployment note's `milin-beta` merge instruction is obsolete).
2. Preserve the existing MongoDB connection/database and administrator emails. Use one server process. Set `PUBLIC_ORIGIN=https://jam.mit-sdg.dev` exactly and `NODE_ENV=production`. The build must install the lockfile dependencies and run `bun run build`; the start command is `bun start`. Let SDG supply its assigned `PORT`.
3. For Vertex AI event copy, set `GOOGLE_CLOUD_PROJECT=jamm-516219`, `GOOGLE_CLOUD_LOCATION=global`, and the team's configured `GEMINI_MODEL`. The supplied deployment note names `gemini-3.8-flash`; its current availability has not been rechecked in this preparation pass. Put the supplied service-account JSON in `GOOGLE_CREDENTIALS_JSON` as compact JSON through SDG's private environment settings. Never put it in source, a README, a screenshot, or a build command. Preserve other settings. `WIKIHOW_GUIDES=off` disables guide lookup if required; otherwise it is enabled.
4. Use **Overview → Deploy latest → Deploy**. A push alone does not deploy. Wait for completion and record the deployed commit shown by SDG. It must equal the submitted source commit. A successful build proves compilation/startup only, not a working user journey.
5. Populate demo peers using [DEMO.md](DEMO.md). Then the team performs the deployed walkthrough and records its observations separately from platform status.

Gemini is optional for availability: absent configuration, timeout or invalid output falls back to template copy. wikiHow failure falls back to generated/template steps. Neither service controls matching. Logs prefixed `Event copy:` explain fallbacks. Never publish credentials when reporting an error.

For a failed deployment, preserve the last working version, inspect the build/runtime error, correct it, and redeploy the intended commit. Do not reset the database as a deployment fix.
