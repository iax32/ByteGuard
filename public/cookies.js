const consentKey = 'byteguard.consent.v1';

function readConsent() {
    try {
        const raw = localStorage.getItem(consentKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return {
            necessary: true,
            analytics: Boolean(parsed?.analytics)
        };
    } catch {
        return null;
    }
}

function writeConsent(analytics) {
    const value = { necessary: true, analytics: Boolean(analytics) };
    try {
        localStorage.setItem(consentKey, JSON.stringify(value));
    } catch {
        // Fallback when storage is blocked
    }
    const label = value.analytics ? 'all' : 'necessary';
    document.cookie = `byteguard_consent=${label}; path=/; max-age=15552000; SameSite=Lax`;
    return value;
}

function statusLabel(consent) {
    return consent.analytics ? 'Alle akzeptiert (Demo)' : 'Nur notwendige';
}

function initCookieNotice() {
    const footerNav = document.querySelector('.site-footer nav');
    let footerBtn = null;
    if (footerNav) {
        footerBtn = document.createElement('button');
        footerBtn.type = 'button';
        footerBtn.className = 'footer-cookie-btn';
        footerBtn.textContent = 'Cookie-Einstellungen';
        footerNav.append(footerBtn);
    }

    const dialog = document.createElement('dialog');
    dialog.className = 'cookie-dialog';
    dialog.setAttribute('aria-labelledby', 'cookie-title');
    dialog.innerHTML = `
        <h2 id="cookie-title">Cookie-Einstellungen</h2>
        <p>Wir nutzen lokalen Speicher für den Warenkorb und speichern Ihre Auswahl zu diesem Hinweis. Optionale Analyse-Cookies sind in dieser Shop-Demo nur simuliert und senden keine Daten an Dritte. Mehr dazu steht in der <a href="datenschutz.html">Datenschutzerklärung</a> und im <a href="impressum.html">Impressum</a>.</p>
        <p class="cookie-current" id="cookie-current" hidden></p>
        <div class="cookie-options" id="cookie-options" hidden>
            <label class="cookie-option">
                <input type="checkbox" checked disabled>
                <span><strong>Notwendig</strong> (Warenkorb und Speicherung dieser Auswahl)</span>
            </label>
            <label class="cookie-option">
                <input type="checkbox" id="cookie-analytics">
                <span><strong>Analyse (Demo)</strong> (simuliert, ohne Datenübertragung)</span>
            </label>
        </div>
        <div class="cookie-actions">
            <button type="button" class="cookie-btn cookie-btn-equal" data-cookie-action="necessary">Nur notwendige</button>
            <button type="button" class="cookie-btn cookie-btn-equal" data-cookie-action="all">Alle akzeptieren</button>
            <button type="button" class="cookie-btn cookie-btn-secondary" data-cookie-action="toggle" aria-expanded="false" aria-controls="cookie-options">Einstellungen</button>
            <button type="button" class="cookie-btn cookie-btn-secondary" data-cookie-action="save" hidden>Auswahl speichern</button>
        </div>
    `;
    document.body.append(dialog);

    const live = document.createElement('p');
    live.className = 'sr-only';
    live.id = 'cookie-live';
    live.setAttribute('role', 'status');
    document.body.append(live);

    const currentText = dialog.querySelector('#cookie-current');
    const optionsBox = dialog.querySelector('#cookie-options');
    const analyticsBox = dialog.querySelector('#cookie-analytics');
    const toggleBtn = dialog.querySelector('[data-cookie-action="toggle"]');
    const saveBtn = dialog.querySelector('[data-cookie-action="save"]');

    let opener = null;

    function syncView(showOptions = false) {
        const saved = readConsent();
        if (saved) {
            currentText.textContent = `Aktuelle Auswahl: ${statusLabel(saved)}`;
            currentText.hidden = false;
            analyticsBox.checked = saved.analytics;
        } else {
            currentText.hidden = true;
            analyticsBox.checked = false;
        }
        optionsBox.hidden = !showOptions;
        saveBtn.hidden = !showOptions;
        toggleBtn.setAttribute('aria-expanded', String(showOptions));
    }

    function applyChoice(analytics) {
        const saved = writeConsent(analytics);
        live.textContent = `Cookie-Auswahl gespeichert: ${statusLabel(saved)}.`;
        dialog.close();
    }

    dialog.addEventListener('click', event => {
        const button = event.target.closest('[data-cookie-action]');
        if (!button) return;
        const action = button.dataset.cookieAction;
        if (action === 'necessary') {
            applyChoice(false);
        } else if (action === 'all') {
            applyChoice(true);
        } else if (action === 'toggle') {
            const expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
            optionsBox.hidden = expanded;
            saveBtn.hidden = expanded;
            toggleBtn.setAttribute('aria-expanded', String(!expanded));
        } else if (action === 'save') {
            applyChoice(analyticsBox.checked);
        }
    });

    dialog.addEventListener('close', () => {
        if (opener) {
            opener.focus();
            opener = null;
        }
    });

    if (footerBtn) {
        footerBtn.addEventListener('click', () => {
            opener = footerBtn;
            syncView(false);
            dialog.showModal();
        });
    }

    const path = location.pathname.toLowerCase();
    const isLegalPage = path.endsWith('datenschutz.html') || path.endsWith('impressum.html');
    if (!readConsent() && !isLegalPage) {
        syncView(false);
        dialog.showModal();
    }
}

initCookieNotice();
