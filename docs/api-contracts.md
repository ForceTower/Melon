# Client/server contract boundary

The private `unes-backrooms` repository owns HTTP behavior. Melon contains native
Kotlin (Android) and Swift (iOS) consumers. There is no
`apps/api` service in this repository.

`contracts/v1/pilot.json` is a versioned synthetic example shared by the mock
server, Android module decoding tests and native Swift decoding/database tests. Its
`login`, `profile`, `onboarding`, `semester`, `messages` and `events` properties
are response **data**; HTTP adds `{ ok, message, data }` envelopes. The provider
keeps a matching example and verifies production serializers against it. Changes
to public wire shapes should update both copies and both pipelines in one task.
Provider checks are maintained in the private repository and do not require
credentials or a real university account.

`contracts/v1/messages.json` is a populated one-message inbox page (response
**data** for `GET /api/sync/messages`) used by the notification journeys and
decoded by Android. The provider does not yet verify a populated message against it.

`contracts/v1/enrollment.json` adds the live window, offers and complete desired
submission set. Provider tests exercise actual serializers and the service's
open/publish/close sequence, omission of removed sections, waitlist/toggle mapping,
error handling and audit records using synthetic dependencies. Android decodes the
same example and tests the real repository's HTTP body and error mapping. The
mock's named variants alter constraints or metadata to reproduce client failures;
they do not claim those invalid proposals are safe to submit to the real portal.

`contracts/v1/disciplines.json` holds two semester payloads (response **data**
for `GET /api/sync/semesters/{id}`): the pilot's current semester with grades,
a pending Prova Final and absences added, and a closed past semester. One past
discipline keeps 60 offer hours while its catalog row says 75, as happens when
the catalog changes after the semester: the provider writes both from the same
upstream workload, but the catalog row is overwritten by every later sync and
the offer is not. Clients count the offer's hours first. Another past
discipline failed for absences with no mean (`REPROVADO POR FALTA`), which the
CR counts as 0 over its hours. Android and Swift decode this example; the provider
does not yet verify against it.

`contracts/v1/transit.json` covers "Meu trajeto" (response **data** for
`GET /api/transit/network`, `GET /api/transit/stops/{id}/arrivals`,
`GET /api/transit/follow` and `GET`/`PUT`/`DELETE /api/transit/plan`, all
signed-in only): a route pair with travel-ordered stops, one arrival in each
state (`live`, `waiting`, `historical`), a follow payload and a saved plan.
Instants are ISO strings; clients format bands and never show seconds. The
server owns the saved plan: `PUT` replaces it whole (both directions always
sent, `null` removes one) and answers with the stop names it resolved, which
clients mirror locally. Swift decodes it in `TransitContractTests`; Android decodes
it in `TransitContractTest` (`apps/android/features/transit`), which also
round-trips the plan through the Android key-value mirror.

Its `liveActivity` section covers following a departure outside the app: the
iOS Live Activity and the Android ongoing notification. `register` is the body
of `POST /api/transit/live-activities` from iOS, sent when the student starts
the Live Activity and again whenever ActivityKit rotates its push token; a
missing `platform` means `ios`, and `vehicleId` may be omitted.
`registerAndroid` is the Android body: `platform: "android"` and no push token,
with an `activityId` the app makes up for its notification.
`DELETE /api/transit/live-activities/{id}` stops either. Each `content` entry is
what the backend pushes through FCM: the arrival states plus `passed` and
`ended`, which end the activity. iOS receives it as `aps.content-state`;
Android receives a data message with `kind: "transit_live_activity"`,
`activityId`, `event` (`update` or `end`), `content` (the same object as a JSON
string), `timestamp`, and `staleDate` or `dismissalDate`, all Unix seconds as
strings. ActivityKit decodes pushes with its own decoder, so the content's
instants are Unix seconds, not ISO strings. Swift decodes them in
`TransitContractTests` and Android in `TransitContractTest`, which also checks the
Android body; the backend's contract test serializes the same arrivals into
them.

`contracts/v1/connected-apps.json` covers "Assistentes de IA": its `list`
property is the response **data** for `GET /api/connected-apps` (signed-in
only), the AI assistants and other apps the student connected through the UNES
sign-in page and can still cut off. Each has the `name` the app gave when it
registered, `connectedAt`, `lastRefreshedAt` (`null` until its first token
refresh, so a rough signal of use rather than an exact one) and `scopes`:
`student:read`, plus any of `materials:write`, `profile:write` and
`personal:write` the student turned on. Clients count every scope other than
`student:read` as a permission, known or not, and treat a missing `scopes` as
empty. `DELETE /api/connected-apps/{id}` ends one connection at once and
answers 404 when there is no such live connection, which clients treat as
already removed. The provider's contract test builds the example from its own
grant rows.

