# Astrometrics algorithm deviations

This document records the rules added or resolved in the generators based on _Eclipse Phase 1e — Astrometrics: A GM's Guide to Exoplanets_. Page references use the booklet's printed page numbers.

## Stellar masses and the primary star

- The first spectral roll still supplies the reference for the shared system age and for the `+2d10` companion rolls (pp. 23 and 26). After evolving each star at that age, the generator samples its present-day mass in solar masses using the final spectral type and luminosity class. Each mass profile has a minimum, mean, and maximum. The sampler weights two triangular halves around the mean and rounds the result to `0.001` solar masses. See [stellar mass sources](stellar-mass-sources.md) and the [mass profiles](../dictionaries/stellar-masses.json).
- The booklet assumes that the star from the first roll is the largest. The generator ranks the stars by sampled mass and places the heaviest in `StellarSystem.planetarySystem.star`. Equal masses retain the original star order. The remaining stars fill the independently rolled companion slots in slot-roll order, from heaviest to lightest. The age and companion spectral rolls are kept from the original generation step. See [StellarGenerator](../generators/StellarGenerator.ts).

## Companion zones and nested systems

The separation classes from Table 5 (p. 27) determine where each companion appears in the system tree. A single tight companion occupies `epistellar`, a close companion occupies `inner`, and a moderate companion occupies `outer`. An occupied zone lists its star occupants. For a single companion this reflects the corresponding loss of planetary orbits in Table 6.

The booklet already calls for rolling a distant companion's planetary system independently (pp. 27–28). The generator makes this explicit as `zones.distant`, which contains either a `PlanetarySystem` or `null`. A single distant companion gets a nested system with its own orbital rolls based on its stellar type and the shared age. The planetary orbit tables still apply to the `epistellar`, `inner`, and `outer` zones of each host.

In a triple system, two companions in the same separation class follow these additional rules. The affected zones can still contain the stars themselves.

| Companion separation | Effect on planetary orbits and placement                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tight                | Both companions occupy `epistellar`. Remove planetary orbits from `epistellar` and `inner`. Keep half the rolled `outer` orbits, rounded down.                                                                                        |
| Close                | Both companions occupy `inner`. Remove all planetary orbits around the primary and leave `distant` empty.                                                                                                                             |
| Moderate             | Both companions occupy `outer`. Remove planetary orbits from `inner` and `outer` and leave `distant` empty. Generate `epistellar` as usual.                                                                                           |
| Distant              | Keep the primary's orbital rolls. The second-heaviest star hosts the system in `distant`, and the lightest occupies that system's `epistellar` as a tight companion. Generate the nested `inner` and `outer` zones around their host. |

The model uses categorical separations. The optional physical distances and the qualitative discussion of accretion and irradiation on p. 27 add no further rolls. See [SystemGenerator](../generators/SystemGenerator.ts).

## World taxonomy across the two generators

- The system generator uses the orbital world tables on pp. 29–36 to select a category and roll traits. It then matches the resulting `group`, `class`, and `type` to the shared exoplanet tables (pp. 3, 5, 12, 18, 20, and 22). When that branch has a subtype or subdivision roll, the generator follows it. A chemistry result can resolve a type or subtype before this step. For example, the Oceanic class uses the Pelagic variant of water chemistry. A Gaian world that rolls the EuGaian subtype also rolls for one of its subdivisions. The extra taxonomy rolls leave the already rolled traits as they are.
- System-specific categories such as Meltball and Asphodelian are kept. Unresolved ranks such as `type`, `subtype`, or `subdivision` can be `null`. Each populated rank has a `description` array with the relevant descriptions drawn from pp. 2–22, including longer explanations where available. The generator also retains system category context where applicable. See [WorldGenerator](../generators/WorldGenerator.ts) and the [shared taxonomy traversal](../ExoplanetTaxonomy.ts).

## Typical bodies in asteroid belts

The system generator adds one `d10` roll per asteroid belt, including belts around distant companions. The belt's orbital zone sets the weights, using the booklet's Small Body taxonomy (p. 3). The result represents the belt's typical small bodies.

| Orbital zone | `d10` result                                                          |
| ------------ | --------------------------------------------------------------------- |
| Epistellar   | `1–6` Vulcanoidal, `7–8` Metallic, `9–10` Silicaceous                 |
| Inner        | `1` Metallic, `2–5` Silicaceous, `6–8` Carbonaceous, `9–10` Aggregate |
| Outer        | `1–3` Carbonaceous, `4–5` Aggregate, `6–10` Gelidaceous               |

