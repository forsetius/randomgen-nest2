---
template: astrometrics
title: Generator układów gwiezdnych
excerpt: Wylosuj układ gwiezdny z planetami, księżycami i odległymi podukładami.
lead: Wylosuj układ i wybierz gwiazdę, planetę lub księżyc, żeby zobaczyć jego szczegóły.
headerImage: bodies/star-G-dwarf.jpg
langs:
  en: index
blocks:
  systemGenerator:
    type: apiCall
    template: form-astrometrics
    url: /astro/system?lang=pl
slots:
  asideRight:
    - type: static
      content: |
        ## O Astrometrics

        Generator korzysta z tabel opracowanych przez **Mephita Jamesa** do pierwszej edycji Eclipse Phase.

        - [Astrometrics: A GM’s Guide to Exoplanets (PDF)](https://mephitjamesblog.wordpress.com/wp-content/uploads/2016/04/astrometrics-a-gms-guide-to-exoplanets1.pdf)
        - [„Exoplanets!” – wpis autora](https://mephitjamesblog.wordpress.com/2016/04/19/exoplanets/)
        - [Oficjalne materiały do Eclipse Phase 1e](https://eclipsephase.com/ep1-resources/)
---

<block id="systemGenerator" />