Keep nullable fields distinct from missing required fields. Opaque IDs remain
strings, platform numeric IDs retain 64-bit capacity, and schedule weekdays stay
Sunday=0 through Saturday=6. Date-only semester boundaries differ from timestamped
events. Login refresh tokens rotate and must not be replayed.

Examples are human-authored, with reserved `example.invalid` email addresses,
obviously synthetic account names and nonfunctional tokens. Never copy production
student data, credentials, enrollment numbers, messages or raw incident payloads
into this public repository. Reduce an incident to the fields needed to reproduce
it and document the synthetic origin. Run `bun run check:fixtures`; its heuristic
scan supplements review and cannot prove that arbitrary prose is synthetic.

Decoding examples protect consumer compatibility, and provider serializer checks
protect the produced shape. Neither exercises a live deployment, authentication
infrastructure, upstream data collection, or a real enrollment submission. Staging
checks need a separate isolated account and cleanup policy.

## Connect requests

The UNES sign-in page that AI assistants open can show a QR code. A signed-in
phone approves it, so the student doesn't type a passkey or password on the
computer. OAuth doesn't change for the assistant: once the phone approves, the page
finishes the authorization-code flow as the password flow does. The QR holds
`https://unes.forcetower.dev/oauth/connect/{code}` ([deeplinks](deeplinks.md)), where
`code` is 48 random bytes in unpadded base64url (64 characters): unguessable, single-use, and
replaced every two minutes until scanned. `contracts/v1/connect-requests.json`
holds both bodies and the `claim` response **data**.

| Endpoint | Session | Body | `data` |
| --- | --- | --- | --- |
| `POST /api/connect-requests/claim` | Bearer | `{ "code" }`, as read from the link | The request: `id`, `client` (`name`, `redirectHost`), the `scopes` the student can grant, `device` (`browser` and `os`, each nullable), `city` (`null` when unknown) and `expiresAt`. 404 when the code is unknown, expired or used; 409 when another account claimed it; 429 past the per-account limit. The same account claiming again gets the same request. |
| `POST /api/connect-requests/{id}/approve` | Bearer, the claiming account | `{ "scopes" }`: `student:read` plus the optional scopes the student turned on | `null`; 404 when the request expired or another account claimed it; 400 when a scope wasn't offered. |
| `POST /api/connect-requests/{id}/deny` | Bearer, the claiming account | None | `null`; 404 as above. |

The code travels in a body, never in an API path, which keeps it out of access
logs; the server stores only its hash. A claim binds the request to one account,
and the sign-in page then shows who scanned it, with a way to cancel and get a new
code. Only the browser that showed the code can finish, so someone else who reads
it gets nothing of the student's. The page's own create, status and cancel
endpoints are internal to the backend.

`client.name` is whatever the assistant registered with, so clients put
`redirectHost` first. They offer only the optional scopes they can describe
(`materials:write`, `profile:write`, `personal:write`), all off by default, and
always send `student:read`. An approval creates a connection like any other: it
appears in `GET /api/connected-apps`, and `DELETE` ends it. Android
`ConnectRequestsContractTest` and Swift `ConnectRequestsContractTests` decode the
example, and the mock server answers all three endpoints.

## Companion sessions

The Apple Watch holds a session of its own: it can't reuse the phone's, because
refresh tokens rotate on use and two devices sharing a pair would strand each
other. The signed-in phone mints it one.

| Endpoint | Session | Body | `data` |
| --- | --- | --- | --- |
| `POST /api/auth/companion-session` | Bearer | `{ "refreshToken", "machineId"? }`, where `refreshToken` is the caller's current one and `machineId` is the watch's install id. | The `api/auth/login` login response for a new, independent session; 403 when the refresh token doesn't belong to the caller's live session; 429 past 10 mints per user an hour. |

Requiring the refresh token as well as the access token stops a leaked access
token from minting sessions that outlive it. A mismatch answers 403 rather than
401 because clients answer 401 by rotating their own pair.

