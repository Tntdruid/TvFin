[English](CHANGELOG.md) | **Dansk**

# Changelog

Alle ændringer i TvFin. Opdater TV'et med `./update.sh` på serveren.

## 1.19.1 – 2026-12-28

### Rettet
- Søgningen efter Jellyfin-serveren er mere robust: TvFin har nu en ekstra måde at finde tv'ets netværksadresse på, søger en gang til med længere ventetid, når intet svarer, og viser, hvor den har søgt.

## 1.19.0 – 2026-12-28

### Tilføjet
- **TvFin finder selv din Jellyfin-server**: forbindelsesskærmen søger på netværket og viser de servere, den finder, så du kun skal trykke OK. Du kan stadig indtaste adressen, fx til en server uden for dit netværk eller på en anden port end 8096.

## 1.18.0 – 2026-12-20

### Tilføjet
- **Log ind med brugernavn og adgangskode** som alternativ til Quick Connect ("Brug adgangskode" på login-skærmen). Brugere, som serveren viser på sin login-side, kan vælges i stedet for at skrives, og brugere uden adgangskode logges ind med det samme. TvFin husker den metode, du sidst brugte.

### Rettet
- MPEG-2-videoer (DVD-rip) fejlede med en forbindelsesfejl på tv'et. Serveren omkoder dem nu til H.264 i stedet for at sende dem uændret til tv'et.

## 1.17.1 – 2026-12-20

### Rettet
- Videoer med billedundertekster (DVD/PGS) som standardspor fejlede med en forbindelsesfejl, når serveren ikke kunne brænde dem ind. TvFin prøver nu igen uden undertekster.

## 1.17.0 – 2026-12-18

### Fjernet
- Android-versionen (`android/`). TvFin er nu kun til Samsung Tizen-tv. Den gamle Android-app findes stadig i git-historikken (tag v1.16.1).

## 1.16.1 – 2026-12-17

### Rettet
- Installationen fejlede på nogle Docker-servere med "unable to allocate file descriptor table – out of memory".
- `update.sh` skelner nu mellem et tv, der ikke svarer, og en installation, der fejlede.

## 1.16.0 – 2026-12-17

### Tilføjet
- **Slet en video** fra infosiden med en bekræftelse, der viser titel og størrelse. Jellyfin sletter hele mappen, når en video ligger alene i den: det står i popuppen, og TvFin nægter, hvis undermapper har andre videoer. Knappen vises kun, når Jellyfin-brugeren må slette medier.
- **Nyt fra dine kanaler** på forsiden: den nyeste usete video fra hver kanal.

### Rettet
- *Gruppér: Kanal* udelod videoer uden kanal (studie) i Jellyfin. De grupperes nu efter deres mappe, og løse videoer ligger under "Uden kanal".

## 1.15.1 – 2026-12-17

### Ændret
- `update.sh` kan opdatere flere tv: `./update.sh 192.168.1.50 192.168.1.51` husker dem alle, og derefter opdaterer `./update.sh` dem hver især. Et tv, der er slukket, springes over og nævnes til sidst.

## 1.15.0 – 2026-12-12

### Tilføjet
- **Afspil alle** og **Bland** i mapper og YouTube-kanaler: spiller de usete videoer efter hinanden i den valgte sortering (alle, hvis alt er set). Et kort viser den næste video de sidste 10 sekunder; CH+ går til næste video uden at markere den aktuelle som set.

## 1.14.1 – 2026-12-12

### Ændret
- Antallet af videoer i en mappe eller kanal vises nu på billedet i stedet for efter navnet, så et langt navn ikke længere kan skjule det.

## 1.14.0 – 2026-12-11

### Tilføjet
- Mapper og kanaler viser antallet af videoer efter navnet, fx "Kelly Hays (5)"; serier viser antal usete afsnit i et mærke, som i Jellyfin.

## 1.13.2 – 2026-12-11

### Tilføjet
- `scripts/jellyfin-avatars.py`: filer uden et studie med samme navn listes med de studienavne i Jellyfin, der ligner mest ("nothing similar" betyder som regel, at kanalens videoer ikke har et studie). `--fuzzy` bruger et klart bedste match (mindst 85 % ens og tydeligt bedre end det næste), aldrig et studie, der har sin egen fil.

## 1.13.1 – 2026-12-11

### Ændret
- **Tommel er standardvisning** i mapper og biblioteker (en visning, du har valgt for en mappe, bevares).
- **YouTube sorteres efter dato tilføjet, ældste først** som standard – biblioteket (genkendt på "YouTube" i navnet) og alt i det, også kanaler og undermapper. Andre mapper sorteres stadig efter navn.

### Rettet
- **Kanaler uden billede i *Gruppér: Kanal*** viser nu billedet fra deres nyeste video (ét ekstra kald for hele biblioteket); kanaler med eget studie-billede beholder det.

