/* Jellyfin API client. Written without ?. and ?? so it runs on older Tizen TVs. */
var Api = (function () {
    var CLIENT = 'TvFin';
    var VERSION = '1.19.1';
    var STORE_KEY = 'tvfin';
    var isTizen = !!window.tizen;

    // prefs: { audioLang, subLang } – last chosen audio/subtitle language ('off' = no subtitles)
    // accounts: saved users [{ server, serverName, userId, userName, token, deviceId, imageTag }].
    // The top-level server/token/userId/... fields mirror the active account.
    var state = { server: null, token: null, userId: null, userName: null, serverName: null, deviceId: null, imageTag: null, prefs: {}, accounts: [] };

    // Device ID used for a sign-in in progress (each user gets its own device ID, so Jellyfin
    // keeps their sessions apart on the same TV).
    var pendingDeviceId = null;

    function newDeviceId() {
        return 'tvfin-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }

    function load() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
            for (var k in saved) if (saved.hasOwnProperty(k)) state[k] = saved[k];
        } catch (e) { /* no storage */ }
        if (!state.accounts) state.accounts = [];
        if (!state.deviceId) state.deviceId = newDeviceId();
        // Migrate from the single-user version
        if (state.token && state.userId && !findAccount(state.server, state.userId)) {
            state.accounts.push(currentAsAccount());
        }
        save();
    }

    function currentAsAccount() {
        return {
            server: state.server, serverName: state.serverName, userId: state.userId, userName: state.userName,
            token: state.token, deviceId: state.deviceId, imageTag: state.imageTag
        };
    }

    function findAccount(server, userId) {
        for (var i = 0; i < state.accounts.length; i++) {
            var a = state.accounts[i];
            if (a.server === server && a.userId === userId) return a;
        }
        return null;
    }

    function switchTo(acc) {
        state.server = acc.server; state.serverName = acc.serverName; state.userId = acc.userId;
        state.userName = acc.userName; state.token = acc.token; state.deviceId = acc.deviceId; state.imageTag = acc.imageTag;
        save();
    }

    function isCurrent(acc) {
        return !!state.token && acc.server === state.server && acc.userId === state.userId;
    }

    function userImageUrl(acc) {
        if (!acc.imageTag) return null;
        return acc.server + '/Users/' + acc.userId + '/Images/Primary?fillHeight=240&quality=90&tag=' + acc.imageTag;
    }

    function save() {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
    }

    function deviceName() {
        if (isTizen) return 'Samsung TV';
        return 'Browser';
    }

    // pending=true: sign-in in progress – use its own device ID and no token
    function authHeader(pending) {
        var h = 'MediaBrowser Client="' + CLIENT + '", Device="' + deviceName() + '", DeviceId="' +
            (pending ? pendingDeviceId : state.deviceId) + '", Version="' + VERSION + '"';
        if (state.token && !pending) h += ', Token="' + state.token + '"';
        return h;
    }

    function withTimeout(promise, ms) {
        return new Promise(function (resolve, reject) {
            var t = setTimeout(function () { reject(new Error('Timeout')); }, ms);
            promise.then(function (v) { clearTimeout(t); resolve(v); }, function (e) { clearTimeout(t); reject(e); });
        });
    }

    async function request(method, path, body, server, timeoutMs, pending) {
        var headers = { 'Authorization': authHeader(pending) };
        var opts = { method: method, headers: headers };
        if (body !== undefined) {
            headers['Content-Type'] = 'application/json';
            opts.body = JSON.stringify(body);
        }
        var res = await withTimeout(fetch((server || state.server) + path, opts), timeoutMs || 15000);
        if (!res.ok) {
            var err = new Error('HTTP ' + res.status);
            err.status = res.status;
            throw err;
        }
        var text = await res.text();
        return text ? JSON.parse(text) : null;
    }

    // Try several paths (new endpoints in Jellyfin 10.9+, old ones as fallback).
    async function firstOk(method, paths, body) {
        var lastErr;
        for (var i = 0; i < paths.length; i++) {
            try { return await request(method, paths[i], body); } catch (e) {
                lastErr = e;
                if (e.status !== 404 && e.status !== 405) throw e;
            }
        }
        throw lastErr;
    }

    // "192.168.1.20" -> tries http://192.168.1.20, :8096, https:// ...
    function candidates(input) {
        var s = (input || '').trim().replace(/\/+$/, '');
        if (!s) return [];
        if (/^https?:\/\//i.test(s)) {
            var list = [s];
            if (!/:\d+(\/|$)/.test(s.replace(/^https?:\/\//i, ''))) list.push(s + ':8096');
            return list;
        }
        var hasPort = /:\d+(\/|$)/.test(s);
        return hasPort ? ['http://' + s, 'https://' + s] : ['http://' + s + ':8096', 'http://' + s, 'https://' + s];
    }

    async function connect(input) {
        var list = candidates(input);
        for (var i = 0; i < list.length; i++) {
            try {
                var info = await request('GET', '/System/Info/Public', undefined, list[i], 5000);
                if (info && info.Id) {
                    // The active account (if any) stays saved in state.accounts
                    if (state.server !== list[i]) { state.token = null; state.userId = null; state.userName = null; }
                    state.server = list[i];
                    state.serverName = info.ServerName;
                    save();
                    return info;
                }
            } catch (e) { /* try next */ }
        }
        throw new Error(t('server_not_found', { s: input }));
    }

    // ---- Finding things on the local network ----
    // A TV web app can't broadcast (no UDP/mDNS), so every address in the local /24 networks is asked.
    // Networks come from the TV's own IP and the given, already known addresses.
    // webapis.network.getIp() can fail or give an IPv6 address, so Tizen's system info is asked as well.
    function tizenIp(prop) {
        return withTimeout(new Promise(function (resolve, reject) {
            tizen.systeminfo.getPropertyValue(prop, function (n) { resolve((n && n.ipAddress) || 'no address'); }, reject);
        }), 3000).catch(function (e) { return (e && (e.name || e.message)) || 'error'; });
    }
    // Resolves to { list: ['192.168.1'], info: 'what the TV answered' }; info is shown when no network was found
    async function localNetworks(urls) {
        var out = [], info = [];
        function add(host) {
            var m = /^(\d+)\.(\d+)\.(\d+)\.\d+$/.exec(String(host || ''));
            if (!m || m[1] === '0' || m[1] === '169') return;
            var p = m[1] + '.' + m[2] + '.' + m[3];
            if (out.indexOf(p) < 0) out.push(p);
        }
        try {
            var ip = webapis.network.getIp();
            add(ip);
            info.push('getIp: ' + ip);
        } catch (e) { info.push('getIp: ' + (e.name || e.message)); }
        if (isTizen) {
            var props = ['ETHERNET_NETWORK', 'WIFI_NETWORK'];
            for (var i = 0; i < props.length; i++) {
                var a = await tizenIp(props[i]);
                add(a);
                info.push(props[i].split('_')[0].toLowerCase() + ': ' + a);
            }
        }
        (urls || []).forEach(function (url) { var m = /^https?:\/\/([^:/]+)/i.exec(String(url || '')); if (m) add(m[1]); });
        return { list: out, info: info.join(', ') };
    }

    // Fetch path from every address; match(data, url, host) returns a hit or null. onFound is called for each hit as it
    // answers. isAlive() lets the caller stop the scan (e.g. when leaving the screen).
    // If nothing answers, a second round waits longer (a TV can be slow with many requests at once).
    async function scanNetworks(nets, port, path, match, onFound, isAlive) {
        var res = await scanOnce(nets.list, 1500, port, path, match, onFound, isAlive);
        if (!res.length && nets.list.length && (!isAlive || isAlive())) res = await scanOnce(nets.list, 4000, port, path, match, onFound, isAlive);
        return { found: res, networks: nets.list, info: nets.info };
    }
    async function scanOnce(list, ms, port, path, match, onFound, isAlive) {
        var hosts = [], found = [], next = 0, WORKERS = 40;
        list.forEach(function (p) { for (var i = 1; i < 255; i++) hosts.push(p + '.' + i); });
        function probe(host) {
            var ctrl = window.AbortController ? new AbortController() : null;
            var url = 'http://' + host + ':' + port;
            var answer = fetch(url + path, ctrl ? { signal: ctrl.signal } : {}).then(function (r) { return r.ok ? r.json() : null; });
            return withTimeout(answer, ms)
                .then(function (d) { return d ? match(d, url, host) : null; })
                .catch(function () { if (ctrl) { try { ctrl.abort(); } catch (e) { /* ignore */ } } return null; });
        }
        async function worker() {
            while (next < hosts.length && (!isAlive || isAlive())) {
                var hit = await probe(hosts[next++]);
                if (hit && (!isAlive || isAlive())) { found.push(hit); if (onFound) onFound(hit); }
            }
        }
        var workers = [];
        for (var w = 0; w < WORKERS; w++) workers.push(worker());
        await Promise.all(workers);
        return found;
    }

    // Jellyfin servers on the default port: { url, name, host }
    async function discover(onFound, isAlive) {
        var nets = await localNetworks([state.server].concat(state.accounts.map(function (a) { return a.server; })));
        return scanNetworks(nets, 8096, '/System/Info/Public', function (d, url, host) {
            return d.Id && /jellyfin/i.test(d.ProductName || '') ? { url: url, name: d.ServerName || host, host: host } : null;
        }, onFound, isAlive);
    }

    // ---- Quick Connect ----
    // Each Quick Connect sign-in gets a fresh device ID (see pendingDeviceId).
    async function qcInitiate() {
        pendingDeviceId = newDeviceId();
        try { return await request('POST', '/QuickConnect/Initiate', undefined, undefined, undefined, true); } catch (e) {
            if (e.status === 404 || e.status === 405) return await request('GET', '/QuickConnect/Initiate', undefined, undefined, undefined, true);
            throw e;
        }
    }
    function qcCheck(secret) {
        return request('GET', '/QuickConnect/Connect?secret=' + encodeURIComponent(secret), undefined, undefined, undefined, true);
    }
    async function qcAuthenticate(secret) {
        var r = await request('POST', '/Users/AuthenticateWithQuickConnect', { Secret: secret }, undefined, undefined, true);
        setAuth(r, pendingDeviceId);
        pendingDeviceId = null;
        return r;
    }

    // ---- Username + password ----
    // Users the server shows on its own login page (empty if the admin has hidden them)
    async function publicUsers() {
        try { return (await request('GET', '/Users/Public', undefined, undefined, 8000)) || []; } catch (e) { return []; }
    }
    // Like Quick Connect, each sign-in gets a fresh device ID, so several users on one TV don't replace each other
    async function authByName(name, pw) {
        pendingDeviceId = newDeviceId();
        try {
            var r = await request('POST', '/Users/AuthenticateByName', { Username: name, Pw: pw || '' }, undefined, undefined, true);
            setAuth(r, pendingDeviceId);
            return r;
        } finally { pendingDeviceId = null; }
    }
    // Save the signed-in user as an account (replacing an older sign-in of the same user) and make it active.
    function setAuth(r, deviceId) {
        var acc = {
            server: state.server, serverName: state.serverName, userId: r.User.Id, userName: r.User.Name,
            token: r.AccessToken, deviceId: deviceId || state.deviceId, imageTag: r.User.PrimaryImageTag || null
        };
        var old = findAccount(acc.server, acc.userId);
        if (old) state.accounts.splice(state.accounts.indexOf(old), 1);
        state.accounts.push(acc);
        switchTo(acc);
    }

    function removeAccount(acc) {
        var i = state.accounts.indexOf(acc);
        if (i >= 0) state.accounts.splice(i, 1);
        if (isCurrent(acc)) { state.token = null; state.userId = null; state.userName = null; state.imageTag = null; }
        save();
    }

    // Sign out the active user and forget the account. Other saved users are kept.
    async function logout() {
        try { await request('POST', '/Sessions/Logout'); } catch (e) { /* doesn't matter */ }
        var acc = findAccount(state.server, state.userId);
        if (acc) removeAccount(acc);
        else { state.token = null; state.userId = null; state.userName = null; save(); }
    }

    async function validateSession() {
        try { await request('GET', '/Users/Me', undefined, undefined, 8000); return true; } catch (e) {
            if (e.status === 401) {
                var acc = findAccount(state.server, state.userId);
                if (acc) removeAccount(acc); else { state.token = null; save(); }
                return false;
            }
            throw e;
        }
    }

    // ---- Data ----
    var FIELDS = 'Fields=PrimaryImageAspectRatio,Overview,ProductionYear,ParentId,ChildCount&EnableImageTypes=Primary,Thumb,Backdrop,Banner&ImageTypeLimit=1';

    function resume() {
        var q = 'MediaTypes=Video&Limit=24&' + FIELDS;
        return firstOk('GET', ['/UserItems/Resume?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items/Resume?' + q]);
    }
    function nextUp() {
        return request('GET', '/Shows/NextUp?userId=' + state.userId + '&Limit=24&' + FIELDS);
    }
    function views() {
        return firstOk('GET', ['/UserViews?userId=' + state.userId, '/Users/' + state.userId + '/Views']);
    }
    // Latest additions in a library (returns a plain array; episodes are grouped per series)
    function latest(parentId) {
        var q = 'ParentId=' + parentId + '&Limit=16&' + FIELDS;
        return firstOk('GET', ['/Items/Latest?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items/Latest?' + q]);
    }
    // Intro/recap/preview/credits markers as [{ type: 'intro'|'recap'|'preview'|'outro', startMs, endMs }].
    // Uses Jellyfin 10.10+ media segments, falling back to the Intro Skipper plugin's own endpoints.
    async function segments(itemId) {
        var out = [];
        try {
            var r = await request('GET', '/MediaSegments/' + itemId +
                '?includeSegmentTypes=Intro&includeSegmentTypes=Outro&includeSegmentTypes=Recap&includeSegmentTypes=Preview');
            ((r && r.Items) || []).forEach(function (sg) {
                var type = String(sg.Type || '').toLowerCase();
                if (type === 'intro' || type === 'outro' || type === 'recap' || type === 'preview') {
                    out.push({ type: type, startMs: sg.StartTicks / 10000, endMs: sg.EndTicks / 10000 });
                }
            });
            if (out.length) return out;
        } catch (e) { /* not available */ }
        try {
            var r2 = await request('GET', '/Episode/' + itemId + '/IntroSkipperSegments');
            [['Introduction', 'intro'], ['Credits', 'outro'], ['Recap', 'recap'], ['Preview', 'preview']].forEach(function (k) {
                var sg = r2 && r2[k[0]];
                if (sg && sg.Valid !== false && sg.IntroEnd > sg.IntroStart) out.push({ type: k[1], startMs: sg.IntroStart * 1000, endMs: sg.IntroEnd * 1000 });
            });
            if (out.length) return out;
        } catch (e) { /* plugin not installed */ }
        try {
            var r3 = await request('GET', '/Episode/' + itemId + '/IntroTimestamps/v1');
            if (r3 && r3.Valid && r3.IntroEnd > r3.IntroStart) out.push({ type: 'intro', startMs: r3.IntroStart * 1000, endMs: r3.IntroEnd * 1000 });
        } catch (e) { /* plugin not installed */ }
        return out;
    }

    // ---- New version check ----
    // Reads the version in app/config.xml on GitHub (at most every 6 hours) and returns it if it's newer than this app.
    var UPDATE_URL = 'https://raw.githubusercontent.com/Tntdruid/TvFin/main/app/config.xml';
    var UPDATE_KEY = 'tvfin-update';
    function newer(a, b) {
        var x = String(a).split('.'), y = String(b).split('.');
        for (var i = 0; i < 3; i++) {
            var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
            if (d) return d > 0;
        }
        return false;
    }
    async function checkUpdate() {
        var cache = {};
        try { cache = JSON.parse(localStorage.getItem(UPDATE_KEY) || '{}'); } catch (e) { /* ignore */ }
        var latestVersion = cache.version;
        if (!cache.at || Date.now() - cache.at > 6 * 3600 * 1000) {
            try {
                var res = await withTimeout(fetch(UPDATE_URL, { cache: 'no-store' }), 8000);
                var xml = res.ok ? await res.text() : '';
                var m = xml.match(/<widget[^>]*\sversion="([\d.]+)"/);
                if (m) latestVersion = m[1];
                localStorage.setItem(UPDATE_KEY, JSON.stringify({ at: Date.now(), version: latestVersion }));
            } catch (e) { /* offline or blocked: try again next time */ }
        }
        return latestVersion && newer(latestVersion, VERSION) ? latestVersion : null;
    }

    // "More like this" (episodes use their series)
    function similar(it) {
        var id = it.Type === 'Episode' && it.SeriesId ? it.SeriesId : it.Id;
        return request('GET', '/Items/' + id + '/Similar?userId=' + state.userId + '&Limit=16&' + FIELDS);
    }
    // Movies and series a person appears in, newest first
    function personItems(personId) {
        var q = 'PersonIds=' + personId + '&Recursive=true&IncludeItemTypes=Movie,Series,Video,MusicVideo' +
            '&SortBy=PremiereDate,ProductionYear,SortName&SortOrder=Descending&Limit=200&' + FIELDS;
        return firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]);
    }
    function personImageUrl(p, height) {
        var tag = p.PrimaryImageTag || (p.ImageTags && p.ImageTags.Primary);
        if (!tag) return null;
        return state.server + '/Items/' + p.Id + '/Images/Primary?fillHeight=' + (height || 360) + '&quality=85&tag=' + tag + '&api_key=' + state.token;
    }

    function favorites() {
        var q = 'Filters=IsFavorite&Recursive=true&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo&SortBy=SortName&Limit=40&' + FIELDS;
        return firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]);
    }
    // Sorting: key -> Jellyfin SortBy and default direction
    var SORTS = {
        name: { by: 'SortName', desc: false },
        added: { by: 'DateCreated,SortName', desc: true },
        released: { by: 'PremiereDate,ProductionYear,SortName', desc: true },
        rating: { by: 'CommunityRating,SortName', desc: true },
        played: { by: 'DatePlayed,SortName', desc: true },
        random: { by: 'Random', desc: false }
    };

    // sort: { key, desc } – omitted for episodes/seasons, which are always in order
    // parent.studioId: only videos from that studio/channel (e.g. a YouTube channel), anywhere in the library
    function children(parent, sort) {
        var q = 'ParentId=' + parent.Id + '&Limit=1000&' + FIELDS;
        var s = sort && SORTS[sort.key];
        var sortQ = s ? '&SortBy=' + s.by + '&SortOrder=' + (sort.desc ? 'Descending' : 'Ascending') : '&SortBy=SortName';
        if (parent.videoIds) q = 'Ids=' + parent.videoIds.join(',') + '&' + FIELDS + sortQ;
        else if (parent.studioId) q += '&StudioIds=' + parent.studioId + '&Recursive=true&IncludeItemTypes=Movie,Video,Episode,MusicVideo' + sortQ;
        else if (parent.CollectionType === 'movies') q += '&Recursive=true&IncludeItemTypes=Movie' + sortQ;
        else if (parent.CollectionType === 'tvshows') q += '&Recursive=true&IncludeItemTypes=Series' + sortQ;
        else if (s) q += sortQ;
        else q += '&SortBy=ParentIndexNumber,IndexNumber,SortName';
        return firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]);
    }
    // The videos "Play all" plays in a folder/channel (sub-folders too), in the order shown: the unwatched ones,
    // or all of them if everything has been watched
    async function playlist(parent, sort, shuffle) {
        var s = (sort && SORTS[sort.key]) || SORTS.name;
        var q = (parent.videoIds ? 'Ids=' + parent.videoIds.join(',') : 'ParentId=' + parent.Id + '&Recursive=true') +
            '&IncludeItemTypes=Movie,Video,Episode,MusicVideo&Limit=300' +
            (parent.studioId ? '&StudioIds=' + parent.studioId : '') +
            (shuffle ? '&SortBy=Random' : '&SortBy=' + s.by + '&SortOrder=' + (sort && sort.desc ? 'Descending' : 'Ascending')) + '&' + FIELDS;
        function get(extra) {
            return firstOk('GET', ['/Items?userId=' + state.userId + '&' + q + extra, '/Users/' + state.userId + '/Items?' + q + extra]);
        }
        var r = await get('&Filters=IsUnplayed');
        if (!r || !r.Items || !r.Items.length) r = await get('');
        return (r && r.Items) || [];
    }
    // Studios in a library – for YouTube downloads these are the channels
    function studios(parentId) {
        var q = 'ParentId=' + parentId + '&Recursive=true&SortBy=SortName&Limit=1000&EnableImageTypes=Primary,Thumb&ImageTypeLimit=1';
        return firstOk('GET', ['/Studios?userId=' + state.userId + '&' + q, '/Studios?' + q]);
    }
    // The newest video of each studio/channel in a library, in one request: { studioId or name: item }.
    // Used as the channel's picture, since YouTube channels rarely have a studio image of their own.
    // map.__counts has the number of videos per studio (map.__more: the library had more than were fetched).
    // map.__folders: the top folders with videos that have no studio, [{ Id, Name, ImageTags, count, cover }], and
    // map.__rest: { ids, count, cover } for such videos outside any folder. map.__in: studio -> ids of its folders.
    async function studioCovers(parentId) {
        var q = 'ParentId=' + parentId + '&Recursive=true&IncludeItemTypes=Movie,Video,Episode,MusicVideo' +
            '&SortBy=DateCreated&SortOrder=Descending&Limit=3000&Fields=Studios,ParentId&EnableImageTypes=Primary,Thumb,Backdrop&ImageTypeLimit=1';
        var fq = 'ParentId=' + parentId + '&Recursive=true&IncludeItemTypes=Folder&Limit=3000&Fields=ParentId&EnableImageTypes=Primary&ImageTypeLimit=1';
        var both = await Promise.all([
            firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]),
            firstOk('GET', ['/Items?userId=' + state.userId + '&' + fq, '/Users/' + state.userId + '/Items?' + fq]).catch(function () { return null; })
        ]);
        var r = both[0], map = {}, counts = {}, folders = {}, inFolders = {};
        var rest = { ids: [], count: 0, cover: null };
        var items = (r && r.Items) || [];
        ((both[1] && both[1].Items) || []).forEach(function (f) { folders[f.Id] = f; });
        function topFolder(id) {
            var f = folders[id];
            for (var i = 0; f && folders[f.ParentId] && i < 20; i++) f = folders[f.ParentId];
            return f;
        }
        items.forEach(function (it) {
            var top = topFolder(it.ParentId), named = it.Studios && it.Studios.length;
            if (top) {
                top.count = (top.count || 0) + 1;
                if (!top.cover) top.cover = it;
                if (!named) top.unnamed = true;
            } else if (!named) {
                rest.count++;
                if (!rest.cover) rest.cover = it;
                if (rest.ids.length < 200) rest.ids.push(it.Id);   // sent in the address, which has a limited length
            }
            (it.Studios || []).forEach(function (s) {
                var k = s.Id || s.Name;
                if (k) (inFolders[k] = inFolders[k] || {})[top ? top.Id : ''] = true;
                if (k && !map[k]) map[k] = it;
                if (s.Name && !map[s.Name]) map[s.Name] = it;
                if (k) counts[k] = (counts[k] || 0) + 1;
                if (s.Name && s.Name !== k) counts[s.Name] = (counts[s.Name] || 0) + 1;
            });
        });
        map.__counts = counts;
        map.__in = inFolders;
        map.__rest = rest;
        map.__folders = Object.keys(folders).map(function (id) { return folders[id]; }).filter(function (f) { return f.unnamed; });
        map.__more = !!(r && r.TotalRecordCount > items.length);
        return map;
    }
    function search(term) {
        var q = 'searchTerm=' + encodeURIComponent(term) + '&Recursive=true&IncludeItemTypes=Movie,Series,Episode,Video,MusicVideo&Limit=60&' + FIELDS;
        return firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]);
    }
    async function nextEpisode(ep) {
        if (!ep.SeriesId) return null;
        var r = await request('GET', '/Shows/' + ep.SeriesId + '/Episodes?userId=' + state.userId +
            '&StartItemId=' + ep.Id + '&Limit=2&' + FIELDS);
        var list = (r && r.Items) || [];
        if (list.length > 1 && list[0].Id === ep.Id) return list[1];
        return null;
    }
    function subtitleUrl(itemId, mediaSourceId, index) {
        return state.server + '/Videos/' + itemId + '/' + mediaSourceId + '/Subtitles/' + index + '/0/Stream.vtt?api_key=' + state.token;
    }
    function savePrefs(p) {
        state.prefs = state.prefs || {};
        for (var k in p) if (p.hasOwnProperty(k)) state.prefs[k] = p[k];
        save();
    }

    function item(id) {
        return firstOk('GET', ['/Items/' + id + '?userId=' + state.userId, '/Users/' + state.userId + '/Items/' + id]);
    }

    // Set the resume position directly in the user's data (used when a stop report didn't stick)
    function setPosition(id, ticks) {
        return firstOk('POST', ['/UserItems/' + id + '/UserData?userId=' + state.userId,
            '/Users/' + state.userId + '/Items/' + id + '/UserData'], { PlaybackPositionTicks: Math.round(ticks) });
    }

    function setPlayed(id, played) {
        return firstOk(played ? 'POST' : 'DELETE',
            ['/UserPlayedItems/' + id + '?userId=' + state.userId, '/Users/' + state.userId + '/PlayedItems/' + id]);
    }
    // Deletes the item and its files. A sleeping NAS can take a while to answer.
    function deleteItem(id) { return request('DELETE', '/Items/' + id, undefined, undefined, 60000); }

    // What Jellyfin removes from the disk with this video: a video that is alone in its folder takes the WHOLE folder
    // with it. Returns { kind: 'file' | 'folder' | 'others' | 'unknown', folder: name }; 'others': the folder also
    // has sub-folders with videos, which would be lost.
    async function deleteScope(it) {
        function dir(p) { return String(p || '').replace(/[\\\/][^\\\/]*$/, ''); }
        var path = it.Path || (it.MediaSources && it.MediaSources[0] && it.MediaSources[0].Path);
        if (!path || !it.ParentId || !/[\\\/]/.test(path)) return { kind: 'unknown', folder: '' };
        var own = dir(path), name = own.split(/[\\\/]/).pop();
        var q = 'ParentId=' + it.ParentId + '&Recursive=true&IncludeItemTypes=Movie,Video,Episode,MusicVideo&Limit=5000&Fields=Path&EnableImages=false';
        var r = await firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]);
        var same = false, deeper = false;
        ((r && r.Items) || []).forEach(function (o) {
            if (o.Id === it.Id || !o.Path) return;
            if (dir(o.Path) === own) same = true;
            else if (o.Path.indexOf(own + '/') === 0 || o.Path.indexOf(own + '\\') === 0) deeper = true;
        });
        return { kind: same ? 'file' : deeper ? 'others' : 'folder', folder: name };
    }

    // The newest unwatched video of each channel (studio, otherwise folder) in a library, newest channel first
    async function newFromChannels(parentId, skip) {
        var q = 'ParentId=' + parentId + '&Recursive=true&IncludeItemTypes=Movie,Video,Episode,MusicVideo&Filters=IsUnplayed' +
            '&SortBy=DateCreated&SortOrder=Descending&Limit=500&Fields=Studios,ParentId,PrimaryImageAspectRatio,ProductionYear' +
            '&EnableImageTypes=Primary,Thumb,Backdrop&ImageTypeLimit=1';
        var r = await firstOk('GET', ['/Items?userId=' + state.userId + '&' + q, '/Users/' + state.userId + '/Items?' + q]);
        var seen = {}, out = [];
        ((r && r.Items) || []).forEach(function (it) {
            var s = it.Studios && it.Studios[0], k = s ? s.Id || s.Name : it.ParentId;
            if (!k || seen[k] || (skip && skip[it.Id]) || out.length >= 20) return;
            seen[k] = true;
            it.channelName = s ? s.Name : '';
            out.push(it);
        });
        return out;
    }

    function setFavorite(id, fav) {
        return firstOk(fav ? 'POST' : 'DELETE',
            ['/UserFavoriteItems/' + id + '?userId=' + state.userId, '/Users/' + state.userId + '/FavoriteItems/' + id]);
    }

    function chapterImageUrl(it, index, tag, height) {
        return state.server + '/Items/' + it.Id + '/Images/Chapter/' + index + '?fillHeight=' + (height || 240) +
            '&quality=80' + (tag ? '&tag=' + tag : '') + '&api_key=' + state.token;
    }
    function backdropUrl(it) {
        if (it.BackdropImageTags && it.BackdropImageTags.length) {
            return state.server + '/Items/' + it.Id + '/Images/Backdrop/0?fillWidth=1920&quality=70&tag=' + it.BackdropImageTags[0] + '&api_key=' + state.token;
        }
        if (it.ParentBackdropItemId && it.ParentBackdropImageTags && it.ParentBackdropImageTags.length) {
            return state.server + '/Items/' + it.ParentBackdropItemId + '/Images/Backdrop/0?fillWidth=1920&quality=70&tag=' + it.ParentBackdropImageTags[0] + '&api_key=' + state.token;
        }
        return null;
    }

    // Banner image (wide 1000x185); falls back to thumb/backdrop.
    function bannerUrls(it, height) {
        var tags = it.ImageTags || {};
        var list = [];
        function u(id, tag) {
            return state.server + '/Items/' + id + '/Images/Banner?fillHeight=' + height + '&quality=85' + (tag ? '&tag=' + tag : '') + '&api_key=' + state.token;
        }
        if (tags.Banner) list.push(u(it.Id, tags.Banner));
        if (it.ParentBannerItemId) list.push(u(it.ParentBannerItemId, it.ParentBannerImageTag));
        if (!tags.Banner) list.push(u(it.Id));
        if (it.SeriesId && !it.ParentBannerItemId) list.push(u(it.SeriesId));
        return list.concat(imageUrls(it, true, height * 2));
    }

    // Returns a prioritized list of image URLs. The app tries them in order (onerror -> next),
    // so cards get an image even if the server doesn't send ImageTags.
    function imageUrls(it, wide, height) {
        var tags = it.ImageTags || {};
        var backs = it.BackdropImageTags || [];
        var parentBacks = it.ParentBackdropImageTags || [];
        var c = [];
        function add(id, type, tag) { if (id) c.push([id, type, tag]); }

        if (wide) {
            if (it.Type === 'Episode' || it.Type === 'Video' || it.PrimaryImageAspectRatio > 1.2) add(it.Id, 'Primary', tags.Primary);
            if (tags.Thumb) add(it.Id, 'Thumb', tags.Thumb);
            if (it.ParentThumbItemId) add(it.ParentThumbItemId, 'Thumb', it.ParentThumbImageTag);
            if (backs.length) add(it.Id, 'Backdrop', backs[0]);
            if (it.ParentBackdropItemId && parentBacks.length) add(it.ParentBackdropItemId, 'Backdrop', parentBacks[0]);
            if (tags.Primary) add(it.Id, 'Primary', tags.Primary);
            // Guesses without tags (only used if the ones above fail)
            add(it.Id, 'Thumb'); add(it.Id, 'Backdrop'); add(it.Id, 'Primary');
            if (it.SeriesId) { add(it.SeriesId, 'Thumb'); add(it.SeriesId, 'Backdrop'); }
        } else {
            if (tags.Primary) add(it.Id, 'Primary', tags.Primary);
            if (it.SeriesId && it.SeriesPrimaryImageTag) add(it.SeriesId, 'Primary', it.SeriesPrimaryImageTag);
            add(it.Id, 'Primary');
            if (it.SeriesId) add(it.SeriesId, 'Primary');
        }

        var seen = {}, out = [];
        c.forEach(function (x) {
            var k = x[0] + '/' + x[1];
            if (seen[k]) return;
            seen[k] = true;
            out.push(state.server + '/Items/' + x[0] + '/Images/' + x[1] + '?fillHeight=' + (height || 360) +
                '&quality=85' + (x[2] ? '&tag=' + x[2] : '') + '&api_key=' + state.token);
        });
        return out;
    }

    // ---- Afspilning ----
    function deviceProfile() {
        if (isTizen) {
            return {
                MaxStreamingBitrate: 120000000,
                MaxStaticBitrate: 120000000,
                DirectPlayProfiles: [{
                    Type: 'Video',
                    Container: 'mp4,m4v,mkv,webm,mov,ts,m2ts,mpegts',
                    VideoCodec: 'h264,hevc,vp9,av1,mpeg4', // not mpeg2video: AVPlay fails on DVD rips (MPEG-2 in MKV)
                    AudioCodec: 'aac,mp3,ac3,eac3,opus,flac,vorbis,mp2'
                }],
                TranscodingProfiles: [{
                    Type: 'Video', Container: 'ts', Protocol: 'hls', Context: 'Streaming',
                    VideoCodec: 'h264,hevc', AudioCodec: 'aac,ac3,eac3',
                    MaxAudioChannels: '6', MinSegments: 1, BreakOnNonKeyFrames: true
                }],
                ContainerProfiles: [], CodecProfiles: [], SubtitleProfiles: SUBTITLE_PROFILES
            };
        }
        return {
            MaxStreamingBitrate: 40000000,
            MaxStaticBitrate: 40000000,
            DirectPlayProfiles: [
                { Type: 'Video', Container: 'mp4,m4v', VideoCodec: 'h264', AudioCodec: 'aac,mp3' },
                { Type: 'Video', Container: 'webm', VideoCodec: 'vp9,vp8,av1', AudioCodec: 'opus,vorbis' }
            ],
            TranscodingProfiles: [{
                Type: 'Video', Container: 'ts', Protocol: 'hls', Context: 'Streaming',
                VideoCodec: 'h264', AudioCodec: 'aac', MaxAudioChannels: '2', MinSegments: 1, BreakOnNonKeyFrames: true
            }],
            ContainerProfiles: [], CodecProfiles: [], SubtitleProfiles: SUBTITLE_PROFILES
        };
    }

    // Text subtitles are fetched as WebVTT and rendered by the app itself (no transcoding).
    // Image subtitles (PGS/DVD) are burned in by the server.
    var SUBTITLE_PROFILES = ['vtt', 'webvtt', 'srt', 'subrip', 'ass', 'ssa', 'mov_text', 'ttml', 'sub', 'smi'].map(function (f) {
        return { Format: f, Method: 'External' };
    }).concat(['pgssub', 'pgs', 'dvdsub', 'dvbsub', 'vobsub'].map(function (f) {
        return { Format: f, Method: 'Encode' };
    }));

    // opts: { audioIndex, subIndex, mediaSourceId, noDirectPlay }
    async function playbackInfo(itemId, opts) {
        opts = opts || {};
        var profile = deviceProfile();
        var q = '?userId=' + state.userId + '&IsPlayback=true&AutoOpenLiveStream=true&MaxStreamingBitrate=' + profile.MaxStreamingBitrate;
        if (opts.audioIndex !== undefined && opts.audioIndex !== null) q += '&AudioStreamIndex=' + opts.audioIndex;
        if (opts.subIndex !== undefined && opts.subIndex !== null) q += '&SubtitleStreamIndex=' + opts.subIndex;
        if (opts.mediaSourceId) q += '&MediaSourceId=' + opts.mediaSourceId;
        if (opts.noDirectPlay) q += '&EnableDirectPlay=false';
        var info = await request('POST', '/Items/' + itemId + '/PlaybackInfo' + q, { DeviceProfile: profile });
        var src = info.MediaSources && info.MediaSources[0];
        if (!src) throw new Error(t('no_source'));
        var url, method;
        if (src.SupportsDirectPlay) {
            method = 'DirectPlay';
            url = state.server + '/Videos/' + itemId + '/stream?static=true&mediaSourceId=' + src.Id +
                '&deviceId=' + state.deviceId + '&api_key=' + state.token + (src.ETag ? '&Tag=' + src.ETag : '');
        } else if (src.TranscodingUrl) {
            method = src.SupportsDirectStream ? 'DirectStream' : 'Transcode';
            url = state.server + src.TranscodingUrl;
            if (url.indexOf('api_key=') < 0 && url.indexOf('ApiKey=') < 0) url += '&api_key=' + state.token;
        } else {
            throw new Error(t('cannot_play'));
        }
        return {
            url: url, method: method, mediaSourceId: src.Id, playSessionId: info.PlaySessionId, runTimeTicks: src.RunTimeTicks,
            streams: src.MediaStreams || [],
            defaultAudio: src.DefaultAudioStreamIndex, defaultSub: src.DefaultSubtitleStreamIndex
        };
    }

    // Resolves true when the server took the report, false if it failed
    function report(kind, data) {
        var path = kind === 'start' ? '/Sessions/Playing' : kind === 'stop' ? '/Sessions/Playing/Stopped' : '/Sessions/Playing/Progress';
        return request('POST', path, data).then(function () { return true; },
            function (e) { console.warn('report ' + kind + ' failed', e); return false; });
    }

    function stopEncoding(playSessionId) {
        return request('DELETE', '/Videos/ActiveEncodings?deviceId=' + state.deviceId + '&playSessionId=' + playSessionId)
            .catch(function () { /* ignore */ });
    }

    load();

    return {
        state: state, isTizen: isTizen, localNetworks: localNetworks, scanNetworks: scanNetworks, discover: discover,
        // The player can switch audio tracks itself during direct play (AVPlay)
        nativePlayer: isTizen, deviceName: deviceName, connect: connect, logout: logout, validateSession: validateSession,
        qcInitiate: qcInitiate, qcCheck: qcCheck, qcAuthenticate: qcAuthenticate, publicUsers: publicUsers, authByName: authByName,
        resume: resume, nextUp: nextUp, views: views, latest: latest, favorites: favorites, children: children, playlist: playlist,
        segments: segments, checkUpdate: checkUpdate, version: VERSION,
        similar: similar, personItems: personItems, personImageUrl: personImageUrl, studios: studios, studioCovers: studioCovers,
        switchTo: switchTo, removeAccount: removeAccount, isCurrent: isCurrent, userImageUrl: userImageUrl, item: item, imageUrls: imageUrls, bannerUrls: bannerUrls, chapterImageUrl: chapterImageUrl, backdropUrl: backdropUrl,
        setPlayed: setPlayed, setFavorite: setFavorite, deleteItem: deleteItem, deleteScope: deleteScope, newFromChannels: newFromChannels, setPosition: setPosition, search: search, nextEpisode: nextEpisode,
        subtitleUrl: subtitleUrl, savePrefs: savePrefs, SORTS: SORTS,
        playbackInfo: playbackInfo, report: report, stopEncoding: stopEncoding
    };
})();
