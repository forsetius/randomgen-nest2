---
template: astrometrics
title: Stellar system generator
excerpt: Generate a stellar system with planets, moons and distant subsystems.
lead: Generate a system and select a star, planet or moon to see its details.
headerImage: bodies/star-G-dwarf.jpg
langs:
  pl: index
blocks:
  systemGenerator:
    type: apiCall
    template: form-astrometrics
    url: /astro/system?lang=en
slots:
  asideRight:
    - type: static
      content: |
        ## About Astrometrics

        This generator uses tables created by **Mephit James** for the first edition of Eclipse Phase.

        - [Astrometrics: A GM’s Guide to Exoplanets (PDF)](https://mephitjamesblog.wordpress.com/wp-content/uploads/2016/04/astrometrics-a-gms-guide-to-exoplanets1.pdf)
        - [“Exoplanets!” on the author’s blog](https://mephitjamesblog.wordpress.com/2016/04/19/exoplanets/)
        - [Official Eclipse Phase 1e resources](https://eclipsephase.com/ep1-resources/)
---

<block id="systemGenerator" />
