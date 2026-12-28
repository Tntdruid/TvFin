**English** | [Dansk](CHANGELOG.da.md)

# Changelog

All changes to TvFin. Update the TV by running `./update.sh` on the server.

## 1.19.1 – 2026-12-28

### Fixed
- Finding the Jellyfin server is more robust: TvFin now has a second way to get the TV's network address, searches once more with a longer wait when nothing answers, and shows where it searched.

## 1.19.0 – 2026-12-28

### Added
- **TvFin finds your Jellyfin server by itself**: the connect screen searches the network and lists the servers it finds, so you only press OK. You can still type the address, e.g. for a server outside your network or on another port than 8096.

## 1.18.0 – 2026-12-20

### Added
- **Sign in with username and password** as an alternative to Quick Connect ("Use password" on the sign-in screen). Users the server lists on its login page can be picked instead of typed, and users without a password are signed in right away. TvFin remembers the method you used last.

### Fixed
- MPEG-2 videos (DVD rips) failed with a connection error on the TV. The server now converts them to H.264 instead of sending them to the TV as they are.

## 1.17.1 – 2026-12-20

### Fixed
- Videos with image subtitles (DVD/PGS) as the default track failed with a connection error when the server could not burn them in. TvFin now tries again without subtitles.

## 1.17.0 – 2026-12-18

### Removed
- The Android version (`android/`). TvFin is now only for Samsung Tizen TVs. The old Android app is still in the git history (tag v1.16.1).

## 1.16.1 – 2026-12-17

### Fixed
- Installing failed on some Docker servers with "unable to allocate file descriptor table – out of memory".
- `update.sh` now tells a TV that doesn't answer from an installation that failed.

## 1.16.0 – 2026-12-17

### Added
- **Delete a video** from its info page, with a confirmation popup showing the title and size. Jellyfin deletes the whole folder when a video is alone in it: the popup says so, and TvFin refuses if sub-folders have other videos. The button is only shown when the Jellyfin user is allowed to delete media.
- **New from your channels** on the home screen: the newest unwatched video of each channel.

### Fixed
- *Group: Channel* left out videos without a channel (studio) in Jellyfin. They are now grouped by their folder, and loose videos are under "No channel".

## 1.15.1 – 2026-12-17

### Changed
- `update.sh` can update several TVs: `./update.sh 192.168.1.50 192.168.1.51` remembers them all, and `./update.sh` then updates each one. A TV that is turned off is skipped and listed at the end.

## 1.15.0 – 2026-12-12

### Added
- **Play all** and **Shuffle** in folders and YouTube channels: plays the unwatched videos one after another in the chosen order (everything if it has all been watched). A card shows the next video for the last 10 seconds; CH+ goes to the next video without marking the current one as watched.

## 1.14.1 – 2026-12-12

### Changed
- The number of videos in a folder or channel is now shown on the picture instead of after the name, so a long name can no longer hide it.

## 1.14.0 – 2026-12-11

### Added
- Folders and channels show how many videos they hold after the name, e.g. "Kelly Hays (5)"; series show the number of unwatched episodes in a badge, like Jellyfin.

## 1.13.2 – 2026-12-11

