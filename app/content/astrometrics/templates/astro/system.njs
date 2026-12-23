{% from "astro/picture.njs" import thumbnailPicture, previewPicture with context %}

{% macro bodyButton(body, kind, currentId = '') %}
  <button type="button" class="astrometrics-body astrometrics-body--{{ kind }}"
          data-astro-body="{{ body.id | escape }}"
          {% if kind == 'moon' %}aria-label="{{ body.title | escape }}"{% endif %}
          {% if currentId %}aria-pressed="{{ 'true' if body.id == currentId else 'false' }}"{% else %}aria-haspopup="dialog"{% endif %}>
    {% set sizes = 'clamp(3rem, 11vw, 4.5rem)' %}
    {% if kind == 'moon' %}
      {% set sizes = '1.75rem' if currentId else '2rem' %}
    {% elif kind == 'parent' %}
      {% set sizes = '2.5rem' %}
    {% endif %}
    {{ thumbnailPicture(thumbnails[body.imageSource], sizes) }}
    <span class="astrometrics-body-text">
      <strong>{{ body.name | escape }}</strong>
      {% if kind != 'moon' and body.leaf %}
        <span>{{ body.leaf | escape }}</span>
      {% endif %}
    </span>
  </button>
{% endmacro %}

{% macro moonButtons(moons, groupLabel, currentId = '') %}
  {% if moons.length %}
    <div class="astrometrics-moons" role="group" aria-label="{{ groupLabel | escape }}">
      {% for moon in moons %}
        {{ bodyButton(moon, 'moon', currentId) }}
      {% endfor %}
    </div>
  {% endif %}
{% endmacro %}

{% macro systemBranch(system, labels, title) %}
<section class="astrometrics-branch">
  <h3 class="astrometrics-branch-title">{{ title | escape }} {{ system.name | escape }}</h3>
  <div class="astrometrics-system-grid">
    <div class="astrometrics-primary">
      <h4 class="astrometrics-zone-name">{{ labels.centralStar | escape }}</h4>
      {{ bodyButton(system.star, 'primary') }}
    </div>
    {% for zone in system.zones %}
      <div class="astrometrics-zone astrometrics-zone--{{ zone.id | escape }}">
        <h4 class="astrometrics-zone-name">{{ zone.name | escape }}</h4>
        <ul class="astrometrics-orbits">
          {% for row in zone.rows %}
            <li class="astrometrics-orbit">
              {{ bodyButton(row.preview, 'main') }}
              {{ moonButtons(row.moons, row.moonsLabel) }}
            </li>
          {% endfor %}
        </ul>
      </div>
    {% endfor %}
  </div>
</section>
{% if system.distant %}
  {{ systemBranch(system.distant, labels, labels.distantSystem) }}
{% endif %}
{% endmacro %}

<section class="astrometrics-system" lang="{{ lang | escape }}"
         data-astro-system data-astro-seed="{{ seed | escape }}">
  <h2 tabindex="-1" data-astro-result-heading>
    <span>{{ labels.system | escape }} {{ systemName | escape }}</span>
    <span class="astrometrics-seed">{{ labels.seed | escape }} {{ seed | escape }}</span>
  </h2>
  <div class="astrometrics-system-tree">
    {{ systemBranch(tree, labels, labels.primarySystem) }}
  </div>
  <dialog class="astrometrics-dialog" aria-label="{{ labels.details | escape }}">
    <div data-astro-dialog-content></div>
  </dialog>
  {% for detail in details %}
    <template data-astro-detail="{{ detail.preview.id | escape }}">
      <header class="astrometrics-dialog-header">
        {% if detail.family %}
          <nav class="astrometrics-family" aria-label="{{ detail.family.label | escape }}">
            {{ bodyButton(detail.family.planet, 'parent', detail.preview.id) }}
            {{ moonButtons(detail.family.moons, detail.family.moonsLabel, detail.preview.id) }}
          </nav>
        {% endif %}
        <button type="button" class="astrometrics-close" data-astro-close aria-label="{{ labels.close | escape }}" autofocus>
          <span class="bi bi-x-lg" aria-hidden="true"></span>
        </button>
      </header>
      <article class="astrometrics-detail">
        {{ previewPicture(previews[detail.preview.imageSource], previewSizes) }}
        <h3 id="astrometrics-current-body">{{ detail.preview.title | escape }}</h3>
        {% if detail.taxonomy.length %}
          <p class="astrometrics-taxonomy">{{ detail.taxonomy | join(' / ') | escape }}</p>
        {% endif %}
        {% if detail.characteristics.length %}
          <dl class="astrometrics-characteristics">
            {% for characteristic in detail.characteristics %}
              <div>
                <dt>{{ characteristic.label | escape }}</dt>
                <dd>{{ characteristic.value | escape }}</dd>
              </div>
            {% endfor %}
          </dl>
        {% endif %}
        <h4>{{ labels.description | escape }}</h4>
        {% for description in detail.descriptions %}
          <p>{{ description | escape }}</p>
        {% endfor %}
      </article>
    </template>
  {% endfor %}
</section>