Vulcanoidal is a type. The other results are subtypes of Asteroidal. The generator rolls these classifications after building the full system tree, preserving the existing orbital and satellite results for a given seed. In the HTML view, **Typical bodies** appears beside the belt in the same layout as satellites. Selecting it opens the illustration and explains which population the classification represents. See the [belt roll table](../dictionaries/world-types.json) and [SystemGenerator](../generators/SystemGenerator.ts).

## Interpretations of the printed tables

### Exoplanet classification (pp. 2–22)

- On p. 3, the Asteroidal subtype ranges give `00` to both Metallic and Aggregate. The generator assigns `00` to Metallic and uses `81–99` for Aggregate. For the Small Body table on that page, class follows the rolled type. The five Planemo entries on p. 22 are represented as classes, following the prose beside the table.
- The four Vesperian subtypes (pp. 12–13) are equally likely because the booklet describes them without giving roll weights. Exoplanet classifications described outside a roll table, such as EuPromethean and Thean, are returned as reference variants by the standalone endpoint when applicable. They add no probability to the standalone roll. See the [exoplanet tables](../dictionaries/exoplanets.json).

### Stellar and orbital rolls (pp. 23 and 26–29)

- Table 2 uses `1–100` for stellar percentiles. The shared boundary at `90` belongs to L/T, leaving `91` for C/S. Modified companion totals above `100` resolve to the last row, Exotic Star. Where a row gives multiple spectral types without weights, each listed type is equally likely. The exoplanet percentile tables use `0–99`.
- The generator follows the type-specific `d10` age formulas in Table 3, including `d10 + 5` for D and an upper limit of 13.5 billion years. For stellar evolution, fractional ages use the band for the last completed billion years. The returned age retains its fraction. For the overlapping O/B bands, ages from 2 up to 3 billion years use B Ib.
- An eligible epistellar orbit count is drawn uniformly across its printed range. Modifiers to the orbit-count die are applied before division. Fractions in orbital and satellite counts are rounded down, and satellite counts have a minimum of zero. An unquantified “several” requires at least two of the indicated bodies. A specified terrestrial or Helian satellite raises the total if needed to fit the bodies required by the arrangement.
- The stellar expansion rule uses the class III and type D triggers in Table 8 (p. 29). Affected slots are counted outward across the surviving zones after companion suppression, and the same slot can affect its satellites. In the dwarf planet table, epistellar rolls of 11–12 from a satellite modifier reuse the printed roll-10 follow-up table because that column ends at 10.

### World characteristics (pp. 30–36)

- Fractional trait results are rounded down. Numeric results are bounded by the available keys for each characteristic. For a modified lookup beyond the printed rows, the closest endpoint applies. For example, Jovian chemistry above `7` uses ammonia and an Oceanic atmosphere result above `10` uses code `C`.
- Special codes used by the world recipes have dictionary entries. Size `G` denotes a giant-scale world and `Y` denotes a collective of small bodies. The Telluric hydrosphere code `F` carries a placeholder because the general hydrosphere key gives it no definition.
- Where early and mature biosphere conditions can both apply, the mature rule takes precedence. The thresholds are applied with the chemistry age modifier where specified. Tectonic atmospheres use the water formula for a developed water-based biosphere and code `B` for developed sulfur- or chlorine-based biospheres. The Vesperian recipe leaves the gap from 3 to under 4 adjusted billion years sterile. See [WorldTraits](../generators/WorldTraits.ts).
- Some rerolls are sampled directly from the accepted results. Arid size resolves to `5`, the only accepted result of `floor(d10 / 2)`. The Arid oxygenatable atmosphere roll draws from `2–9` and the Helian size roll draws from `10–15`.

## JSON representation

- `GET /astro/system` returns a `StellarSystem` tree. A star exposes its final spectral type, luminosity class if defined, and present-day mass. `orbitCount` counts the planetary orbitals belonging to that host, including belts. Stars and orbitals in nested systems are outside that count.
- An asteroid belt is represented as one Small Body orbital. Its `satellites` list contains the individually rolled dwarf members. The belt's `typicalBeltBody` field contains the representative classification. For every orbital, `satelliteCount` is the length of `satellites`. Jovian orbitals include the rolled ring category, and other orbitals return `ring: null`.
- `GET /astro/exoplanet` returns the selected taxonomy in `classification` and the generation trace in `rolls`. Described variants outside the rolled path appear under `variantsWithoutRoll` on their parent entry.
- The `World` fields `size`, `atmosphere`, `hydrosphere`, and `biosphere` contain the characteristic names. Both endpoints localize labels and descriptions using `lang=en` or `lang=pl`, with Polish as the default. Dictionary identifiers and roll rules are shared across languages. See the [system response type](../types/StellarSystem.ts) and the [request schema](../dto/AstrometricsRequestDto.ts).
