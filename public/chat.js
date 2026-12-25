(function () {
    var script = document.currentScript;
    if (!script) {
        var tags = document.querySelectorAll('script[data-key][src*="chat.js"]');
        script = tags.length ? tags[tags.length - 1] : null;
    }
    if (!script) return;
    var key = script.getAttribute('data-key');
    if (!key) return;

    var origin = new URL(script.src, window.location.href).origin;
    var storageKey = 'rankway.chat.v4.' + key;
    var session = window.localStorage.getItem(storageKey);
    if (!session) {
        session = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36);
        window.localStorage.setItem(storageKey, session);
    }

    var host = document.createElement('div');
    host.setAttribute('data-rankway-chat', key);
    host.style.cssText = 'position:fixed;inset:0;z-index:2147483000;pointer-events:none;';
    document.body.appendChild(host);
    var root = host.attachShadow({ mode: 'open' });

    function svg(paths) {
        return '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">' + paths + '</svg>';
    }
    var icon = {
        chat: svg('<path d="M6 7.5A2.5 2.5 0 0 1 8.5 5h7A2.5 2.5 0 0 1 18 7.5v6A2.5 2.5 0 0 1 15.5 16H10l-3.5 3V7.5Z"/>'),
        refresh: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.1-5.2"/><path d="M19.5 4.5V8h-3.5"/>'),
        close: svg('<path d="M7 7l10 10M17 7 7 17"/>'),
        send: svg('<path d="M5 12h13"/><path d="m13 6 6 6-6 6"/>'),
    };
    var css = document.createElement('style');
    css.textContent = [
        '.rw-chat-btn,.rw-chat-panel,.rw-chat-panel *{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,sans-serif}',
        '.rw-chat-btn{pointer-events:auto;position:absolute;right:20px;bottom:20px;display:grid;height:56px;width:56px;place-items:center;border:0;border-radius:999px;background:#f97316;color:#fff;box-shadow:0 10px 24px rgba(249,115,22,.38);cursor:pointer;padding:0}',
        'svg{display:block;width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
        '.rw-chat-panel{pointer-events:auto;position:absolute;right:16px;bottom:16px;display:none;width:min(340px,calc(100vw - 24px));height:auto;max-height:calc(100vh - 32px);flex-direction:column;overflow:hidden;border:1px solid #e7e5e4;border-radius:20px;background:#fff;box-shadow:0 18px 50px rgba(15,23,42,.18);font-size:14px;line-height:1.45;color:#1c1917}',
        '.rw-chat-panel.open{display:flex}',
        '.rw-chat-head{display:flex;align-items:center;gap:10px;padding:12px 12px 12px 14px;background:#fff;border-bottom:1px solid #f5f5f4}',
        '.rw-chat-id{min-width:0;flex:1}',
        '.rw-chat-avatar,.rw-mini{display:grid;flex:none;place-items:center;border-radius:999px;background:#fff7ed;color:#ea580c;font-weight:700;line-height:1}',
        '.rw-chat-avatar{height:40px;width:40px;font-size:16px}',
        '.rw-chat-head strong{display:block;overflow:hidden;font-size:15px;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}',
        '.rw-chat-status{margin-top:2px;color:#78716c;font-size:12px}',
        '.rw-chat-status i{display:inline-block;height:7px;width:7px;margin-right:5px;border-radius:999px;background:#22c55e;vertical-align:1px}',
        '.rw-chat-tools{display:flex;flex:none;align-items:center;gap:2px}',
        '.rw-chat-tools button{display:grid;height:32px;width:32px;flex:none;place-items:center;border:0;border-radius:999px;background:transparent;color:#78716c;cursor:pointer;padding:0}',
        '.rw-chat-tools button:hover{background:#f5f5f4;color:#1c1917}',
        '.rw-chat-tools svg{width:18px;height:18px}',
        '.rw-tabs{display:flex;gap:6px;padding:10px 12px;background:#fff;border-bottom:1px solid #f5f5f4}',
        '.rw-tabs button{flex:1;border:0;border-radius:999px;background:#f5f5f4;padding:8px 10px;color:#57534e;font:600 13px inherit;cursor:pointer}',
        '.rw-tabs button.on{background:#1c1917;color:#fff}',
        '.rw-chat-log{flex:1 1 auto;display:flex;flex-direction:column;justify-content:flex-end;overflow:auto;min-height:220px;max-height:360px;padding:14px;background:#fafaf9}',
        '.rw-chat-row{display:flex;gap:8px;margin:0 0 12px;align-items:flex-start}',
        '.rw-chat-row.in{justify-content:flex-end}',
        '.rw-chat-bubble{max-width:78%;white-space:pre-wrap;border-radius:16px 16px 16px 6px;padding:10px 12px;background:#fff;border:1px solid #e7e5e4;box-shadow:0 1px 2px rgba(28,25,23,.04)}',
        '.rw-chat-row.in .rw-chat-bubble{border-radius:16px 16px 6px 16px;background:#1c1917;color:#fff;border:0}',
        '.rw-mini{height:26px;width:26px;font-size:12px}',
        '.rw-choices{display:flex;flex-direction:column;gap:8px;padding:0 14px 14px;background:#fafaf9}',
        '.rw-choice,.rw-custom{border-radius:12px;padding:10px 12px;font:600 13px inherit;cursor:pointer;text-align:left}',
        '.rw-choice{border:1px solid #e7e5e4;background:#fff;color:#1c1917}',
        '.rw-choice:hover{border-color:#fdba74}',
        '.rw-custom{border:1px solid #fdba74;background:#fff;color:#ea580c}',
        '.rw-change{border:0;background:transparent;color:#a8a29e;font:600 12px inherit;cursor:pointer}',
        '.rw-chat-form{display:none;gap:8px;align-items:center;padding:12px;border-top:1px solid #f5f5f4;background:#fff}',
        '.rw-chat-form.show{display:flex}',
        '.rw-chat-form input{flex:1;min-width:0;border:1px solid #e7e5e4;border-radius:999px;background:#fafaf9;padding:10px 14px;font:inherit;outline:none}',
        '.rw-chat-form input:focus{border-color:#fdba74;background:#fff}',
        '.rw-send{display:grid;height:40px;width:40px;flex:none;place-items:center;border:0;border-radius:999px;background:#f97316;color:#fff;cursor:pointer;padding:0}',
        '.rw-foot{padding:0 14px 12px;color:#a8a29e;font-size:12px;text-align:center;background:#fff}',
    ].join('');
    root.appendChild(css);
    var shell = document.createElement('div');
    shell.innerHTML =
        '<button type="button" class="rw-chat-btn" aria-label="Open chat">' + icon.chat + '</button>' +
        '<section class="rw-chat-panel" role="dialog" aria-label="Chat">' +
        '<div class="rw-chat-head"><div class="rw-chat-avatar rw-mark">C</div><div class="rw-chat-id"><strong>Chat</strong><div class="rw-chat-status"><i></i>Online</div></div><div class="rw-chat-tools"><button type="button" class="rw-restart" aria-label="Restart">' + icon.refresh + '</button><button type="button" class="rw-close" aria-label="Close">' + icon.close + '</button></div></div>' +
        '<div class="rw-tabs"><button type="button" class="on" data-tab="guided">Guided planner</button><button type="button" data-tab="ai">Chat</button></div>' +
        '<div class="rw-chat-log"></div><div class="rw-choices"></div>' +
        '<form class="rw-chat-form"><input type="text" name="message" maxlength="1000" autocomplete="off" placeholder="Write a message" /><button type="submit" class="rw-send" aria-label="Send">' + icon.send + '</button></form>' +
        '<div class="rw-foot"></div></section>';
    root.appendChild(shell);

    var button = root.querySelector('.rw-chat-btn');
    var panel = root.querySelector('.rw-chat-panel');
    var title = root.querySelector('.rw-chat-head strong');
    var log = root.querySelector('.rw-chat-log');
    var choicesBox = root.querySelector('.rw-choices');
    var form = root.querySelector('form');
    var input = root.querySelector('input');
    ['keydown', 'keyup', 'keypress'].forEach(function (type) {
        input.addEventListener(type, function (event) {
            event.stopPropagation();
        });
    });
    input.addEventListener('keydown', function (event) {
        if (event.key !== ' ' && event.code !== 'Space') return;
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        event.preventDefault();
        var start = input.selectionStart || 0;
        var end = input.selectionEnd || 0;
        input.setRangeText(' ', start, end, 'end');
    });
    var foot = root.querySelector('.rw-foot');
    var tabs = root.querySelector('.rw-tabs');
    var open = false;
    var sending = false;
    var guided = false;
    var lead = false;
    var tab = 'guided';
    var started = false;
    var hasHistory = false;
    var mode = 'software';
    var offline = null;
    var mark = 'C';
    var menus = {
        software: [
            { label: 'Website', fields: [{ label: 'Requirement', ask: 'Website mein kya chahiye?' }, { label: 'Timeline', ask: 'Kab tak chahiye?' }, { label: 'Budget', ask: 'Budget kitna hai?' }] },
            { label: 'Mobile app', fields: [{ label: 'Requirement', ask: 'App mein kya chahiye?' }, { label: 'Timeline', ask: 'Kab tak chahiye?' }, { label: 'Budget', ask: 'Budget kitna hai?' }] },
            { label: 'Custom software', fields: [{ label: 'Requirement', ask: 'Software mein kya chahiye?' }, { label: 'Timeline', ask: 'Kab tak chahiye?' }, { label: 'Budget', ask: 'Budget kitna hai?' }] },
        ],
        travel: [
            { label: 'Tour package', fields: [{ label: 'Destination', ask: 'Destination kahan hai?' }, { label: 'Timeline', ask: 'Travel date kya hai?' }, { label: 'Travellers', ask: 'Kitne travellers hain?' }] },
            { label: 'Transfer', fields: [{ label: 'Pickup', ask: 'Pickup kahan se hai?' }, { label: 'Drop', ask: 'Drop kahan hai?' }, { label: 'Timeline', ask: 'Date aur time kya hai?' }, { label: 'Passengers', ask: 'Kitne passengers hain?' }] },
            { label: 'Hotel', fields: [{ label: 'City', ask: 'Hotel kis city mein chahiye?' }, { label: 'Timeline', ask: 'Check-in date?' }, { label: 'Check-out', ask: 'Check-out date?' }, { label: 'Guests', ask: 'Kitne guests hain?' }] },
            { label: 'Flight', fields: [{ label: 'From', ask: 'Kis city se flight chahiye?' }, { label: 'To', ask: 'Kis city tak?' }, { label: 'Timeline', ask: 'Travel date kya hai?' }, { label: 'Passengers', ask: 'Kitne passengers hain?' }] },
            { label: 'Bus', fields: [{ label: 'From', ask: 'Bus kis city se?' }, { label: 'To', ask: 'Kis city tak?' }, { label: 'Timeline', ask: 'Travel date kya hai?' }, { label: 'Seats', ask: 'Kitni seats chahiye?' }] },
        ],
    };
    var labels = { guided: 'Guided planner', chat: 'Chat', custom: 'Talk to us', greeting: 'Hi! How can I help?' };

    function setMark(name) {
        var letter = String(name || 'C').trim().charAt(0).toUpperCase();
        mark = letter || 'C';
        root.querySelectorAll('.rw-mark').forEach(function (node) { node.textContent = mark; });
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function bubble(side, text) {
        if (side === 'in') {
            return '<div class="rw-chat-row in"><div class="rw-chat-bubble">' + escapeHtml(text) + '</div></div>';
        }
        return '<div class="rw-chat-row out"><div class="rw-mini">' + escapeHtml(mark) + '</div><div class="rw-chat-bubble">' + escapeHtml(text) + '</div></div>';
    }

    function menuFrom(body) {
        var options = [];
        String(body).split(/\n/).forEach(function (line) {
            var match = line.match(/^\s*\d+\.\s+(.+)$/);
            if (match) options.push(match[1].trim());
        });
        return options;
    }

    function cleanBotText(body) {
        return String(body).split(/\n/).filter(function (line) {
            var text = line.trim();
            return text && !/enquiry\.?$/i.test(text) && !/number reply karein/i.test(text) && !/^\d+\.\s+/.test(text);
        }).join('\n').trim();
    }

    function paint(messages) {
        var html = '';
        var menu = [];
        var list = messages || [];
        var lastOut = -1;
        list.forEach(function (message, index) {
            if (message.direction !== 'in') lastOut = index;
        });
        list.forEach(function (message, index) {
            if (message.direction === 'in') {
                html += bubble('in', message.body);
                return;
            }
            if (index === lastOut) menu = menuFrom(message.body);
            var text = cleanBotText(message.body);
            if (text) html += bubble('out', text);
        });
        log.innerHTML = html;
        log.scrollTop = log.scrollHeight;
        return menu;
    }

    function menuItems() {
        return menus[mode] || menus.software;
    }

    function paintOffline() {
        paint(offline.messages);
        if (offline.done) {
            showChoices([], null);
            form.classList.remove('show');
            return;
        }
        showChoices(offline.choices, null);
    }

    function askOffline(body, choices) {
        offline.messages.push({ direction: 'out', body: body });
        offline.choices = choices || [];
        paintOffline();
    }

    function beginOffline() {
        offline = { step: 'option', index: 0, option: '', asks: [], answers: [], name: '', messages: [], choices: [], done: false };
        askOffline('What are you looking for?', menuItems().map(function (item) { return item.label; }));
    }

    function answerOffline(text) {
        text = String(text || '').trim();
        if (!text || !offline || offline.done) return;
        input.value = '';
        offline.messages.push({ direction: 'in', body: text });
        if (offline.step === 'option') {
            var picked = null;
            menuItems().forEach(function (item) {
                if (item.label.toLowerCase() === text.toLowerCase()) picked = item;
            });
            if (!picked) {
                askOffline('What are you looking for?', menuItems().map(function (item) { return item.label; }));
                return;
            }
            offline.option = picked.label;
            offline.fields = picked.fields;
            offline.step = 'field';
            offline.index = 0;
            askOffline(picked.fields[0].ask, []);
            return;
        }
        if (offline.step === 'field') {
            offline.answers.push(text);
            offline.index += 1;
            if (offline.index < offline.fields.length) {
                askOffline(offline.fields[offline.index].ask, []);
                return;
            }
            offline.step = 'name';
            askOffline('What is your name?', []);
            return;
        }
        if (offline.step === 'name') {
            if (text.length < 2) {
                askOffline('What is your name?', []);
                return;
            }
            offline.name = text;
            offline.step = 'phone';
            askOffline('What is your WhatsApp number?', []);
            return;
        }
        var digits = text.replace(/\D/g, '');
        if (digits.length < 10 || digits.length > 15) {
            askOffline('Send a WhatsApp number, like 9889995999.', []);
            return;
        }
        var phone = digits.length === 10 ? '+91' + digits : '+' + digits;
        offline.done = true;
        offline.choices = [];
        offline.messages.push({ direction: 'out', body: 'Saved. Our agent will contact you on WhatsApp at ' + phone + '.' });
        paintOffline();
        var lines = ['Looking for: ' + offline.option];
        offline.fields.forEach(function (field, index) {
            lines.push(field.label + ': ' + (offline.answers[index] || ''));
        });
        lines.push('Name: ' + offline.name);
        lines.push('WhatsApp: ' + phone);
        fetch(origin + '/chat/' + encodeURIComponent(key) + '/lead', {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: offline.name, phone: phone, note: lines.join('\n') }),
        }).catch(function () {});
    }

    function showChoices(choices, action) {
        choicesBox.innerHTML = '';
        var asking = (tab === 'guided' && guided) || (choices || []).length > 0;
        (asking ? choices || [] : []).forEach(function (choice) {
            var item = document.createElement('button');
            item.type = 'button';
            item.className = 'rw-choice';
            item.textContent = choice;
            item.addEventListener('click', function () { choose(choice); });
            choicesBox.appendChild(item);
        });
        if (asking && action === 'custom') {
            var custom = document.createElement('button');
            custom.type = 'button';
            custom.className = 'rw-custom';
            custom.textContent = labels.custom;
            custom.addEventListener('click', function () { send('__custom__'); });
            choicesBox.appendChild(custom);
        }
        if (guided && asking && log.querySelector('.rw-chat-row.in')) {
            var change = document.createElement('button');
            change.type = 'button';
            change.className = 'rw-change';
            change.textContent = 'Change';
            change.addEventListener('click', function () { send('__back__'); });
            choicesBox.appendChild(change);
        }
        var needsText = !asking || ((choices || []).length === 0 && action !== 'custom');
        form.classList.toggle('show', needsText);
    }

    function savedNote(messages) {
        var note = null;
        (messages || []).forEach(function (message) {
            if (/^Looking for:/i.test(String(message.body || '').trim())) note = message;
        });
        return note;
    }

    function showSaved(note) {
        var phone = String(note && note.body || '').match(/WhatsApp:\s*(\+\d+)/i);
        paint([{
            direction: 'out',
            body: 'Saved. Our agent will contact you on WhatsApp' + (phone ? ' at ' + phone[1] : '') + '.',
        }]);
        showChoices([], null);
        form.classList.remove('show');
        hasHistory = true;
    }

    function apply(data) {
        if (!data) return;
        var messages = data.messages || [];
        var note = savedNote(messages);
        if (note) {
            showSaved(note);
            return;
        }
        hasHistory = messages.some(function (message) {
            return !/^(?:hi|hello|hey|alex|namaste)!?$/i.test(String(message.body || '').trim());
        });
        var menu = paint(messages);
        var choices = (data.choices || []).length ? data.choices : menu;
        showChoices(choices, data.action || null);
    }

    function load() {
        return fetch(origin + '/chat/' + encodeURIComponent(key) + '/messages?session=' + encodeURIComponent(session), {
            headers: { Accept: 'application/json' },
        })
            .then(function (response) { return response.json(); })
            .then(apply)
            .catch(function () {});
    }

    function choose(text) {
        if (offline && !lead) {
            answerOffline(text);
            return;
        }
        send(text);
    }

    function send(text, keepLocal) {
        if (!text || sending) return;
        sending = true;
        fetch(origin + '/chat/' + encodeURIComponent(key) + '/messages', {
            method: 'POST',
            headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ session: session, message: text }),
        })
            .then(function (response) { return response.json(); })
            .then(function (data) {
                if (text !== '__start__' && text !== '__back__' && text !== '__custom__') input.value = '';
                if (!keepLocal) apply(data);
            })
            .catch(function () {})
            .finally(function () { sending = false; });
    }

    fetch(origin + '/chat/' + encodeURIComponent(key), { headers: { Accept: 'application/json' } })
        .then(function (response) { return response.json(); })
        .then(function (data) {
            if (!data || !data.ok) {
                tabs.style.display = 'none';
                paint([]);
                showChoices([], null);
                return;
            }
            title.textContent = data.name || 'Chat';
            setMark(data.name || 'Chat');
            labels = Object.assign(labels, data.labels || {});
            var tabButtons = tabs.querySelectorAll('button');
            if (tabButtons[0]) tabButtons[0].textContent = labels.guided;
            if (tabButtons[1]) tabButtons[1].textContent = labels.chat;
            guided = !!data.guided;
            lead = !!data.lead;
            mode = data.mode || mode;
            if (!guided) tabs.style.display = 'none';
            if (data.phone) foot.textContent = 'Prefer to talk: ' + data.phone;
            paint([]);
            showChoices([], null);
        })
        .catch(function () {});

    function setOpen(next) {
        open = next;
        panel.classList.toggle('open', open);
        button.hidden = open;
    }

    button.addEventListener('click', function () {
        setOpen(!open);
        if (!open) return;
        load().then(function () {
            if (started) return;
            started = true;
            if (hasHistory) return;
            if (lead) {
                send('__start__');
                return;
            }
            beginOffline();
        });
    });
    root.querySelector('.rw-close').addEventListener('click', function () {
        setOpen(false);
    });
    root.querySelector('.rw-restart').addEventListener('click', function () {
        session = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2) + Date.now().toString(36);
        window.localStorage.setItem(storageKey, session);
        started = true;
        hasHistory = false;
        offline = null;
        log.innerHTML = '';
        choicesBox.innerHTML = '';
        if (lead) send('__start__');
        else beginOffline();
    });
    tabs.addEventListener('click', function (event) {
        var next = event.target.getAttribute('data-tab');
        if (!next) return;
        tab = next;
        tabs.querySelectorAll('button').forEach(function (item) {
            item.classList.toggle('on', item.getAttribute('data-tab') === tab);
        });
        showChoices([], null);
        if (tab === 'guided') load();
    });
    form.addEventListener('submit', function (event) {
        event.preventDefault();
        choose(input.value.trim());
    });
})();
