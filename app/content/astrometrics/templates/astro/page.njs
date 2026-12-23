{% extends "page/default-sf.njs" %}

{% block bodyClass %}{{ super() }} astrometrics-page{% endblock %}

{% block css %}
  {{ super() }}
  <link rel="stylesheet" href="/{{ assetPrefixes.ui | escape }}/astrometrics.css">
{% endblock %}

{% block asideLeft %}{% endblock %}

{% block javascripts %}
  <script src="/{{ assetPrefixes.ui | escape }}/astrometrics.js" defer></script>
{% endblock %}
