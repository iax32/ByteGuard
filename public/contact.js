const form = document.querySelector('#contact-form');
const status = document.querySelector('#contact-status');
const fields = Array.from(form.querySelectorAll('input, select, textarea'));

form.querySelector('fieldset').disabled = false;
form.noValidate = true;

function clearInvalid(event) {
    const field = event.target;
    if (field.matches('input, select, textarea') && field.value.trim() && !field.validity.typeMismatch) {
        field.removeAttribute('aria-invalid');
    }
}

form.addEventListener('input', clearInvalid);
form.addEventListener('change', clearInvalid);

form.addEventListener('submit', event => {
    event.preventDefault();

    let firstInvalid = null;
    const missing = [];
    let invalidEmail = false;

    for (const field of fields) {
        if (!field.value.trim()) {
            field.setAttribute('aria-invalid', 'true');
            const label = form.querySelector(`label[for="${field.id}"]`);
            missing.push(label ? label.textContent.trim() : field.id);
            if (!firstInvalid) firstInvalid = field;
        } else if (field.validity.typeMismatch) {
            field.setAttribute('aria-invalid', 'true');
            invalidEmail = true;
            if (!firstInvalid) firstInvalid = field;
        } else {
            field.removeAttribute('aria-invalid');
        }
    }

    if (firstInvalid) {
        if (missing.length && invalidEmail) {
            status.textContent = `Bitte fülle alle Pflichtfelder aus (fehlt: ${missing.join(', ')}) und gib eine gültige E-Mail-Adresse ein (z. B. name@beispiel.at).`;
        } else if (missing.length) {
            status.textContent = `Bitte fülle alle Pflichtfelder aus (fehlt: ${missing.join(', ')}).`;
        } else {
            status.textContent = 'Bitte gib eine gültige E-Mail-Adresse ein (z. B. name@beispiel.at).';
        }
        firstInvalid.focus();
        return;
    }

    status.textContent = 'Eingaben vollständig. Es wurde keine Nachricht versendet.';
});
