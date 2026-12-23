{% macro imageSources(picture, sizes) -%}
  {% for format, variants in picture.sourcesByFormat -%}
    <source type="image/{{ format | escape }}" sizes="auto, {{ sizes | escape }}"
            srcset="{% for variant in variants %}{{ variant.url | escape }} {{ variant.width }}w{{ ', ' if not loop.last }}{% endfor %}">
  {%- endfor %}
{%- endmacro %}

{% macro thumbnailPicture(picture, sizes) -%}
  <picture class="astrometrics-thumbnail">
    {{ imageSources(picture, sizes) }}
    <img src="{{ picture.originalUrl | escape }}" alt="" width="96" height="96" loading="lazy">
  </picture>
{%- endmacro %}

{% macro previewPicture(picture, sizes) -%}
  <picture>
    {{ imageSources(picture, sizes) }}
    <img class="astrometrics-detail-image" src="{{ picture.originalUrl | escape }}" alt="" width="640" height="360" loading="lazy">
  </picture>
{%- endmacro %}
