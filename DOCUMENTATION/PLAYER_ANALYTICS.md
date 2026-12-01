# AERVYN: ECHOES OF TIME — Player Analytics, Segmentation & Personal Timeline (`v1.1.2`)

## Personal Player Telemetry (`/player/statistics`)
Authenticated players can review only their own recorded statistics:
- Playtime, session counts, completed worlds (`0/4`), mission objectives, side quests, secrets count, puzzles solved, Chronarch/Sentinel boss victories, Achievements unlocked, Live Events participated, and Live Challenges cleared.
- **Personal Progress Timeline (`GET /api/player/statistics` / `GET /api/player/activity`):** Chronological milestone feed (`Started AERVYN Journey -> Entered World -> Completed World -> Found Collectible -> Unlocked Achievement -> Ending Completed`) excluding internal error logs or other players' data.

## Admin Behavioral Segmentation (`PlayerAnalyticsService`)
Derived purely from verified session, progression, collectible, achievement, and Live Ops tables:
- **Segments:** `NEW PLAYER`, `ACTIVE PLAYER`, `RETURNING PLAYER`, `CAMPAIGN PROGRESSING`, `CAMPAIGN COMPLETED`, `LIVE OPS PARTICIPANT`, `ACHIEVEMENT HUNTER`, `EXPLORER`, `PUZZLE FOCUSED`, `COMBAT FOCUSED`.
- **Product Health Indicators:** `Active`, `Returning`, `Progressing`, `Dormant`.
- **Non-Predictive Inactivity Signals:** `Active Recently`, `7 days inactive`, `14 days inactive (At-risk activity pattern)`, `30 days inactive (No recent activity)`.

## Transparent Engagement Score Formula (`0–100`)
`Engagement Score = Session Activity (min(25, sessions * 5)) + Campaign Progression (min(35, completed_worlds * 8.75)) + Live Ops Activity (min(20, live_events * 10 + challenges_completed * 5)) + Achievement Activity (min(20, achievements * 4))`
