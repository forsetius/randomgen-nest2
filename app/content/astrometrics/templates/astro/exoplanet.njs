{% macro description(entry) %}
  <p>{{ entry.description | escape }}</p>
  {% if entry.details %}<p>{{ entry.details | escape }}</p>{% endif %}
{% endmacro %}

<section class="astrometrics-exoplanet" lang="{{ lang | escape }}">
  <h2>{{ labels.exoplanet | escape }}</h2>
  <img class="astrometrics-detail-image" src="{{ imageUrl | escape }}" alt="" width="1280" height="720">
  <ol>
    {% for entry in classification %}
      <li>
        <h3>{{ entry.name | escape }}</h3>
        {{ description(entry) }}
        {% if entry.variantsWithoutRoll and entry.variantsWithoutRoll.length %}
          <details>
            <summary>{{ labels.variants | escape }}</summary>
            {% for variant in entry.variantsWithoutRoll %}
              <h4>{{ variant.name | escape }}</h4>
              {{ description(variant) }}
            {% endfor %}
          </details>
        {% endif %}
      </li>
    {% endfor %}
  </ol>
  <details>
    <summary>{{ labels.rolls | escape }}</summary>
    <dl>
      {% for roll in rolls %}
        <dt>{{ roll.step | escape }}</dt>
        <dd>{{ roll.dice | join(' + ') | escape }} ({{ roll.modifier }}) → {{ roll.value }}</dd>
      {% endfor %}
    </dl>
  </details>
</section>
