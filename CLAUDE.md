# Noter til Claude

TvFin er brugerens egen, minimale Jellyfin-app til Samsung-tv (Tizen). Ren HTML/CSS/JS uden build-trin og uden
pakker: alt ligger i `app/` og installeres direkte på tv'et.

## Struktur

- `app/index.html`, `app/css/style.css`, `app/config.xml` (Tizen-widget, **version** står her).
- `app/js/api.js` – Jellyfin-klient (`Api`), login via Quick Connect, brugere, `VERSION`-konstanten (skal matche
  `config.xml`) og tjek af nyeste version på GitHub ("ny version"-besked på forsiden).
- `app/js/app.js` – skærme (`Screens.home`, `detail`, `person`, `funpair`, `funscript` …), `go()`/`stack`, `App.toast`.
- `app/js/player.js` – afspilleren (`Player`, `Player.makeBackend()` = AVPlay på tv'et, `<video>` i browseren).
- `app/js/nav.js` – fokus/piletaster for fjernbetjeningen (`.focusable`, `data-action`, `data-key`).
- `app/js/i18n.js` – `t(key, args)`; sprog **da, en, de, sv, nb**, med `en` som fallback. Nye tekster skal mindst
  have `da` og `en`.
- `app/js/funscript.js` – Funscript Session på tv'et (se nedenfor).

## Android-version (`android/`)

Tynd Kotlin-app (WebView + Media3 ExoPlayer) der bruger `app/` direkte som assets – se `android/README.md`.
- Bro: `window.TvFinAndroid` (se `MainActivity.kt`), events tilbage via `TvFinNative.event`. I JS: `Api.isAndroid`,
  `Api.nativePlayer` (Tizen eller Android), `ExoBackend` i `player.js`.
- Enhedsprofilen bygges ud fra enhedens dekodere (`codecs()`), så 4K HEVC spilles direkte.
- Back/medie-/farvetaster oversættes i Kotlin til Tizen-koderne og sendes til `TvFinKey(code)` i `app.js`, så
  `switch`'ene i JS kun kender Tizen-koder.
- Version læses fra `app/config.xml` ved build. Byg: `cd android; .\gradlew assembleDebug`; installér med
  `adb install -r`. Brugerens Galaxy Tab S7+ (SM-T970) bruges til test via USB.

## Kanalbilleder

`Gruppér: Kanal` bruger studiets eget billede (tagget Primary), ellers billedet fra kanalens nyeste video
(`Api.studioCovers`, ét kald for hele biblioteket). `scripts/jellyfin-avatars.py` (kører på brugerens yt-dl-server,
billeder i `/srv/ytdl/avatars` navngivet efter kanalen) uploader kanalbilleder som studie-billeder i Jellyfin
(`POST /Items/<studioId>/Images/Primary`, base64-krop, API-nøgle); husker sendte filer i `.jellyfin-avatars.json`.
Filer uden navne-match får de mest lignende studienavne vist (difflib + "den ene indeholder den anden"); `--fuzzy` bruger
et klart bedste match (≥ 85 % og ≥ 10 point foran nr. 2), dog aldrig et studie, der har sin egen fil.

Videoer uden studie (hentet med andet end yt-dl-serveren) grupperes efter deres øverste mappe (`withFolders` i `app.js`);
ligger alle kanalens videoer i en mappe med samme navn, bliver de ét kort, der åbner mappen. Løse videoer uden mappe og
studie samles under "Uden kanal" (`parent.videoIds`, højst 200). Gælder ikke filmbiblioteker.

## Afspil alle / Bland

`Api.playlist` henter de usete videoer rekursivt (alle, hvis alt er set; højst 300), `playQueue(list, i)` i `app.js` spiller dem, og
`Player.start(..., { queue: { next, pos, count } })` viser "Næste video"-kortet de sidste 10 sek. CH+ = næste uden at markere som
set; Tilbage på kortet = stop efter denne video. Vises ikke for film-/seriebiblioteker, serier og sæsoner.
Sponsorer klippes ud ved download i `D:\OneDrive\Code Stuff\AutoYTDownload` (`sponsorblock` pr. kanal), ikke her.

## Slet video og Nyt fra dine kanaler

- `confirmDelete` (`app.js`): knappen vises kun ved `CanDelete`. Jellyfin sletter HELE mappen, når en video ligger alene i den
  (`Video.GetDeletePaths`), så `Api.deleteScope` tjekker stierne først: advarer, eller nægter hvis undermapper har videoer.
  Slettede videoer hentes ikke igen af yt-dl-serveren (`archive.txt`). Filerne ligger på brugerens NAS.
- `Api.newFromChannels`: nyeste usete pr. studie (ellers mappe) for biblioteker med "youtube" i navnet eller Gruppér: Kanal.

## Regler for koden

- **Ældre Tizen-tv:** ingen `?.` og ingen `??`, ingen nye browser-API'er uden fallback. Kommentarer står allerede
  øverst i filerne. `async/await` og `Promise` bruges allerede og er ok.
- Gem pr. bruger i `localStorage` (nøgler med `tvfin`-præfiks), ikke globalt.
- Fejl vises med `App.toast(t('…'))`, ikke `alert()`.

## Test

Der er ingen testsuite. Tjek altid:
- `node --check app/js/<fil>.js` for de filer, der er rørt.
- I browseren: `node scripts/serve.js` → http://localhost:8080 (launch-konfigurationen hedder `tvfin`). Uden
  `window.tizen` bruger afspilleren `<video>` i stedet for AVPlay, så tv-specifikke ting (AVPlay, fjernbetjenings-
  taster som 10009/413/415) kan ikke testes fuldt i browseren – sig det, når noget ikke er prøvet på tv'et.

## Udgivelse ("push" i dette repo)

Følger brugerens globale regel: tests (her: syntaks-tjek ovenfor), så version + changelog, commit, tag, push og
GitHub-release:
1. Hæv versionen ens i `app/config.xml` (`version="X.Y.Z"`) og `app/js/api.js` (`var VERSION = 'X.Y.Z'`).
   Ny funktion = minor, rettelse = patch.
2. Tilføj et afsnit øverst i **både** `CHANGELOG.md` og `CHANGELOG.da.md` (`## X.Y.Z – ÅÅÅÅ-MM-DD`, `### Added/Tilføjet`
   osv.). Opdater `README.md`/`README.da.md` hvis en funktion skal nævnes i listen.
3. Commit-besked: `vX.Y.Z: kort beskrivelse` (se `git log`), tag `vX.Y.Z`, push (også tagget) og lav GitHub-release
   med changelog-afsnittet. Første tag/release var v1.9.0. Tv'ets "ny version"-besked læser `app/config.xml` på `main`
   (raw.githubusercontent), så versionen i `config.xml` er det, der tæller for tv'et.
4. Brugeren opdaterer tv'et med `./update.sh` på sin Linux-server (Docker; et eller flere tv's IP'er gemmes i `.tv-ip`).
5. Android (kun når brugeren beder om det; bruges ikke pt.): `cd android; .\gradlew assembleRelease` og vedhæft
   APK'en til GitHub-releasen som `TvFin-X.Y.Z.apk`.

Commit eller push kun, når brugeren beder om det.

## Funscript-integration

Spiller sessioner fra **Funscript Session** (`D:\OneDrive\Code Stuff\Funscript`, se dens `CLAUDE.md`) via dens
LAN-server på port 8001.
- `Fun.discover`: finder Funscript selv ved at spørge `GET /tv/hello` på port 8001 for alle adresser i de lokale
  /24-net (tv'ets IP via `webapis.network.getIp()` – kræver privilegiet `network.public` i `config.xml` –,
  Jellyfin-serverens adresse og en tidligere Funscript-adresse). Parringsskærmen søger automatisk og viser fundne PC'er.
- `Fun`: parring (`POST /tv/pair`, `GET /tv/pair/<id>`), nøglen gemmes pr. TvFin-bruger i `localStorage`
  `tvfin-funscript` sammen med adressen og evt. Handy-opsætning. Læser `/tv/sessions`, `/tv/sessions/<id>`,
  `/tv/media/<id>` (Range), `/tv/thumb/<id>`.
- Melder tilbage: `Fun.played` (første gang en session starter), `Fun.tick` (spilletid hvert 30. sek mens der spilles),
  `Fun.saveResume` (position hvert 10. sek, ved pause og stop; ryddes når sessionen er færdig). Positionen deles med
  PC'en, så "Fortsæt" virker begge veje. `Fun.resume` giver knappen "▶ Fortsæt «navn» fra …" på Funscript-skærmen.
- `Handy`: port af Funscripts `web/handy.js` (API v3, HSSP), ES5-venlig.
- `FunPlayer.start(cfg, id, exit, startMs)`: afspiller klip efter klip; sessionstid = `clip.offsetMs + (videoTid -
  clip.startMs)`; Handy stoppes ved klipskift og startes igen ved `started`; drift-korrektion hvert 5. sek (> 300 ms).
- **Tempo** (50–150 %, CH +/–, blå/gul, grøn = 100 %): `<video>.playbackRate` + Handy `playback_rate`. AVPlay kan kun
  hele hastigheder, så ved tempo ≠ 100 % åbnes klippet med `Player.makeBackend(true)` (`<video>`); kan tv'ets `<video>`
  ikke afspille filen, går den tilbage til AVPlay ved 100 % med en besked. (Skift til `<video>` er ikke prøvet på tv.)
- **Intiface** (`Intiface` i `funscript.js`): lille Buttplug v3-klient over ren WebSocket (buttplug-biblioteket er for
  nyt til ældre tv). Slås til under Indstillinger (`cfg.intiface`); adresse `ws://<Funscript-PC>:12345`
  (`Fun.intifaceUrl`). Vibratorer følger sessionens `vib`/`vib2` (motor 1/2) med maks ~10 kommandoer/sek, strokere
  følger stroke-scriptet (`LinearCmd`). Alt stoppes ved pause, spoling, klipskift og stop. Intiface Central skal lytte
  på netværket. Til test: en falsk Buttplug-server i node (WebSocket i hånden) er nok.
- **Stemme-coach**: `Fun.voice` henter `GET /tv/voice` (optagede linjer pr. øjeblik → mp3-url'er). `FunPlayer.coachTick`
  er en kopi af PC-appens `coachTick()`/`cue()` (start, warmupEnd, faster/slower/pause/burst/edge/finale ved klipskift ud
  fra `clip.targetSpeed`/`clip.surprise` og `sess.params.targetSpeed`, lastMinute, countdown, count10…1, cum/end) –
  ret begge steder. Afspilles med ét `Audio`-element; `<video>` dæmpes til 45 % mens der tales (AVPlay følger tv'ets
  lydstyrke). Slås fra under Indstillinger (`cfg.coach === false`). Uprøvet på tv: om `Audio` kan spille samtidig med AVPlay.
- Ændringer her kræver ofte en matchende ændring i Funscripts `remote.py` (og omvendt).

**Idéer, ikke lavet:** vib-styrke på tv'et og edge-spil på tv'et.
