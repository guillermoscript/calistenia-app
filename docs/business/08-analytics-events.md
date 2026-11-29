# Analytics & Growth Events

Version: **9**
Owner: Growth / Product
Destinations: OpenPanel web project and OpenPanel mobile project

> **Version 9 (2026-09-25, issue #824) — analytics hygiene.** No event
> changes; no saved report changes.
>
> - **README links carry UTMs** (`utm_source=github&utm_medium=readme&utm_campaign=repo`)
>   so web visits from the public repo stop landing in "Direct". Invite and
>   share links are deliberately left without UTMs: they already carry their
>   own token (`/invite`, `/race`, `/u`) and must stay byte-stable for App Links.
> - **`session_start` is not ours.** It is OpenPanel's automatic session event.
>   Our training-funnel event is `session_started`
>   (`TRAINING_FUNNEL_EVENTS.sessionStarted`). The code never emits
>   `session_start`; do not add them up in a report.
> - **`discovery_source_answered` without `discovery_source` is historical.**
>   Every emitter is guarded and `trackDiscoverySourceAnswered()` requires the
>   source, so rows missing the property predate #586 reaching production (or
>   come from an old cached build). Not a live bug.

> **Version 8 (2026-09-23, issue #823) — where in the workout people
> abandon.** Additive; no saved report changes.
>
> - **`workout_abandoned` gains `current_exercise_index`, `current_exercise_id`,
>   `current_section`, `current_phase` and `is_first_workout`.** The retention
>   investigation (#792) needed more than *that* 83% of first workouts get
>   abandoned — it needed *where*. See "`workout_abandoned` context" under
>   "Training session funnel" for the full shape, the `reason=expired` caveat
>   and why `current_phase` can never read `celebrate`.

> **Version 7 (2026-09-13, PR #771) — discovery survey.** Additive; no saved
> report changes.
>
> - **`discovery_survey_viewed` / `_dismissed` / `_completed`.** An optional
>   one-time modal after onboarding asks "how did you find the app?" (same ids
>   as below) and "what were you looking for?" (`user_goal`). The source answer
>   also fires `discovery_source_answered` with `surface=discovery_survey`, so
>   one report covers both surfaces. Users who already answered the onboarding
>   chip only see the goal question.

> **Version 6 (2026-09-03, PR #586) — where users come from, in their own
> words.** Additive; no saved report changes.
>
> - **`discovery_source_answered`.** The onboarding welcome screen asks one
>   optional question, "How did you find the app?", as a row of chips. The
>   answer travels as a stable id (`app_store`, `search`, `ai_chat`, `social`,
>   `friend`, `github`, `other`) — never free text. Referrer and Play install
>   referrer already say *which site* sent someone; they cannot tell a ChatGPT
>   recommendation from a friend's. Fires once per flow, when the user leaves
>   the welcome step, so changing one's mind before continuing does not count
>   twice.
> - **`onboarding_completed` gains `discovery_source`.** Same ids, plus
>   `not_answered`, so completion (and everything downstream keyed on the
>   profile) can be broken down by acquisition channel without a join.
>
> **Version 5 (2026-08-25, issue #636) — the training funnel gets its middle,
> web and mobile stop measuring different things, and six silent surfaces start
> reporting.** This version **breaks one saved report on purpose**; everything
> else is additive.
>
> - **`race_created` was being emitted twice per action, on both platforms.**
>   v4 removed the duplicated `race_joined` and `race_started`, but the same
>   migration had left a third pair alive that nobody looked at — one in the web
>   create dialog, one in the native create screen. **Any report quoting an
>   absolute number of races created before this date is quoting double**, and
>   the count now drops by roughly half. Race *creation* conversion rates whose
>   denominator was this event were understating themselves by the same factor.
> - **Additive — the middle of the training funnel.** `workout_day_viewed`,
>   `set_logged`, `exercise_completed`, `rest_skipped`, `warmup_skipped` and
>   `cooldown_skipped` join the four lifecycle events, all carrying the same
>   property block. The funnel
>   `workout_day_viewed → session_started → set_logged → workout_completed` is
>   now buildable end to end and segmentable by `program_id` and `platform`, on
>   both platforms. Note `set_logged` fires **once per set**, so it is by some
>   margin the highest-volume event in the catalogue.
> - **Additive — web ↔ mobile parity.** `notification_clicked`,
>   `leaderboard_viewed`, `cardio_detail_viewed`, `exercise_searched`,
>   `streak_milestone` and `page_error` now fire on **both** platforms instead of
>   web only, and `program_editor_saved` on both instead of mobile only. **Names
>   are unchanged, so saved reports keep matching** — but their volume roughly
>   doubles as the second platform starts reporting, and a report that
>   implicitly meant "web" now means "both" unless it filters `platform`. The
>   seven also moved to the canonical facade, so they finally carry
>   `event_version`, `surface` and `platform`.
> - **Additive — `op.identify()` on web now sends `platform`.** Only mobile sent
>   it, so every web-identified profile had the property empty and the two
>   OpenPanel projects could not be cross-referenced by it. Profiles identified
>   before this date keep their empty value until the user is re-identified.
> - **Additive — six silent surfaces.** The activity feed (`feed_viewed`,
>   `feed_reaction_toggled`, `feed_comment_added`), history and progress
>   (`progress_viewed`, `calendar_viewed`, `history_viewed`,
>   `session_detail_viewed`), the exercise catalogue
>   (`exercise_catalog_viewed`, `exercise_viewed`), program detail
>   (`program_viewed`), auth (`auth_viewed`, `login_started`, `login_failed`,
>   `signup_started`, `signup_failed`) and onboarding (`onboarding_started`)
>   emitted nothing at all before this version.
>
> Not added, deliberately: **`onboarding_abandoned`**. Detecting a mid-flow exit
> is not reliable on native, and with `onboarding_started`,
> `onboarding_step_viewed` and `onboarding_completed` the drop-off per step is
> already computable. An unreliable event would have been worse than no event.

> **Version 4 (2026-08-25, issue #636) — race events deduplicated, training
> funnel instrumented.** This version **breaks three saved reports on purpose**;
> read the migration notes before the deploy.
>
> - **`race_joined` and `race_started` were being emitted twice per action.**
>   The move to canonical names (v2) added the canonical call *alongside* the
>   legacy one instead of replacing it, and both used the same event name. Both
>   counts now drop by roughly half. **Any report that quotes an absolute number
>   of race joins or starts before this date is quoting double**, and any
>   conversion rate whose numerator or denominator mixes these with an
>   un-duplicated event was wrong in that direction.
> - **`race_finished` is renamed to `race_participant_finished`.** It fires once
>   per runner and always did; `race_completed` fires once per race, from the
>   creator's client. The two names read as synonyms, so no report could tell
>   the numerator from the denominator of a race completion rate. **Reports
>   filtering `race_finished` stop matching anything** and must be pointed at the
>   new name.
> - **`screen_view` on mobile now carries the route pattern**
>   (`/challenges/[id]`) as the screen name, with the resolved path in a `path`
>   property. Before, every challenge, race and battle id created its own screen,
>   so screen reports were an unbounded list of ids with no aggregate row per
>   screen. **Reports grouping by screen name will show far fewer, much larger
>   rows**, and historical rows keep their old id-bearing names.
> - **Additive:** the training funnel gains `session_exited`, a `reason` on
>   `workout_abandoned`, and a shared property block on all four lifecycle
>   events (see "Training session funnel"). Nothing about them breaks an
>   existing report; `workout_abandoned` does start firing on mobile, where it
>   never fired at all, so its volume jumps.

> **Version 3 (2026-08-15, issue #357) — battle results and rematch.**
> Two additions, both mobile-only and both additive: `battle_results_viewed`
> fires once per viewer per battle when the results screen opens, and
> `battle_rematch_created` fires when a closed battle spawns a new one.
> `battle_shared` gains a second `share_type`: it used to mean the lobby invite
> link and only that, so **any saved report that assumed `battle_shared` implies
> an invite must now filter `share_type = invite_link`** — the new
> `share_type = result_card` is someone showing off a finished battle, which is a
> different moment in the funnel. Nothing was renamed and nothing was removed.

> **Version 2 (2026-08-11, issue #356) — GPS races moved off the `battle_*` names.**
> Until now the cardio race flow emitted `battle_created` / `battle_joined` /
> `battle_started` / `battle_completed` / `battle_shared` with `battle_id` set to a
> `races` record id. Collaborative circuit battles (`battles` collection) are a
> different feature with the same natural event names, so keeping both would have
> produced a permanently ambiguous funnel. Races now emit `race_*` with a `race_id`
> property; `battle_*` with `battle_id` means a circuit battle and nothing else.
> **Any saved OpenPanel report built on `battle_*` before this date is measuring
> races** and must be pointed at `race_*` to keep its old meaning.

The shared event facade lives in `packages/core/lib/analytics.ts`. Web and
mobile adapters are initialized in `apps/web/src/lib/init-core.ts` and
`apps/mobile/src/lib/init-core.ts`. Both adapters send to the self-hosted
OpenPanel API at `https://openpanel.guille.tech/api`; mobile buffers while
offline and only sends events outside development builds.

## Contract

Every canonical event includes `event_version: 1` and a non-empty `surface`.
Use the same property names and meanings on both platforms:

| Property | Meaning | Examples |
|---|---|---|
| `surface` | Product surface where the action occurred | `post_workout`, `challenge_detail`, `race`, `battle` |
| `source` | Immediate trigger or entry point | `workout_completion`, `quick_invite`, `race_lobby` |
| `workout_id` | Stable workout key, not title or note content | `p2_lun`, `free_1712345678` |
| `challenge_id` | PocketBase challenge id | `abc123` |
| `program_id` | PocketBase `programs` id — the training-program curriculum | `prog123` |
| `community_program_id` | PocketBase `community_programs` id. Only on `community_program_*` events | `cprog123` |
| `milestone_id` | `community_program_milestones` id, or `phase_{n}` for `program_milestone_completed` | `ms123`, `phase_2` |
| `race_id` | PocketBase `races` id. Only on `race_*` events | `race123` |
| `battle_id` | PocketBase `battles` id. Only on `battle_*` events | `btl123` |
| `platform` | Which app produced the event: `web`, `mobile`, or `unknown`. Stamped by core from the client identity, so it is never left to the caller. **Exception:** on `share_card_shared` this property means the share *destination* (`whatsapp`, `twitter`), which predates the stamp and still wins | `web`, `mobile` |
| `share_type` | Asset or link shared | `workout`, `nutrition`, `race_result`, `invite_link` |
| `participant_count` | Count known immediately after the action | `1`, `4` |
| `action` | Which option was chosen on a surface that offers several | `share`, `invite`, `challenge`, `progress`, `repeat` |
| `result` | Outcome of the action | `viewed`, `selected`, `joined`, `updated`, `completed`, `shared` |

Event-specific properties may be retained for analysis and backward
compatibility, but must be low-cardinality and non-sensitive. Never send
health notes, free-form meal content, exercise notes, email addresses, names,
GPS coordinates, or unnecessary personal data.

## Canonical event table

| Event | Trigger | Shared properties | Platforms | Success definition |
|---|---|---|---|---|
| `post_workout_action_viewed` | Completion screen renders after a workout | `surface`, `source`, `workout_id`, `result` | Web + mobile | Completion action screen can be reached without an error |
| `post_workout_action_selected` | A growth action is tapped in the post-workout panel | `surface`, `source`, `workout_id`, `action`, `result`; optional `challenge_id` | Web + mobile | One event per tap. Emitted *in addition to* the canonical event each action already produces (`share_card_shared`, `invite_sent`, `challenge_viewed`), which stay where they were so the existing funnels are unaffected |
| `share_card_shared` | A card image is shared or reaches a native sheet whose final result is not observable | `surface`, `source`, `share_type`, `platform`, `result`, `share_confirmed`; optional `workout_id` | Web + mobile | One event per completed share invocation; observable dismissals and failures emit nothing. See "Share confirmation" below |
| `invite_sent` | Referral invite is copied, handed to a share target, or sent to a specific user | `surface`, `source`, `share_type`, `result`; optional `challenge_id` | Web + mobile core | A link is copied, native share returns successfully, or an invite record is created |
| `invite_landing_viewed` | Referral landing route renders | `surface`, `source`, `result`; optional `code`, `has_challenge`, `platform` | Web + mobile | Referral landing is viewed and code is stored. Mobile emits it from the `/invite/[code]` route before redirecting to signup |
| `referral_converted` | Signup creates a valid referral record | `surface`, `source`, `result`; optional `referrer_id` | Web + mobile core | Referral record is created successfully. `source` distinguishes the path: `quick_invite` (attribution captured at signup) vs `manual_code` (code entered in-app via `trackReferral`) |
| `referral_status_viewed` | Referral status screen finishes loading | `surface`, `source`, `result`, `referral_count`, `pending_rewards` | Web + mobile | Emitted once per screen visit, only after the data resolves without error, so it counts screens that actually showed a status. `pending_rewards` counts referrals with no matching `point_transactions` row |
| `challenge_viewed` | Challenge detail/list item is displayed | `surface`, `source`, `challenge_id`, `participant_count`, `result` | Web + mobile | Challenge surface is visible; once per challenge per screen visit, and only after the challenge actually loads |
| `challenge_joined` | User joins a challenge themselves | `surface`, `source`, `challenge_id`, `participant_count`, `result` | Web + mobile | Participant record is created successfully by the joining user. Inviting somebody else emits `invite_sent`, not this event — the inviter's device carries the inviter's analytics identity |
| `challenge_progress_updated` | Completed workout can contribute to an active challenge | `surface`, `source`, `workout_id`, `challenge_id`, `result` | Web + mobile core | One progress signal per workout completion and per challenge the workout can actually score (metric-aware; free/manual sessions included) |
| `challenge_completed` | Expired challenge is closed | `surface`, `source`, `challenge_id`, `result` | Web + mobile core | Challenge status changes to `ended` |
| `program_joined` | Program enrollment becomes active | `surface`, `source`, `program_id`, `result` | Web + mobile core | Enrollment is created or reactivated |
| `program_milestone_completed` | All configured non-rest days in a program phase are complete | `surface`, `source`, `program_id`, `workout_id`, `milestone_id`, `result` | Web + mobile core | Phase completion is detected once per user/program/phase, from PocketBase rows scoped to that program (strength days in `sessions`, cardio days in `cardio_sessions`) |
| `program_completed` | The active enrollment closes because its last week has passed (#934) | `surface=program`, `source=program_progress`, `program_id`, `program_slug`, `difficulty`, `goal_type`, `duration_weeks`, `sessions_done`, `sessions_planned`, `adherence_pct`, `days_late`, `extended_weeks`, `result` (`completed` / `finished`) | Web + mobile core | Fires once per enrollment, from the client whose write flips `user_programs.status` from `active` to `completed`. Completion is by CALENDAR, so `adherence_pct` (done ÷ trainable days × weeks, capped at 100; absent when the program asks for nothing) is what tells «finished» from «expired»; since #938 `result` says it directly: `completed` at ≥ 70 % adherence, `finished` below. After an extension the enrollment closes again and emits a second event with `extended_weeks > 0`. `days_late` = days between the program's last day and the day the close was detected (the app was not opened) |
| `program_next_chosen` | User picks an exit on the home «program complete» card (#934) or on the program recap screen (#941) | `surface=home`, `source` (`program_complete` / `program_recap`), `action` (`recommended` / `recommended_detail` / `other` / `summary` / `extend` / `repeat` / `free` / `train_anyway`), `from_program_id`, `to_program_id` | Web + mobile | One per tap. `to_program_id` only when the exit points to a specific program (`recommended`, `recommended_detail`). `recommended_detail` is mobile only (the recommended row opens the program page). `free` = «train without a program» (#940: the enrollment stops being current, history stays); `train_anyway` = «today's free session», shown only 7+ days after the program ended |
| `program_extended` | User extends a «finished» program (< 70 % adherence) to catch up (#938) | `surface=home`, `source=program_complete`, `program_id`, `program_slug`, `extended_weeks`, `sessions_done`, `sessions_planned`, `result=extended` | Web + mobile core | Once per enrollment (only one extension is offered). `extended_weeks` is the gap since the original end, in whole weeks, plus 2, so at least two weeks remain from today |
| `program_recap_viewed` | The program recap screen opens (#941) | `surface=program_recap`, `source=program_complete`, `program_id`, `result` (`completed` / `finished`), `adherence_pct`, `comparisons`, `records` | Web + mobile | Once per screen mount. The screen opens by itself once per enrollment and device (local marker `calistenia_program_recap_seen_<enrollmentId>`), then only from «Your program summary». Sharing from it emits `share_card_shared` with `share_type=program_recap` |
| `program_repeated` | User repeats a completed program with more load (#939) | `surface=home`, `source=program_complete`, `program_id`, `program_slug`, `cycle` (the NEW round, 2-3), `adherence_pct` (of the round just finished), `result=repeated` | Web + mobile core | The same `user_programs` row is reopened (`started_at` = today, `cycle + 1`), so the next `program_completed` for that program carries the new round. Only offered after a «completed» round (≥ 70 %) and up to round 3 |
| `program_retest_started` | User opens the optional re-test form on the program recap screen (#947) | `surface=program_recap`, `source=program_complete`, `program_id`, `cycle` | Web + mobile core | One per tap on «Take the test». Not offered for yoga programs |
| `program_retest_completed` | User saves the re-test (#947) | `surface=program_recap`, `source=program_complete`, `program_id`, `cycle`, `result` (`level_up` / `stay` / `no_verdict`), `tests_done` (1-4), `has_previous`, `improved` | Web + mobile core | Once per enrollment and round (`program_retests` has a unique index on `user_program, cycle`). `result` compares against the threshold of the level ABOVE the finished program (3 of every 4 tests done, at least 2 done); `stay` puts same-level programs first in the recommendation. `improved` counts tests that beat the previous re-test |
| `program_retest_skipped` | User taps «Not now» on the re-test offer (#947) | `surface=program_recap`, `source=program_complete`, `program_id`, `cycle`, `result=skipped` | Web + mobile core | Local per-device marker `calistenia_program_retest_skipped_<enrollmentId>_<cycle>`; the offer comes back on another device |
| `community_program_viewed` | Community program detail finishes loading | `surface=community_program`, `source`, `community_program_id`, `result` | Web + mobile core | Emitted once per program per screen visit, only after the program actually resolves. `result` distinguishes a member (`joined`) from a browser (`viewed`) |
| `community_program_joined` | Membership becomes active | `surface=community_program`, `source`, `community_program_id`, `result` | Web + mobile core | The `(program, user)` row is created or reactivated. A repeat tap on an already-active membership emits nothing, so the event counts joins and not taps. `result` is `joined` for a first join and `resumed` when a previously-left membership is reactivated — a resume keeps the original `started_at`, so it is not a fresh cohort entry |
| `community_program_left` | Member leaves a community program | `surface=community_program`, `source`, `community_program_id`, `result` | Web + mobile core | Membership status flips to `left`. The row is never deleted, so leaving twice emits once |
| `community_program_milestone_completed` | A weekly milestone's target is met inside its own week window | `surface=community_program`, `source`, `community_program_id`, `milestone_id`, `result` | Web + mobile core | Detected on recompute, then suppressed by a local marker so it fires once per user/program/milestone. Because milestone completion is derived rather than stored, a later deletion of the qualifying workout lowers the displayed progress but does not re-arm the event |
| `community_program_completed` | Every milestone in the program is complete | `surface=community_program`, `source`, `community_program_id`, `result` | Web + mobile core | Fires once per user/program, on the recompute that first observes all milestones complete. A program with zero milestones never completes |
| `race_created` | GPS race is created | `surface=race`, `source`, `race_id`, `participant_count`, `result` | Web + mobile | Race record is created |
| `race_joined` | User joins an existing GPS race | `surface=race`, `source`, `race_id`, `participant_count`, `result` | Web + mobile | Participant record is created |
| `race_started` | Race countdown starts | `surface=race`, `source`, `race_id`, `participant_count`, `result` | Web + mobile | Race enters its active state |
| `race_completed` | Race finishes and results are published | `surface=race`, `source`, `race_id`, `participant_count`, `result` | Web + mobile | Race enters its finished state. Emitted once per **race** by the creator's client, so manual finishes, auto-finish and the `ends_at` watchdog all count exactly once (a race finished while the creator is offline is not counted) |
| `race_participant_finished` | One runner finishes their own race | `surface=race`, `source=race_active`, `race_id`, `result=finished`, `distance_km`, `duration_seconds` | Web + mobile | Once per **participant**, from that runner's own device. Was called `race_finished` until v4, which made it indistinguishable by name from `race_completed`. This is the numerator of a race completion rate; `race_joined` is its denominator |
| `race_shared` | Race invite link or result card is shared | `surface=race`, `source`, `race_id`, `share_type`, `participant_count`, `result`, `share_confirmed` | Web + mobile | Share sheet/export succeeds; see "Share confirmation" below |
| `battle_created` | Collaborative circuit battle draft is created | `surface=battle`, `source`, `battle_id`, `participant_count`, `result` | Mobile | `battles` record is created in `draft` |
| `battle_joined` | Invite token is consumed and a participant row is accepted | `surface=battle`, `source`, `battle_id`, `participant_count`, `result` | Mobile | Server creates the `(battle, user)` participant row. Emitted by the joining device |
| `battle_started` | Battle enters `live` | `surface=battle`, `source`, `battle_id`, `participant_count`, `result` | Mobile | The creator's `start` call is accepted server-side. Emitted once by the creator's device, not by every client that sees the realtime update |
| `battle_completed` | Battle enters `finished` and results are available | `surface=battle`, `source`, `battle_id`, `participant_count`, `result` | Mobile | Emitted once per battle by the creator's device when it observes the terminal status |
| `battle_shared` | Battle invite link (`share_type=invite_link`) or finished-result card (`share_type=result_card`) is shared | `surface=battle`, `source`, `battle_id`, `share_type`, `participant_count`, `result`, `share_confirmed` | Mobile | Share sheet returns; see "Share confirmation" below. A result-card share also emits `share_card_shared` with `card_type=battle_result`, from the same outcome, so the two can never disagree. **The raw invite token is never sent as an analytics property**, and the shared image carries no invite token either |
| `battle_results_viewed` | The results screen of a terminal battle is opened | `surface=battle`, `source`, `battle_id`, `participant_count`, `result` | Mobile | Once per viewer per battle, not once per battle — unlike `battle_completed`, the question it answers is whether anyone looks at the result they earned. `result` carries the viewer's own outcome (`won`, `tied`, `placed`, `solo`, `left`, `none`) |
| `battle_rematch_created` | A closed battle spawns a new one | `surface=battle`, `source`, `battle_id`, `participant_count`, `result` | Mobile | The server accepted `POST /api/battles/{id}/rematch`. `battle_id` is the **new** battle; a double-tap replays the idempotency key and creates nothing, so it is emitted once per rematch. Also emits `invite_sent` with `share_type=rematch_invite` when former participants were re-invited |

| `notification_clicked` | A push notification is tapped | `surface=notification`, `source`, `url`, `title` | Web + mobile | Once per tap. `source` separates the paths: `service_worker` (web), `cold_start` (the tap launched the app) and `tap` (app already running). Native taps were not measured at all before v5, which made the effect of push reminders — the main retention lever — invisible |
| `leaderboard_viewed` | Leaderboard screen opens | `surface=leaderboard`, `source` | Web + mobile | Once per visit. Deliberately decoupled from the data load: tying it to the query re-fired it on every render (#578) |
| `cardio_detail_viewed` | A cardio session detail opens | `surface=cardio`, `source`, `own` | Web + mobile | Once per visit, after the session resolves. `own` distinguishes looking at your own session from looking at someone else's |
| `exercise_searched` | A catalogue search settles | `surface=exercise_catalog`, `source`, `query`, `result_count` | Web + mobile | Debounced 1500 ms on both platforms and only for queries of 2+ characters, so the report counts searches and not the prefixes typed on the way to one. `result_count` is mobile-only for now |
| `streak_milestone` | A streak milestone notice is dismissed | `surface=streak`, `source`, `weeks` | Web + mobile | Fires on dismissal, not on render, so it counts milestones a user actually saw. `weeks` is the milestone reached (4, 8, 12, 26 or 52 weeks), which is not always the current streak. Before #801 the prop was `days` and counted days |
| `page_error` | An error reaches the app boundary | `surface=app`, `source`, `error_type`, `message` | Web + mobile | Web emits from the React root handlers (`uncaught`, `caught`, `recoverable`); mobile from core's `reportError`, which every shared-package failure passes through. Sentry remains the place to debug one — this only puts the count in the same funnel |
| `program_editor_saved` | A user program is saved in the editor | `surface=program_editor`, `source`, `program_id`, `is_new`, `visibility`, `day_count` | Web + mobile core | Emitted from the shared `saveProgram`, so it cannot drift again. Before v5 only mobile emitted it and half of all saves went uncounted |
| `feed_viewed` | The activity feed opens | `surface=feed`, `source`, `deep_link` | Web + mobile | Once per visit. `deep_link` marks arrivals from a comment or reaction notification |
| `feed_reaction_toggled` | A reaction is added or removed | `surface=feed`, `source`, `emoji`, `result`, `own_post` | Web + mobile core | `result` is `added` or `removed`. Without it a "reactions" report grows while people are *removing* them |
| `feed_comment_added` | A comment is published | `surface=feed`, `source`, `is_reply`, `length`, `own_post` | Web + mobile core | Emitted after the record is created, so a failed or rate-limited comment counts as nothing. **The comment text never leaves the device** — only its length |
| `progress_viewed` | The progress screen opens | `surface=progress`, `source`, `tab`, `session_count`, `phase`, `has_program` | Web | Once per visit |
| `calendar_viewed` | The calendar opens | `surface=calendar`, `source` | Web | Once per visit; navigating between months is the same visit looking at the same thing |
| `history_viewed` | The history tab opens | `surface=history`, `source`, `total_sessions`, `streak` | Mobile | Once per visit |
| `session_detail_viewed` | A past session's detail opens | `surface=history`, `source`, `workout_key`, `is_free_session`, `exercise_count`, `sets_logged` | Mobile | Once per session opened |
| `exercise_catalog_viewed` | The exercise catalogue list opens | `surface=exercise_catalog`, `source` | Web + mobile | The denominator `exercise_viewed` lacked |
| `exercise_viewed` | An exercise detail opens | `surface=exercise_catalog`, `source`, `exercise_id`, `category`, `difficulty` | Web + mobile | Once per exercise opened. On web it waits for the async load; the native catalogue is synchronous |
| `program_viewed` | A program detail opens | `surface=program`, `source`, `program_id`, `is_active`, plus `is_own`/`phase_count`/`workout_count` (web) or `followers_count`/`day_count` (mobile) | Web + mobile | Once per program opened. This is the denominator `program_selected` never had: it said how many people pick a program, never how many look and walk away. Web's `source` is `shared_link` on the public `/shared/:id` route |
| `auth_viewed` | The sign-in screen renders | `surface=auth`, `source`, `mode`, plus `has_referral`/`has_challenge` (web) | Web + mobile | Once per visit. `mode` is the screen's initial tab, not the one finally submitted |
| `login_started` | A sign-in attempt begins | `surface=auth`, `source`, `method` | Web + mobile core | One per attempt, emitted before the network call. `method` is `email` or `google` |
| `login_failed` | A sign-in attempt fails | `surface=auth`, `source`, `method`, `status` | Web + mobile core | A cancelled Google dialog is **not** a failure and emits nothing — it is a user decision, and counting it would sink the success rate. **The error message is never sent**: PocketBase's can contain the email address |
| `signup_started` | A registration attempt begins | `surface=auth`, `source`, `method` | Web + mobile core | One per attempt |
| `signup_failed` | A registration attempt fails | `surface=auth`, `source`, `method`, `status` | Web + mobile core | Same message rule as `login_failed` |
| `onboarding_started` | The onboarding flow mounts | `surface=onboarding`, `source`, `total_steps`, `needs_profile` | Web + mobile | Once per flow. `onboarding_step_viewed` only fires when *advancing*, so step 0 was never reported and `onboarding_completed` had no denominator |
| `discovery_source_answered` | The user leaves the onboarding welcome step having picked "how did you find the app?", or answers the same question in the discovery survey | `surface=onboarding` or `discovery_survey`, `source` (`onboarding_web`, `onboarding_mobile`, `survey_web`, `survey_mobile`), `discovery_source` | Web + mobile | Once per flow, only if a chip was picked. `discovery_source` is one of `app_store`, `search`, `ai_chat`, `social`, `friend`, `github`, `other`; `onboarding_completed` carries the same value (or `not_answered`) |
| `discovery_survey_viewed` | The discovery survey modal shows a step | `surface=discovery_survey`, `source` (`survey_web`/`survey_mobile`), `step` (`source`/`goal`) | Web + mobile | Once per step per mount. Only after onboarding, never during a live workout or a web tour; once per user per device |
| `discovery_survey_dismissed` | The user closes the survey without sending | `surface=discovery_survey`, `source`, `step` | Web + mobile | If the source step was already answered, `discovery_source_answered` fires first so that answer is not lost |
| `discovery_survey_completed` | The user sends the survey | `surface=discovery_survey`, `source`, `user_goal`, `discovery_source`, `discovery_source_origin` | Web + mobile | `user_goal` is one of `routine`, `learn_skill`, `track_progress`, `train_at_home`, `other`. If the source was already answered in onboarding the survey skips that question and reports it with `discovery_source_origin=onboarding`. Stable ids only, never labels |
| `activation_reached` | The user completes their 3rd distinct training day within the first 7 calendar days after signup (#800) | `surface=home`, `sessions_count` (always 3), `days_since_signup` (0-6), `program_id` when enrolled | Web + mobile | Early-activation north-star metric. Same-day repeats count once. A 3rd day on day 7 or later never emits. Once per user per device (storage flag `calistenia_activation_reached_<uid>`), so count unique profiles |
| `home_viewed` | The home screen finishes resolving its "today" state (#854) | `surface=home`, `state`, `modifiers` | Web + mobile | Once per **visit** (web: route mounts; mobile: tab focus), never per render and never during `loading`. `state` is one of `in_progress`, `program_complete`, `no_program`, `first_workout`, `comeback`, `done_today`, `week_complete`, `rest_day`, `training_day`. `modifiers` is ONE sorted, comma-separated string (`deload,first_week`) or `none` — OpenPanel flattens arrays into `modifiers.0`, `modifiers.1`, which cannot be filtered by "contains `deload`". Possible values: `deload`, `first_week`, `inactive`, `offline`, `unsynced`, `cardio`. The denominator of every other `home_*` event |
| `home_primary_cta` | The main button of the "today" block is tapped | `surface=home`, `state`, `ms_since_view` | Web + mobile | One per tap. Numerator of the primary-button rate by `state`. `ms_since_view` is the time to first tap, measured from the last `home_viewed`; it is **omitted** (never `0`) when there was no visit or it is older than 30 min, so averages are not skewed by a tab left open for hours |
| `home_change_day` | "Change day" is tapped | `surface=home`, `ms_since_view` | Web + mobile | One per tap. Same `ms_since_view` rule as `home_primary_cta` |
| `home_para_ti_tap` | A row of the "For you" list is tapped | `surface=home`, `kind`, `ms_since_view` | Web + mobile | One per tap. `kind` is one of `battle`, `challenge`, `friends`, `nutrition`, `photos`, `featured_challenge`, `community_program`; `getParaTi`'s own names (`challenge_progress`, `friends_today`, `nutrition_today`, `phase_photos`) are translated by core so both platforms report the same value |
| `home_secondary_tap` | A secondary action of the state is tapped | `surface=home`, `target`, `state`, `ms_since_view` | Web + mobile | One per tap. `target` is one of `summary`, `share`, `repeat`, `next_day`, `other_program`, `free_mode`, `free_session`; the list is closed in core (`HOME_SECONDARY_TARGETS`), so a new action is added there before it is emitted |

The training-funnel events (`session_started`, `workout_completed`,
`session_exited`, `workout_abandoned`, `workout_day_viewed`, `set_logged`,
`exercise_completed`, `rest_skipped`, `warmup_skipped`, `cooldown_skipped`)
predate this contract or belong to its own block, so they are not in the table
above. Their shape is specified in the next section and follows the same
versioning and privacy rules.

## Training session funnel

A strength session ends in **exactly one** terminal event (#636). Until v4 the
decision was split across three modules that did not talk to each other, so
sessions could end in none — leaving on purpose, and every session on mobile —
or in two: finishing a workout and then closing the tab emitted both
`workout_completed` and `workout_abandoned`. Neither a completion rate nor an
abandonment rate could be computed from that.

`useActiveSessionState` now owns the outcome and latches it on the first
terminal event:

| Outcome | Event | Trigger |
|---|---|---|
| Completed | none beyond `workout_completed` | Session progress reaches the `celebrate` phase, which the session machine sets immediately after the workout is marked done |
| Left on purpose | `session_exited` | The session is closed from the UI without having reached `celebrate` |
| Tab or window closed | `workout_abandoned`, `reason=page_closed` | `beforeunload` **and** `pagehide` (web only). Both may fire on one exit; the latch counts one |
| Expired after 24 h | `workout_abandoned`, `reason=expired` | The persisted session is dropped on the next app start |
| Replaced by another session | `workout_abandoned`, `reason=replaced` | A different `workout_key` is started while one is still open |

The last two rows are the only abandonment signal that exists on native, where
there is no `beforeunload` of any kind. Backgrounding the app is deliberately
**not** treated as abandonment: minimising an app mid-workout is normal, and
counting it would inflate the number until it means nothing.

Two caveats worth knowing when reading the numbers:

- **`reason=expired` arrives late.** The event is emitted when the app is next
  opened, which can be days after the workout. `duration_seconds` is real (start
  to last save), but the event timestamp is not the moment of abandonment.
- **A session abandoned on a device that is never opened again is never
  counted.** All five outcomes are client-side.
- **Restarting the same workout from scratch mid-session counts as nothing.**
  Starting a session whose `workout_key` matches the open one is treated as
  resuming, because that is what the repeat button and the resume paths do. The
  discarded first attempt therefore produces no terminal event. This
  under-counts abandonment in a narrow case, which is the safer direction: the
  alternative would have labelled every repeat-after-completion an abandonment.

### Funnel steps

The four outcomes above say how a session *ends*. v5 adds the steps in between,
which is where users actually drop out — before v5 only the two extremes were
measured, so "started a workout and never logged a set" was indistinguishable
from "logged nineteen sets and stopped at the twentieth":

| Step | Event | Fires |
|---|---|---|
| Looked at the day without starting it | `workout_day_viewed` | Once per day opened. On web the workout page is a day *selector*, so it keys on `workout_key` rather than on mount; on mobile the "day" is today's home hero. `source` keeps the two volumes apart instead of pooling them, and `already_done` marks a day the user had already finished — re-reading a finished day is not the same denominator as an unstarted one. Circuit days are excluded: they have their own `circuit_*` cycle and a different completion rate |
| Logged a set | `set_logged` | **Once per set** — the highest-volume event in the catalogue. Adds `exercise_id`, `section`, `set_number`, `set_total`, `is_pr`. The set that triggers it is included in `sets_logged`, so the first set of a workout reports `sets_logged: 1`, not `0` |
| Finished an exercise | `exercise_completed` | When the last set of an exercise is logged. Adds `exercise_index` and `exercise_total`. Navigating away from an exercise manually without finishing its sets emits nothing |
| Cut a rest short | `rest_skipped` | Only a **manual** skip (button or swipe). A rest timer that runs out emits nothing — otherwise every completed rest would read as skipped. Adds `seconds_remaining` |
| Skipped warm-up / cool-down | `warmup_skipped`, `cooldown_skipped` | Once per session each, latched: skipping the cool-down and then "the rest of the cool-down" is one skipped cool-down, not two. `scope` on `cooldown_skipped` is `full` or `remaining`. These flags were already persisted to the `sessions` row but were never emitted |

### Shared properties

Every funnel event — the four outcomes and the six steps above — carries the
same block, built by `packages/core/lib/session-funnel.ts`, so the funnel can be
segmented by any of them:

| Property | Notes |
|---|---|
| `workout_key` | `p2_mie` for a program day, `free_<ts>` / `manual_<ts>` otherwise |
| `source` | `program` or `free` |
| `is_free_session` | Kept from the pre-v4 shape so existing breakdowns survive |
| `phase`, `day_id` | Derived from `workout_key`. A free session has no `phase` — it is omitted rather than sent as `0` |
| `program_id` | The active `programs` id. Omitted on free sessions |
| `exercise_count`, `sets_logged`, `completion_pct` | `completion_pct` is `sets_logged` over the workout's planned sets, capped at 100. Omitted when the workout has no countable planned sets (a workout of "multiple"-set exercises) |
| `duration_seconds` | Start to end of the session |
| `platform`, `surface=session`, `event_version` | As in the contract above |

`workout_completed` is emitted from a different module (the progress mutation,
which is what actually writes the session row) and therefore knows only what
was *logged*, not what was *planned*: it carries `sets_logged` but not
`exercise_count` or `completion_pct`. Segment completion by `program_id`,
`phase`, `platform` or `source` — those are present on every funnel event.

`program_id` reaches the block through a module-level register written by
`usePrograms`, **not** through React context. The active program changes rarely,
but the session context that would have to subscribe to it wraps the whole app
and re-renders on every logged set — the #475 regression. Consequence for
tests: the register has to be reset between them.

### `workout_abandoned` context (v8)

`workout_abandoned` alone — not the other three outcomes, not the six steps —
also carries `reason` (`page_closed` / `expired` / `replaced`, see the outcomes
table above) plus, since v8, where the user was when they left:

| Property | Notes |
|---|---|
| `current_exercise_index` | 0-based index of the exercise being trained or rested on, counting only exercises with at least one set. **Not** the raw session `stepIdx`: the session tracks progress per *set* (`buildSteps`, `session-machine.ts`), so an exercise with 2 sets occupies 2 consecutive `stepIdx` values; `current_exercise_index` maps that back to the exercise position (`findCurrentExerciseIndex`) so it stays comparable across exercises with different set counts. `0` is a real value (the first exercise), not "no data" — checked with `!= null`, never with truthiness. Present only when `stepIdx` resolves to a real exercise (see next row). Not directly comparable to `exercise_completed`'s `exercise_index` (`set_logged` has no `exercise_index` at all): that one is 1-based (`SessionView` emits `currentExerciseIndex + 1`), so for the same exercise position `exercise_completed.exercise_index = current_exercise_index + 1` |
| `current_exercise_id` | The `Exercise.id` of that exercise — a catalog slug or the program editor's `custom_<ts>` key, never free text (checked against custom exercises and AI-built free sessions: both resolve against the catalog before a workout can start, so an unresolvable id never reaches a running session). Omitted, together with `current_exercise_index` and `current_section`, when `stepIdx` doesn't resolve to a real exercise — e.g. an empty workout, or a restored session whose progress no longer matches its snapshot — fabricating an id there would be worse than omitting it |
| `current_section` | `warmup` / `main` / `cooldown` of that exercise. Same omission rule as `current_exercise_id` |
| `current_phase` | The session phase at the moment of abandonment: `exercise`, `rest`, `note` or `section-transition`. Never `celebrate` — that phase means the workout already finished, and the outcome latch (`claimOutcome` in `useActiveSessionState`) counts it as `workout_completed` before an abandon event can even be built |
| `is_first_workout` | Whether `workout_key` is the curated day-0 session (`isFirstWorkoutKey`, `free_first_<ts>` prefix, #694). The 18→3 funnel that motivated this addition (#792) is exactly that flow, so this is enough without a join against session history |

On the `reason=expired` path all five come from the persisted snapshot
(`expired.progress` / `expired.workout`), never the live session refs: the app
may be reopened long after the abandonment, so by the time the effect runs the
refs describe whatever session is active now (or none), not the one that
expired.

## Share confirmation

Not every platform tells us whether a share actually went out, so share events
carry a `share_confirmed` boolean. Count confirmed shares with
`share_confirmed = true` and `result = shared`; `result = opened` means the
native sheet completed without exposing its final outcome. Observable
cancellations and native failures do not emit `share_card_shared`.

| Path | `share_confirmed` | Why |
|---|---|---|
| Web `navigator.share` resolves | `true` | The Web Share API only resolves when the user goes through with it |
| Web fallback download (`result: downloaded`) | `false` | Cancelling the sheet falls back to downloading the PNG — an export, not a send |
| iOS `Share.share` → `sharedAction` | `true` | iOS reports `dismissedAction` on cancel, which is already filtered out |
| Android `Share.share` (`result: opened`) | `false` | React Native always resolves with `sharedAction` on Android, dismissal included |
| `expo-sharing` `shareAsync` (`result: opened`) | `false` | Resolves to `void`; the outcome is not observable |

## Compatibility rules

Existing events remain available for current dashboards. In particular,
`card_type` remains on `share_card_shared`, and `program_selected` remains
emitted alongside the canonical `program_joined` event. Canonical events are
emitted once per completed action (with unconfirmed share outcomes labeled
`opened`); compatibility events are not used as additional canonical funnel
steps.

v5 adds one more: `race_created` was duplicated on both platforms and its count
halves. Nothing is renamed. The seven parity events keep their names and only
gain properties and a second platform — but a saved report built on any of them
before v5 implicitly meant "web only", and now means both; filter by `platform`
to keep the old meaning.

v4 is the one deliberate exception to "nothing is renamed or removed":
`race_finished` no longer exists, and the volume of `race_joined` and
`race_started` halves. Duplicate emissions and a pair of synonymous names are
not backward compatibility — they are wrong numbers, and keeping them would
have meant every future race report inheriting the error. See the version note
at the top for what to repoint.

## Growth funnel

Configure one OpenPanel funnel named **Completion → Return**:

1. `post_workout_action_viewed`
2. `share_card_shared` (filter `share_type = workout`; add
   `share_confirmed = true` when the funnel must represent confirmed sends,
   while `result = opened` measures unconfirmed native-sheet completions)
3. `invite_sent`, `race_shared` or `battle_shared`
4. `invite_landing_viewed`
5. `signup_completed`
6. `onboarding_completed`
7. `workout_completed`
8. `challenge_joined`
9. `session_started` within the selected return window

Use user/profile identity where available. Break down by `surface`, `source`,
`share_type`, and platform project. Do not include `code`, ids, or free-form
text as breakdown dimensions.

## OpenPanel dashboard specification

Create a dashboard called **Growth Loop v1** with these reports:

| Report | Type | Steps / event | Breakdown |
|---|---|---|---|
| Completion → Return | Funnel | Funnel above | `surface`, `source` |
| Referral conversion | Funnel | `invite_sent` → `invite_landing_viewed` → `signup_completed` | `share_type` |
| Challenge activation | Funnel | `challenge_viewed` → `challenge_joined` → `challenge_progress_updated` → `challenge_completed` | `surface` |
| Race adoption | Funnel | `race_created` → `race_joined` → `race_started` → `race_participant_finished` | `share_type` |
| Training completion | Funnel | `session_started` → `workout_completed` | `program_id`, `phase`, `platform`, `source` |
| Training funnel (full) | Funnel | `workout_day_viewed` → `session_started` → `set_logged` → `workout_completed` | `program_id`, `platform`, `source` |
| Early activation (#800) | Funnel | `signup_completed` → `workout_completed` → `activation_reached` | `platform`, `program_id` |
| Abandonment causes | Bar | `workout_abandoned` | `reason` |
| Registration funnel | Funnel | `auth_viewed` → `signup_started` → `signup_completed` → `onboarding_started` → `onboarding_completed` | `method`, `platform` |
| Sign-in failure rate | Bar | `login_failed` | `method`, `status` |
| Program consideration | Funnel | `program_viewed` → `program_selected` → `session_started` | `program_id`, `platform` |
| Push effectiveness | Funnel | `notification_clicked` → `session_started` | `source`, `platform` |
| Feed engagement | Funnel | `feed_viewed` → `feed_reaction_toggled` → `feed_comment_added` | `platform` |
| Session shortcuts | Bar | `rest_skipped`, `warmup_skipped`, `cooldown_skipped` | `platform`, `phase` |
| Battle adoption | Funnel | `battle_created` → `battle_joined` → `battle_started` → `battle_completed` | `share_type` |
| Battle replay | Funnel | `battle_completed` → `battle_results_viewed` → `battle_rematch_created` | `result` |
| Shares by type | Bar | `share_card_shared` (filter `share_confirmed = true` for confirmed sends) | `share_type` |
| Post-workout panel | Bar | `post_workout_action_selected` | `action` |
| Program milestones | Line | `program_milestone_completed` | `program_id` |

This repository defines the report names, steps, filters, and breakdowns. The
OpenPanel workspace still needs an authenticated operator to create/save the
dashboard and confirm the exact UI labels.

### Mobile acquisition attribution

OpenPanel derives Refs / Source / Medium / Campaign from two payload properties,
and both expect web shapes: `__referrer` must be an **absolute http(s) URL**
(the worker does `new URL(...).hostname` to look it up, and the dashboard only
renders a favicon when the resulting name contains `http` or looks like a
domain), and the UTM breakdowns come from the **query string of `__path`** —
`parsePath()` splits query from path, so UTMs there never pollute the Pages
report.

`@openpanel/react-native` violates the first rule: it puts Android's raw Play
install referrer (`utm_source=google-play&utm_medium=organic` — a query string,
not a URL) straight into `__referrer`, so the panel printed that string verbatim
as the referrer name, with no icon. `apps/mobile/src/lib/install-referrer.ts`
normalizes it (#746):

| Play install referrer | `__referrer` | `__path` query | Refs row |
|---|---|---|---|
| `utm_source=google-play&utm_medium=organic` | `https://play.google.com` | `utm_source=play.google.com&utm_medium=organic` | `play.google.com` + favicon |
| `utm_source=(not set)&…` | *(none)* | *(none)* | `Direct / Not set`, as on web |
| `utm_source=facebook&utm_medium=cpc&…` | *(none)* | passed through verbatim | `Facebook`, type `social` |

The install referrer is **permanent**, so it is attributed to the **first session
only** (marked spent in AsyncStorage under `analytics_install_attributed`);
otherwise every mobile session ever would be credited to Play. Later events in
that session don't need it — the worker inherits the referrer from the session's
`session_start` (OpenPanel's automatic event — not our `session_started`). That is also why the guest event queue waits (max 2s) for the
attribution to resolve before flushing: the session's referrer is whatever its
first event carried.

## QA checklist

### Web

- Complete a program workout and confirm one `post_workout_action_viewed`.
- Share the workout card and confirm one `share_card_shared` with
  `share_type=workout`.
- Copy/share a referral invite and confirm `invite_sent`.
- Open the invite URL, register, and confirm `invite_landing_viewed` then
  `referral_converted`.
- Open `/referrals` and confirm one `referral_status_viewed` with a
  `referral_count` matching the list and a `pending_rewards` count matching the
  rows badged as pending.
- Open a challenge, join it, complete a contributing workout, and confirm
  `challenge_viewed`, `challenge_joined`, and `challenge_progress_updated`.
- Create, join, start, finish, and share a race; confirm the canonical `race_*`
  events and that **no** `battle_*` event is emitted by the race flow. Confirm
  `race_joined` and `race_started` fire **once** per action, not twice, and that
  finishing emits `race_participant_finished` (not `race_finished`).
- Start a program workout, log a set, and leave with the close button; confirm
  one `session_exited` with `program_id`, `phase`, `sets_logged` and
  `completion_pct`, and **no** `workout_abandoned`.
- Start a workout, log sets, finish it, and then close the tab from the
  celebration panel; confirm one `workout_completed` and **no**
  `workout_abandoned` — this pairing used to emit both.
- Start a workout and close the tab mid-set; confirm exactly one
  `workout_abandoned` with `reason=page_closed` (not two, even though both
  `beforeunload` and `pagehide` fire).
- Start a workout, leave it open, then start a different day; confirm one
  `workout_abandoned` with `reason=replaced` carrying the **first** workout's
  key and set count.
- Open the workout page and pick a day without starting it; confirm one
  `workout_day_viewed` with `program_id`, `phase` and `exercise_count`. Pick a
  second day and confirm a second event; re-render the page without changing day
  and confirm **no** third.
- Pick a circuit day and confirm **no** `workout_day_viewed` (circuit days have
  their own cycle).
- Log the first set of a workout and confirm one `set_logged` with
  `sets_logged: 1` — not `0` — and a `completion_pct` consistent with it.
- Log the last set of an exercise and confirm one `set_logged` **and** one
  `exercise_completed` with `exercise_index`/`exercise_total`.
- Let a rest timer run out and confirm **no** `rest_skipped`; then skip one with
  the button and one with a swipe, confirming one event each with
  `seconds_remaining`.
- Skip the warm-up twice (if reachable) and confirm exactly one
  `warmup_skipped`; skip the cool-down and then "skip the rest", confirming
  exactly one `cooldown_skipped` with `scope=full`.
- Create a race and confirm `race_created` fires **once**, carrying
  `target_distance_km`/`target_duration_seconds`/`has_route`.
- Open `/feed`, react to a post, remove that reaction, and comment; confirm
  `feed_viewed`, two `feed_reaction_toggled` with `result=added` then
  `removed`, and one `feed_comment_added` whose properties contain **no**
  comment text.
- Open `/progress`, `/calendar`, an exercise detail, the exercise list and a
  program detail; confirm one view event each with its ids.
- Open `/auth`, submit a wrong password, then a correct one; confirm
  `auth_viewed`, `login_started` + `login_failed` (with `status`, **no**
  `message`), then `login_started` + `login_completed`.
- Register a new account and confirm `signup_started` → `signup_completed` →
  `onboarding_started` → `onboarding_completed`.
- Save a program in the web editor and confirm one `program_editor_saved` with
  `is_new` matching whether it was new.
- Confirm `op.identify` on web now carries `platform: web` in the profile
  properties.

### Mobile

- Complete and share a workout while online and confirm the two workout events
  (the share button on the celebration screen emits `share_card_shared` too),
  including `workout_id`, `platform`, and the classified `result`.
- Share from workout history, PR, streak, cardio, nutrition, and progress-photo
  surfaces; confirm one event per invocation and the expected `share_type`.
- On iOS native fallback, dismiss the sheet and confirm no event. Disable an
  available target or force a native failure, retry, and confirm only the retry
  emits. Android and `expo-sharing` image paths report `result=opened` because
  their APIs cannot distinguish delivery from dismissal.
- Repeat the share flow while offline, reconnect, and confirm buffered delivery.
- Acquisition attribution (#746): install a fresh build **from Play** (a
  sideloaded APK has no install referrer) and confirm the OpenPanel Refs tab
  shows `play.google.com` with a favicon — never a raw `utm_source=…` string —
  and that Source/Medium fill in. Kill and reopen the app 30+ minutes later and
  confirm the new session is *not* attributed again.
- Open the challenges list, join a challenge, complete a contributing workout,
  and confirm the challenge events.
- Select a program, complete every non-rest day in one phase (including any
  cardio day), and confirm one `program_milestone_completed`. Switching to a
  second program must not emit its milestone until that program's own days are
  done.
- Create, join, start, finish, and share a race; confirm the canonical `race_*`
  events after the mobile buffer flushes.
- Create a circuit battle, share the invite, join it from a second account, start
  it, and finish it; confirm `battle_created`, `battle_joined`, `battle_started`
  and `battle_completed`, each exactly once, and confirm no `battle_shared`
  payload carries the raw invite token.
- On that finished battle, open the results screen and confirm one
  `battle_results_viewed` per account that opens it. Share the result card and
  confirm one `battle_shared` with `share_type=result_card` alongside one
  `share_card_shared` with `card_type=battle_result`; cancel a share and confirm
  neither is emitted.
- Tap Revancha twice in quick succession and confirm exactly one
  `battle_rematch_created`, one new battle, and that the other account gets the
  rematch push. Confirm the old invite link no longer opens anything.
- Open an `/invite/<code>` link while logged out and confirm one
  `invite_landing_viewed` before the signup screen appears.
- Open Profile → Referidos and confirm one `referral_status_viewed`; copy and
  share the link and confirm one `invite_sent` per invocation with
  `surface=referrals` and `source=referral_status`.
- Tap a referral push notification and confirm it lands on the referrals screen
  rather than the friends list.
- Open a challenge detail and then a race detail; confirm the `screen_view`
  names are `/challenges/[id]` and `/races/[id]` — the pattern, not the id — and
  that the resolved route arrives in `path`.
- Start a program workout, leave it open, and start a different day; confirm one
  `workout_abandoned` with `reason=replaced`. This is the abandonment signal that
  did not exist at all on mobile before v4.
- Start a workout, force-quit the app, and reopen it more than 24 h later;
  confirm one `workout_abandoned` with `reason=expired` and a
  `duration_seconds` that matches the workout, not the elapsed 24 h.
- Complete a workout on mobile and confirm one `workout_completed` carrying
  `program_id`, `phase`, `platform=mobile` and `sets_logged`.

Added in v5 (all mobile, all previously unmeasured):

- Tap a push notification with the app closed, and again with it open; confirm
  one `notification_clicked` each, with `source=cold_start` then `source=tap`.
- Open the home screen on a training day and confirm one `workout_day_viewed`;
  complete that day and reopen the screen, confirming `already_done: true`.
- Run a full session: confirm `set_logged` per set, `exercise_completed` on each
  exercise's last set, `rest_skipped` only when the rest is cut by hand, and
  `warmup_skipped`/`cooldown_skipped` at most once each.
- Create a race and confirm `race_created` fires **once**, not twice.
- Open the leaderboard, a cardio detail, the exercise list, an exercise, a
  program and the history tab; confirm one view event each.
- Search the exercise catalogue and confirm a single `exercise_searched` about
  1.5 s after typing stops, with `result_count`.
- Open a past session from the history tab and confirm one
  `session_detail_viewed`.
- Open the social tab, react, un-react and comment; confirm the three feed
  events and that no comment text appears in any property.
- Reach a streak milestone and dismiss the notice; confirm one
  `streak_milestone` with `weeks` equal to the milestone (`days` before #801).
- Open the login screen, fail a login, then cancel the Google dialog; confirm
  `auth_viewed`, `login_started` + `login_failed`, and that the cancellation
  emits **no** `login_failed`.
- Force a handled error and confirm one `page_error` alongside the Sentry event.
- Confirm `screen_view` still reports route patterns (v4) and that the new view
  events do not double-count alongside them.

## Privacy review

The canonical helper only normalizes and versions the properties supplied by a
caller; it is not a general-purpose PII scrubber. Before adding a property,
verify that it is a stable identifier or low-cardinality product metadata.
Never pass notes, meal descriptions, health measurements, profile text,
coordinates, or raw URLs containing user data.

Three v5 decisions worth recording, because each one had a tempting property
right next to it:

- `set_logged` carries the exercise id and the set number, **not** the set's
  note — that field is free user text.
- `feed_comment_added` carries the comment's *length*, **not** its text.
- `login_failed` / `signup_failed` carry the HTTP `status`, **not** the error
  message: PocketBase's auth errors can quote the email address back.
