/* Screens, routing and remote control. */
var App = (function () {
    var root = document.getElementById('app');
    var stack = [];          // [{ name, params, focusKey }]
    var screen = null;       // active screen instance
    var dialog = null;

    function esc(s) {
        return String(s === undefined || s === null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    var toastTimer;
    function toast(msg) {
        var box = document.getElementById('toast');
        box.textContent = msg;
        box.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { box.classList.add('hidden'); }, 5000);
    }

    // ---------- Router ----------
    function go(name, params, replace) {
        if (screen && stack.length) stack[stack.length - 1].focusKey = Nav.current ? Nav.current.getAttribute('data-key') : null;
        if (replace) stack.pop();
        stack.push({ name: name, params: params || {}, focusKey: null });
        render();
    }

    function back() {
        if (dialog) { closeDialog(); return; }
        // Scrolled down? Back first jumps to the top of the page; the next Back goes back as usual
        var sc = root.querySelector('[data-scroll="y"]');
        var first = screen && screen.initialFocus ? root.querySelector(screen.initialFocus) : null;
        if (sc && sc.scrollTop > 100 && first && Nav.current !== first) {
            Nav.focus(first);
            sc.scrollTop = 0;
            return;
        }
        if (stack.length <= 1) { exitApp(); return; }
        stack.pop();
        render();
    }

    function exitApp() {
        try { tizen.application.getCurrentApplication().exit(); } catch (e) { /* browser */ }
    }

    async function render() {
        if (screen && screen.destroy) screen.destroy();
        var entry = stack[stack.length - 1];
        var token = {};
        render.token = token;
        screen = Screens[entry.name](entry.params, entry);
        root.innerHTML = '<div class="loading">' + esc(t('loading')) + '</div>';
        try {
            var html = await screen.render();
            if (render.token !== token) return;
            root.innerHTML = html;
            Nav.setScope(root);
            if (screen.mounted) screen.mounted();
            var target = entry.focusKey ? root.querySelector('[data-key="' + entry.focusKey + '"]') : null;
            if (target) Nav.focus(target); else Nav.focusFirst(screen.initialFocus);
        } catch (e) {
            if (render.token !== token) return;
            if (e.status === 401) { Api.state.token = null; go(loginScreen(), {}, true); return; }
            root.innerHTML = '<div class="center-box"><h1>' + esc(t('error_title')) + '</h1><p class="muted">' + esc(e.message || e) +
                '</p><div class="btn focusable" data-action="retry" data-key="retry">' + esc(t('retry')) + '</div>' +
                '<div class="btn focusable" data-action="server" data-key="server">' + esc(t('change_server')) + '</div></div>';
            Nav.setScope(root);
            Nav.focusFirst();
            screen = {
                action: function (a) { if (a === 'retry') render(); else go('server', {}, true); }
            };
        }
    }

    // ---------- Dialog ----------
    function openDialog(html, onAction, onClose) {
        closeDialog();
        dialog = { prevFocus: Nav.current, onAction: onAction, onClose: onClose, el: document.createElement('div') };
        dialog.el.className = 'dialog-backdrop';
        dialog.el.innerHTML = '<div class="dialog">' + html + '</div>';
        document.body.appendChild(dialog.el);
        Nav.setScope(dialog.el);
        Nav.focusFirst();
    }
    function closeDialog() {
        if (!dialog) return;
        var d = dialog;
        dialog = null;
        d.el.parentNode.removeChild(d.el);
        if (d.onClose) d.onClose();
        Nav.setScope(root);
        if (d.prevFocus && root.contains(d.prevFocus)) Nav.focus(d.prevFocus); else Nav.focusFirst();
    }

    // ---------- Cards ----------
    function isWide(it) { return it.Type === 'Episode' || it.Type === 'Video' || it.Type === 'CollectionFolder' || it.Type === 'UserView'; }

    function cardTexts(it, keyPrefix) {
        var title = it.Name, sub = '';
        if (it.Type === 'Episode') {
            title = it.SeriesName || it.Name;
            sub = 'S' + (it.ParentIndexNumber || 0) + ':E' + (it.IndexNumber || 0) + ' · ' + it.Name;
            if (keyPrefix === 'lib') { title = (it.IndexNumber ? it.IndexNumber + '. ' : '') + it.Name; sub = ''; }
        } else if (it.channelName && keyPrefix.indexOf('new-') === 0) {
            sub = it.channelName;
        } else if (it.ProductionYear && !it.IsFolder) {
            sub = String(it.ProductionYear);
        }
        return { title: title, sub: sub };
    }

    // Image + fallback name + played badge + progress (shared by all view modes)
    function imageBlock(it, urls) {
        var ud = it.UserData || {};
        var pct = ud.PlayedPercentage || 0;
        return '<span class="poster-fallback">' + esc(it.Name) + '</span>' +
            (urls.length ? '<img class="poster-img" src="' + esc(urls[0]) + '" data-alt="' + esc(urls.slice(1).join('|')) +
                '" onerror="App.imgErr(this)" alt="">' : '') +
            (ud.Played ? '<span class="badge">✓</span>' : countBadge(it)) + folderCount(it) +
            (pct > 0 && pct < 100 ? '<div class="progress"><i style="width:' + pct + '%"></i></div>' : '');
    }

    // Like Jellyfin: series and seasons show how many episodes are unwatched
    function countBadge(it) {
        var n = (it.Type === 'Series' || it.Type === 'Season') && (it.UserData || {}).UnplayedItemCount;
        return n > 0 ? '<span class="count-badge">' + n + '</span>' : '';
    }
    // Other folders (and channels) show their item count on the picture, where a long name cannot hide it
    function folderCount(it) {
        if (!it.IsFolder || /^(Series|Season|CollectionFolder|UserView)$/.test(it.Type)) return '';
        return sizeBadge(it.ChildCount);
    }
    function sizeBadge(n) {
        return parseInt(n, 10) > 0 ? '<span class="size-badge"><i></i>' + esc(n) + '</span>' : '';
    }

    // mode: undefined/'auto' | 'poster' | 'posterCard' | 'thumb' | 'thumbCard' | 'banner' | 'list'
    // ---------- Resume positions ----------
    // Where TvFin just stopped, per item. The server may save the stop a little later (or keep an older
    // position), so for a while TvFin's own value is shown instead of a stale one from the server.
    var RECENT_MS = 15 * 60 * 1000;
    var recentStops = {};

    function rememberStop(item, posMs, ended) {
        if (!item || posMs === null || posMs === undefined) return;
        var rec = recentStops[item.Id] = { ticks: Math.round(posMs * 10000), ended: !!ended, at: Date.now() };
        if (!ended) setTimeout(function () { verifyStop(item, rec); }, 4000);
    }

    // A few seconds after a stop: did the server save the position? If it's more than a minute off,
    // set it directly; if even that doesn't stick, say so (with both times) instead of failing silently.
    async function verifyStop(item, rec) {
        if (nearEnd(item, rec.ticks) || rec.ticks < 60 * 10000000) return;   // watched / barely started
        var MIN = 60 * 10000000;
        function off(it) { return Math.abs(((it.UserData && it.UserData.PlaybackPositionTicks) || 0) - rec.ticks) > MIN; }
        try {
            var it = await Api.item(item.Id);
            if (!off(it)) return;
            var server = (it.UserData && it.UserData.PlaybackPositionTicks) || 0;
            console.warn('TvFin: server saved ' + server + ' ticks, stopped at ' + rec.ticks + ' – fixing');
            await Api.setPosition(item.Id, rec.ticks);
            it = await Api.item(item.Id);
            if (off(it)) {
                toast(t('position_not_saved', { tv: Player.fmt(rec.ticks / 10000), server: Player.fmt(server / 10000) }));
            }
        } catch (e) {
            toast(t('position_not_saved', { tv: Player.fmt(rec.ticks / 10000), server: '?' }) + ' (' + (e.message || e) + ')');
        }
    }

    // Like Jellyfin: past 90 % of the runtime counts as watched to the end
    function nearEnd(it, ticks) { return !!(it.RunTimeTicks && ticks >= it.RunTimeTicks * 0.9); }

    // Updates it.UserData with our own just-stopped position when the server's differs by more than 30 s
    function withRecentStop(it) {
        var rec = it && recentStops[it.Id];
        if (!rec || Date.now() - rec.at > RECENT_MS) return it;
        var ud = it.UserData = it.UserData || {};
        if (Math.abs((ud.PlaybackPositionTicks || 0) - rec.ticks) < 30 * 10000000 && !rec.ended) return it;
        var done = rec.ended || nearEnd(it, rec.ticks);
        ud.PlaybackPositionTicks = done ? 0 : rec.ticks;
        if (done) ud.Played = true;
        if (it.RunTimeTicks) ud.PlayedPercentage = done ? 0 : rec.ticks / it.RunTimeTicks * 100;
        return it;
    }

    // Position to offer "Resume from …" at: 0 = start from the beginning
    function resumeTicks(it) {
        var ticks = (it.UserData && it.UserData.PlaybackPositionTicks) || 0;
        return nearEnd(it, ticks) ? 0 : ticks;
    }

    function card(it, wide, keyPrefix, mode) {
        withRecentStop(it);
        if (mode === 'list') return listItem(it, keyPrefix);
        var cls = 'card focusable';
        var urls;
        if (mode === 'banner') {
            cls += ' banner';
            urls = Api.bannerUrls(it, 300);
        } else {
            if (mode === 'poster' || mode === 'posterCard') wide = false;
            if (mode === 'thumb' || mode === 'thumbCard') wide = true;
            if (wide) cls += ' wide';
            if (mode === 'posterCard' || mode === 'thumbCard') cls += ' boxed';
            urls = Api.imageUrls(it, wide, wide ? 420 : 560);
        }
        var tx = cardTexts(it, keyPrefix);
        return '<div class="' + cls + '" data-key="' + keyPrefix + '-' + it.Id + '" data-id="' + it.Id + '" data-action="item">' +
            '<div class="poster">' + imageBlock(it, urls) + '</div>' +
            '<div class="card-title">' + esc(tx.title) + '</div>' +
            (tx.sub ? '<div class="card-sub">' + esc(tx.sub) + '</div>' : '') + '</div>';
    }

    function listItem(it, keyPrefix) {
        var wide = isWide(it);
        var tx = cardTexts(it, keyPrefix);
        var meta = [];
        if (tx.sub) meta.push(tx.sub);
        if (it.RunTimeTicks && !it.IsFolder) meta.push(runtimeText(it.RunTimeTicks));
        if (it.CommunityRating) meta.push('★ ' + it.CommunityRating.toFixed(1));
        var overview = it.Overview ? it.Overview.replace(/<[^>]+>/g, ' ') : '';
        return '<div class="list-item focusable" data-key="' + keyPrefix + '-' + it.Id + '" data-id="' + it.Id + '" data-action="item">' +
            '<div class="list-img' + (wide ? ' wide' : '') + '">' + imageBlock(it, Api.imageUrls(it, wide, wide ? 240 : 300)) + '</div>' +
            '<div class="list-text"><div class="card-title">' + esc(tx.title) + '</div>' +
            (meta.length ? '<div class="card-sub">' + esc(meta.join('  ·  ')) + '</div>' : '') +
            (overview ? '<div class="list-overview">' + esc(overview) + '</div>' : '') +
            '</div></div>';
    }

    // wide: true/false, or 'auto' to pick per item (posters for movies/series, thumbs for episodes)
    // link: optional { action, id } – makes the heading a focusable "Title ›" link
    function row(title, items, wide, key, link) {
        if (!items.length) return '';
        var head = link
            ? '<span class="row-link focusable" data-action="' + link.action + '" data-id="' + esc(link.id) + '" data-key="hdr-' + esc(key) + '">' + esc(title) + ' ›</span>'
            : esc(title);
        return '<section class="row"><h2>' + head + '</h2><div class="row-items" data-scroll="x">' +
            items.map(function (it) { return card(it, wide === 'auto' ? isWide(it) : wide, key); }).join('') + '</div></section>';
    }

    // User picture, or a colored circle with the first letter
    function avatar(acc, size) {
        var url = Api.userImageUrl(acc);
        var letter = esc(((acc.userName || '?').charAt(0) || '?').toUpperCase());
        var h = 0;
        for (var i = 0; i < (acc.userId || '').length; i++) h = (h * 31 + acc.userId.charCodeAt(i)) % 100000;
        var hue = Math.round(h * 137.508) % 360;   // golden angle: similar IDs still get distinct colors
        return '<span class="avatar ' + (size || '') + '" style="background:hsl(' + hue + ',55%,45%)">' + letter +
            (url ? '<img src="' + esc(url) + '" onerror="this.parentNode.removeChild(this)" alt="">' : '') + '</span>';
    }

    // Common handling of a selected item (folder -> open, video -> info page).
    function openItem(it) {
        if (it.IsFolder || it.Type === 'CollectionFolder' || it.Type === 'UserView') {
            go('library', { item: it });
            return;
        }
        go('detail', { item: it });
    }

    // Save focus and redraw the current screen (e.g. after played/favorite).
    function refresh() {
        var entry = stack[stack.length - 1];
        if (entry && Nav.current) entry.focusKey = Nav.current.getAttribute('data-key');
        render();
    }

    function runtimeText(ticks) {
        var min = Math.round(ticks / 600000000);
        var h = Math.floor(min / 60);
        return h ? t('runtime_hm', { h: h, m: min % 60 }) : t('runtime_m', { m: min });
    }

    function clock(d) {
        var m = d.getMinutes();
        return d.getHours() + t('time_sep') + (m < 10 ? '0' : '') + m;
    }

    function streamLines(it) {
        var src = it.MediaSources && it.MediaSources[0];
        var streams = (src && src.MediaStreams) || it.MediaStreams || [];
        var video = null, audio = null, subs = [];
        streams.forEach(function (s) {
            if (s.Type === 'Video' && !video) video = s;
            else if (s.Type === 'Audio' && (!audio || s.IsDefault && !audio.IsDefault)) audio = s;
            else if (s.Type === 'Subtitle') subs.push(s.Language || s.DisplayTitle || '?');
        });
        var lines = [];
        if (video) lines.push([t('video'), video.DisplayTitle || ((video.Height ? video.Height + 'p ' : '') + (video.Codec || '').toUpperCase())]);
        if (audio) lines.push([t('audio'), audio.DisplayTitle || audio.Codec]);
        if (subs.length) lines.push([t('subtitles'), subs.join(', ')]);
        return lines;
    }

    function play(it, ticks) {
        var entry = stack[stack.length - 1];
        if (entry && Nav.current) entry.focusKey = Nav.current.getAttribute('data-key');
        Player.start(it, ticks, function (last, ended, next, posMs) {
            rememberStop(last, posMs, ended);
            if (next) playNextEpisode(next);                   // from the in-player card
            else if (ended && last && last.Type === 'Episode') upNext(last);
            else render();
        });
    }

    // "Play all": plays list[i] and goes on with the next one until the list ends or the user stops
    async function playQueue(list, i) {
        var entry = stack[stack.length - 1];
        if (entry && Nav.current) entry.focusKey = Nav.current.getAttribute('data-key') || entry.focusKey;
        var full;
        try { full = withRecentStop(await Api.item(list[i].Id)); } catch (e) {
            toast(t('error', { e: e.message || e }));
            render();
            return;
        }
        if (Player.active || stack[stack.length - 1] !== entry) return;   // the user went somewhere else meanwhile
        Player.start(full, resumeTicks(full), function (last, ended, next, posMs) {
            rememberStop(last, posMs, ended);
            if (next) playQueue(list, i + 1);
            else render();
        }, { queue: { next: list[i + 1] || null, pos: i + 1, count: list.length } });
    }

    // Start an episode straight away; the info page behind it switches to that episode
    async function playNextEpisode(next) {
        try {
            var full = await Api.item(next.Id);
            var entry = stack[stack.length - 1];
            if (entry && entry.name === 'detail') { entry.params.item = full; entry.focusKey = null; }
            var pos = full.UserData && full.UserData.PlaybackPositionTicks;
            play(full, pos > 0 ? pos : 0);
        } catch (e) {
            toast(t('error', { e: e.message || e }));
            render();
        }
    }

    // After an episode: show "Next episode in 10 sec" and start it automatically.
    async function upNext(last) {
        await render();
        var next = null;
        try { next = await Api.nextEpisode(last); } catch (e) { /* none */ }
        if (!next || Player.active) return;
        var n = 10, timer = null;
        var img = Api.imageUrls(next, true, 300);
        openDialog(
            '<div class="upnext-label">' + esc(t('up_next')) + '</div>' +
            '<div class="upnext-img">' + (img.length ? '<img class="poster-img" src="' + esc(img[0]) + '" data-alt="' + esc(img.slice(1).join('|')) + '" onerror="App.imgErr(this)" alt="">' : '') + '</div>' +
            '<h2>' + esc('S' + (next.ParentIndexNumber || 0) + ':E' + (next.IndexNumber || 0) + ' · ' + next.Name) + '</h2>' +
            '<p class="muted" id="upnext-count">' + esc(t('starts_in', { n: n })) + '</p>' +
            '<div class="btn primary focusable" data-action="now">▶ ' + esc(t('play_now')) + '</div>' +
            '<div class="btn focusable" data-action="cancel">' + esc(t('cancel')) + '</div>',
            function (a) {
                closeDialog();
                if (a === 'now') startNext();
            },
            function () { clearInterval(timer); });
        timer = setInterval(function () {
            n--;
            var c = document.getElementById('upnext-count');
            if (c) c.textContent = t('starts_in', { n: n });
            if (n <= 0) { closeDialog(); startNext(); }
        }, 1000);

        function startNext() { playNextEpisode(next); }
    }

    // ---------- Screens ----------
    var Screens = {};

    Screens.server = function () {
        var alive = true, searching = false, connecting = false;

        // Look for Jellyfin servers on the network and list them as buttons, so nothing has to be typed
        async function search() {
            if (searching) return;
            searching = true;
            var box = document.getElementById('server-found'), status = document.getElementById('server-search');
            var start = Nav.current && status.contains(Nav.current) ? null : Nav.current;
            box.innerHTML = '';
            status.textContent = t('srv_searching');
            if (!start) Nav.focus(document.getElementById('server-input'));
            var res = await Api.discover(function (hit) {
                if (!alive) return;
                var b = document.createElement('div');
                b.className = 'btn focusable primary';
                b.setAttribute('data-action', 'pick');
                b.setAttribute('data-url', hit.url);
                b.setAttribute('data-key', 'srv-' + hit.host);
                b.textContent = hit.name + ' (' + hit.host + ')';
                box.appendChild(b);
                // Jump to the first server found, unless the user is typing or has moved on
                var input = document.getElementById('server-input');
                if (box.children.length === 1 && Nav.current === input && document.activeElement !== input) Nav.focus(b);
            }, function () { return alive; });
            searching = false;
            if (!alive) return;
            status.innerHTML = '';
            if (!box.children.length) status.textContent = res.networks.length ?
                t('srv_none') + ' (' + res.networks.map(function (n) { return n + '.x'; }).join(', ') + ')' :
                t('srv_no_network') + ' (' + res.info + ')';
            var again = document.createElement('div');
            again.className = 'btn small focusable';
            again.setAttribute('data-action', 'search');
            again.setAttribute('data-key', 'search');
            again.textContent = '↻ ' + t('search_again');
            status.appendChild(again);
        }

        async function connect(address) {
            if (connecting) return;
            connecting = true;
            var err = document.getElementById('server-error');
            err.textContent = t('connecting');
            try {
                await Api.connect(address);
                if (alive) go(loginScreen(), {}, true);
            } catch (e) {
                err.textContent = e.message;
            }
            connecting = false;
        }

        var s = {
            initialFocus: '#server-input',
            render: function () {
                var prev = Api.state.server ? Api.state.server.replace(/^https?:\/\//, '') : '';
                return '<div class="center-box">' +
                    '<div class="logo big">TvFin</div>' +
                    '<h1>' + esc(t('connect_title')) + '</h1>' +
                    '<p class="muted">' + esc(t('connect_hint')) + '</p>' +
                    '<div id="server-found" class="fun-found"></div>' +
                    '<div id="server-search" class="muted fun-search"></div>' +
                    '<input id="server-input" class="input focusable" data-key="input" data-submit="connect" type="text" value="' + esc(prev) + '" placeholder="192.168.1.20" autocomplete="off">' +
                    '<div class="btn focusable primary" data-action="connect" data-key="connect">' + esc(t('connect')) + '</div>' +
                    '<p class="error" id="server-error"></p>' +
                    '<div class="btn small focusable" data-action="lang" data-key="lang">🌐 ' + esc(I18n.name) + '</div></div>';
            },
            mounted: function () { search(); },
            destroy: function () { alive = false; },
            action: function (a, el) {
                if (a === 'lang') switchLanguage();
                else if (a === 'search') search();
                else if (a === 'pick') connect(el.getAttribute('data-url'));
                else if (a === 'connect') connect(document.getElementById('server-input').value);
            }
        };
        return s;
    };

    // Sign-in method last used on this TV: Quick Connect ('login') or username + password ('pwlogin')
    var LOGIN_KEY = 'tvfin-login';
    function loginScreen() {
        try { return localStorage.getItem(LOGIN_KEY) === 'pw' ? 'pwlogin' : 'login'; } catch (e) { return 'login'; }
    }
    function setLoginMethod(m) { try { localStorage.setItem(LOGIN_KEY, m); } catch (e) { /* ignore */ } }

    Screens.login = function () {
        var pollTimer = null, secret = null, alive = true;
        function stopPoll() { clearInterval(pollTimer); pollTimer = null; }
        async function startQc() {
            stopPoll();
            var codeEl = document.getElementById('qc-code'), msg = document.getElementById('qc-msg');
            codeEl.textContent = '······';
            msg.textContent = '';
            try {
                var r = await Api.qcInitiate();
                if (!alive) return;
                secret = r.Secret;
                codeEl.textContent = r.Code;
                pollTimer = setInterval(check, 3000);
            } catch (e) {
                codeEl.textContent = '—';
                msg.textContent = e.status === 401 || e.status === 403 ? t('qc_disabled') : t('qc_error', { e: e.message });
            }
        }
        async function check() {
            if (!secret) return;
            try {
                var r = await Api.qcCheck(secret);
                if (r && r.Authenticated && alive) {
                    stopPoll();
                    await Api.qcAuthenticate(secret);
                    setLoginMethod('qc');
                    stack = [];
                    go('home');
                }
            } catch (e) {
                if (e.status === 404 || e.status === 401) { stopPoll(); startQc(); }  // code expired
            }
        }
        return {
            initialFocus: '[data-action="newcode"]',
            render: function () {
                return '<div class="center-box">' +
                    '<div class="logo big">TvFin</div>' +
                    '<h1>' + esc(t('qc_title')) + '</h1>' +
                    '<p class="muted">' + esc(t('qc_hint')) + '</p>' +
                    '<div class="qc-code" id="qc-code">······</div>' +
                    '<p class="muted small">' + esc(t('server')) + ': ' + esc(Api.state.serverName || Api.state.server) + '</p>' +
                    '<p class="error" id="qc-msg"></p>' +
                    '<div class="btn-row"><div class="btn focusable" data-action="newcode" data-key="newcode">' + esc(t('new_code')) + '</div>' +
                    '<div class="btn focusable" data-action="pw" data-key="pw">' + esc(t('use_password')) + '</div>' +
                    '<div class="btn focusable" data-action="server" data-key="server">' + esc(t('change_server')) + '</div></div>' +
                    '<div class="btn small focusable" data-action="lang" data-key="lang">🌐 ' + esc(I18n.name) + '</div></div>';
            },
            mounted: startQc,
            destroy: function () { alive = false; stopPoll(); },
            action: function (a) {
                if (a === 'newcode') startQc();
                if (a === 'pw') { setLoginMethod('pw'); go('pwlogin', {}, true); }
                if (a === 'server') go('server', {}, true);
                if (a === 'lang') switchLanguage();
            }
        };
    };

    // Sign in with username and password. Users the server lists publicly can be picked instead of typed.
    Screens.pwlogin = function () {
        var users = [], busy = false;
        function msg(s) { var el = document.getElementById('pw-msg'); if (el) el.textContent = s; }
        function field(id) { return document.getElementById(id); }
        async function login() {
            if (busy) return;
            var name = field('pw-user').value.trim(), pass = field('pw-pass');
            if (!name) { msg(t('pw_need_user')); Nav.focus(field('pw-user')); return; }
            busy = true;
            msg(t('signing_in'));
            try {
                await Api.authByName(name, pass.value);
                setLoginMethod('pw');
                stack = [];
                go('home');
            } catch (e) {
                msg(e.status === 401 ? t('pw_wrong') : t('pw_error', { e: e.message }));
                pass.value = '';
                Nav.focus(pass);
            }
            busy = false;
        }
        return {
            initialFocus: '.user-card, #pw-user',
            render: async function () {
                users = await Api.publicUsers();
                return '<div class="center-box">' +
                    '<div class="logo big">TvFin</div>' +
                    '<h1>' + esc(t('pw_title')) + '</h1>' +
                    (users.length ? '<div class="user-row">' + users.map(function (u, i) {
                        var acc = { server: Api.state.server, userId: u.Id, userName: u.Name, imageTag: u.PrimaryImageTag || null };
                        return '<div class="user-card focusable" data-action="pick" data-index="' + i + '" data-key="pu-' + esc(u.Id) + '">' +
                            avatar(acc, 'big') + '<div class="user-name">' + esc(u.Name) + '</div></div>';
                    }).join('') + '</div>' : '') +
                    '<input id="pw-user" class="input focusable" data-key="pw-user" data-submit="next" type="text" placeholder="' + esc(t('username')) + '" autocomplete="off" autocapitalize="off">' +
                    '<input id="pw-pass" class="input focusable" data-key="pw-pass" data-submit="login" type="password" placeholder="' + esc(t('password')) + '" autocomplete="off">' +
                    '<p class="error" id="pw-msg"></p>' +
                    '<div class="btn-row"><div class="btn primary focusable" data-action="login" data-key="login">' + esc(t('sign_in')) + '</div>' +
                    '<div class="btn focusable" data-action="qc" data-key="qc">Quick Connect</div>' +
                    '<div class="btn focusable" data-action="server" data-key="server">' + esc(t('change_server')) + '</div></div>' +
                    '<p class="muted small">' + esc(t('server')) + ': ' + esc(Api.state.serverName || Api.state.server) + '</p></div>';
            },
            action: function (a, el) {
                if (a === 'pick') {
                    var u = users[+el.getAttribute('data-index')];
                    field('pw-user').value = u.Name;
                    field('pw-pass').value = '';
                    if (u.HasPassword === false) { login(); return; }
                    Nav.focus(field('pw-pass'));
                    msg('');
                }
                if (a === 'next') Nav.focus(field('pw-pass'));
                if (a === 'login') login();
                if (a === 'qc') { setLoginMethod('qc'); go('login', {}, true); }
                if (a === 'server') go('server', {}, true);
            }
        };
    };

    Screens.home = function () {
        var items = {};
        function keep(list) { list.forEach(function (it) { items[it.Id] = it; }); return list; }
        return {
            render: async function () {
                var res = await Promise.all([
                    Api.resume().catch(function () { return { Items: [] }; }),
                    Api.nextUp().catch(function () { return { Items: [] }; }),
                    Api.views()
                ]);
                var resume = keep(res[0].Items || []);
                var resumeIds = {};
                resume.forEach(function (it) { resumeIds[it.Id] = true; });
                var next = keep((res[1].Items || []).filter(function (it) { return !resumeIds[it.Id]; }));
                var libs = keep((res[2].Items || []).filter(function (v) {
                    var ct = v.CollectionType;
                    return !ct || ct === 'movies' || ct === 'tvshows' || ct === 'homevideos' || ct === 'musicvideos' || ct === 'boxsets' || ct === 'folders';
                }));

                // Second round: favorites + "Latest in <library>" (boxsets have no meaningful latest list)
                var latestLibs = libs.filter(function (v) { return v.CollectionType !== 'boxsets'; });
                var more = await Promise.all([Api.favorites().catch(function () { return { Items: [] }; })].concat(
                    latestLibs.map(function (v) { return Api.latest(v.Id).catch(function () { return []; }); })));
                // Newest unwatched video of each channel, for YouTube libraries and those grouped by channel
                var chanLibs = latestLibs.filter(function (v) {
                    return v.CollectionType !== 'tvshows' && (/youtube/i.test(v.Name) || getGroup(v.Id) === 'channel');
                });
                var fresh = await Promise.all(chanLibs.map(function (v) {
                    return Api.newFromChannels(v.Id, resumeIds).catch(function () { return []; });
                }));
                var favs = keep((more[0] && more[0].Items) || []);

                var acc = { userName: Api.state.userName, userId: Api.state.userId, server: Api.state.server, imageTag: Api.state.imageTag };
                var html = '<div class="screen" data-scroll="y"><header class="topbar"><div class="logo">TvFin</div>' +
                    '<div class="who">' + esc(Api.state.serverName || '') + '</div>' +
                    '<div class="btn small focusable" data-action="search" data-key="search">🔍 ' + esc(t('search')) + '</div>' +
                    (Fun.config() ? '<div class="btn small focusable" data-action="funscript" data-key="funscript">🎬 Funscript</div>' : '') +
                    '<div class="btn small focusable" data-action="settings" data-key="settings">⚙ ' + esc(t('settings')) + '</div>' +
                    '<div class="btn small focusable user-btn" data-action="users" data-key="users">' + avatar(acc, 'mini') + esc(Api.state.userName || '') + '</div></header>' +
                    '<div id="update-banner" class="update-banner hidden"></div>';
                html += row(t('continue_watching'), resume, true, 'resume');
                html += row(t('next_up'), next, true, 'next');
                html += row(t('libraries'), libs, true, 'lib');
                html += row(t('favorites'), favs, 'auto', 'fav');
                chanLibs.forEach(function (v, i) {
                    html += row(t('new_channels') + (chanLibs.length > 1 ? ' – ' + v.Name : ''), keep(fresh[i]), 'auto', 'new-' + v.Id);
                });
                latestLibs.forEach(function (v, i) {
                    var list = more[i + 1];
                    list = keep((list && list.Items) || list || []);
                    html += row(t('latest_in', { name: v.Name }), list, 'auto', 'latest-' + v.Id, { action: 'latest', id: v.Id });
                });
                if (!resume.length && !next.length && !libs.length) html += '<p class="muted pad">' + esc(t('no_libraries')) + '</p>';
                return html + '</div>';
            },
            initialFocus: '.row .card',
            // Tell the user when a newer TvFin is on GitHub (checked in the background)
            mounted: function () {
                Api.checkUpdate().then(function (v) {
                    var b = document.getElementById('update-banner');
                    if (v && b) { b.textContent = '⬆ ' + t('update_available', { v: v }); b.classList.remove('hidden'); }
                }).catch(function () { /* ignore */ });
            },
            action: async function (a, el) {
                if (a === 'users') {
                    go('users');
                } else if (a === 'latest') {
                    // "Latest in X ›": open the library sorted by date added (newest first), without changing its saved sort
                    go('library', { item: items[el.getAttribute('data-id')], sort: { key: 'added', desc: true } });
                } else if (a === 'search') {
                    go('search', { q: '' });
                } else if (a === 'funscript') {
                    go('funscript');
                } else if (a === 'settings') {
                    go('settings');
                } else if (a === 'item') {
                    openItem(items[el.getAttribute('data-id')]);
                }
            }
        };
    };

    // "Who's watching?": pick a saved user, add one with Quick Connect, or sign out
    Screens.users = function () {
        return {
            initialFocus: '.user-card.current',
            render: function () {
                var accs = Api.state.accounts || [];
                var html = '<div class="center-box users">' +
                    '<div class="logo big">TvFin</div><h1>' + esc(t('whos_watching')) + '</h1><div class="user-row">' +
                    accs.map(function (a, i) {
                        return '<div class="user-card focusable' + (Api.isCurrent(a) ? ' current' : '') + '" data-action="pick" data-index="' + i + '" data-key="u-' + esc(a.userId) + '">' +
                            avatar(a, 'big') + '<div class="user-name">' + esc(a.userName) + '</div>' +
                            '<div class="user-server">' + esc(a.serverName || a.server) + '</div></div>';
                    }).join('') +
                    '<div class="user-card add focusable" data-action="add" data-key="add"><span class="avatar big add">+</span>' +
                    '<div class="user-name">' + esc(t('add_user')) + '</div><div class="user-server">' + esc(t('qc_or_pw')) + '</div></div>' +
                    '</div>';
                if (Api.state.token) {
                    html += '<div class="btn small focusable" data-action="logout" data-key="logout">' +
                        esc(t('sign_out_user', { name: Api.state.userName || '' })) + '</div>';
                }
                return html + '</div>';
            },
            action: async function (a, el) {
                var accs = Api.state.accounts || [];
                if (a === 'pick') {
                    Api.switchTo(accs[+el.getAttribute('data-index')]);
                    stack = [];
                    go('home');
                } else if (a === 'add') {
                    go(Api.state.server ? loginScreen() : 'server');
                } else if (a === 'logout') {
                    await Api.logout();
                    stack = [];
                    go(Api.state.accounts.length ? 'users' : loginScreen());
                }
            }
        };
    };

    // Sorting is remembered per folder
    var SORT_KEY = 'tvfin-sort';
    var SORT_ORDER = ['name', 'added', 'released', 'rating', 'played', 'random'];
    function loadSorts() { try { return JSON.parse(localStorage.getItem(SORT_KEY) || '{}'); } catch (e) { return {}; } }
    // Default when nothing is saved: name, except in a YouTube library (by its name) and everything in it –
    // there the order the videos came in, oldest first, is what you want
    function libraryName(parent) {
        return parent.libName || ((parent.Type === 'CollectionFolder' || parent.Type === 'UserView') ? parent.Name : '') || '';
    }
    function defaultSort(parent) {
        return /youtube/i.test(libraryName(parent)) ? { key: 'added', desc: false } : { key: 'name', desc: false };
    }
    function getSort(id, parent) { return loadSorts()[id] || defaultSort(parent || {}); }
    function setSort(id, s) {
        var all = loadSorts();
        all[id] = s;
        try { localStorage.setItem(SORT_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
    }

    // View mode (posters, thumbs, banner, list …) is remembered per folder
    var VIEW_KEY = 'tvfin-view';
    var VIEW_ORDER = ['auto', 'poster', 'posterCard', 'thumb', 'thumbCard', 'banner', 'list'];
    function loadViews() { try { return JSON.parse(localStorage.getItem(VIEW_KEY) || '{}'); } catch (e) { return {}; } }
    function getView(id) { return loadViews()[id] || 'thumb'; }   // Thumbs unless chosen otherwise
    function setView(id, v) {
        var all = loadViews();
        all[id] = v;
        try { localStorage.setItem(VIEW_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
    }

    // Group a library by channel (studio) – remembered per library
    var GROUP_KEY = 'tvfin-group';
    function loadGroups() { try { return JSON.parse(localStorage.getItem(GROUP_KEY) || '{}'); } catch (e) { return {}; } }
    function getGroup(id) { return loadGroups()[id] || 'none'; }
    function setGroup(id, g) {
        var all = loadGroups();
        all[id] = g;
        try { localStorage.setItem(GROUP_KEY, JSON.stringify(all)); } catch (e) { /* ignore */ }
    }

    // Channel card: logo if the studio has one, otherwise initials
    // cover: the channel's newest video – its picture is used when the channel has no image of its own
    function channelCard(st, cover, count, more) {
        var own = Api.imageUrls(st, false, 360);
        var tagged = !!(st.ImageTags && st.ImageTags.Primary);
        var urls = (tagged ? own : []).concat(cover ? Api.imageUrls(cover, true, 360) : []).concat(tagged ? [] : own);
        return '<div class="card channel focusable" data-action="channel" data-id="' + esc(st.Id) + '" data-key="ch-' + esc(st.Id) + '">' +
            '<div class="poster"><span class="poster-fallback initials">' + initials(st.Name) + '</span>' +
            (urls.length ? '<img class="poster-img" src="' + esc(urls[0]) + '" data-alt="' + esc(urls.slice(1).join('|')) + '" onerror="App.imgErr(this)" alt="">' : '') +
            (count ? sizeBadge(count + (more ? '+' : '')) : '') +
            '</div><div class="card-title">' + esc(st.Name) + '</div></div>';
    }

    // Videos without a channel (studio) in Jellyfin, e.g. downloaded with another tool, are grouped by their folder.
    // A channel whose videos all are in a folder of the same name becomes one card with everything in that folder.
    function withFolders(sts, covers) {
        function plain(s) { return String(s || '').toLowerCase().replace(/[\s_.,:;!?'"()|\-\u2013\u2014\u2019]+/g, ''); }
        var out = sts.slice();
        (covers.__folders || []).forEach(function (f) {
            var card = { Id: f.Id, Name: f.Name, ImageTags: f.ImageTags, folderId: f.Id, count: f.count, cover: f.cover };
            for (var i = 0; i < out.length; i++) {
                var st = out[i], where = covers.__in[st.Id] || covers.__in[st.Name] || {};
                if (st.folderId || plain(st.Name) !== plain(f.Name)) continue;
                if (Object.keys(where).some(function (id) { return id !== f.Id; })) continue;   // also has videos elsewhere
                card.Id = st.Id; card.Name = st.Name;
                if (st.ImageTags && st.ImageTags.Primary) card.ImageTags = st.ImageTags;
                else card.Id = f.Id;
                out.splice(i, 1);
                break;
            }
            out.push(card);
        });
        out.sort(function (a, b) { return a.Name.toLowerCase().localeCompare(b.Name.toLowerCase()); });
        var rest = covers.__rest;
        if (rest && rest.count) out.push({ Id: 'rest', Name: t('no_channel'), videoIds: rest.ids, count: rest.count, cover: rest.cover });
        return out;
    }

    Screens.library = function (params) {
        var parent = params.item, items = {}, channels = {}, loadingQueue = false;
        var sortable = parent.Type !== 'Series' && parent.Type !== 'Season';
        // Saved sort/view are per folder, and per channel inside a library
        var key = parent.studioId ? parent.Id + ':' + parent.studioId : parent.videoIds ? parent.Id + ':rest' : parent.Id;
        // Only whole libraries (not shows, which are already grouped by series) can be grouped by channel
        var groupable = !parent.studioId && (parent.Type === 'CollectionFolder' || parent.Type === 'UserView') && parent.CollectionType !== 'tvshows';
        return {
            render: async function () {
                // Opened from "Latest in … ›" (params.sort): show the newest videos, not the channel list
                var grouped = groupable && !params.sort && getGroup(parent.Id) === 'channel';
                var sort = sortable ? (params.sort || getSort(key, parent)) : null;
                var view = getView(key);
                var head = parent.SeriesName ? parent.SeriesName + ' – ' + parent.Name : parent.Name;
                var html = '<div class="screen" data-scroll="y"><header class="topbar"><div class="logo">TvFin</div><div class="who">' + esc(head) + '</div>';
                if (groupable) {
                    html += '<div class="btn small focusable" data-action="group" data-key="group">📺 ' + esc(t('group')) + ': ' +
                        esc(grouped ? t('group_channel') : t('group_none')) + '</div>';
                }
                if (grouped) {
                    var res = await Promise.all([Api.studios(parent.Id),
                        Api.studioCovers(parent.Id).catch(function () { return {}; })]);
                    var sts = (res[0] && res[0].Items) || [], covers = res[1];
                    if (parent.CollectionType !== 'movies') sts = withFolders(sts, covers);
                    sts.forEach(function (st) { channels[st.Id] = st; });
                    html += '</header><div class="grid">' + sts.map(function (st) {
                        var counts = covers.__counts || {};
                        if (st.count) return channelCard(st, st.cover, st.count, covers.__more);
                        return channelCard(st, covers[st.Id] || covers[st.Name], counts[st.Id] || counts[st.Name], covers.__more);
                    }).join('') + '</div>';
                    if (!sts.length) html += '<p class="muted pad">' + esc(t('no_channels')) + '</p>';
                    return html + '</div>';
                }
                var r = await Api.children(parent, sort);
                var list = r.Items || [];
                list.forEach(function (it) { items[it.Id] = it; });
                html += '<div class="btn small focusable" data-action="view" data-key="view">▦ ' + esc(t('view')) + ': ' + esc(t('view_' + view)) + '</div>';
                if (sortable) {
                    html += '<div class="btn small focusable" data-action="sort" data-key="sort">⇅ ' + esc(t('sort')) + ': ' + esc(t('sort_' + sort.key)) + '</div>';
                    if (sort.key !== 'random') {
                        html += '<div class="btn small focusable" data-action="order" data-key="order">' + (sort.desc ? '↓ ' + esc(t('descending')) : '↑ ' + esc(t('ascending'))) + '</div>';
                    }
                }
                html += '</header>';
                if (parent.Overview && (parent.Type === 'Series' || parent.Type === 'Season')) {
                    html += '<p class="overview">' + esc(parent.Overview) + '</p>';
                }
                // Not for movie and TV libraries; episodes already go on by themselves
                if (sortable && list.length && parent.CollectionType !== 'movies' && parent.CollectionType !== 'tvshows') {
                    html += '<div class="play-row">' +
                        '<div class="btn small primary focusable" data-action="playall" data-key="playall" data-prefer>▶ ' + esc(t('play_all')) + '</div>' +
                        '<div class="btn small focusable" data-action="shuffle" data-key="shuffle">⇄ ' + esc(t('shuffle')) + '</div></div>';
                }
                html += '<div class="grid' + (view === 'list' ? ' list' : '') + '">' +
                    list.map(function (it) { return card(it, isWide(it), 'lib', view); }).join('') + '</div>';
                if (!list.length) html += '<p class="muted pad">' + esc(t('empty')) + '</p>';
                return html + '</div>';
            },
            initialFocus: '.grid [data-action="item"], .grid [data-action="channel"]',
            action: function (a, el) {
                if (a === 'item') { var picked = items[el.getAttribute('data-id')]; if (picked && picked.IsFolder && libraryName(parent)) picked.libName = libraryName(parent); openItem(picked); }
                else if (a === 'channel') {
                    var st = channels[el.getAttribute('data-id')];
                    if (st.folderId) go('library', { item: { Id: st.folderId, Name: st.Name, Type: 'Folder', IsFolder: true, libName: libraryName(parent) } });
                    else if (st.videoIds) go('library', { item: { Id: parent.Id, Name: st.Name, Type: 'Channel', videoIds: st.videoIds, libName: libraryName(parent) } });
                    else go('library', { item: { Id: parent.Id, Name: st.Name, Type: 'Channel', CollectionType: parent.CollectionType, studioId: st.Id, libName: libraryName(parent) } });
                } else if (a === 'playall' || a === 'shuffle') {
                    if (loadingQueue) return;
                    loadingQueue = true;
                    Api.playlist(parent, params.sort || getSort(key, parent), a === 'shuffle').then(function (vids) {
                        loadingQueue = false;
                        if (vids.length) playQueue(vids, 0);
                        else toast(t('empty'));
                    }, function (e) {
                        loadingQueue = false;
                        toast(t('error', { e: e.message || e }));
                    });
                } else if (a === 'group') {
                    setGroup(parent.Id, getGroup(parent.Id) === 'channel' ? 'none' : 'channel');
                    refresh();
                } else if (a === 'view') {
                    var v = getView(key);
                    setView(key, VIEW_ORDER[(VIEW_ORDER.indexOf(v) + 1) % VIEW_ORDER.length]);
                    refresh();
                } else if (a === 'sort') {
                    var cur = params.sort || getSort(key, parent);
                    delete params.sort;
                    var k = SORT_ORDER[(SORT_ORDER.indexOf(cur.key) + 1) % SORT_ORDER.length];
                    setSort(key, { key: k, desc: Api.SORTS[k].desc });
                    refresh();
                } else if (a === 'order') {
                    var s = params.sort || getSort(key, parent);
                    delete params.sort;
                    setSort(key, { key: s.key, desc: !s.desc });
                    refresh();
                }
            }
        };
    };

    function initials(name) {
        return esc(String(name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase());
    }

    // Actor card: portrait photo (or initials), name and role
    function personCard(p) {
        var img = Api.personImageUrl(p, 360);
        return '<div class="card person focusable" data-action="person" data-id="' + esc(p.Id) + '" data-key="p-' + esc(p.Id) + '">' +
            '<div class="poster"><span class="poster-fallback initials">' + initials(p.Name) + '</span>' +
            (img ? '<img class="poster-img" src="' + esc(img) + '" onerror="App.imgErr(this)" alt="">' : '') + '</div>' +
            '<div class="card-title">' + esc(p.Name) + '</div>' +
            (p.Role ? '<div class="card-sub">' + esc(p.Role) + '</div>' : '') + '</div>';
    }

    function sizeText(bytes) {
        var gb = bytes / 1073741824;
        var s = gb >= 1 ? gb.toFixed(1) + ' GB' : Math.max(1, Math.round(bytes / 1048576)) + ' MB';
        return t('time_sep') === '.' ? s.replace('.', ',') : s;
    }

    // Popup before deleting a video for good. Cancel has the focus, so a stray OK does nothing.
    async function confirmDelete(it) {
        var entry = stack[stack.length - 1];
        var scope = await Api.deleteScope(it);
        if (stack[stack.length - 1] !== entry || dialog || Player.active) return;
        if (scope.kind === 'others') { toast(t('delete_others', { f: scope.folder })); return; }
        var size = 0;
        (it.MediaSources || []).forEach(function (m) { size += m.Size || 0; });
        var warn = [];
        if (scope.kind === 'folder') warn.push(t('delete_folder', { f: scope.folder }));
        if (scope.kind === 'unknown') warn.push(t('delete_unknown'));
        if (!(it.UserData && it.UserData.Played)) warn.push(t('delete_unwatched'));
        openDialog(
            '<h2>' + esc(t('delete_title')) + '</h2>' +
            '<p><b>' + esc(it.Name) + '</b>' + (size ? ' · ' + esc(sizeText(size)) : '') + '</p>' +
            '<p class="muted">' + esc(t('delete_text')) + '</p>' +
            warn.map(function (w) { return '<p class="dialog-warn">' + esc(w) + '</p>'; }).join('') +
            '<div class="btn focusable" data-action="cancel">' + esc(t('cancel')) + '</div>' +
            '<div class="btn danger focusable" data-action="confirm">' + esc(t('delete_yes')) + '</div>',
            function (a) {
                closeDialog();
                if (a !== 'confirm') return;
                toast(t('deleting'));
                Api.deleteItem(it.Id).then(function () {
                    toast(t('deleted', { n: it.Name }));
                    if (stack[stack.length - 1] === entry && !Player.active) { stack.pop(); render(); }
                }, function (e) {
                    toast(e.status === 401 || e.status === 403 ? t('delete_denied') : t('delete_failed', { e: e.message || e }));
                });
            });
    }

    Screens.detail = function (params, entry) {
        var it = params.item;
        var items = {};   // "More like this" items by id
        return {
            initialFocus: '[data-action="play"]',
            render: async function () {
                it = withRecentStop(await Api.item(params.item.Id));
                var ud = it.UserData || {};
                var pos = resumeTicks(it);
                var wide = it.Type === 'Episode' || it.Type === 'Video' || it.PrimaryImageAspectRatio > 1.2;
                var urls = Api.imageUrls(it, wide, 540);
                var backdrop = Api.backdropUrl(it);

                // Meta line: year · runtime · ends at
                var meta = [];
                if (it.ProductionYear) meta.push(it.ProductionYear);
                if (it.RunTimeTicks) {
                    meta.push(runtimeText(it.RunTimeTicks));
                    meta.push(t('ends_at', { t: '' }) + clock(new Date(Date.now() + (it.RunTimeTicks - pos) / 10000)));
                }
                if (it.OfficialRating) meta.push(it.OfficialRating);
                if (it.CommunityRating) meta.push('★ ' + it.CommunityRating.toFixed(1));

                var title = it.Name;
                var sup = '';
                if (it.Type === 'Episode') {
                    sup = (it.SeriesName || '') + ' · S' + (it.ParentIndexNumber || 0) + ':E' + (it.IndexNumber || 0);
                }

                var html = '<div class="screen detail" data-scroll="y">';
                if (backdrop) html += '<div class="detail-bg" style="background-image:url(\'' + backdrop + '\')"></div>';
                html += '<div class="detail-top">' +
                    '<div class="detail-img' + (wide ? ' wide' : '') + '"><span class="poster-fallback">' + esc(it.Name) + '</span>' +
                    (urls.length ? '<img class="poster-img" src="' + esc(urls[0]) + '" data-alt="' + esc(urls.slice(1).join('|')) + '" onerror="App.imgErr(this)" alt="">' : '') +
                    (pos > 0 && it.RunTimeTicks ? '<div class="progress"><i style="width:' + Math.min(100, pos / it.RunTimeTicks * 100) + '%"></i></div>' : '') +
                    '</div><div class="detail-info">' +
                    (sup ? '<div class="detail-sup">' + esc(sup) + '</div>' : '') +
                    '<h1>' + esc(title) + '</h1>' +
                    '<div class="detail-meta">' + meta.map(esc).join('<span class="dot">·</span>') + '</div>' +
                    '<div class="detail-actions">' +
                    (pos > 0
                        ? '<div class="btn primary focusable" data-action="play" data-key="play">▶ ' + esc(t('resume_from', { t: Player.fmt(pos / 10000) })) + '</div>' +
                          '<div class="btn focusable" data-action="restart" data-key="restart">↺ ' + esc(t('restart')) + '</div>'
                        : '<div class="btn primary focusable" data-action="play" data-key="play">▶ ' + esc(t('play')) + '</div>') +
                    '<div class="btn icon focusable' + (ud.Played ? ' on' : '') + '" data-action="played" data-key="played">✓<span class="tip">' + esc(ud.Played ? t('played') : t('mark_played')) + '</span></div>' +
                    '<div class="btn icon focusable' + (ud.IsFavorite ? ' on' : '') + '" data-action="fav" data-key="fav">' + (ud.IsFavorite ? '♥' : '♡') + '<span class="tip">' + esc(t('favorite')) + '</span></div>' +
                    (it.CanDelete && !it.IsFolder ? '<div class="btn focusable" data-action="delete" data-key="delete">' + esc(t('delete')) + '</div>' : '') +
                    '</div></div></div>';

                // Details
                html += '<div class="detail-body">';
                var lines = streamLines(it);
                if (lines.length) {
                    html += '<table class="detail-table">' + lines.map(function (l) {
                        return '<tr><td>' + esc(l[0]) + '</td><td>' + esc(l[1]) + '</td></tr>';
                    }).join('') + '</table>';
                }
                if (it.Overview) {
                    html += '<div class="detail-overview">' + esc(it.Overview.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
                        .replace(/\n/g, '<br>') + '</div>';
                }
                var extra = [];
                if (it.Studios && it.Studios.length) extra.push([t('studio'), it.Studios.map(function (s) { return s.Name; }).join(', ')]);
                if (it.Genres && it.Genres.length) extra.push([t('genre'), it.Genres.join(', ')]);
                var directors = (it.People || []).filter(function (p) { return p.Type === 'Director'; }).map(function (p) { return p.Name; });
                if (directors.length) extra.push([t('director'), directors.join(', ')]);
                if (extra.length) {
                    html += '<table class="detail-table">' + extra.map(function (l) {
                        return '<tr><td>' + esc(l[0]) + '</td><td><b>' + esc(l[1]) + '</b></td></tr>';
                    }).join('') + '</table>';
                }
                html += '</div>';

                // Chapters / scenes
                var chapters = it.Chapters || [];
                if (chapters.length) {
                    html += '<section class="row"><h2>' + esc(t('scenes')) + '</h2><div class="row-items" data-scroll="x">' +
                        chapters.map(function (c, i) {
                            var img = c.ImageTag ? Api.chapterImageUrl(it, i, c.ImageTag, 320) : null;
                            var name = c.Name || t('chapter', { n: i + 1 });
                            return '<div class="card wide chapter focusable" data-action="chapter" data-index="' + i + '" data-key="ch-' + i + '">' +
                                '<div class="poster"><span class="poster-fallback">' + esc(name) + '</span>' +
                                (img ? '<img class="poster-img" src="' + esc(img) + '" onerror="App.imgErr(this)" alt="">' : '') +
                                '<div class="chapter-label"><b>' + esc(name) + '</b><br>' +
                                Player.fmt(c.StartPositionTicks / 10000) + '</div></div></div>';
                        }).join('') + '</div></section>';
                }

                // Cast
                var cast = (it.People || []).filter(function (p) { return p.Type === 'Actor' || p.Type === 'GuestStar'; }).slice(0, 30);
                if (cast.length) {
                    html += '<section class="row"><h2>' + esc(t('cast')) + '</h2><div class="row-items" data-scroll="x">' +
                        cast.map(personCard).join('') + '</div></section>';
                }
                // "More like this" is filled in after the page is shown (see mounted)
                html += '<div id="similar-row"></div>';
                return html + '</div>';
            },
            mounted: function () {
                var shownFor = it.Id;
                Api.similar(it).then(function (r) {
                    var box = document.getElementById('similar-row');
                    var list = (r && r.Items) || [];
                    if (!box || !list.length || shownFor !== it.Id) return;
                    list.forEach(function (x) { items[x.Id] = x; });
                    box.innerHTML = row(t('more_like_this'), list, 'auto', 'sim');
                    // Back from a similar item: put focus back on it
                    var target = entry && entry.focusKey ? box.querySelector('[data-key="' + entry.focusKey + '"]') : null;
                    if (target) Nav.focus(target);
                }).catch(function () { /* none */ });
            },
            action: async function (a, el) {
                var ud = it.UserData || {};
                try {
                    if (a === 'person') {
                        var id = el.getAttribute('data-id');
                        var person = (it.People || []).filter(function (p) { return p.Id === id; })[0];
                        if (person) go('person', { person: person });
                        return;
                    }
                    if (a === 'item') { openItem(items[el.getAttribute('data-id')]); return; }
                    if (a === 'play') play(it, resumeTicks(it));
                    else if (a === 'restart') play(it, 0);
                    else if (a === 'chapter') play(it, it.Chapters[+el.getAttribute('data-index')].StartPositionTicks);
                    else if (a === 'delete') await confirmDelete(it);
                    else if (a === 'played') { await Api.setPlayed(it.Id, !ud.Played); refresh(); }
                    else if (a === 'fav') { await Api.setFavorite(it.Id, !ud.IsFavorite); refresh(); }
                } catch (e) {
                    toast(t('error', { e: e.message || e }));
                }
            }
        };
    };

    // ---------- Settings ----------
    // Language and the Funscript connection (per TvFin user), plus the app version
    Screens.settings = function () {
        return {
            initialFocus: '[data-action="lang"]',
            render: function () {
                var cfg = Fun.config();
                var funValue = cfg
                    ? t('fun_status_connected', { s: String(cfg.url).replace(/^https?:\/\//, '') }) + ' · ' + (cfg.handy ? t('handy_ready') : t('handy_none'))
                    : t('fun_status_none');
                var funButtons = cfg
                    ? '<div class="btn small focusable" data-action="fun-open" data-key="fun-open">' + esc(t('open')) + '</div>' +
                      '<div class="btn small focusable" data-action="fun-forget" data-key="fun-forget">' + esc(t('fun_forget')) + '</div>'
                    : '<div class="btn small focusable" data-action="fun-connect" data-key="fun-connect">' + esc(t('fun_connect_btn')) + '</div>';
                return '<div class="screen" data-scroll="y"><header class="topbar"><div class="logo">TvFin</div>' +
                    '<div class="who">⚙ ' + esc(t('settings')) + '</div></header><div class="settings">' +
                    '<div class="set-row"><div class="set-label">🌐 ' + esc(t('language')) + '</div><div class="set-value">' + esc(I18n.name) + '</div>' +
                    '<div class="btn small focusable" data-action="lang" data-key="lang">' + esc(t('change')) + '</div></div>' +
                    '<div class="set-row"><div class="set-label">🎬 Funscript</div><div class="set-value">' + esc(funValue) + '</div>' + funButtons + '</div>' +
                    (cfg ? '<div class="set-row"><div class="set-label">🗣 ' + esc(t('coach')) + '</div><div class="set-value">' +
                        esc(cfg.coach === false ? t('coach_off') : t('coach_on')) + '</div>' +
                        '<div class="btn small focusable" data-action="coach" data-key="coach">' + esc(cfg.coach === false ? t('turn_on') : t('turn_off')) + '</div></div>' : '') +
                    (cfg ? '<div class="set-row"><div class="set-label">📳 Intiface</div><div class="set-value">' +
                        esc(cfg.intiface ? t('intiface_on', { s: Fun.intifaceUrl(cfg) }) : t('intiface_off')) + '</div>' +
                        '<div class="btn small focusable" data-action="intiface" data-key="intiface">' + esc(cfg.intiface ? t('turn_off') : t('turn_on')) + '</div></div>' : '') +
                    '<div class="set-row"><div class="set-label">ℹ ' + esc(t('version')) + '</div><div class="set-value">TvFin ' + esc(Api.version) + '</div></div>' +
                    '</div></div>';
            },
            action: function (a) {
                if (a === 'lang') switchLanguage();
                else if (a === 'fun-connect') go('funpair');
                else if (a === 'fun-open') go('funscript');
                else if (a === 'fun-forget') { Fun.save(null); refresh(); }
                else if (a === 'coach') {
                    var cc = Fun.config();
                    if (cc) { cc.coach = cc.coach === false; Fun.save(cc); refresh(); }
                }
                else if (a === 'intiface') {
                    var c = Fun.config();
                    if (c) { c.intiface = !c.intiface; Fun.save(c); if (!c.intiface) Intiface.disconnect(); refresh(); }
                }
            }
        };
    };

    // ---------- Funscript (the PC app) ----------
    // Pairing like Quick Connect: enter the PC's address, the TV shows a code, the user allows it on the PC
    Screens.funpair = function () {
        var pollTimer = null, alive = true, searching = false;
        function stopPoll() { clearInterval(pollTimer); pollTimer = null; }

        // Look for Funscript PCs on the network and list them as buttons
        async function search() {
            if (searching) return;
            searching = true;
            var box = document.getElementById('fun-found'), status = document.getElementById('fun-search');
            box.innerHTML = '';
            status.textContent = t('fun_searching');
            var res = await Fun.discover(function (hit) {
                if (!alive) return;
                var b = document.createElement('div');
                b.className = 'btn focusable primary';
                b.setAttribute('data-action', 'pick');
                b.setAttribute('data-url', hit.url);
                b.setAttribute('data-key', 'pc-' + hit.host);
                b.textContent = '🖥 ' + hit.name + ' (' + hit.host + ')';
                box.appendChild(b);
                if (box.children.length === 1) Nav.focus(b);   // jump to the first PC found
            }, function () { return alive; });
            searching = false;
            if (!alive) return;
            var n = box.children.length;
            status.innerHTML = '';
            if (!n) status.textContent = res.networks.length ? t('fun_found_none') : t('fun_no_network');
            var again = document.createElement('div');
            again.className = 'btn small focusable';
            again.setAttribute('data-action', 'search');
            again.setAttribute('data-key', 'search');
            again.textContent = '↻ ' + t('fun_search_again');
            status.appendChild(again);
        }

        // Ask the chosen PC to pair; the TV shows the code, the user presses Allow on the PC
        async function startPair(url) {
            stopPoll();
            var msg = document.getElementById('fun-msg');
            msg.textContent = t('connecting');
            try {
                var p = await Fun.pair(url);
                if (!alive) return;
                document.getElementById('fun-code').textContent = p.code;
                document.getElementById('fun-code-box').classList.remove('hidden');
                msg.textContent = t('fun_waiting');
                pollTimer = setInterval(async function () {
                    try {
                        var st = await Fun.pairStatus(url, p.id);
                        if (!alive || st.status === 'pending') return;
                        stopPoll();
                        if (st.status === 'approved') {
                            Fun.save({ url: url, key: st.key, handy: st.handy || null });
                            go('funscript', {}, true);
                        } else {
                            document.getElementById('fun-code-box').classList.add('hidden');
                            msg.textContent = st.status === 'denied' ? t('fun_denied') : t('fun_expired');
                        }
                    } catch (e) { /* keep trying */ }
                }, 2000);
            } catch (e) {
                msg.textContent = t('fun_unreachable', { s: url });
            }
        }

        return {
            initialFocus: '#fun-input',
            render: function () {
                return '<div class="center-box">' +
                    '<div class="logo big">🎬 Funscript</div>' +
                    '<h1>' + esc(t('fun_connect_title')) + '</h1>' +
                    '<p class="muted">' + esc(t('fun_connect_hint')) + '</p>' +
                    '<div id="fun-found" class="fun-found"></div>' +
                    '<div id="fun-search" class="muted fun-search"></div>' +
                    '<input id="fun-input" class="input focusable" data-key="input" data-submit="connect" type="text" placeholder="192.168.1.20:8001" autocomplete="off">' +
                    '<div class="btn focusable" data-action="connect" data-key="connect">' + esc(t('connect')) + '</div>' +
                    '<div id="fun-code-box" class="hidden"><p class="muted">' + esc(t('fun_pair_code')) + '</p><div class="qc-code" id="fun-code"></div></div>' +
                    '<p class="error" id="fun-msg"></p></div>';
            },
            mounted: function () { search(); },
            destroy: function () { alive = false; stopPoll(); },
            action: function (a, el) {
                if (a === 'pick') startPair(el.getAttribute('data-url'));
                else if (a === 'search') search();
                else if (a === 'connect') {
                    var url = Fun.baseUrl(document.getElementById('fun-input').value);
                    if (url) startPair(url);
                }
            }
        };
    };

    // Saved sessions from the PC app
    Screens.funscript = function () {
        var cfg = Fun.config();
        return {
            initialFocus: '[data-action="fun-resume"], .grid [data-action="fun-play"]',
            render: async function () {
                if (!cfg) { go('funpair', {}, true); return ''; }
                var html = '<div class="screen" data-scroll="y"><header class="topbar"><div class="logo">TvFin</div>' +
                    '<div class="who">🎬 Funscript · ' + esc(cfg.handy ? t('handy_ready') : t('handy_none')) + '</div>' +
                    '</header>';
                var r, resume = null;
                try {
                    var both = await Promise.all([Fun.sessions(cfg), Fun.resume(cfg)]);
                    r = both[0]; resume = both[1];
                } catch (e) {
                    if (e.status === 403) { Fun.save(null); go('funpair', {}, true); return ''; }
                    return html + '<p class="error pad">' + esc(t('fun_unreachable', { s: cfg.url })) + '</p></div>';
                }
                var list = (r && r.sessions) || [];
                // Continue where the last session was left (on the TV or the PC)
                if (resume && resume.ms > 30000 && resume.ms < resume.totalMs - 30000) {
                    html += '<section class="row"><div class="btn primary focusable" data-action="fun-resume" data-id="' + resume.sessionId +
                        '" data-ms="' + resume.ms + '" data-key="fun-resume">▶ ' +
                        esc(t('fun_resume', { name: resume.name, t: Player.fmt(resume.ms) })) + '</div></section>';
                }
                html += '<section class="row"><h2>' + esc(t('fun_sessions')) + '</h2></section><div class="grid list">' + list.map(function (s) {
                    var meta = [Player.fmt(s.totalMs), s.clipCount + ' ' + t('fun_clips')];
                    if (s.createdAt) { var d = new Date(s.createdAt * 1000); meta.push(d.getDate() + '/' + (d.getMonth() + 1) + ' ' + d.getFullYear()); }
                    return '<div class="list-item focusable" data-action="fun-play" data-id="' + s.id + '" data-key="fs-' + s.id + '">' +
                        '<div class="list-img wide"><span class="poster-fallback">🎬</span>' +
                        (s.thumbVideoId ? '<img class="poster-img" src="' + esc(Fun.thumbUrl(cfg, s.thumbVideoId)) + '" onerror="App.imgErr(this)" alt="">' : '') + '</div>' +
                        '<div class="list-text"><div class="card-title">' + esc(s.name) + '</div><div class="card-sub">' + esc(meta.join('  ·  ')) + '</div></div></div>';
                }).join('') + '</div>';
                if (!list.length) html += '<p class="muted pad">' + esc(t('fun_no_sessions')) + '</p>';
                return html + '</div>';
            },
            action: function (a, el) {
                if (a === 'fun-play' || a === 'fun-resume') {
                    var entry = stack[stack.length - 1];
                    if (entry && Nav.current) entry.focusKey = Nav.current.getAttribute('data-key');
                    FunPlayer.start(cfg, el.getAttribute('data-id'), function () { render(); },
                        a === 'fun-resume' ? Number(el.getAttribute('data-ms')) : 0);
                }
            }
        };
    };

    // A person's movies and series
    Screens.person = function (params) {
        var p = params.person, items = {};
        return {
            initialFocus: '.grid .card',
            render: async function () {
                var res = await Promise.all([Api.item(p.Id).catch(function () { return null; }), Api.personItems(p.Id)]);
                var info = res[0] || p;
                var list = (res[1] && res[1].Items) || [];
                list.forEach(function (x) { items[x.Id] = x; });
                var img = Api.personImageUrl(info.ImageTags ? info : p, 480);
                var meta = [];
                if (info.PremiereDate) meta.push(String(info.PremiereDate).slice(0, 4) + (info.EndDate ? '–' + String(info.EndDate).slice(0, 4) : ''));
                if (info.ProductionLocations && info.ProductionLocations.length) meta.push(info.ProductionLocations[0]);
                var html = '<div class="screen" data-scroll="y"><header class="topbar"><div class="logo">TvFin</div><div class="who">' + esc(p.Name) + '</div></header>' +
                    '<div class="person-top"><div class="person-img"><span class="poster-fallback initials">' + initials(p.Name) + '</span>' +
                    (img ? '<img class="poster-img" src="' + esc(img) + '" onerror="App.imgErr(this)" alt="">' : '') + '</div>' +
                    '<div class="person-info"><h1>' + esc(p.Name) + '</h1>' +
                    (meta.length ? '<div class="detail-meta">' + meta.map(esc).join('<span class="dot">·</span>') + '</div>' : '') +
                    (info.Overview ? '<div class="detail-overview">' + esc(String(info.Overview).replace(/<[^>]+>/g, '')) + '</div>' : '') +
                    '</div></div>';
                html += list.length
                    ? '<div class="grid">' + list.map(function (x) { return card(x, isWide(x), 'lib'); }).join('') + '</div>'
                    : '<p class="muted pad">' + esc(t('empty')) + '</p>';
                return html + '</div>';
            },
            action: function (a, el) {
                if (a === 'item') openItem(items[el.getAttribute('data-id')]);
            }
        };
    };

    Screens.search = function (params, entry) {
        var items = {}, timer = null, lastQ = null, reqId = 0;
        async function run(q) {
            q = (q || '').trim();
            params.q = q;
            if (q === lastQ) return;
            lastQ = q;
            var box = document.getElementById('search-results');
            if (!box) return;
            if (q.length < 2) { box.innerHTML = ''; return; }
            var my = ++reqId;
            try {
                var r = await Api.search(q);
                if (my !== reqId || !document.getElementById('search-results')) return;
                var list = r.Items || [];
                list.forEach(function (it) { items[it.Id] = it; });
                box.innerHTML = list.length
                    ? '<div class="grid">' + list.map(function (it) { return card(it, isWide(it), 'search'); }).join('') + '</div>'
                    : '<p class="muted pad">' + esc(t('no_results')) + '</p>';
                // Back from an info page: restore focus to the selected card
                if (entry.focusKey) {
                    var target = box.querySelector('[data-key="' + entry.focusKey + '"]');
                    if (target) Nav.focus(target);
                    entry.focusKey = null;
                }
            } catch (e) {
                box.innerHTML = '<p class="error pad">' + esc(t('error', { e: e.message || e })) + '</p>';
            }
        }
        return {
            initialFocus: '#search-input',
            render: function () {
                return '<div class="screen" data-scroll="y"><header class="topbar"><div class="logo">TvFin</div><div class="who">' + esc(t('search')) + '</div></header>' +
                    '<div class="search-box"><input id="search-input" class="input focusable" data-key="search-input" data-submit="search" type="text" autocomplete="off" placeholder="' +
                    esc(t('search_placeholder')) + '" value="' + esc(params.q || '') + '"></div>' +
                    '<div class="search-hint">' + esc(t('search_hint')) + '</div>' +
                    '<div id="search-results"></div></div>';
            },
            mounted: function () {
                var input = document.getElementById('search-input');
                input.addEventListener('input', function () {
                    clearTimeout(timer);
                    timer = setTimeout(function () { run(input.value); }, 500);
                });
                if (params.q) run(params.q);
            },
            destroy: function () { clearTimeout(timer); },
            action: function (a, el) {
                if (a === 'search') {
                    run(document.getElementById('search-input').value);
                    // After "Done" on the keyboard: jump down to the first result
                    setTimeout(function () {
                        var first = document.querySelector('#search-results .card');
                        if (first) Nav.focus(first);
                    }, 600);
                } else if (a === 'item') {
                    openItem(items[el.getAttribute('data-id')]);
                }
            }
        };
    };

    function switchLanguage() {
        I18n.next();
        refresh();
    }

    // ---------- Keys ----------
    var KEYS = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, ESC: 27, BACKSPACE: 8, DONE: 65376, CANCEL: 65385 };

    function activate(el) {
        if (!el) return;
        if (el.tagName === 'INPUT') { el.focus(); return; }
        var a = el.getAttribute('data-action');
        if (dialog) { if (dialog.onAction) dialog.onAction(a, el); return; }
        if (screen && screen.action) screen.action(a, el);
    }

    function onKeyDown(e) {
        var k = e.keyCode;
        if (Player.active) { if (Player.onKey(k)) e.preventDefault(); return; }
        if (FunPlayer.active) { if (FunPlayer.onKey(k)) e.preventDefault(); return; }

        var ae = document.activeElement;
        if (ae && ae.tagName === 'INPUT') {
            if (k === KEYS.ENTER || k === KEYS.DONE) {
                e.preventDefault();
                ae.blur();
                var submit = ae.getAttribute('data-submit');
                if (submit && screen && screen.action) screen.action(submit, ae);
            } else if (k === KEYS.BACK || k === KEYS.CANCEL || k === KEYS.ESC) {
                e.preventDefault();
                ae.blur();
            } else if (k === KEYS.DOWN || k === KEYS.UP) {
                e.preventDefault();
                ae.blur();
                Nav.move(k === KEYS.DOWN ? 'down' : 'up');
            }
            return;
        }

        switch (k) {
            case KEYS.LEFT: Nav.move('left'); break;
            case KEYS.RIGHT: Nav.move('right'); break;
            case KEYS.UP: Nav.move('up'); break;
            case KEYS.DOWN: Nav.move('down'); break;
            case KEYS.ENTER: activate(Nav.current); break;
            case KEYS.BACK: case KEYS.ESC: case KEYS.BACKSPACE: back(); break;
            default: return;
        }
        e.preventDefault();
    }
    document.addEventListener('keydown', onKeyDown);

    // Mouse/click (handy when testing in a browser)
    document.addEventListener('click', function (e) {
        if (Player.active || FunPlayer.active) return;
        var el = e.target.closest ? e.target.closest('.focusable') : null;
        if (!el) return;
        Nav.focus(el);
        activate(el);
    });

    function registerTvKeys() {
        try {
            ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind',
             'ChannelUp', 'ChannelDown', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue'].forEach(function (key) {
                try { tizen.tvinputdevice.registerKey(key); } catch (e) { /* not available */ }
            });
        } catch (e) { /* not Tizen */ }
    }

    async function init() {
        registerTvKeys();
        I18n.detectTv(function () { if (stack.length && !Player.active) refresh(); });
        if (!Api.state.server) { go('server'); return; }
        // Several saved users: ask who's watching
        if ((Api.state.accounts || []).length > 1) { go('users'); return; }
        if (!Api.state.token) { go(loginScreen()); return; }
        try {
            var ok = await Api.validateSession();
            go(ok ? 'home' : (Api.state.accounts.length ? 'users' : 'login'));
        } catch (e) {
            go('home');   // network error: home shows the error + "try again"
        }
    }

    init();

    // Image failed: try the next URL, or remove the image so the name shows.
    function imgErr(img) {
        var rest = img.getAttribute('data-alt');
        if (rest) {
            var list = rest.split('|');
            img.setAttribute('data-alt', list.slice(1).join('|'));
            img.src = list[0];
        } else if (img.parentNode) {
            img.parentNode.removeChild(img);
        }
    }

    return { toast: toast, go: go, back: back, imgErr: imgErr };
})();