The phone's WatchConnectivity application context carries `userId` while it is
signed in, alongside the `snapshot`. When the watch has no session, its session
belongs to another user, or its refresh has failed for good, it sends
`{ "requestSession": true, "machineId" }`. The phone mints a session and queues it
to the watch as `{ "session" }` through `transferUserInfo`. The watch keeps it
only if it belongs to the `userId` in the latest context. It saves the session
in its own Keychain and clears it once a context arrives without `userId`. The
phone cancels queued session transfers when it signs out or when a newer mint
replaces them. Swift `CompanionSessionTests` and `WatchSessionHandoffTests` cover
the request and the watch's decisions. The backend's route test covers the
endpoint, and the mock server answers it.

With that session the watch fetches for itself, into a mirror database of its own:
`GET /api/sync/semesters`, `GET /api/sync/semesters/{id}` and
`GET /api/sync/messages`. It does so when it comes to the foreground with a snapshot
older than 15 minutes, and when a tapped message isn't in the snapshot yet. The
phone keeps pushing its `snapshot`, and the watch merges the two: the semester and
the inbox each keep whichever side fetched them last. A context with another
`userId` replaces the watch's snapshot and wipes its mirror. Swift `WatchSyncTests`
cover the merge, the account change and the fetch.

The Wear OS app holds a session of its own the same way, over the Wearable Data
Layer (`core/companion` names the paths and payloads). The phone keeps a
`/melon/account` data item with `{ "userId" }`, null once it signs out, and declares
the `melon_phone` capability. The watch asks with a request to
`/melon/companion-session` carrying `{ "machineId" }`, and the phone answers in the
same round trip with `{ "session" }`: the login response, or null when it is signed
out or the mint failed. Nothing queues the token, so it only ever reaches the watch
that asked. The watch asks when it has no session, when its session belongs to
another user, or when its refresh has failed for good. After an answer without a
session it waits five minutes, unless the phone's account changes in the meantime: a
watch opened before the phone signs in is asked again as soon as it does. It drops a
session minted for an account the phone has since left, and signs out, wiping its
mirror, once the account item carries no `userId` or names another user. When no
node declares `melon_phone`, the watch addresses its paired phone directly, so a
phone build without the capability still answers.

Each app's capability is the `android_wear_capabilities` string array, which Play
services reads by name. Release resource shrinking would drop it, so each app keeps
it with `res/raw/wear_capabilities_keep.xml` (the shrinker ignores `tools:keep` in
`values/`), and `android:check` fails when a release APK lacks it.

Signed out, the watch's Hoje offers "Abrir no celular", which opens `unes://home` on
the phone through `RemoteActivityHelper`, or the app's Play Store page there when the
phone doesn't have UNES.

The watch app declares the `melon_watch` capability in turn. A phone with a
connected watch that lacks it offers the watch app on Início: a sheet the first
time, then a card until it is dismissed or the app is installed. Installing opens
the app's Play Store page on the watch through `RemoteActivityHelper`. Android
`WatchAppPromptViewModelTest` covers when each shows.

The Wear OS watch has no snapshot from the phone: its mirror database is the only
store, and its screens, tiles and complications observe it. It fetches
`GET /api/sync/semesters`, `GET /api/sync/semesters/{id}` for the running semester
and `GET /api/sync/messages` when it comes to the foreground with a mirror older
than 15 minutes, right after it receives a session, and when an opened message is
not mirrored yet. The phone also tells it when to fetch, through two data items
under `/melon/nudge`: `mirror` carries a revision of the phone's mirror (the server's
last sync and the head of the inbox) and changes five seconds after that settles;
`push` carries the receipt time of a push with a `kind`. Either change makes the
watch fetch at once, in a WorkManager job that waits for a connection. A push that
reaches the phone in the background with a `notification` payload is drawn by the
FCM SDK and wakes neither app, so the watch also fetches hourly when its mirror is
stale. Read receipts, mark-all-read and stars go to the API with the
watch's own session, like on the phone. Android `CompanionSessionTest` covers the
mint request, `WatchSessionHandoffTest` the watch's decisions, `WatchSyncTest`
the account change, the cooldown and the fetch, and `WearNudgeTest` the revision.

The watch reports the secret app icons it unlocks in a data item of its own,
`/melon/unlocks`, carrying `{ "appIcons" }` with the names the API stores (below).
The phone hears it change through `WearLinkService` and reads the stored item again
at every app start, so a report made before the phone could listen still arrives.
It unlocks the secret icons it has art for and ignores every other name; a repeated
report changes nothing. Android `WatchUnlockReportsTest` covers what a report
unlocks.

## Unlocked app icons

The account remembers which secret app icons it has found, so a find on one device
unlocks the icon on the others.