### Added
- `scripts/jellyfin-avatars.py`: files without a studio of the same name are listed with the most similar studio names in Jellyfin ("nothing similar" usually means the channel's videos have no studio). `--fuzzy` uses a clear best match (at least 85 % alike and clearly better than the next), never a studio that has its own file.

## 1.13.1 – 2026-12-11

### Changed
- **Thumbs is the default view** in folders and libraries (a view you have chosen for a folder is kept).
- **YouTube is sorted by date added, oldest first** by default – the library (recognised by "YouTube" in its name) and everything in it, channels and sub-folders included. Other folders still sort by name.

### Fixed
- **Channels without a picture in *Group: Channel*** now show the picture of their newest video (one extra request for the whole library); channels with their own studio image keep it.

### Added
- `scripts/jellyfin-avatars.py`: puts channel pictures from a YouTube downloader (e.g. `/srv/ytdl/avatars`, files named after the channel) into Jellyfin as studio images, matched by name; only new or changed pictures, so it can run nightly from cron. See the README.

## 1.13.0 – 2026-12-01

### Added
- **Android version** (Android TV / Google TV, tablets and phones) in `android/`: the same app in a thin Kotlin wrapper with **ExoPlayer** instead of AVPlay. Install the APK from the GitHub release (sideload) – see [android/README.md](android/README.md).
  - Tells Jellyfin exactly what the device can decode, so e.g. **4K HEVC/H.264/VP9 is played directly** (up to 200 Mbit/s); files the device can't decode in 4K (e.g. AV1 on a Galaxy Tab S7) are transcoded by the server in 4K instead of failing.
  - Remote (D-pad, Back, media and colour keys) and touch: tap/swipe to scroll, tap in the player for controls/pause, tap the time bar to seek, back gesture to stop.
  - Funscript works too, and tempo is smooth with ExoPlayer.

## 1.12.1 – 2026-11-28

### Fixed
- **"Resume from" could be far behind** (e.g. 2:18 after stopping at 2:32 in a 4-hour stream) when Jellyfin didn't save TvFin's playback reports. Now:
  - the info page shows right away where TvFin actually stopped,
  - the stop report is retried if it fails,
  - a few seconds after stopping, TvFin checks what Jellyfin saved and, if it's more than a minute off, sets the position directly (user data). If even that doesn't stick, a message shows both times instead of failing silently.
- Stopped past 90 % of the runtime counts as watched: *Play* is offered instead of *Resume*, like in Jellyfin.

## 1.12.0 – 2026-11-28

### Added
- **Funscript: voice coach on the TV.** The recorded lines from the Funscript app are played at the same moments as on the PC: start, end of warm-up, faster/slower/pause/burst/edge/finale at clip changes, last minute, "10 sec …" and the countdown 10…1, and the last line when the session ends. The video is turned down while a line plays (with the browser player; AVPlay follows the TV's volume). Only lines that are recorded are played. Switch it off under *Settings → 🗣 Voice coach*.
  - Needs Funscript 1.2.0.

## 1.11.0 – 2026-11-20

### Added
- **Funscript: tempo.** CH + / blue makes a session 5 % faster, CH – / yellow 5 % slower (50–150 %), green goes back to 100 %. The video and the Handy follow. The TV's own player (AVPlay) can't play at e.g. 105 %, so then the clip is played with the browser video player; if the TV can't play the file that way, it goes back to 100 % and says so.
- **Funscript: vibrators and strokers via Intiface.** Turn on *Settings → 📳 Intiface*; the TV connects to Intiface Central on the Funscript PC (`ws://<PC>:12345`). Motor 1 follows the session's `vib` track and motor 2 `vib2` (like on the PC), strokers such as an OSR follow the stroke script. Everything stops on pause, seek, clip change and stop. Intiface Central must listen on the network ("Listen on all network interfaces").
  - Needs Funscript 1.1.0 (sends the vib tracks to the TV).

## 1.10.0 – 2026-11-16

### Added
- **⚙ Settings** page (button on the home screen, next to Search): language, the Funscript connection (connect, open or forget) and the app version. The language button moved here from the home screen.
- **Funscript is found automatically:** *Settings → Connect Funscript* searches the home network for the Funscript app (port 8001) and lists the PCs it finds – select one and allow the TV on the PC. Typing the address still works if nothing is found.
  - Needs the matching Funscript update (`/tv/hello`).

### Changed
- *Connect Funscript* moved from *Who's watching?* to Settings, and *Forget connection* moved from the Funscript screen to Settings.

## 1.9.0 – 2026-11-16

### Added
- **Funscript: continue where you left off.** When you stop in the middle of a session, *▶ Continue «name» from …* is shown at the top of the Funscript screen. The position is shared with the Funscript app on the PC, so you can stop on the TV and go on at the PC – or the other way round.
- **Funscript: the TV reports back to the PC app.** A session played on the TV counts as played, and the played time shows up in Funscript's 📊 Statistics.
- Needs the matching Funscript update (new TV endpoints for played time and position).

## 1.8.0 – 2026-11-16

### Added
- **Funscript sessions on the TV:** play saved sessions from the Funscript Session app on the PC.
  - Pairing like Quick Connect: *Who's watching? → 🎬 Connect Funscript*, enter the PC's address (shown in Funscript under *Remote*), and press **Allow** in Funscript on the PC. Saved per TvFin user; a *🎬 Funscript* button then appears on the home screen.
  - The session's clips play one after another; ◀ ▶ seek 10 s, ▲ next clip, ▼ previous clip, OK pause, Back stop.
  - **Handy** (API v3, HSSP): if you choose to send the Handy set-up along when allowing the TV, the Handy follows the session script – it pauses at clip changes and resyncs, and is corrected if it drifts.
  - Needs the matching Funscript update (TV endpoints on its phone-remote server).

## 1.7.0 – 2026-11-16

### Added
- **Group a library by channel:** the *📺 Group* button in a library switches between *None* and *Channel*. With *Channel* you see one card per channel (Jellyfin's *studio* – for downloaded YouTube videos that's the channel), and selecting one shows only that channel's videos, from anywhere in the library. Nothing has to be moved on the server.
  - Remembered per library; each channel has its own sorting and view.
  - *Latest in … ›* still opens the newest videos, not the channel list.

## 1.6.3 – 2026-11-15

### Added
- **Ends at** in the player: the time the video will finish (e.g. *Ends at 18:24*) next to the duration. While seeking it shows when it would end from the new position.
- **Back to the top:** when you've scrolled down a page, **Back** first jumps to the top. Press Back again to go back (or leave the app from the home screen) as before.

## 1.6.2 – 2026-11-15

### Added
- The *Latest in …* headings on the home screen are now links (**Latest in YouTube ›**): select one to open that library sorted by date added, newest first. The library's own saved sorting is left as it was.

## 1.6.1 – 2026-11-15

### Changed
- **Next episode starts before the credits finish:** a *Next episode* card now appears in the player when the credits start (or 30 seconds before the end if Jellyfin doesn't know where the credits are). After a 10-second countdown the next episode starts right away – no more waiting for the credits to finish.
  - **OK** starts it immediately, **Back** hides the card and lets you watch the credits.
  - The countdown follows playback, so it pauses when you pause.

## 1.6.0 – 2026-11-15

### Added
- **Cast** on the info page: photos, names and roles of the actors (initials when there is no photo).
- **Actor pages:** select an actor to see their photo, birth year, birthplace, biography and every movie and series they're in on your server, newest first.
- **More like this** on the info page (for episodes it uses the series).

## 1.5.0 – 2026-11-14

### Added
- **Skip intro / recap / credits:** a *Skip intro* button appears while an intro plays; press OK to jump past it. At the credits of an episode the button says *Next episode ▶* and goes straight to the next-episode countdown.
  - Uses Jellyfin 10.10+ media segments (needs a segment provider such as the Intro Skipper plugin), with a fallback to Intro Skipper's own endpoints on older servers.
- **New version notice:** the home screen shows "TvFin x.y.z is available – run ./update.sh on the server" when a newer version is on GitHub (checked at most every 6 hours).

## 1.4.1 – 2026-11-14

### Fixed
- 4:3 videos were stretched to 16:9 on the TV. The player now keeps the video's aspect ratio (black bars on the sides).

## 1.4.0 – 2026-11-14

### Added
- **More rows on the home screen:** *Favorites* and *Latest in …* for each library (new episodes are grouped per series, like in Jellyfin).
- **Several users on one TV:** the user button on the home screen opens *Who's watching?*, where you can switch user, add a new one with Quick Connect, or sign out just one of them. With more than one saved user, the app asks who's watching at startup.
  - Each user gets their own device ID, so Jellyfin keeps their sessions and watch progress apart.
  - Existing sign-ins are kept when updating.

## 1.3.1 – 2026-11-14

### Fixed
- Subtitles are hidden while the audio/subtitle menu is open, so they no longer show through it.

### Docs
- Screenshots in the README.
- Links to the other Jellyfin projects.

## 1.3.0 – 2026-11-14

### Added
- **View modes in folders** (like Jellyfin web): the *▦ View* button cycles through
  *Automatic*, *Posters*, *Poster cards*, *Thumbs*, *Thumb cards*, *Banners* and *List*.
  The choice is remembered per folder – including inside series and seasons.
  - *List* shows a small image with title, year, runtime, rating and a short overview.
  - *Banners* uses Jellyfin's banner images and falls back to thumb/backdrop.

### Fixed
- The language button on the server and sign-in screens is now on its own line, so pressing down from the input goes to *Connect*.

## 1.2.1 – 2026-11-14

### Fixed
- **Bigger thumbnails:** cards are now 560 px wide (was 420), posters 300 px (was 240), with larger text and sharper images.
- If the TV reports a screen wider than 1920 px (e.g. 4K), the whole app is scaled up so nothing looks tiny.

## 1.2.0 – 2026-11-14

### Added
- **UI languages:** Danish, English, German, Swedish and Norwegian. Follows the TV's language automatically and can be switched with the 🌐 button on the home screen.
- **Audio and subtitles:** press **▲** during playback to choose audio track and subtitles. Your language choice is remembered.
  - Text subtitles (SRT, ASS, VTT …) are rendered by the app, so no transcoding is needed.
  - Image subtitles (PGS/DVD) are burned in by the server.
- **Auto-play next episode:** when an episode ends, "Next episode – starts in 10 sec" is shown with *Play now* and *Cancel*.
- **Search:** 🔍 button on the home screen; searches movies, series, episodes and videos.
- **Sorting in folders:** name, date added, release date, rating, last played or random, ascending or descending. Remembered per folder.

### Fixed
- Left/right navigation could skip buttons placed close together.
- Pressing down from an input now goes to the left-most element instead of an arbitrary one.

## 1.1.0 – 2026-11-14

### Added
- **Info page** when selecting a video: image, year, runtime, "ends at", video and audio info, overview, studio and genre.
- Buttons for **Play / Resume**, **Start over**, **Mark as played** and **Favorite**.
- **Scenes:** chapter images; pick a chapter to start from there.

## 1.0.1 – 2026-11-14

### Fixed
- Thumbnails were not shown when the server didn't send image tags. The app now tries several image types in turn.

## 1.0.0 – 2026-11-14

First release.
- Sign in with **Quick Connect**.
- Home screen with *Continue watching*, *Next up* and libraries.
- Playback with Samsung's AVPlay (direct play or HLS transcoding from the server).
- **Remembers where you left off:** the position is stored on the Jellyfin server.
- Install via Docker (same container as georift/install-jellyfin-tizen) and `update.sh` from GitHub.
