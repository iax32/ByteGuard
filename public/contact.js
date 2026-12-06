const form = document.querySelector('#contact-form');

form.querySelector('fieldset').disabled = false;

form.addEventListener('submit', event => 
{
    event.preventDefault();
    document.querySelector('#contact-status').textContent =
        'Eingaben vollständig. Es wurde keine Nachricht versendet.';
});
