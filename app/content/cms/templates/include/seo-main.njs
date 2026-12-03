<title>{{ title }} | {{ brand.name }}</title>
<meta name="description" content="{{ meta.description | escape }}">
<meta name="author" content="Marcin 'Forseti' Paździora">
<meta name="robots" content="{{ 'index' if meta.robots.index else 'noindex' }},{{ 'follow' if meta.robots.follow else 'nofollow' }}"/>
<link rel="canonical" href="{{ appOrigin }}/pages/{{ lang }}/{{ filename }}">
{% if langs %}
  <link rel="alternate" hreflang="{{ lang }}" href="{{ appOrigin }}/pages/{{ lang }}/{{ filename }}">
  {% for langVersion, langUrl in langs %}
    <link rel="alternate" hreflang="{{ langVersion }}" href="{{ appOrigin }}@{{ '{' }}{{ langVersion }}/{{ langUrl }}{{ '}' }}">
  {% endfor %}
{% endif %}
