# Engagement, Community & Referral Growth Roadmap

Status: idea phase → issue-ready roadmap  
Goal: reach the first 1,000 users through retention, sharing, challenges, and community.  
Payments: intentionally out of scope for now.

## 1. Product strategy

The growth loop should be:

```text
Complete workout
  → feel progress
  → share result
  → invite a friend
  → join a challenge/program
  → return to compare progress
```

Keep the experience free and beginner-friendly. Do not add more broad fitness features unless they strengthen this loop.

### Product language

| Concept | Meaning | Example |
|---|---|---|
| Program | Guided training journey | First Pull-up — 4 weeks |
| Challenge | A measurable social goal | Complete 12 workouts this month |
| Battle | A live competition with friends | Most push-ups in 5 minutes |
| Referral | A user brings another user | Invite a park training partner |

## 2. Existing foundations

The codebase already has most of the building blocks:

- Workout completion screen with a share card: `apps/mobile/src/components/SessionView.tsx`
- Web referral prompt after the third workout: `apps/web/src/components/ReferralPrompt.tsx`
- Workout, PR, streak, cardio, nutrition, race, and progress share cards
- Challenge creation, participants, leaderboards, and express daily challenges
- Race lobby, ready state, countdown, realtime leaderboard, map, and results
- OpenPanel facade: `packages/core/lib/analytics.ts`
- Existing referral attribution and referral points

Known gaps to turn into issues:

- Mobile does not have the web referral prompt parity.
- Mobile completion sharing should consistently emit `share_card_shared`.
- Current `most_pushups` / `most_pullups` scoring is PR-based, not cumulative.
- Cardio distance is not yet a challenge metric.
- Nutrition and sleep challenges need a separate daily-completion model.
- Live strength/circuit battles need participant/session records; races cannot be stretched to cover every score type.

## 3. Phase 0 — Measurement first

Objective: know whether the growth loop works before adding complexity.

### Issue: Add the growth funnel event taxonomy

Priority: P0  
Labels: `growth`, `analytics`

Track these events through the existing `op.track()` facade:

```text
post_workout_prompt_viewed
post_workout_cta_clicked
share_card_shared
invite_prompt_viewed
invite_sent
invite_landing_viewed
signup_from_invite
first_workout_from_invite
third_workout_from_invite
challenge_created
challenge_shared
challenge_joined
challenge_progress_viewed
challenge_completed
program_joined
program_week_completed
```

Common properties:

```text
surface: post_workout | challenge | program | profile
platform: mobile | web
workout_key
challenge_id
challenge_type
share_method: native | whatsapp | copy
session_count
participant_count
```

Do not send private meal details, health records, or message content to analytics.

### Issue: Create the OpenPanel growth dashboard

Priority: P0  
Labels: `growth`, `analytics`

Reports:

```text
Signup → onboarding → first workout → third workout
Workout completed → share card → invite sent
Invite sent → landing page → signup → first workout
Challenge joined → progress viewed → challenge completed
Program joined → week 1 completed → week 4 completed
```

Primary success metrics:

- 40% of signups complete a workout within 48 hours
- 25–30% complete a third workout
- 30%+ week-one retention
- 5%+ of active users send an invite
- At least one invited user completes a workout every week

## 4. Phase 1 — Post-workout growth loop

Objective: turn every completed workout into a possible share or invitation.

### Issue: Add the post-workout action panel

Priority: P0  
Labels: `growth`, `engagement`, `mobile`, `web`

After completion, show:

1. Workout result and celebration
2. `Compartir sesión` / `Share workout`
3. `Invitar a un amigo`
4. `Crear reto`
5. `Ver progreso`
6. `Repetir entrenamiento`

Use one main CTA. Do not stack multiple intrusive modals.

### Issue: Add mobile referral prompt parity

Priority: P0  
Labels: `growth`, `mobile`, `referrals`

Copy the existing web behavior:

- First show after workout 3
- Cooldown: 14 days
- WhatsApp, native share, and copy link
- Dismiss option
- Deep link to the app invite/challenge

Suggested message:

> ¿Con quién entrenas? Invítalo a superar tu resultado.

### Issue: Track completion sharing consistently

Priority: P0  
Labels: `analytics`, `mobile`, `web`

Verify every share surface emits:

```text
share_card_shared
```

Properties:

```text
card_type: workout | pr | streak | cardio | nutrition | progress | race
surface: completion | detail | milestone | feed | race_results
share_method: native | whatsapp | copy
```

## 5. Phase 2 — Beginner challenges

Objective: make joining easier than creating.

The default experience should be a library of ready-made challenges. Users should be able to join in one tap.

### Recommended challenge presets

#### Consistency challenges — first priority

- Start 7: complete 3 workouts this week
- Consistency 30: complete 12 workouts in 30 days
- Weekend Warrior: complete 2 sessions every weekend
- No Zero Weeks: complete at least 1 session each week for 4 weeks

These are beginner-safe and do not favor advanced athletes.

#### Skill progression challenges

- First pull-up: complete the pull-up progression sessions
- Handstand foundations: complete 10 handstand sessions
- L-sit builder: complete 8 core/hold sessions
- Push-up progression: complete 10 push-up sessions

#### Cumulative exercise challenges

- 100 push-ups per day
- 500 push-ups this month
- 100 pull-ups this month
- 20 minutes of L-sit holds this month

