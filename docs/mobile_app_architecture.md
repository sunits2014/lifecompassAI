# LifeCompass Mobile Architecture (Flutter)

## 1. Scope

This document describes how to build LifeCompass for **Android and iOS from one Flutter codebase**,
written in Dart.

Flutter was chosen over separate native apps because the app is a thin client of the API, one developer
would otherwise build every screen twice, and no planned feature needs deep platform integration.
Revisit the choice if widgets, on-device processing or other heavy platform features become important.

The backend stays the same: the app is a client of `platform-api`. Backend internals are described
in the [platform architecture](web-app-architecture.md) and are not repeated here.

Everything about the mobile apps here is a **proposal**. No mobile code exists yet.

## 2. Starting Point

| Area | State today |
|---|---|
| `platform-api` | `GET /api/health` only |
| Domain, question and answer endpoints | Not implemented |
| Answer generation behind the API | Not implemented |
| Authentication and user accounts | Not implemented or planned |

Apart from the home screen and a connectivity check, every mobile feature depends on endpoints that
have to be built first (see [section 9](#9-backend-dependencies)).

## 3. System Context

```mermaid
flowchart LR
    App[app-mobile<br/>Flutter / Dart] --> Android[Android build]
    App --> iOS[iOS build]
    Android -->|HTTPS| API[platform-api]
    iOS -->|HTTPS| API
```

Boundaries for the mobile app:

- It calls only `platform-api`, never any service or data store behind it.
- No provider keys, database credentials or prompts are shipped in the app binary.
- Retrieval, generation, citation selection and the decision to decline stay on the server.
- Domains are configuration. The app does not contain three separate flows for three domains.

## 4. Shared Mobile Design

Android and iOS share the design and the Dart code. Only the platform setup in section 6 differs.

### 4.1 Layers

```mermaid
flowchart TB
    UI[UI<br/>screens and components] --> VM[Presentation<br/>notifiers and UI state]
    VM --> Repo[Data<br/>repositories]
    Repo --> Net[Remote<br/>platform-api client]
    Repo --> Local[Local<br/>database and preferences]
```

- **UI** renders state and sends user events. It holds no business rules.
- **Presentation** owns one immutable state value per screen.
- **Data** repositories hide whether a value came from the network or from the device.
- A separate domain or use-case layer is **not** added at first. This follows the project principle:
  add an abstraction only after two implementations need it.

### 4.2 Screens

| Screen | Purpose | Needs from backend | Slice |
|---|---|---|---|
| Home | Question input, three topic shortcuts, recent answers, trust note | None for layout | 1 |
| Answer | Answer text, citations, limitations, verify-with-official-source reminder | Question and answer | 2 |
| Source detail | Title, publisher, passage, jurisdiction, effective date, link | Citation metadata | 2 |
| History | Previous questions on this device | None (local) | 3 |
| Settings | Country or jurisdiction, clear history, privacy, about | Domain configuration | 3 |

Source administration and ingestion job status are operator tasks and are out of scope for mobile.

### 4.3 Answer states

The app must model these as distinct states:

| State | What the user sees |
|---|---|
| Idle | Input and topic shortcuts |
| Submitting | Progress while the question is sent |
| Pending | The question was accepted and the answer is being prepared. The user can leave and come back |
| Answered | Answer with citations |
| Insufficient evidence | A clear statement that no supported answer was found. This is a normal result, not an error |
| Invalid request | Field-level message |
| Offline | Saved answers remain readable; asking is disabled |
| Busy | The service cannot accept the question now (`429` or `503`); retry after the indicated delay |
| Failed | The answer could not be produced, or the service failed. Safe message and a retry action |

### 4.4 API contract

**Existing:**

```http
GET /api/health
```

```json
{ "status": "OK", "service": "platform-api" }
```

**Planned.** None are implemented, and the field names below are proposals:

```http
GET  /api/domains
POST /api/questions
GET  /api/answers/{answerId}
```

| Request | Result |
|---|---|
| `POST /api/questions`, answer already available | `200 OK` with the answer |
| `POST /api/questions`, answer needs preparing | `202 Accepted` with an answer ID |
| `POST /api/questions`, service cannot accept work | `503` with `Retry-After` |
| `GET /api/answers/{answerId}` | Status `PENDING`, `ANSWERED`, `INSUFFICIENT_EVIDENCE` or `FAILED` |

Example request:

```json
{
  "domainId": "scam",
  "question": "Is this job offer legitimate?",
  "context": { "country": "IN" }
}
```

Example pending response (`202 Accepted`):

```json
{ "answerId": "a1b2", "status": "PENDING" }
```

Example completed response:

```json
{
  "answerId": "a1b2",
  "status": "ANSWERED",
  "answer": "Several warning signs are present [1].",
  "citations": [
    {
      "marker": 1,
      "title": "Advisory on job offer fraud",
      "publisher": "Example authority",
      "url": "https://example.org/advisory",
      "passage": "...",
      "jurisdiction": "IN",
      "effectiveDate": "2026-01-15"
    }
  ],
  "createdAt": "2026-12-05T10:00:00Z"
}
```

- Clients must handle both an immediate answer and a pending one.
- Errors use one body shape. Spring's Problem Details (RFC 9457) is a suitable choice.
- The domain ids are `skill`, `scam` and `service`.
- Publish an OpenAPI description from `platform-api` and treat it as the source of truth for the
  app's Dart models.

**Compatibility.** Users do not all update installed apps at once. After the first
release, make only additive changes, have clients ignore unknown fields and handle unknown enum
values, and decide on a versioning scheme (for example `/api/v1`) before that release.

**Polling.** After a `202`, the app saves the answer ID and polls `GET /api/answers/{answerId}`.

- Poll only while the app is in the foreground, and resume when it returns or is relaunched.
- Start at about one second and back off to about ten.
- Stop on any status other than `PENDING`.
- After a few minutes, stop automatic polling and offer a manual check.
- A network error during polling does not mean the job failed. Keep the answer ID and try again.
- Leaving the screen stops polling. It does not cancel the job on the server.

**Retries.** `GET` requests can be retried automatically. Do not automatically retry
`POST /api/questions` unless the API accepts an idempotency key. Sharing of identical in-progress
questions on the server is not guaranteed, so it is not a substitute.

### 4.5 Local data

- Store question history and received answers, with their citations, on the device.
- Show when an answer was generated (`createdAt`), because advisories and procedures change. An
  already available answer can be older than the request that returned it.
- Save pending answer IDs so that polling survives the app being closed.
- Store preferences such as country and last selected domain separately from history.
- Do not queue questions while offline in the first release.
- Let the user delete history, and decide whether it is excluded from device cloud backup. Questions
  about possible scams may contain personal details.
- Deleting history on the device does not delete the server's job and answer records. The privacy
  text must say so until the backend offers deletion.

### 4.6 Design system

The app uses these LifeCompass brand values:

| Token | Value |
|---|---|
| Ink | `#151b22` |
| Muted text | `#59616b` |
| Teal (primary) | `#087f70` |
| Teal pressed | `#066c60` |
| Border | `#d4dbe1` |
| Surface | `#f4f6f6` |
| Raised surface | `#ffffff` |
| Warning icon and background | `#a45b16` on `#fff0dc` |
| Service icon and background | `#376b91` on `#e8f1f8` |
| Success icon background | `#e3f2ee` |
| Radius: control, search, card | 8, 10, 12 |

- Font: DM Sans, bundled as an app asset rather than downloaded at runtime.
- Icons: Iconoir SVGs; confirm the licence notice requirements.
- Layout: single column, with stacked topic cards and the icon on the left.
- Ship light mode first. A dark palette is not yet designed.
- Home copy:
  - Heading: "What can we help you with today?"
  - Tagline: "Clear answers, with trusted sources."
  - Topics: "Learn a skill", "Check for a scam", "Find a public service"
  - Trust note: "We show the sources behind each answer."
  - Footer: "For guidance only. Check official sources for important decisions."

### 4.7 Security and privacy

- HTTPS only in release builds. Enforce this in Dart by rejecting any other base URL, because Dart's
  own networking does not necessarily apply the Android or iOS cleartext rules.
- Treat answer text and source passages as untrusted. Render plain text or a restricted Markdown
  subset, with no HTML and no web view.
- Open citation links in the system browser surface and allow only `https` URLs. Show the domain
  before the user leaves, which matters most for scam-related content.
- Do not log question text, answers or request bodies in release builds.
- Answer IDs must be hard to guess, since anonymous clients use them to fetch answers.
- A secret embedded in an app can be extracted, so an API key in the binary is not authentication.
- Before any public release, the backend needs rate limiting and input size limits, and a decision on
  user accounts. If accounts are added, keep tokens in `flutter_secure_storage`, which uses Android
  Keystore-backed storage and the iOS Keychain. App attestation (Play Integrity, App Attest) can be added to reduce abuse.

### 4.8 Accessibility

Support TalkBack and VoiceOver, system font scaling, minimum touch targets (48 dp on Android,
44 pt on iOS) and sufficient contrast. Citation markers must be reachable by a screen reader, and no
state may be shown by colour alone. Use Flutter's `Semantics` where the default labels are not enough,
and test on both platforms.

## 5. Flutter App

### 5.1 Technology

| Concern | Choice |
|---|---|
| Framework | Flutter, current stable channel, with Dart 3 |
| UI | Material 3 widgets, themed with the tokens above, with adaptive controls where iOS differs |
| Architecture | MVVM with unidirectional data flow |
| State and dependency injection | Riverpod |
| Navigation | `go_router` |
| Networking | `dio` |
| Models | `json_serializable` |
| Local data | `drift` (SQLite) for history; `shared_preferences` for preferences |
| Links | `url_launcher`, opening in the in-app browser view |
| Icons | `flutter_svg` |
| Tests | `flutter_test` for logic and widgets; `integration_test` for flows |

Package versions are pinned by committing `pubspec.lock`. Check that each package is still maintained
before adding it.

### 5.2 Structure

Start with one package, organized by feature.

```text
app-mobile/
  lib/
    main.dart
    app/            # app widget, router, configuration
    theme/
    features/home/
    features/answer/
    features/history/
    features/settings/
    data/remote/
    data/local/
    data/repository/
  assets/           # fonts and icons
  test/
  integration_test/
  android/
  ios/
```

### 5.3 Screen pattern

```dart
sealed class AnswerState {
  const AnswerState();
}

class Submitting extends AnswerState {
  const Submitting();
}

class Pending extends AnswerState {
  const Pending(this.answerId);
  final String answerId;
}

class Answered extends AnswerState {
  const Answered(this.answer);
  final Answer answer;
}

class InsufficientEvidence extends AnswerState {
  const InsufficientEvidence();
}

class Offline extends AnswerState {
  const Offline();
}

class Busy extends AnswerState {
  const Busy(this.retryAfter);
  final Duration? retryAfter;
}

class Failed extends AnswerState {
  const Failed(this.message);
  final String message;
}
```

A Riverpod notifier calls the repository and exposes this state. Widgets render it with an exhaustive
`switch`, so the compiler reports any state that a screen forgets.

### 5.4 Lifecycle and polling

- The notifier owns the polling timer and cancels it when disposed.
- Use `AppLifecycleListener` to stop polling in the background and resume it in the foreground.
- The operating system can end the app at any time. Save the answer ID in the local database as soon as
  the `202` arrives, and resume pending answers at startup.
- A cancelled request is neither success nor failure.

## 6. Platform Setup

One codebase still needs configuration, signing and testing on each platform.

| Concern | Android | iOS |
|---|---|---|
| Build machine | Windows PC with Android Studio and the Flutter SDK | Mac with Xcode and the Flutter SDK |
| Minimum version | Android 8.0 (API 26) | iOS 15, or Flutter's minimum if higher |
| Store target | The target API level Google Play currently requires | The Xcode and SDK version the App Store currently requires |
| Signing | Upload key, kept out of Git | Apple Developer Program certificates and profiles |
| Distribution | Google Play internal testing | TestFlight |

- Pass the API base URL at build time with `--dart-define-from-file`, one file per environment. These
  values are readable in the shipped app, so they must not hold secrets.
- Android: add the `INTERNET` permission to the main manifest. The Flutter template adds it only for
  debug and profile builds.
- iOS: add a local network usage description for development against a LAN address, and keep
  development-only exceptions out of release builds.
- iOS: complete the privacy manifest and App Store privacy details, including what plugins collect.
- Use the same Flutter version on the PC and the Mac.
- Run `flutter doctor` on both machines to confirm the toolchain.

## 7. Local Development

Start the database and `platform-api` as described in the [README](../README.md), then use:

| Where the app runs | Base URL |
|---|---|
| Android emulator | `http://10.0.2.2:8080` |
| iOS simulator on the same Mac as the API | `http://localhost:8080` |
| iOS simulator with the API on another machine | `http://<LAN-IP>:8080` |
| Physical device | `http://<LAN-IP>:8080` |

For LAN access, the host firewall must allow port 8080, and this should only be done on a trusted
network.

[application.properties](../platform-api/src/main/resources/application.properties) contains a fixed
database port (`60846`), while Docker Compose assigns a random one. Set `SPRING_DATASOURCE_URL` as the
README shows, or the API will not connect on another machine.

Until real endpoints exist, build screens against fake repositories or a mock server that returns the
agreed examples.

## 8. Work Plan

Relative size: S (days), M (one to two weeks), L (more than two weeks). These are rough guides for
one developer, including time to learn Dart and Flutter, and are not commitments.

| Slice | Work | Size | Depends on | Done when |
|---|---|---|---|---|
| 0. Foundation | Project setup, theme, fonts, icons, environment files, CI build and tests for both platforms | M | Nothing | Debug builds run on Android and iOS and show the theme |
| 1. Home and connectivity | Home screen, topic shortcuts, input validation, health check | S | Existing `/api/health` | The app reaches the local API and shows the home content |
| 2. Ask and cite | API client, answer screen, all answer states, polling, source detail | L | Question and answer endpoints with citations | One domain returns a cited answer end to end |
| 3. History and settings | Local storage, offline reading, country selection, delete history | M | Domain endpoint | Saved answers open without a network |
| 4. Three domains | Domain-driven context fields and filters | M | Scam and CitizenGuide filtering | All three domains work from configuration |
| 5. Release readiness | Accessibility pass, security review, crash reporting, store listings, beta testing | M | Public HTTPS deployment, rate limiting, privacy policy | Builds pass internal testing and TestFlight |

Build polling in slice 2, even if the first backend answers immediately, so that a later change in how
the backend processes questions needs no app update.

Develop mainly on the Windows PC with Android, and check each slice on iOS before calling it done, so
that platform differences do not pile up.

**Store review.** Check the current Google Play and App Store rules before slice 5. In particular,
expect requirements for reporting objectionable AI-generated content, for disclosing and getting
consent before sending user data to a third-party AI provider, and for account deletion if accounts
are added. Content reporting needs a backend endpoint.

## 9. Backend Dependencies

These are the things the app needs from `platform-api`. How the backend provides them is covered in
the [platform architecture](web-app-architecture.md).

| Item | Needed by | Already planned |
|---|---|---|
| Domain, question and answer endpoints | Slices 2 and 3 | Yes |
| Cited answers and an insufficient-evidence result | Slice 2 | Yes |
| Pending and answered states | Slice 2 | Yes |
| Consistent error body | Slice 2 | Yes |
| OpenAPI description | Slice 2 | No |
| API versioning and compatibility rule | Before first release | No |
| Public HTTPS deployment | Slice 5 | No |
| Rate limiting and input size limits | Slice 5 | Yes |
| Authentication, if accounts are chosen | Slice 5 | No |
| Content reporting endpoint | Slice 5 | No |

## 10. Open Decisions

| Decision | Suggested default | Decide by |
|---|---|---|
| Anonymous use or user accounts | Anonymous, history kept on the device | Slice 2 |
| Push notification when a pending answer is ready | No; polling only | After release |
| API versioning scheme | `/api/v1` | Before first release |
| Dark mode | Light only at first | Slice 5 |
| Push notifications for new scam advisories | Out of scope | After release |
