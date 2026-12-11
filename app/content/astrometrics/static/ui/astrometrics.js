document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const system = event.target.closest('[data-astro-system]');
  if (!system) {
    return;
  }
  const dialog = system.querySelector('dialog');
  if (event.target === dialog || event.target.closest('[data-astro-close]')) {
    dialog.close();
    return;
  }

  const button = event.target.closest('[data-astro-body]');
  if (!button || button.getAttribute('aria-pressed') === 'true') {
    return;
  }
  const template = Array.from(
    system.querySelectorAll('template[data-astro-detail]'),
  ).find((entry) => entry.dataset.astroDetail === button.dataset.astroBody);
  if (!template) {
    return;
  }

  dialog
    .querySelector('[data-astro-dialog-content]')
    .replaceChildren(template.content.cloneNode(true));
  dialog.setAttribute('aria-labelledby', 'astrometrics-current-body');
  dialog.scrollTop = 0;
  if (dialog.open) {
    dialog
      .querySelector('[aria-pressed="true"]')
      ?.focus({ preventScroll: true });
  } else {
    dialog.showModal();
  }
});

document.addEventListener('htmx:beforeRequest', (event) => {
  const button = event.detail.elt;
  if (button.matches('[data-astro-generate]')) {
    button
      .closest('.astrometrics-generator')
      .querySelector('[data-astro-request-error]').hidden = true;
  }
});

document.addEventListener('htmx:afterRequest', (event) => {
  const button = event.detail.elt;
  if (button.matches('[data-astro-generate]') && event.detail.failed) {
    button
      .closest('.astrometrics-generator')
      .querySelector('[data-astro-request-error]').hidden = false;
  }
});

document.addEventListener('htmx:afterSwap', (event) => {
  if (event.target.id === 'astrometrics-result') {
    event.target.querySelector('[data-astro-result-heading]')?.focus();
  }
});