These need cumulative scoring. Current PR-based scoring is not sufficient.

#### Cardio challenges

- Run 10 km this week
- Complete 3 cardio sessions
- Walk or run 20 km this month
- Most distance in 20 minutes

These need a `cardio_distance` or `cardio_sessions` scoring metric.

#### Nutrition and recovery challenges — later

Avoid “eat this exact food every day.” Prefer habits:

- Log 3 meals on 5 days
- Hit protein goal 5 times this week
- Reach water goal 7 days
- Log sleep 5 nights

These require daily completion aggregation and should not be Phase 1.

### Issue: Add challenge preset library

Priority: P0  
Labels: `community`, `challenges`, `growth`

Add a beginner-first screen with 6–10 preset challenges. Each card shows:

- Title
- Duration
- Difficulty
- Goal
- Participant count
- One-tap `Join`
- `Invite friends` after joining

### Issue: Add active community challenge to Home

Priority: P1  
Labels: `community`, `mobile`, `web`

Show one featured challenge on the home screen:

- Current progress
- Days remaining
- Friends participating
- Continue button
- Invite button

Start with one featured challenge per week, not an empty marketplace of challenges.

### Issue: Add cumulative challenge metrics

Priority: P1  
Labels: `challenges`, `backend`, `analytics`

Support:

- Cumulative reps
- Cumulative hold seconds
- Weekly/cardio distance
- Number of completed sessions across strength, circuits, and cardio

Use server-derived records where possible instead of trusting a client-submitted score.

## 6. Phase 3 — Community programs

Objective: create recurring groups, not isolated challenges.

A community program is a shared cohort around one beginner outcome.

### First recommended program

## 30 Days of Calistenia — First Pull-up

Everyone receives:

- The same beginner program
- Weekly goals
- A weekly completion indicator
- Community progress bar
- Group feed
- Milestone share cards
- Final completion badge

Rank people by consistency and progress, not only strength.

Other programs:

- Calistenia desde cero
- Handstand foundations
- Strong core in 21 days
- Home training month
- Park training month

### Issue: Add community program enrollment

Priority: P1  
Labels: `community`, `programs`, `growth`

Requirements:

- Program has start/end dates
- User joins with one tap
- Program appears on Home
- Weekly progress is visible
- Program can link to an existing workout program

### Issue: Add program weekly milestones

Priority: P1  
Labels: `community`, `engagement`

Milestones:

- Week started
- Week completed
- Midpoint reached
- Final program completed

Each milestone can trigger a share card and optional invite prompt.

## 7. Phase 4 — Park battles / collaborative sessions

Objective: support friends training together in a park.

Use the existing race experience as the UX reference:

```text
Create battle
  → share QR/link
  → lobby
  → everyone taps READY
  → shared 3-2-1 countdown
  → live progress
  → results
  → share card
  → rematch
```

### First battle formats

Start with formats that are easy to score:

- Most push-ups in 5 minutes
- Most pull-ups in 10 minutes
- Most circuit rounds
- Longest total L-sit hold
- Most running distance in 20 minutes
- Same circuit, fastest completion
- Team goal: 500 push-ups together

Start with circuits first. The existing circuit system already knows exercises, rounds, and duration.

Do not start with automatic rep detection or form recognition.

### Issue: Design collaborative circuit battle MVP

Priority: P2  
Labels: `community`, `battles`, `mobile`, `backend`

Define:

- Host and participants
- Battle configuration snapshot
- Ready state
- Server-anchored start time
- Score update rules
- Finish rules
- Result ranking
- Rematch
- Share card

Keep the first MVP to 2–8 participants and one circuit format.

## 8. Referral system

Objective: reward successful invitations, not spam.

Referral funnel:

```text
Invite sent
  → invite link opened
  → signup completed
  → first workout completed
  → third workout completed
```

A referral should count as successful after the invited user completes the first workout. A stronger reward can wait until workout three.

### Rewards before payments exist

- Referral badge
- Points
- Special profile frame
- Challenge achievement
- Early access to community programs
- Monthly “founding athlete” recognition

Later, points can unlock premium time, but do not make that a dependency now.

### Issue: Improve referral reward explanation

Priority: P1  
Labels: `referrals`, `growth`, `UX`

Show:

- Who joined through the user
- Which invite is pending
- Who completed the first workout
- Points earned
- Next referral milestone

## 9. Recommended issue order

Create GitHub issues in this order:

1. Add growth event taxonomy
2. Create OpenPanel growth dashboard
3. Add post-workout action panel
4. Add mobile referral prompt parity
5. Track mobile share-card completion
6. Add beginner challenge presets
7. Add featured challenge to Home
8. Add cumulative challenge scoring
9. Add community program enrollment
10. Add weekly program milestones
11. Design collaborative circuit battle MVP
12. Improve referral reward visibility

Do not start the battle or nutrition work until the post-workout and beginner challenge loops are measured.

## 10. First success milestone

Launch one free recurring event:

> **30 Days of Calistenia — Complete 12 Workouts**

Target:

- 50 participants
- 20 completing at least 3 workouts
- 10 users inviting a friend
- 5 invited users completing a workout
- 30%+ week-one retention

If this works, repeat it monthly with new themes. If it does not, improve activation before building more community features.
