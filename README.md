**English** | [Dansk](README.da.md)

# TvFin – a minimal Jellyfin player for Samsung TVs (Tizen)

- **Quick Connect** sign-in (no typing a password on the remote)
- **Continue watching** / **Next up** / libraries
- Playback through Samsung's AVPlay (direct play of mkv/mp4/HEVC etc., otherwise the server transcodes to HLS)
- Info page with chapters, audio/subtitle selection, auto-play next episode, search, sorting, view modes, favorites and latest rows, several users and 5 UI languages – see [CHANGELOG.md](CHANGELOG.md)
- **Play all** and **Shuffle** in folders and YouTube channels: plays the unwatched videos one after another, CH+ goes to the next
- **New from your channels** on the home screen: the newest unwatched video of each YouTube channel
- **Delete a video** from its info page, with a confirmation (the Jellyfin user must be allowed to delete media)
- **Cast** with photos, actor pages with their movies and series, and **More like this**
- **Funscript sessions** from the Funscript Session PC app, with the Handy in sync, tempo, vibrators/strokers via Intiface and the voice coach
- **Skip intro / credits** – needs Jellyfin 10.10+ with a media segment provider (e.g. the [Intro Skipper](https://github.com/intro-skipper/intro-skipper) plugin)
- Tells you on the home screen when a newer TvFin is on GitHub
- **Android version** (Android TV, tablets, phones) with ExoPlayer, e.g. for 4K – see [android/README.md](android/README.md)
- **Remembers where you left off** – the position is stored on the Jellyfin server (every 10 s, and on pause, seek and stop), so it stays in sync with your phone and other clients.

## Screenshots

![Home screen](docs/screenshots/home.png)

| | |
|---|---|
| ![Info page](docs/screenshots/detail.png) | ![Chapters](docs/screenshots/chapters.png) |
| ![Player with subtitles](docs/screenshots/player.png) | ![Audio and subtitle menu](docs/screenshots/tracks.png) |
| ![Library (posters)](docs/screenshots/library.png) | ![List view](docs/screenshots/list.png) |
| ![Search](docs/screenshots/search.png) | ![Quick Connect sign-in](docs/screenshots/login.png) |
| ![Favorites and latest additions](docs/screenshots/homerows.png) | ![Who's watching?](docs/screenshots/users.png) |
| ![Skip intro](docs/screenshots/skip.png) | ![Cast and more like this](docs/screenshots/cast.png) |
| ![Actor page](docs/screenshots/person.png) | |

_Demo content with made-up titles and generated artwork._

## Install from a Linux server (via GitHub)

The server needs Docker and git, and its IP must be set as the Developer IP on the TV.

```bash
git clone https://github.com/Tntdruid/TvFin.git
cd TvFin
./update.sh 192.168.1.50      # the TV's IP – remembered for next time
```

Update later with just `./update.sh` (pulls the latest code from GitHub and reinstalls).

**Several TVs:** give all the IPs once, `./update.sh 192.168.1.50 192.168.1.51`; after that `./update.sh` updates them all.
A TV that is turned off is skipped and listed at the end. Give the TVs fixed addresses in your router.

## Install from Windows

Requires **Docker Desktop** on the PC. It uses the same container as
[georift/install-jellyfin-tizen](https://github.com/Georift/install-jellyfin-tizen), just with this app.

1. **Developer Mode on the TV:** Apps → type `12345` (press "123" or hold Home for the keypad) →
   turn *Developer mode* on → enter the PC's IP address → restart the TV.
2. Find the TV's IP (Settings → General → Network → Network Status → IP Settings).
3. Run in this folder:

```powershell
.\install.ps1 192.168.1.50
```

(macOS/Linux: `./install.sh 192.168.1.50`)

The first run pulls the Docker image (~1–2 GB). The packaged app is also written to `dist/TvFin.wgt`.
To update, run the script again.

## Channel pictures for YouTube downloads

In *Group: Channel* a channel shows its own picture if Jellyfin has one for the studio, otherwise the picture of
its newest video. To get the real channel pictures from a YouTube downloader (e.g. `/srv/ytdl/avatars`, files named
after the channel), run `scripts/jellyfin-avatars.py` on that server. It matches the files to Jellyfin's studios
by name and uploads them as studio images (only new or changed ones), so they also show up in Jellyfin itself:

```bash
curl -fsSL https://raw.githubusercontent.com/Tntdruid/TvFin/main/scripts/jellyfin-avatars.py -o /usr/local/bin/jellyfin-avatars.py
JELLYFIN_URL=http://<jellyfin>:8096 JELLYFIN_API_KEY=<key> python3 /usr/local/bin/jellyfin-avatars.py /srv/ytdl/avatars
```

Files without a studio of the same name are listed with the most similar studio names in Jellyfin ("nothing
similar" usually means the channel's videos have no studio in Jellyfin). Add `--fuzzy` to use a clear best match
(at least 85 % alike and clearly better than the next), and `--dry-run` to see what would happen first.

The API key comes from Jellyfin → Dashboard → API Keys. Every night with cron (`crontab -e`):
`0 4 * * * JELLYFIN_URL=http://<jellyfin>:8096 JELLYFIN_API_KEY=<key> python3 /usr/local/bin/jellyfin-avatars.py /srv/ytdl/avatars >> /var/log/jellyfin-avatars.log 2>&1`

## Remote control

| Key | Menus | Player |
|---|---|---|
| Arrows | Move focus | ◀ ▶ seek 10 s, ▲ audio & subtitles |
| OK | Select | Pause/play |
| Back | Back / exit | Stop (saves position) |
| ⏪ ⏩ | | Seek 30 s |

## Testing in a browser

```powershell
node scripts/serve.js
```

Open http://localhost:8080 – arrow keys, Enter and Backspace/Esc work like the remote.

## Files

- `app/` – the Tizen app itself (`config.xml`, `index.html`, `js/`, `css/`)
- `android/` – the Android app (Kotlin + WebView + ExoPlayer) around `app/`
- `app/js/i18n.js` – UI translations (da, en, de, sv, nb)
- `scripts/tizen-install.sh` – runs inside the container: packages and installs
- `scripts/make-icon.js` – generates `app/icon.png`

<!-- jellyfin-projects:start -->
## More Jellyfin projects / Flere Jellyfin-projekter

| | 🇬🇧 | 🇩🇰 |
|---|---|---|
| [Jellyfin Music Stats](https://github.com/Tntdruid/jellyfin-music-stats) | Home Assistant add-on with music listening stats: top lists, genres, moods, Wrapped | Home Assistant-add-on med lyttestatistik for musik: top-lister, genrer, humør, Wrapped |
| [Jellyfin Video Stats](https://github.com/Tntdruid/jellyfin-video-stats) | Home Assistant add-on with viewing stats for movies, series and YouTube videos: progress, binges, transcoding, Wrapped | Home Assistant-add-on med seerstatistik for film, serier og YouTube-videoer: fremdrift, binge, transcoding, Wrapped |
| [Auto Artist Playlists](https://github.com/Tntdruid/jellyfin-plugin-auto-artist-playlists) | Jellyfin plugin that hearts the songs you listen to and adds them to a playlist per artist | Jellyfin-plugin, der giver hjerte til de sange, du hører, og samler dem i en playliste pr. kunstner |
| [Episode Title Fixer](https://github.com/Tntdruid/jellyfin-plugin-episode-title-fixer) | Jellyfin plugin that replaces placeholder episode titles like "Episode 11" with the original title | Jellyfin-plugin, der erstatter pladsholdere som "Afsnit 11" med afsnittets originale titel |
| [Tonefin](https://github.com/Tntdruid/tonefin) | Windows music player for Jellyfin that always reports what you play, so stats and plugins see every listen | Musikafspiller til Windows til Jellyfin, der altid rapporterer, hvad du spiller, så statistik og plugins ser hver lytning |
<!-- jellyfin-projects:end -->