### Tilføjet
- `scripts/jellyfin-avatars.py`: lægger kanalbilleder fra en YouTube-downloader (fx `/srv/ytdl/avatars`, filer opkaldt efter kanalen) ind i Jellyfin som studie-billeder, koblet efter navn; kun nye eller ændrede billeder, så den kan køre hver nat fra cron. Se README.

## 1.13.0 – 2026-12-01

### Tilføjet
- **Android-version** (Android TV / Google TV, tablets og telefoner) i `android/`: samme app i en tynd Kotlin-skal med **ExoPlayer** i stedet for AVPlay. Installér APK'en fra GitHub-udgivelsen (sideload) – se [android/README.md](android/README.md).
  - Fortæller Jellyfin præcis, hvad enheden kan afkode, så fx **4K HEVC/H.264/VP9 afspilles direkte** (op til 200 Mbit/s); filer enheden ikke kan afkode i 4K (fx AV1 på en Galaxy Tab S7) omkodes af serveren i 4K i stedet for at fejle.
  - Fjernbetjening (D-pad, Tilbage, medie- og farvetaster) og berøring: tryk/stryg for at scrolle, tryk i afspilleren for kontroller/pause, tryk på tidslinjen for at spole, tilbage-gestus stopper.
  - Funscript virker også, og tempo er glidende med ExoPlayer.

## 1.12.1 – 2026-11-28

### Rettet
- **"Fortsæt fra" kunne være langt bagud** (fx 2:18 efter stop ved 2:32 i en stream på 4 timer), når Jellyfin ikke gemte TvFin's afspilningsbeskeder. Nu:
  - viser infosiden med det samme, hvor TvFin faktisk stoppede,
  - prøves stop-beskeden igen, hvis den fejler,
  - tjekker TvFin et par sekunder efter stop, hvad Jellyfin har gemt, og sætter positionen direkte (brugerdata), hvis den er mere end et minut forkert. Hjælper det heller ikke, viser en besked begge tider i stedet for at fejle i stilhed.
- Stoppet efter 90 % af længden tæller som set: der tilbydes *Afspil* i stedet for *Fortsæt*, ligesom i Jellyfin.

## 1.12.0 – 2026-11-28

