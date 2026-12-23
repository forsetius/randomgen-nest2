  <a href="/media/{{ src }}"
     class="w-75"
     data-toggle="lightbox"
     {% if title %} data-caption="{{ title }}" {% endif %}
     data-type="image"
     {% if gallery %} data-gallery="{{ gallery }}" {% endif %}
  >
    <img src="/media/{{ src }}" data-cms-image-profile="body" class="img-fluid shadow my-2" {% if title %} alt="{{ title }}" {% endif %} />
  </a>
