const plans = {
    indie: {
        name: 'Indie', monthly: 49, audience: 'Für einzelne Titel und kleine Teams',
        features: ['Windows-Schutz auf Kernel-Ebene', 'Basisprüfungen der Spielintegrität', 'Für kleine Entwicklerteams']
    },
    studio: {
        name: 'Studio', monthly: 149, audience: 'Für Teams mit mehreren Spielen',
        features: ['Alle Indie-Funktionen', 'Erweiterte serverseitige Prüfungen', 'Detaillierte Berichte']
    },
    studioPlus: {
        name: 'Studio Plus', monthly: 399, audience: 'Für umfangreiche Studio-Projekte',
        features: ['Alle Studio-Funktionen', 'Konfigurierbare Prüfregeln', 'Priorisierter Support']
    }
};
const storageKey = 'byteguard.cart.v1';
const currency = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
const status = document.querySelector('#shop-status');
const cartItems = document.querySelector('#cart-items');
const checkout = document.querySelector('#checkout');
const totals = document.querySelector('#cart-totals');
const order = document.querySelector('#trial-order');
const planGrid = document.querySelector('#plans');

function readCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
        return Object.fromEntries(Object.keys(plans).flatMap(id => {
            const item = saved?.[id];
            return Number.isInteger(item?.quantity) && item.quantity >= 1 && item.quantity <= 100
                && ['month', 'year'].includes(item.period) ? [[id, item]] : [];
        }));
    } catch {
        return {};
    }
}

let cart = readCart();

function saveCart(nextCart) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(nextCart));
        cart = nextCart;
        return true;
    } catch {
        status.textContent = 'Der Warenkorb konnte im Browser nicht gespeichert werden.';
        return false;
    }
}

function fields(id, item = { quantity: 1, period: 'month' }) {
    const { name } = plans[id];
    return `
        <label class="shop-field">Anzahl Spiele (${name}, 1 bis 100)
            <input name="quantity" type="number" min="1" max="100" step="1" value="${item.quantity}" required>
        </label>
        <label class="shop-field">Abrechnung (${name})
            <select name="period">
                <option value="month" ${item.period === 'month' ? 'selected' : ''}>Monatlich</option>
                <option value="year" ${item.period === 'year' ? 'selected' : ''}>Jährlich</option>
            </select>
        </label>`;
}

function itemFromForm(form) {
    return { quantity: form.elements.quantity.valueAsNumber, period: form.elements.period.value };
}

function amount(id, item) {
    return plans[id].monthly * item.quantity * (item.period === 'year' ? 12 : 1);
}

function estimate(id, item = { quantity: 1, period: 'month' }) {
    return `${currency.format(amount(id, item))} ${periodLabel(item.period)}`;
}

function periodLabel(period) {
    return period === 'year' ? 'pro Jahr' : 'pro Monat';
}

function renderTotals() {
    const sums = { month: 0, year: 0 };
    for (const [id, item] of Object.entries(cart)) {
        const line = cartItems.querySelector(`[data-line="${id}"]`);
        line.textContent = `${currency.format(amount(id, item))} ${periodLabel(item.period)}`;
        sums[item.period] += amount(id, item);
    }
    totals.innerHTML = Object.entries(sums)
        .filter(([, value]) => value > 0)
        .map(([period, value]) => `<div><dt>Summe ${periodLabel(period)}</dt><dd>${currency.format(value)}</dd></div>`)
        .join('');
}

function renderCart() {
    const entries = Object.entries(cart);
    checkout.hidden = entries.length === 0;
    cartItems.innerHTML = entries.map(([id, item]) => `
        <article class="shop-card cart-item">
            <h3>${plans[id].name}</h3>
            <form data-cart-plan="${id}">
                ${fields(id, item)}
                <p class="cart-line" data-line="${id}"></p>
                <button class="shop-button" type="button" data-remove> ${plans[id].name} entfernen</button>
            </form>
        </article>`).join('');
    renderTotals();
    if (entries.length === 0) status.textContent = 'Dein Warenkorb ist leer.';
}

if (planGrid) {
    planGrid.innerHTML = Object.entries(plans).map(([id, plan]) => `
        <article class="shop-card plan-card${id === 'studio' ? ' plan-featured' : ''}">
            <h2>${plan.name}</h2>
            <p class="plan-audience">${plan.audience}</p>
            <p class="plan-price">${currency.format(plan.monthly)} <span>/ Monat</span></p>
            <p class="shop-note plan-unit">pro Windows-Spiel</p>
            <ul>${plan.features.map(feature => `<li>${feature}</li>`).join('')}</ul>
            <form data-plan="${id}">
                ${fields(id, cart[id])}
                <p class="plan-estimate" data-estimate role="status">${estimate(id, cart[id])}</p>
                <button class="shop-button shop-primary" type="submit">${plan.name} in den Warenkorb</button>
            </form>
        </article>`).join('');

    planGrid.addEventListener('input', event => {
        const form = event.target.form;
        if (!form) return;
        const item = itemFromForm(form);
        form.querySelector('[data-estimate]').textContent = event.target.validity.valid
            && form.elements.quantity.validity.valid
            ? estimate(form.dataset.plan, item)
            : 'Wähle zwischen 1 und 100 Spielen.';
    });

    planGrid.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.target;
        const id = form.dataset.plan;
        const alreadyAdded = Boolean(cart[id]);
        if (saveCart({ ...cart, [id]: itemFromForm(form) })) {
            status.textContent = alreadyAdded
                ? `${plans[id].name} wurde im Warenkorb aktualisiert.`
                : `${plans[id].name} wurde zum Warenkorb hinzugefügt.`;
        }
    });
}

if (cartItems) {
    renderCart();
    cartItems.addEventListener('submit', event => event.preventDefault());
    cartItems.addEventListener('input', event => {
        const form = event.target.form;
        if (!form?.checkValidity()) return;
        const id = form.dataset.cartPlan;
        if (saveCart({ ...cart, [id]: itemFromForm(form) })) {
            renderTotals();
            status.textContent = 'Warenkorb aktualisiert.';
        } else {
            const message = status.textContent;
            renderCart();
            status.textContent = message;
        }
    });
    cartItems.addEventListener('click', event => {
        if (!event.target.closest('[data-remove]')) return;
        const id = event.target.closest('form').dataset.cartPlan;
        const next = { ...cart };
        delete next[id];
        if (saveCart(next)) {
            renderCart();
            status.textContent = Object.keys(cart).length
                ? `${plans[id].name} wurde entfernt.`
                : `${plans[id].name} wurde entfernt. Dein Warenkorb ist leer.`;
            (cartItems.querySelector('input') ?? document.querySelector('main a[href="preise.html"]')).focus();
        }
    });
    order.addEventListener('submit', event => {
        event.preventDefault();
        for (const form of cartItems.querySelectorAll('form')) {
            if (!form.reportValidity()) {
                status.textContent = 'Wähle für jedes Paket eine Anzahl zwischen 1 und 100 Spielen.';
                return;
            }
        }
        if (Object.keys(cart).length && saveCart({})) {
            renderCart();
            status.textContent = 'Auswahl bestätigt. Es wurde keine Zahlung ausgelöst.';
            document.querySelector('main a[href="preise.html"]').focus();
        }
    });
}
