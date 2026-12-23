<div class="astrometrics-generator">
  <div class="astrometrics-action">
    <button class="btn btn-primary" type="button" data-astro-generate
            hx-get="{{ url | escape }}" hx-target="#astrometrics-result"
            hx-disabled-elt="this" aria-controls="astrometrics-result">
      {{ t('astroGenerate') | escape }}
    </button>
    <span class="astrometrics-loading" role="status">{{ t('astroLoading') | escape }}</span>
  </div>
  <p class="astrometrics-request-error" data-astro-request-error hidden role="alert">{{ t('astroRequestError') | escape }}</p>
  <div id="astrometrics-result"></div>
</div>