### Tilføjet
- **Funscript: stemme-coach på tv'et.** De optagede linjer fra Funscript-appen afspilles på de samme tidspunkter som på PC'en: start, opvarmning slut, hurtigere/langsommere/pause/burst/edge/finale ved klipskift, sidste minut, "10 sek …" og nedtællingen 10…1, og den sidste linje når sessionen slutter. Videoen skrues ned, mens der tales (med browser-afspilleren; AVPlay følger tv'ets lydstyrke). Kun linjer, der er optaget, afspilles. Slås fra under *Indstillinger → 🗣 Stemme-coach*.
  - Kræver Funscript 1.2.0.

## 1.11.0 – 2026-11-20

### Tilføjet
- **Funscript: tempo.** CH + / blå gør en session 5 % hurtigere, CH – / gul 5 % langsommere (50–150 %), grøn går tilbage til 100 %. Videoen og Handy'en følger med. Tv'ets egen afspiller (AVPlay) kan ikke spille fx 105 %, så klippet afspilles da med browserens video-afspiller; kan tv'et ikke afspille filen sådan, går den tilbage til 100 % og siger det.
- **Funscript: vibratorer og strokere via Intiface.** Slå *Indstillinger → 📳 Intiface* til; tv'et forbinder til Intiface Central på Funscript-PC'en (`ws://<PC>:12345`). Motor 1 følger sessionens `vib`-spor og motor 2 `vib2` (som på PC'en), strokere som en OSR følger stroke-scriptet. Alt stoppes ved pause, spoling, klipskift og stop. Intiface Central skal lytte på netværket ("Listen on all network interfaces").
  - Kræver Funscript 1.1.0 (sender vib-sporene til tv'et).

## 1.10.0 – 2026-11-16

### Tilføjet
- **⚙ Indstillinger** (knap på forsiden ved siden af Søg): sprog, Funscript-forbindelsen (tilslut, åbn eller glem) og appens version. Sprogknappen er flyttet hertil fra forsiden.
- **Funscript findes automatisk:** *Indstillinger → Tilslut Funscript* søger hjemmenetværket igennem efter Funscript-appen (port 8001) og viser de PC'er, den finder – vælg en og godkend tv'et på PC'en. Man kan stadig skrive adressen, hvis intet findes.
  - Kræver den tilhørende Funscript-opdatering (`/tv/hello`).

### Ændret
- *Tilslut Funscript* er flyttet fra *Hvem ser med?* til Indstillinger, og *Glem forbindelse* fra Funscript-skærmen til Indstillinger.

## 1.9.0 – 2026-11-16

### Nyt
- **Funscript: fortsæt hvor du slap.** Stopper du midt i en session, står *▶ Fortsæt «navn» fra …* øverst på Funscript-skærmen. Positionen deles med Funscript-appen på PC'en, så du kan stoppe på tv'et og fortsætte på PC'en – eller omvendt.
- **Funscript: tv'et melder tilbage til PC-appen.** En session, der afspilles på tv'et, tæller som afspillet, og spilletiden kommer med i Funscripts 📊 Statistik.
- Kræver den tilhørende Funscript-opdatering (nye tv-endpoints til spilletid og position).

## 1.8.0 – 2026-11-16

### Nyt
- **Funscript-sessioner på tv'et:** afspil gemte sessioner fra Funscript Session-appen på PC'en.
  - Parring som Quick Connect: *Hvem ser med? → 🎬 Tilslut Funscript*, indtast PC'ens adresse (står i Funscript under *Fjernbetjening*), og tryk **Tillad** i Funscript på PC'en. Gemmes pr. TvFin-bruger; derefter er der en *🎬 Funscript*-knap på forsiden.
  - Sessionens klip afspilles efter hinanden; ◀ ▶ spol 10 sek, ▲ næste klip, ▼ forrige klip, OK pause, Tilbage stop.
  - **Handy** (API v3, HSSP): sender du Handy-opsætningen med, når du godkender tv'et, følger Handy'en sessionens script – den pauser ved klipskift og synkroniseres igen, og rettes hvis den glider.
  - Kræver den tilhørende Funscript-opdatering (tv-endpoints på dens fjernbetjeningsserver).

## 1.7.0 – 2026-11-16

### Nyt
- **Gruppér et bibliotek efter kanal:** knappen *📺 Gruppér* i et bibliotek skifter mellem *Ingen* og *Kanal*. Med *Kanal* ser du ét kort pr. kanal (Jellyfins *studie* – for downloadede YouTube-videoer er det kanalen), og vælger du en, ser du kun den kanals videoer, uanset hvor i biblioteket de ligger. Der skal ikke flyttes noget på serveren.
  - Huskes pr. bibliotek; hver kanal har sin egen sortering og visning.
  - *Nyligt tilføjet i … ›* åbner stadig de nyeste videoer, ikke kanallisten.

## 1.6.3 – 2026-11-15

### Nyt
- **Slutter kl.** i afspilleren: klokkeslættet hvor videoen er færdig (fx *Slutter 18.24*) ved siden af spilletiden. Mens du spoler, viser den hvornår den slutter fra den nye position.
- **Tilbage til toppen:** når du har rullet ned på en side, hopper **Tilbage** først op til toppen. Tryk Tilbage igen for at gå tilbage (eller lukke appen fra forsiden) som før.

## 1.6.2 – 2026-11-15

### Nyt
- Overskrifterne *Nyligt tilføjet i …* på forsiden er nu links (**Nyligt tilføjet i YouTube ›**): vælg en for at åbne biblioteket sorteret efter dato tilføjet, nyeste først. Bibliotekets egen gemte sortering bliver ikke ændret.
- Den danske tekst hedder nu "Nyligt tilføjet i …" ligesom i Jellyfin.

## 1.6.1 – 2026-11-15

### Ændret
- **Næste afsnit starter før rulleteksterne er færdige:** et *Næste afsnit*-kort vises nu i afspilleren, når rulleteksterne starter (eller 30 sekunder før slut, hvis Jellyfin ikke ved, hvor rulleteksterne er). Efter 10 sekunders nedtælling starter næste afsnit direkte – du skal ikke længere vente på, at rulleteksterne er færdige.
  - **OK** starter det med det samme, **Tilbage** skjuler kortet, så du kan se rulleteksterne.
  - Nedtællingen følger afspilningen, så den står stille, når du pauser.

## 1.6.0 – 2026-11-15

### Nyt
- **Medvirkende** på infosiden: billeder, navne og roller for skuespillerne (initialer når der ikke er et billede).
- **Skuespillersider:** vælg en skuespiller for at se billede, fødselsår, fødested, biografi og alle film og serier med dem på din server, nyeste først.
- **Mere som dette** på infosiden (for afsnit bruges serien).

## 1.5.0 – 2026-11-14

### Nyt
- **Spring intro / resumé / rulletekster over:** knappen *Spring intro over* vises, mens introen kører; tryk OK for at springe den over. Ved rulleteksterne i et afsnit står der *Næste afsnit ▶*, som går direkte til nedtællingen til næste afsnit.
  - Bruger Jellyfin 10.10+ mediesegmenter (kræver en udbyder som Intro Skipper-pluginet), med fallback til Intro Skippers egne endpoints på ældre servere.
- **Besked om ny version:** forsiden viser "Ny version x.y.z af TvFin er klar – kør ./update.sh på serveren", når der ligger en nyere version på GitHub (tjekkes højst hver 6. time).

## 1.4.1 – 2026-11-14

### Rettet
- 4:3-videoer blev strakt ud til 16:9 på TV'et. Afspilleren bevarer nu videoens billedformat (sorte kanter i siderne).

## 1.4.0 – 2026-11-14

### Nyt
- **Flere rækker på forsiden:** *Favoritter* og *Senest tilføjet i …* for hvert bibliotek (nye afsnit samles pr. serie, ligesom i Jellyfin).
- **Flere brugere på samme TV:** brugerknappen på forsiden åbner *Hvem ser med?*, hvor du kan skifte bruger, tilføje en ny med Quick Connect eller logge kun én af dem ud. Er der mere end én gemt bruger, spørger appen ved opstart.
  - Hver bruger får sit eget device-ID, så Jellyfin holder deres sessioner og fremskridt adskilt.
  - Eksisterende login bevares ved opdatering.

## 1.3.1 – 2026-11-14

### Rettet
- Undertekster skjules, mens menuen til lyd og undertekster er åben, så de ikke skinner igennem.

### Dokumentation
- Skærmbilleder i README.
- Links til de andre Jellyfin-projekter.

## 1.3.0 – 2026-11-14

### Nyt
- **Visninger i mapper** (som i Jellyfin): knappen *▦ Visning* skifter mellem
  *Automatisk*, *Plakater*, *Plakatkort*, *Tommel*, *Tommel kort*, *Banner* og *Liste*.
  Valget huskes pr. mappe – også inde i serier og sæsoner.
  - *Liste* viser et lille billede med titel, år, spilletid, bedømmelse og en kort beskrivelse.
  - *Banner* bruger Jellyfins banner-billeder og falder tilbage til tommel/baggrund.

### Rettet
- Sprogknappen på server- og loginskærmen står nu på sin egen linje, så ned-pil fra feltet går til *Forbind*.

## 1.2.1 – 2026-11-14

### Rettet
- **Større thumbnails:** kort er nu 560 px brede (før 420), plakater 300 px (før 240), med større tekst og skarpere billeder.
- Hvis TV'et rapporterer en skærm større end 1920 px (fx 4K), skaleres hele appen op, så intet bliver småt.

## 1.2.0 – 2026-11-14

### Nyt
- **Flere sprog i appen:** dansk, engelsk, tysk, svensk og norsk. Følger TV'ets sprog automatisk og kan skiftes med 🌐-knappen på forsiden.
- **Lyd og undertekster:** tryk **▲** under afspilning for at vælge lydspor og undertekster. Dit valg af sprog huskes til næste gang.
  - Tekst-undertekster (SRT, ASS, VTT …) vises af appen selv, så der ikke skal omkodes.
  - Billed-undertekster (PGS/DVD) brændes ind af serveren.
- **Næste afsnit automatisk:** når et afsnit slutter, vises "Næste afsnit – starter om 10 sek" med *Afspil nu* og *Annuller*.
- **Søgning:** 🔍-knap på forsiden; søg i film, serier, afsnit og videoer.
- **Sortering i mapper:** navn, dato tilføjet, udgivelsesdato, bedømmelse, sidst set eller tilfældig, stigende eller faldende. Valget huskes pr. mappe.

### Rettet
- Venstre/højre-navigation kunne springe over knapper, der lå tæt op ad hinanden.
- Ned-pil fra et felt går nu til det element, der står længst til venstre, i stedet for et tilfældigt.

## 1.1.0 – 2026-11-14

### Nyt
- **Infoside** når man vælger en video: billede, år, spilletid, "slutter kl.", video- og lydinfo, beskrivelse, studie og genre.
- Knapper til **Afspil / Fortsæt**, **Start forfra**, **Marker som set** og **Favorit**.
- **Scener:** kapitelbilleder; vælg et kapitel for at starte derfra.

## 1.0.1 – 2026-11-14

### Rettet
- Thumbnails blev ikke vist, når serveren ikke sendte billed-tags med. Appen prøver nu flere billedtyper efter tur.

## 1.0.0 – 2026-11-14

Første version.
- Login med **Quick Connect**.
- Forside med *Fortsæt med at se*, *Næste afsnit* og biblioteker.
- Afspilning med Samsungs AVPlay (direkte afspilning eller HLS-omkodning fra serveren).
- **Husker hvor du er nået til:** positionen gemmes på Jellyfin-serveren.
- Installation via Docker (samme container som georift/install-jellyfin-tizen) og `update.sh` fra GitHub.
