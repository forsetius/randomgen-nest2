<meta property="og:title" content="{{ title }}" />
<meta property="og:type" content="{{ 'article' if category == 'blog' else 'website'  }}" />
<meta property="og:image" content="{{ appOrigin }}/{{ assetPrefixes.media }}/{{ thumbnailImage }}" />
<meta property="og:url" content="{{ appOrigin }}/{{ apiPrefix }}/{{ lang }}/{{ filename }}" />
<meta property="og:site_name" content="{{ brand.name }}" />
{% if dateTime %}
  <meta property="article:published_time" content="{{ dateTime.toInstant().toString({ smallestUnit: 'second' }) }}" />
{% endif %}
{% if category %}
  <meta property="article:section" content="{{ category }}" />
{% endif %}
{% for tag in tags %}
  <meta property="article:tag" content="{{ tag }}" />
{% endfor %}
