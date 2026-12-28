/* Translations. The language follows the TV/browser but can be switched on the home screen. */
var I18n = (function () {
    var dict = {
        da: {
            _name: 'Dansk',
            loading: 'Indlæser…', error_title: 'Noget gik galt', retry: 'Prøv igen', error: 'Fejl: {e}',
            connect_title: 'Forbind til din Jellyfin-server',
            connect_hint: 'TvFin leder selv efter serveren på netværket. Du kan også indtaste adressen, f.eks. 192.168.1.20 eller jellyfin.example.com',
            srv_searching: 'Søger efter Jellyfin på netværket…', search_again: 'Søg igen', srv_none: 'Fandt ingen Jellyfin-server på netværket – indtast adressen.', srv_no_network: 'Kunne ikke finde tv\'ets netværk – indtast adressen.',
            connect: 'Forbind', connecting: 'Forbinder…', server_not_found: 'Kunne ikke finde en Jellyfin-server på "{s}"',
            qc_title: 'Log ind med Quick Connect',
            qc_hint: 'Åbn Jellyfin på din telefon eller computer → Profil → Quick Connect, og indtast koden:',
            qc_disabled: 'Quick Connect er slået fra på serveren. Slå det til under Kontrolpanel → Generelt → "Aktivér Quick Connect".',
            qc_error: 'Kunne ikke hente kode: {e}', new_code: 'Ny kode', change_server: 'Skift server', server: 'Server',
            logout: 'Log ud', search: 'Søg', continue_watching: 'Fortsæt med at se', next_up: 'Næste afsnit',
            libraries: 'Biblioteker', no_libraries: 'Ingen biblioteker fundet.', empty: 'Tom.',
            play: 'Afspil', resume_from: 'Fortsæt fra {t}', restart: 'Start forfra', mark_played: 'Marker som set',
            played: 'Set', favorite: 'Favorit', ends_at: 'Slutter {t}', time_sep: '.',
            video: 'Video', audio: 'Lyd', subtitles: 'Undertekster', studio: 'Studio', genre: 'Genre', director: 'Instruktør',
            scenes: 'Scener', chapter: 'Kapitel {n}', runtime_hm: '{h}t {m}m', runtime_m: '{m}m',
            off: 'Fra', player_hint: '◀ ▶ spol 10 sek · ▲ lyd og undertekster · OK pause · Tilbage stop',
            start_error: 'Kunne ikke starte afspilning: {e}', play_error: 'Afspilningsfejl: {e}', burn_in_failed: 'Undertekster kunne ikke brændes ind. Afspiller uden.',
            no_source: 'Ingen afspillelig kilde', cannot_play: 'Serveren kan ikke afspille denne fil',
            new_channels: 'Nyt fra dine kanaler', delete: 'Slet', delete_title: 'Slet videoen?', delete_text: 'Filen slettes fra serveren for alle brugere. Det kan ikke fortrydes.', delete_folder: 'Videoen ligger alene i mappen «{f}», så Jellyfin sletter hele mappen med alt indhold.', delete_unknown: 'Ligger videoen alene i sin mappe, sletter Jellyfin hele mappen.', delete_unwatched: 'Du har ikke set videoen færdig.', delete_others: 'Kan ikke slettes herfra: Jellyfin ville slette hele mappen «{f}», og den har andre videoer i undermapper.', delete_yes: 'Slet for altid', deleting: 'Sletter…', deleted: 'Slettet: {n}', delete_denied: 'Din Jellyfin-bruger har ikke lov til at slette her.', delete_failed: 'Kunne ikke slette: {e}', up_next: 'Næste afsnit', up_next_video: 'Næste video', play_all: 'Afspil alle', shuffle: 'Bland', queue_hint: 'CH+ næste video', starts_in: 'Starter om {n} sek', play_now: 'Afspil nu', cancel: 'Annuller',
            search_placeholder: 'Søg efter film, serier, videoer…', search_hint: 'Tryk OK for at skrive', no_results: 'Ingen resultater',
            language: 'Sprog', unknown: 'Ukendt',
            sort: 'Sortér', sort_name: 'Navn', sort_added: 'Dato tilføjet', sort_released: 'Udgivelsesdato',
            sort_rating: 'Bedømmelse', sort_played: 'Sidst set', sort_random: 'Tilfældig',
            ascending: 'Stigende', descending: 'Faldende',
            view: 'Visning', view_auto: 'Automatisk', view_poster: 'Plakater', view_posterCard: 'Plakatkort',
            view_thumb: 'Tommel', view_thumbCard: 'Tommel kort', view_banner: 'Banner', view_list: 'Liste',
            favorites: 'Favoritter', latest_in: 'Nyligt tilføjet i {name}', whos_watching: 'Hvem ser med?',
            add_user: 'Tilføj bruger', sign_out_user: 'Log {name} ud',
            use_password: 'Brug adgangskode', pw_title: 'Log ind med adgangskode', username: 'Brugernavn', password: 'Adgangskode', sign_in: 'Log ind', signing_in: 'Logger ind …', pw_wrong: 'Forkert brugernavn eller adgangskode.', pw_error: 'Kunne ikke logge ind: {e}', pw_need_user: 'Skriv eller vælg et brugernavn.', qc_or_pw: 'Quick Connect eller adgangskode',
            skip_intro: 'Spring intro over', skip_recap: 'Spring resumé over', skip_preview: 'Spring forsmag over',
            skip_credits: 'Spring rulletekster over', cast: 'Medvirkende', more_like_this: 'Mere som dette', back_hide: 'Tilbage skjul',
            fun_connect_btn: 'Tilslut Funscript', position_not_saved: 'Jellyfin gemte ikke positionen: tv\'et stoppede ved {tv}, serveren har {server}.', coach: 'Stemme-coach', coach_on: 'Til – siger de optagede linjer fra Funscript (start, tempo, nedtælling …)', coach_off: 'Fra', fun_tempo: 'Tempo {p} %', fun_tempo_unsupported: 'Tempo virker ikke med denne video på tv\'et – afspiller ved 100 %', intiface_devices: '{n} enhed(er)', intiface_error: 'Kunne ikke forbinde til Intiface på {s} – kører Intiface Central, og lytter den på netværket?', intiface_on: 'Til – {s}', intiface_off: 'Fra (vibratorer og strokere via Intiface Central på PC\'en)', turn_on: 'Slå til', turn_off: 'Slå fra', fun_searching: 'Søger efter Funscript på netværket…', fun_search_again: 'Søg igen', fun_found_none: 'Fandt ingen Funscript på netværket. Er "Styr fra mobilen" slået til? Du kan også skrive adressen.', fun_no_network: 'Kunne ikke finde tv\'ets netværk – skriv adressen.', settings: 'Indstillinger', change: 'Skift', open: 'Åbn', version: 'Version', fun_status_connected: 'Forbundet til {s}', fun_status_none: 'Ikke forbundet', fun_connect_title: 'Forbind til Funscript på PC\'en',
            fun_connect_hint: 'Slå "Styr fra mobilen" til i Funscript-appen på PC\'en. Tv\'et finder den selv – ellers skriv adressen fra Fjernbetjening (fx 192.168.1.20:8001).',
            fun_pair_code: 'Tryk Tillad i Funscript-appen på PC\'en. Koden er:', fun_waiting: 'Venter på godkendelse…',
            fun_denied: 'Tv\'et blev afvist på PC\'en.', fun_expired: 'Anmodningen udløb – prøv igen.',
            fun_unreachable: 'Kunne ikke nå Funscript på {s}. Er "Styr fra mobilen" slået til, og kører appen?',
            fun_sessions: 'Sessioner', fun_no_sessions: 'Ingen gemte sessioner endnu – byg en i Funscript-appen.',
            fun_no_clips: 'Sessionen har ingen klip.', fun_forget: 'Glem forbindelse', fun_clip: 'Klip {i}/{n}', fun_clips: 'klip',
            fun_resume: 'Fortsæt «{name}» fra {t}', fun_hint: '◀ ▶ spol 10 sek · ▲▼ klip · CH +/– tempo · OK pause · Tilbage stop',
            handy_ready: 'Handy klar', handy_none: 'uden Handy', handy_on: 'Handy', handy_error: 'Handy: {e}',
            handy_offline: 'Handy er ikke online – tjek at den er på wifi', handy_bad_app: 'Ugyldigt Application ID',
            handy_too_long: 'Sessionen er for lang til Handy', handy_upload_failed: 'Upload af script til Handy fejlede', group: 'Gruppér', group_channel: 'Kanal', group_none: 'Ingen', no_channel: 'Uden kanal', no_channels: 'Ingen kanaler fundet (videoerne har intet studie/kanal i Jellyfin).', update_available: 'Ny version {v} af TvFin er klar – kør ./update.sh på serveren'
        },
        en: {
            _name: 'English',
            loading: 'Loading…', error_title: 'Something went wrong', retry: 'Try again', error: 'Error: {e}',
            connect_title: 'Connect to your Jellyfin server',
            connect_hint: 'TvFin looks for the server on your network. You can also type the address, e.g. 192.168.1.20 or jellyfin.example.com',
            srv_searching: 'Looking for Jellyfin on the network…', search_again: 'Search again', srv_none: 'Found no Jellyfin server on the network – type the address.', srv_no_network: 'Could not find the TV\'s network – type the address.',
            connect: 'Connect', connecting: 'Connecting…', server_not_found: 'Could not find a Jellyfin server at "{s}"',
            qc_title: 'Sign in with Quick Connect',
            qc_hint: 'Open Jellyfin on your phone or computer → Profile → Quick Connect, and enter the code:',
            qc_disabled: 'Quick Connect is disabled on the server. Enable it under Dashboard → General → "Enable Quick Connect".',
            qc_error: 'Could not get a code: {e}', new_code: 'New code', change_server: 'Change server', server: 'Server',
            logout: 'Sign out', search: 'Search', continue_watching: 'Continue watching', next_up: 'Next up',
            libraries: 'Libraries', no_libraries: 'No libraries found.', empty: 'Empty.',
            play: 'Play', resume_from: 'Resume from {t}', restart: 'Start over', mark_played: 'Mark as played',
            played: 'Played', favorite: 'Favorite', ends_at: 'Ends at {t}', time_sep: ':',
            video: 'Video', audio: 'Audio', subtitles: 'Subtitles', studio: 'Studio', genre: 'Genre', director: 'Director',
            scenes: 'Scenes', chapter: 'Chapter {n}', runtime_hm: '{h}h {m}m', runtime_m: '{m}m',
            off: 'Off', player_hint: '◀ ▶ seek 10 sec · ▲ audio & subtitles · OK pause · Back stop',
            start_error: 'Could not start playback: {e}', play_error: 'Playback error: {e}', burn_in_failed: 'Subtitles could not be burned in. Playing without them.',
            no_source: 'No playable source', cannot_play: 'The server cannot play this file',
            new_channels: 'New from your channels', delete: 'Delete', delete_title: 'Delete this video?', delete_text: 'The file is deleted from the server for all users. This cannot be undone.', delete_folder: 'The video is alone in the folder “{f}”, so Jellyfin deletes the whole folder and everything in it.', delete_unknown: 'If the video is alone in its folder, Jellyfin deletes the whole folder.', delete_unwatched: 'You have not finished this video.', delete_others: 'Cannot be deleted here: Jellyfin would delete the whole folder “{f}”, which has other videos in sub-folders.', delete_yes: 'Delete for good', deleting: 'Deleting…', deleted: 'Deleted: {n}', delete_denied: 'Your Jellyfin user is not allowed to delete here.', delete_failed: 'Could not delete: {e}', up_next: 'Next episode', up_next_video: 'Next video', play_all: 'Play all', shuffle: 'Shuffle', queue_hint: 'CH+ next video', starts_in: 'Starts in {n} sec', play_now: 'Play now', cancel: 'Cancel',
            search_placeholder: 'Search movies, shows, videos…', search_hint: 'Press OK to type', no_results: 'No results',
            language: 'Language', unknown: 'Unknown',
            sort: 'Sort', sort_name: 'Name', sort_added: 'Date added', sort_released: 'Release date',
            sort_rating: 'Rating', sort_played: 'Last played', sort_random: 'Random',
            ascending: 'Ascending', descending: 'Descending',
            view: 'View', view_auto: 'Automatic', view_poster: 'Posters', view_posterCard: 'Poster cards',
            view_thumb: 'Thumbs', view_thumbCard: 'Thumb cards', view_banner: 'Banners', view_list: 'List',
            favorites: 'Favorites', latest_in: 'Latest in {name}', whos_watching: "Who's watching?",
            add_user: 'Add user', sign_out_user: 'Sign out {name}',
            use_password: 'Use password', pw_title: 'Sign in with password', username: 'Username', password: 'Password', sign_in: 'Sign in', signing_in: 'Signing in …', pw_wrong: 'Wrong username or password.', pw_error: 'Could not sign in: {e}', pw_need_user: 'Type or pick a username.', qc_or_pw: 'Quick Connect or password',
            skip_intro: 'Skip intro', skip_recap: 'Skip recap', skip_preview: 'Skip preview',
            skip_credits: 'Skip credits', cast: 'Cast', more_like_this: 'More like this', back_hide: 'Back hide',
            fun_connect_btn: 'Connect Funscript', position_not_saved: 'Jellyfin didn\'t save the position: the TV stopped at {tv}, the server has {server}.', coach: 'Voice coach', coach_on: 'On – plays the recorded lines from Funscript (start, tempo, countdown …)', coach_off: 'Off', fun_tempo: 'Tempo {p} %', fun_tempo_unsupported: 'Tempo doesn\'t work with this video on the TV – playing at 100 %', intiface_devices: '{n} device(s)', intiface_error: 'Could not connect to Intiface at {s} – is Intiface Central running and listening on the network?', intiface_on: 'On – {s}', intiface_off: 'Off (vibrators and strokers through Intiface Central on the PC)', turn_on: 'Turn on', turn_off: 'Turn off', fun_searching: 'Looking for Funscript on the network…', fun_search_again: 'Search again', fun_found_none: 'Found no Funscript on the network. Is "Control from phone" on? You can also type the address.', fun_no_network: 'Could not find the TV\'s network – type the address.', settings: 'Settings', change: 'Change', open: 'Open', version: 'Version', fun_status_connected: 'Connected to {s}', fun_status_none: 'Not connected', fun_connect_title: 'Connect to Funscript on the PC',
            fun_connect_hint: 'Turn on "Control from phone" in the Funscript app on the PC. The TV finds it by itself – otherwise type the address shown under Remote (e.g. 192.168.1.20:8001).',
            fun_pair_code: 'Press Allow in the Funscript app on the PC. The code is:', fun_waiting: 'Waiting for approval…',
            fun_denied: 'The TV was denied on the PC.', fun_expired: 'The request expired – try again.',
            fun_unreachable: 'Could not reach Funscript at {s}. Is "Control from phone" on, and is the app running?',
            fun_sessions: 'Sessions', fun_no_sessions: 'No saved sessions yet – build one in the Funscript app.',
            fun_no_clips: 'The session has no clips.', fun_forget: 'Forget connection', fun_clip: 'Clip {i}/{n}', fun_clips: 'clips',
            fun_resume: 'Continue «{name}» from {t}', fun_hint: '◀ ▶ seek 10 sec · ▲▼ clip · CH +/– tempo · OK pause · Back stop',
            handy_ready: 'Handy ready', handy_none: 'no Handy', handy_on: 'Handy', handy_error: 'Handy: {e}',
            handy_offline: 'Handy is not online – check that it is on WiFi', handy_bad_app: 'Invalid Application ID',
            handy_too_long: 'The session is too long for the Handy', handy_upload_failed: 'Uploading the script to the Handy failed', group: 'Group', group_channel: 'Channel', group_none: 'None', no_channel: 'No channel', no_channels: 'No channels found (the videos have no studio/channel in Jellyfin).', update_available: 'TvFin {v} is available – run ./update.sh on the server'
        },
        de: {
            _name: 'Deutsch',
            loading: 'Wird geladen…', error_title: 'Etwas ist schiefgelaufen', retry: 'Erneut versuchen', error: 'Fehler: {e}',
            connect_title: 'Mit deinem Jellyfin-Server verbinden',
            connect_hint: 'TvFin sucht den Server im Netzwerk. Du kannst die Adresse auch eingeben, z. B. 192.168.1.20 oder jellyfin.example.com',
            srv_searching: 'Suche Jellyfin im Netzwerk…', search_again: 'Erneut suchen', srv_none: 'Kein Jellyfin-Server im Netzwerk gefunden – gib die Adresse ein.', srv_no_network: 'Netzwerk des Fernsehers nicht gefunden – gib die Adresse ein.',
            connect: 'Verbinden', connecting: 'Verbinde…', server_not_found: 'Kein Jellyfin-Server unter "{s}" gefunden',
            qc_title: 'Mit Quick Connect anmelden',
            qc_hint: 'Öffne Jellyfin auf Handy oder Computer → Profil → Quick Connect und gib den Code ein:',
            qc_disabled: 'Quick Connect ist auf dem Server deaktiviert. Aktiviere es unter Dashboard → Allgemein → "Quick Connect aktivieren".',
            qc_error: 'Code konnte nicht abgerufen werden: {e}', new_code: 'Neuer Code', change_server: 'Server wechseln', server: 'Server',
            logout: 'Abmelden', search: 'Suche', continue_watching: 'Weiterschauen', next_up: 'Als Nächstes',
            libraries: 'Bibliotheken', no_libraries: 'Keine Bibliotheken gefunden.', empty: 'Leer.',
            play: 'Abspielen', resume_from: 'Fortsetzen ab {t}', restart: 'Von vorne', mark_played: 'Als gesehen markieren',
            played: 'Gesehen', favorite: 'Favorit', ends_at: 'Endet um {t}', time_sep: ':',
            video: 'Video', audio: 'Audio', subtitles: 'Untertitel', studio: 'Studio', genre: 'Genre', director: 'Regie',
            scenes: 'Szenen', chapter: 'Kapitel {n}', runtime_hm: '{h} Std. {m} Min.', runtime_m: '{m} Min.',
            off: 'Aus', player_hint: '◀ ▶ 10 Sek. spulen · ▲ Audio & Untertitel · OK Pause · Zurück Stopp',
            start_error: 'Wiedergabe konnte nicht gestartet werden: {e}', play_error: 'Wiedergabefehler: {e}', burn_in_failed: 'Untertitel konnten nicht eingebrannt werden. Wiedergabe ohne.',
            no_source: 'Keine abspielbare Quelle', cannot_play: 'Der Server kann diese Datei nicht abspielen',
            up_next: 'Nächste Folge', up_next_video: 'Nächstes Video', play_all: 'Alle abspielen', shuffle: 'Zufällig', queue_hint: 'CH+ nächstes Video', starts_in: 'Startet in {n} Sek.', play_now: 'Jetzt abspielen', cancel: 'Abbrechen',
            search_placeholder: 'Filme, Serien, Videos suchen…', search_hint: 'OK drücken zum Tippen', no_results: 'Keine Ergebnisse',
            language: 'Sprache', unknown: 'Unbekannt',
            sort: 'Sortieren', sort_name: 'Name', sort_added: 'Hinzugefügt', sort_released: 'Erscheinungsdatum',
            sort_rating: 'Bewertung', sort_played: 'Zuletzt gesehen', sort_random: 'Zufällig',
            ascending: 'Aufsteigend', descending: 'Absteigend',
            view: 'Ansicht', view_auto: 'Automatisch', view_poster: 'Poster', view_posterCard: 'Posterkarten',
            view_thumb: 'Vorschaubilder', view_thumbCard: 'Vorschaukarten', view_banner: 'Banner', view_list: 'Liste',
            favorites: 'Favoriten', latest_in: 'Neu in {name}', whos_watching: 'Wer schaut?',
            add_user: 'Benutzer hinzufügen', sign_out_user: '{name} abmelden',
            use_password: 'Passwort verwenden', pw_title: 'Mit Passwort anmelden', username: 'Benutzername', password: 'Passwort', sign_in: 'Anmelden', signing_in: 'Anmeldung …', pw_wrong: 'Falscher Benutzername oder falsches Passwort.', pw_error: 'Anmeldung fehlgeschlagen: {e}', pw_need_user: 'Gib einen Benutzernamen ein oder wähle einen aus.', qc_or_pw: 'Quick Connect oder Passwort',
            skip_intro: 'Intro überspringen', skip_recap: 'Rückblick überspringen', skip_preview: 'Vorschau überspringen',
            skip_credits: 'Abspann überspringen', cast: 'Besetzung', more_like_this: 'Ähnliche Titel', back_hide: 'Zurück ausblenden', group: 'Gruppieren', settings: 'Einstellungen', change: 'Ändern', open: 'Öffnen', group_channel: 'Kanal', group_none: 'Keine', no_channel: 'Ohne Kanal', no_channels: 'Keine Kanäle gefunden (die Videos haben kein Studio/keinen Kanal in Jellyfin).', update_available: 'TvFin {v} ist verfügbar – ./update.sh auf dem Server ausführen'
        },
        sv: {
            _name: 'Svenska',
            loading: 'Laddar…', error_title: 'Något gick fel', retry: 'Försök igen', error: 'Fel: {e}',
            connect_title: 'Anslut till din Jellyfin-server',
            connect_hint: 'TvFin letar efter servern i nätverket. Du kan också ange adressen, t.ex. 192.168.1.20 eller jellyfin.example.com',
            srv_searching: 'Söker efter Jellyfin i nätverket…', search_again: 'Sök igen', srv_none: 'Hittade ingen Jellyfin-server i nätverket – ange adressen.', srv_no_network: 'Kunde inte hitta tv:ns nätverk – ange adressen.',
            connect: 'Anslut', connecting: 'Ansluter…', server_not_found: 'Hittade ingen Jellyfin-server på "{s}"',
            qc_title: 'Logga in med Quick Connect',
            qc_hint: 'Öppna Jellyfin på telefonen eller datorn → Profil → Quick Connect och ange koden:',
            qc_disabled: 'Quick Connect är avstängt på servern. Aktivera det under Kontrollpanel → Allmänt → "Aktivera Quick Connect".',
            qc_error: 'Kunde inte hämta kod: {e}', new_code: 'Ny kod', change_server: 'Byt server', server: 'Server',
            logout: 'Logga ut', search: 'Sök', continue_watching: 'Fortsätt titta', next_up: 'Nästa avsnitt',
            libraries: 'Bibliotek', no_libraries: 'Inga bibliotek hittades.', empty: 'Tomt.',
            play: 'Spela', resume_from: 'Fortsätt från {t}', restart: 'Börja om', mark_played: 'Markera som sedd',
            played: 'Sedd', favorite: 'Favorit', ends_at: 'Slutar {t}', time_sep: ':',
            video: 'Video', audio: 'Ljud', subtitles: 'Undertexter', studio: 'Studio', genre: 'Genre', director: 'Regi',
            scenes: 'Scener', chapter: 'Kapitel {n}', runtime_hm: '{h} tim {m} min', runtime_m: '{m} min',
            off: 'Av', player_hint: '◀ ▶ spola 10 s · ▲ ljud och undertexter · OK paus · Tillbaka stopp',
            start_error: 'Kunde inte starta uppspelning: {e}', play_error: 'Uppspelningsfel: {e}', burn_in_failed: 'Undertexter kunde inte brännas in. Spelar utan.',
            no_source: 'Ingen spelbar källa', cannot_play: 'Servern kan inte spela upp den här filen',
            up_next: 'Nästa avsnitt', up_next_video: 'Nästa video', play_all: 'Spela alla', shuffle: 'Blanda', queue_hint: 'CH+ nästa video', starts_in: 'Startar om {n} s', play_now: 'Spela nu', cancel: 'Avbryt',
            search_placeholder: 'Sök filmer, serier, videor…', search_hint: 'Tryck OK för att skriva', no_results: 'Inga resultat',
            language: 'Språk', unknown: 'Okänt',
            sort: 'Sortera', sort_name: 'Namn', sort_added: 'Datum tillagd', sort_released: 'Utgivningsdatum',
            sort_rating: 'Betyg', sort_played: 'Senast sedd', sort_random: 'Slumpvis',
            ascending: 'Stigande', descending: 'Fallande',
            view: 'Visning', view_auto: 'Automatisk', view_poster: 'Affischer', view_posterCard: 'Affischkort',
            view_thumb: 'Miniatyrer', view_thumbCard: 'Miniatyrkort', view_banner: 'Banderoller', view_list: 'Lista',
            favorites: 'Favoriter', latest_in: 'Senast tillagt i {name}', whos_watching: 'Vem tittar?',
            add_user: 'Lägg till användare', sign_out_user: 'Logga ut {name}',
            use_password: 'Använd lösenord', pw_title: 'Logga in med lösenord', username: 'Användarnamn', password: 'Lösenord', sign_in: 'Logga in', signing_in: 'Loggar in …', pw_wrong: 'Fel användarnamn eller lösenord.', pw_error: 'Kunde inte logga in: {e}', pw_need_user: 'Skriv eller välj ett användarnamn.', qc_or_pw: 'Quick Connect eller lösenord',
            skip_intro: 'Hoppa över intro', skip_recap: 'Hoppa över sammanfattning', skip_preview: 'Hoppa över förhandstitt',
            skip_credits: 'Hoppa över eftertexter', cast: 'Medverkande', more_like_this: 'Mer som detta', back_hide: 'Tillbaka dölj', group: 'Gruppera', settings: 'Inställningar', change: 'Byt', open: 'Öppna', group_channel: 'Kanal', group_none: 'Ingen', no_channel: 'Utan kanal', no_channels: 'Inga kanaler hittades (videorna har ingen studio/kanal i Jellyfin).', update_available: 'TvFin {v} finns – kör ./update.sh på servern'
        },
        nb: {
            _name: 'Norsk',
            loading: 'Laster…', error_title: 'Noe gikk galt', retry: 'Prøv igjen', error: 'Feil: {e}',
            connect_title: 'Koble til Jellyfin-serveren din',
            connect_hint: 'TvFin leter etter serveren på nettverket. Du kan også skrive inn adressen, f.eks. 192.168.1.20 eller jellyfin.example.com',
            srv_searching: 'Søker etter Jellyfin på nettverket…', search_again: 'Søk igjen', srv_none: 'Fant ingen Jellyfin-server på nettverket – skriv inn adressen.', srv_no_network: 'Fant ikke TV-ens nettverk – skriv inn adressen.',
            connect: 'Koble til', connecting: 'Kobler til…', server_not_found: 'Fant ingen Jellyfin-server på "{s}"',
            qc_title: 'Logg inn med Quick Connect',
            qc_hint: 'Åpne Jellyfin på telefonen eller datamaskinen → Profil → Quick Connect, og skriv inn koden:',
            qc_disabled: 'Quick Connect er slått av på serveren. Slå det på under Kontrollpanel → Generelt → "Aktiver Quick Connect".',
            qc_error: 'Kunne ikke hente kode: {e}', new_code: 'Ny kode', change_server: 'Bytt server', server: 'Server',
            logout: 'Logg ut', search: 'Søk', continue_watching: 'Fortsett å se', next_up: 'Neste episode',
            libraries: 'Biblioteker', no_libraries: 'Ingen biblioteker funnet.', empty: 'Tomt.',
            play: 'Spill av', resume_from: 'Fortsett fra {t}', restart: 'Start på nytt', mark_played: 'Merk som sett',
            played: 'Sett', favorite: 'Favoritt', ends_at: 'Slutter {t}', time_sep: ':',
            video: 'Video', audio: 'Lyd', subtitles: 'Undertekster', studio: 'Studio', genre: 'Sjanger', director: 'Regi',
            scenes: 'Scener', chapter: 'Kapittel {n}', runtime_hm: '{h} t {m} min', runtime_m: '{m} min',
            off: 'Av', player_hint: '◀ ▶ spol 10 sek · ▲ lyd og undertekster · OK pause · Tilbake stopp',
            start_error: 'Kunne ikke starte avspilling: {e}', play_error: 'Avspillingsfeil: {e}', burn_in_failed: 'Undertekster kunne ikke brennes inn. Spiller av uten.',
            no_source: 'Ingen spillbar kilde', cannot_play: 'Serveren kan ikke spille av denne filen',
            up_next: 'Neste episode', up_next_video: 'Neste video', play_all: 'Spill alle', shuffle: 'Bland', queue_hint: 'CH+ neste video', starts_in: 'Starter om {n} sek', play_now: 'Spill nå', cancel: 'Avbryt',
            search_placeholder: 'Søk etter filmer, serier, videoer…', search_hint: 'Trykk OK for å skrive', no_results: 'Ingen resultater',
            language: 'Språk', unknown: 'Ukjent',
            sort: 'Sorter', sort_name: 'Navn', sort_added: 'Dato lagt til', sort_released: 'Utgivelsesdato',
            sort_rating: 'Vurdering', sort_played: 'Sist sett', sort_random: 'Tilfeldig',
            ascending: 'Stigende', descending: 'Synkende',
            view: 'Visning', view_auto: 'Automatisk', view_poster: 'Plakater', view_posterCard: 'Plakatkort',
            view_thumb: 'Miniatyrbilder', view_thumbCard: 'Miniatyrkort', view_banner: 'Bannere', view_list: 'Liste',
            favorites: 'Favoritter', latest_in: 'Nylig lagt til i {name}', whos_watching: 'Hvem ser på?',
            add_user: 'Legg til bruker', sign_out_user: 'Logg ut {name}',
            use_password: 'Bruk passord', pw_title: 'Logg inn med passord', username: 'Brukernavn', password: 'Passord', sign_in: 'Logg inn', signing_in: 'Logger inn …', pw_wrong: 'Feil brukernavn eller passord.', pw_error: 'Kunne ikke logge inn: {e}', pw_need_user: 'Skriv inn eller velg et brukernavn.', qc_or_pw: 'Quick Connect eller passord',
            skip_intro: 'Hopp over intro', skip_recap: 'Hopp over sammendrag', skip_preview: 'Hopp over forhåndsvisning',
            skip_credits: 'Hopp over rulletekst', cast: 'Medvirkende', more_like_this: 'Mer som dette', back_hide: 'Tilbake skjul', group: 'Grupper', settings: 'Innstillinger', change: 'Bytt', open: 'Åpne', group_channel: 'Kanal', group_none: 'Ingen', no_channel: 'Uten kanal', no_channels: 'Ingen kanaler funnet (videoene har ikke studio/kanal i Jellyfin).', update_available: 'TvFin {v} er klar – kjør ./update.sh på serveren'
        }
    };
    var order = ['da', 'en', 'de', 'sv', 'nb'];
    var KEY = 'tvfin-lang';

    function normalize(code) {
        code = String(code || '').toLowerCase().replace('_', '-');
        var base = code.split('-')[0];
        if (base === 'no' || base === 'nn') base = 'nb';
        return dict[base] ? base : null;
    }

    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { /* ignore */ }
    var lang = normalize(saved) || normalize(navigator.language) || 'en';
    try { document.documentElement.lang = lang; } catch (e) { /* ignore */ }

    function t(key, args) {
        var s = (dict[lang] && dict[lang][key]) || dict.en[key] || key;
        if (args) for (var k in args) if (args.hasOwnProperty(k)) s = s.split('{' + k + '}').join(args[k]);
        return s;
    }

    function set(code) {
        lang = normalize(code) || lang;
        try { localStorage.setItem(KEY, lang); } catch (e) { /* ignore */ }
    }

    function next() {
        set(order[(order.indexOf(lang) + 1) % order.length]);
        return lang;
    }

    // On the TV: use the TV's system language unless the user has picked one.
    function detectTv(cb) {
        if (saved || !window.tizen || !tizen.systeminfo) return;
        try {
            tizen.systeminfo.getPropertyValue('LOCALE', function (l) {
                var code = normalize(l.language);
                if (code && code !== lang) { lang = code; if (cb) cb(); }
            });
        } catch (e) { /* not available */ }
    }

    return {
        t: t, set: set, next: next, detectTv: detectTv,
        get lang() { return lang; },
        get name() { return dict[lang]._name; }
    };
})();
var t = I18n.t;
