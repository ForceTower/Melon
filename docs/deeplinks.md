# `unes://` deeplinks

Registry of every deeplink the apps understand. URIs are composed by the
backend (push payloads carry one in the FCM `data.url` key) and parsed by one
parser per platform: Android `ui/feature/connected/DeepLinks.kt`, iOS
`UNESKit/Sources/UNESKit/Intents/Deeplinks.swift` — each with a mirrored
table test.

Scheme and host are case-insensitive, ids are backend UUIDs, query params and
fragments are ignored, and anything unparseable degrades to a plain app open.
Evolve by addition only — never repurpose an existing URI.

| URI | Destination |
| --- | --- |
| `unes://home` | Home / Hoje tab |
| `unes://schedule` | Horário tab |
| `unes://classes` | Disciplinas / Turmas tab |
| `unes://messages` | Mensagens tab (inbox) |
| `unes://me` | Eu tab |
| `unes://calendar` | Calendário, pushed on the Eu tab (personal-event reminders) |
| `unes://assistants` | Assistentes de IA, pushed on the Eu tab |
| `unes://reauth` | Home / Hoje tab, which opens the portal-password sheet (credentials-invalid push) |
| `unes://messages/{messageId}` | Message detail, or the inbox when the message can't be found (below) |
| `unes://materials/{materialId}` | Material detail |
| `unes://materials/discipline/{disciplineId}` | Materials shelf of one discipline |
| `unes://commute/follow` | "Seguindo o 087" for the bus being followed outside the app, pushed over the commute board on the Eu tab; the board alone once the bus passed or following ended |

`unes://commute/follow` is the tap target of the iOS Live Activity and the
Android followed-bus notification: the apps compose it, never the backend.
The follow screen opens from the activity's or notification's own last update,
so a tap works offline.

A message push can be tapped before the device has mirrored the message. Both
apps then refresh the inbox once and open the message only if it has arrived;
otherwise they open the inbox, never an endless loading screen. Android covers
this with `ConnectedViewModelDeepLinkTest` and the `notification.*` journeys in
[scenarios](scenarios.md).

## Connect links

`https://unes.forcetower.dev/oauth/connect/{code}` is the one `https` link the
apps open. It's the QR code on the sign-in page that AI assistants use, read either
by the phone's camera, as a Universal Link (iOS) or verified App Link (Android), or
by the in-app scanner on Assistentes de IA. It opens the approval screen, pushed
over Assistentes de IA on the Eu tab (see
[connect requests](api-contracts.md#connect-requests)). The code is the single
path segment after `/oauth/connect/`; another host, another path or an extra
segment is not ours. Opened while signed out, Android keeps the link until sign-in
like any other, and by then its code has usually expired, which the screen
reports; iOS drops it, as it does every link that arrives signed out.

`apps/landing/public/.well-known/apple-app-site-association` claims only
`/oauth/connect/*`, so the rest of the site keeps opening in the browser. Without
the app, the same address serves a static page that says what to do instead. Debug
and scenario builds aren't in `assetlinks.json`, so the camera can't open them:
use the in-app scanner or `adb shell pm set-app-links`.

## watchOS

The watch app consumes the same URIs via mirrored notification taps (parser
shared with iOS; table in `UNESKit/Sources/UNESKit/Watch/WatchDeeplinkResolver.swift`),
projected onto the watch's smaller destination set:

| URI | Watch destination |
| --- | --- |
| `unes://schedule` | Week view |
| `unes://classes` + push `data.disciplineCode` | That discipline's grades screen (grade pushes carry the code in push data, not the URL; no match → Hoje) |
| `unes://messages` | Inbox |
| `unes://messages/{messageId}` | Message detail when mirrored; otherwise inbox + a phone-wake refresh that upgrades to the detail if the message arrives in time |
| everything else | Hoje (plain open) |

## Wear OS

The Wear OS app consumes no deeplinks: notifications bridged from the phone open
on the phone, and its tiles and complications open its own screens through
`WearLaunch` intent extras. It composes three for the buttons that open the phone
app through `RemoteActivityHelper`:

| Watch screen | URI sent to the phone |
| --- | --- |
| Mensagem ("No celular") | `unes://messages/{messageId}` |
| Disciplina ("No celular") | `unes://classes` (there is no URI for one discipline) |
| Hoje, signed out ("Abrir no celular") | `unes://home`; the app's Play Store page when the phone doesn't have UNES |
