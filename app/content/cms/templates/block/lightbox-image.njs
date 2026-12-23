  <a href="/media/{{ src }}"
     class="lightbox-image"
     data-toggle="lightbox"
     {% if title %} data-caption="{{ title }}" {% endif %}
     data-type="image"
     {% if gallery %} data-gallery="{{ gallery }}" {% endif %}
  >
    <img src="/media/{{ src }}" data-cms-image-profile="body" class="img-fluid" {% if title %} alt="{{ title }}" {% endif %} />
  </a>