| Endpoint | Session | Body | `data` |
| --- | --- | --- | --- |
| `GET /api/sync/profile` | Bearer | — | `settings.unlockedAppIcons`: the icon names. Absent from a deploy that predates the field, which clients read as "unknown", not "none". |
| `PATCH /api/me/settings` | Bearer | `{ "unlockedAppIcons": [...] }`: every name the client knows, sorted. Never a delta. | `{ "settings" }`, the stored row, with the same optional `unlockedAppIcons`. |

Names are shared by both apps: `NowShip` (the watch's hidden game) on both, plus
`BaseSans` and `Paper` on iOS only. `Aurora`, the default icon, is not a secret and
is never sent.

Android keeps the names in a device-level store (`AppIconUnlockStore`), not in the
per-account mirror row: a find outlives a sign-out and can precede a sign-in. Names
the server reports, in the profile or in any settings answer, are added to it and
unlock without an announcement; names this build has no icon for are kept and sent
back, never dropped. A list from the server never removes a name. When the device
holds a name the server's last answer lacked, the phone sends the whole set. A send
that fails leaves the set as it was and is repeated at the next app start, sign-in
or unlock; an accepted send whose answer omits the field counts as stored. The
client sends everything it knows each time, so the request reads the same whether
the server replaces its list or merges into it. `AppIconUnlockStoreTest`,
`AppIconUnlockRepositoryTest`, `ProfileAppIconUnlocksTest` and
`AppIconUnlockSyncTest` cover the merge, the send and when it is repeated.

A find made on this device is announced once, in a sheet over the signed-in shell
that offers to use the icon; it counts as announced only when the sheet is
answered. Choosing an icon enables its launcher alias and disables the others. The
default alias is `dev.forcetower.unes.MainActivity`, the name the activity had
before it became `MelonActivity`, so a home screen that pinned the app keeps its
shortcut.

## Restore keys

Android restore keys (Google Play's restore-credentials requirement) are WebAuthn
credentials kept in Block Store, which carries them to a new device through a
device-to-device transfer or an end-to-end encrypted cloud backup. Unlike the
passkey endpoints, whose flat verify bodies iOS shares, they speak the standard W3C
WebAuthn JSON that Credential Manager consumes and produces: the client hands the
server's options to Credential Manager verbatim and forwards its response JSON
without parsing it, leaving validation to the server. Every response has the usual
envelope. Native iOS has no counterpart.

| Endpoint | Session | Body | `data` |
| --- | --- | --- | --- |
| `POST /api/restore-key/register/options` | Bearer | None | A `PublicKeyCredentialCreationOptionsJSON`, which clients pass to `CreateRestoreCredentialRequest` verbatim. |
| `POST /api/restore-key/register/verify` | Bearer | `{ "response": … }`, where `response` is the `RegistrationResponseJSON` from `CreateRestoreCredentialResponse.responseJson`, unmodified. | `null`; 400 when verification fails. |
| `POST /api/restore-key/authenticate/options` | None | `{}` | `{ options, sessionId }`; `options` is a `PublicKeyCredentialRequestOptionsJSON` with empty `allowCredentials` and `userVerification: "discouraged"`, which clients pass to `GetRestoreCredentialOption` verbatim. |
| `POST /api/restore-key/authenticate/verify` | None | `{ "sessionId", "response": … }`, where `response` is the `AuthenticationResponseJSON` from `RestoreCredential.authenticationResponseJson`, unmodified. | The `api/auth/login` login response; 401 when the key is unknown or revoked. |
| `DELETE /api/restore-key` | Bearer | None | `null`; deactivates the keys the calling session registered. |

The Android app enrolls a key after sign-in, and at launch for a signed-in install
without the `has_synced_restore_credential` marker in `noBackupFilesDir`, so a
restored device enrolls its own key. It asks for cloud backup first and falls back
to device-to-device only on `E2eeUnavailableException`. A signed-out launch asks
for authenticate options, reads the key with a lone `GetRestoreCredentialOption`,
and on success saves the session without portal credentials, as a passkey login
does, then runs the initial sync. 401, no key, unsupported Play services and
network failures all fall back to the normal Welcome flow; a 401 also clears the
rejected key from Block Store so later launches stop retrying it. Signing out from Eu
calls the `DELETE` while the session can still authorize it; every sign-out then
clears the key from Block Store and deletes the marker.

Android `RestoreKeyRepositoryTest` and `LoginFlowTest` check paths, that `options` and
the platform JSON pass through unchanged, envelope decoding and the 401 outcome
against a mock engine. There is no versioned example and the provider does not
verify these shapes yet.
