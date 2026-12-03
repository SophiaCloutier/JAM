# Beta demo and team walkthrough

Use [JAM](https://jam.mit-sdg.dev/). All seeded people are fictional and all venue listings are samples, not bookings. The preparation script creates real accounts, profiles and pending requests through the deployed HTTP endpoints. It does not create mock invitations or bypass matching. It never runs matching or answers invitations.

## Populate peers

From a clone with dependencies installed:

```sh
bun run seed:demo https://jam.mit-sdg.dev
```

The command creates twelve peers, four per row below, for the earliest requestable date (two Boston calendar days from execution). It saves their unique emails, random shared demo password, date, and partial progress to `tmp/demo-<batch>.json`. `tmp/` is ignored by Git. Keep this manifest for signing in; don't commit it or show its password in the video. The script creates no admin account and changes no existing data. It stops on an error and retains the partial manifest rather than silently ignoring refusals.

| Interest | Free time (Boston) | Near | Within |
|---|---|---|---|
| guitar | 19:00–22:00 | Kendall Square | 1 mile |
| knitting | 14:00–17:00 | Harvard Square | 1 mile |
| painting | 10:00–13:00 | Downtown Boston | 1 mile |

If that date has already been matched, new requests for it are refused. A seed batch cannot reopen it. Wait for the next requestable date or use a separate local database for another take. Seed close to the recording: normal scheduling will match the date starting the day before it, and invitations expire six hours after delivery.

## Record the complete flow yourself

1. Create your own `.edu` account to show registration and the optional tour. Existing seeded accounts have already registered and will not see the tour.
2. Add guitar (or another interest from the table) and request the date in the manifest with the matching window/location. Show the pending request. Submit all participant requests before running matching.
3. Sign in with an existing team administrator (an email listed in SDG's `ADMIN_EMAILS`). Open the profile menu → Admin → Run matching. This closes eligible dates to new requests. The seed does not grant admin rights; ordinary users cannot run matching.
4. Return to your user and open Invitations. Polling updates the inbox about every 15 seconds; generated copy may take longer to arrive. Show the activity, sample café, time, guide or steps, supplies, and response deadline.
5. Accept and confirm. Sign in as two compatible peers from the manifest and accept theirs. Return to the main user to show the confirmed event and acceptance count. Group placement depends on all requests already in the database; use the Admin event list and each peer's invitation to identify the same event rather than assuming a particular café.
6. Use another peer to show decline or cancellation and Past requests. Explain that responses are final, that dates cannot be matched twice, and that no café has been booked. Avoid cancelling the confirmed event before recording its successful state.
7. Sign out. Record the deployment commit and any actual problems in [VALIDATION.md](VALIDATION.md), then link the narrated video in the README's F5 table.

For F6, let participants attempt tasks without this click-by-click script. The script is for team preparation and recording, not evidence that user testing has occurred. Check invalid input, keyboard navigation, a narrow phone screen, and a fresh account yourself before involving participants.

## Other local fixtures

`bun run seed` creates three invitation-only examples; those are useful for card layout but do **not** demonstrate event generation or confirmation. `bun run seed:requests` creates the larger 61-request scenario described in the README, including unmatched and no-venue cases. Those scripts run only outside production and use a local database with the server stopped. For a full deployed demonstration, use `seed:demo` above.
