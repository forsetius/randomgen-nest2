# Handoff · Osobna rejestracja CMS dla Astrometrics

## Cel

Dodaj w `/home/forseti/Kod/glitnir` oficjalną obsługę drugiej rejestracji `@forsetius/glitnir-cms-md` w tej samej aplikacji Nest.js. Każda rejestracja ma móc wskazać własne źródła stron, lokalizację publikacji i katalog assetów z osobnym prefiksem URL. Użytkownik zaakceptował taki kierunek, żeby Astrometrics mógł publikować własną stronę z definicji Markdown i frontmatter, korzystając z tego samego mechanizmu co główny CMS.

## Stan na 2026-12-05

- **Źródło** · `/home/forseti/Kod/randomgen-nest2`, gałąź `codex/astrometrics-generators`. Główny CMS jest zamontowany pod `/pages`, a jego assety pod `/media` i `/ui`. Aplikacja używa `glitnir-cms-md` 0.10.3 i `glitnir-templating` 0.5.6. Istnieje niezależna zmiana użytkownika w `app/src/domain/astrometrics/dictionaries/exoplanets.json`.
- **Cel przekazania** · `/home/forseti/Kod/glitnir`, sprawdzony checkout `packages/fixes` (`ec7cb3a`), bez lokalnych zmian. Gałąź implementacji pozostaje do wyboru w nowym wątku.
- **Sprawdzone** · Na zainstalowanych pakietach `CmsMdModule.forRoot({ apiPrefix: 'astro' })` przechodzi walidację, a dodanie klucza `paths` kończy się błędem `Unrecognized key: "paths"`. `TemplatingService` przyjął dwa katalogi wyszukiwania i nadal rozpoznawał `page/default` z głównego CMS. To próby API i konfiguracji. Nie uruchamiano dwóch rejestracji równocześnie.
- **Oczekujące** · Implementacja Glitnira, jej testy i późniejsza integracja w Randomgen. W poprzednim wątku wykonano wyłącznie weryfikację konfiguracji.

## Gdzie tkwi ograniczenie

- `packages/cms-md/src/types/CmsMdConfig.ts` definiuje po jednej ścieżce `sourceDir`, `outputDir`, `mediaDir` i `uiDir`. Dostawcy CMS wstrzykują wspólny token `CmsMdConfigContract.token`. Parametry `forRoot()` obejmują prefiks stron, przekierowania publiczne i przełączniki funkcji.
- `packages/cms-md/src/services/CmsService.ts` ładuje źródła z jednego katalogu, buduje biblioteki językowe i atomowo publikuje wynik per język. Osobne publikacje muszą pozostać odizolowane, również podczas ponownego renderowania.
- `packages/cms-md/src/CmsMdModule.ts` montuje assety pod stałymi `/media` i `/ui`. `publicRoutes: false` wyłącza przekierowania `/` i `/{lang}`, ale nadal montuje oba katalogi assetów. Sprawdź również generowane adresy mediów, odnośniki wewnętrzne, opcjonalne trasy i powiązania z `cms-md-admin`, który korzysta z konfiguracji głównego CMS.

## DO

- Zaprojektuj publiczną konfigurację z izolacją rejestracji lub równoważny mechanizm w samym Glitnirze. Kształt API, nazwy opcji i prefiks assetów Astrometrics są otwarte. Zachowaj zgodność istniejącej konfiguracji jednej rejestracji.
- Dodaj test integracyjny z jedną aplikacją Nest.js, dwiema rejestracjami, różnymi źródłami, wynikami i statycznymi katalogami. Użyj tego samego sluga i tej samej nazwy assetu po obu stronach, z różną zawartością. Sprawdź HTML pod każdym prefiksem, poprawny URL i treść assetu, przekierowania głównej rejestracji oraz odświeżenie drugiej publikacji bez wpływu na pierwszą. Uwzględnij obecny kontrakt tras opcjonalnych oraz sposób, w jaki dodatkowa rejestracja współistnieje z dotychczasowym panelem admina.
- Udokumentuj publiczną konfigurację w Glitnirze, żeby następny wątek mógł podpiąć `app/content/astrometrics/sources`, `app/content/astrometrics/templates` i `app/content/astrometrics/static`. Katalog `astrometrics` w liczbie mnogiej istnieje w checkoutcie Randomgen.

## DON'T

- Bez symlinków między źródłami, kopiowania definicji do głównego CMS, ręcznego ładowania frontmatter w Randomgen i dodatkowego serwowania assetów z poziomu aplikacji jako obejścia.
- Bez globalnej podmiany konfiguracji głównego CMS ani przypisywania obu rejestracji do tych samych prefiksów assetów. Bez migracji silnika szablonów, zmian w generatorach i integracji widoku w Randomgen w tym wątku.

## Punkt odbioru w Randomgen po zmianie biblioteki

Strona Astrometrics ma korzystać z własnej definicji CMS i katalogu assetów. Endpointy `/astro/system` i `/astro/exoplanet` mają zwracać HTML bez `format` lub z `format=html`, a z `format=json` dotychczasowy surowy JSON. Parametr `lang` nadal wybiera język z domyślnym polskim. To kontrakt integracji konsumenta. Warstwa Glitnira publikuje stronę i assety, a obsługa formatu w endpointach pozostaje po stronie Randomgen.

## Prompt do nowego wątku

```text
Przeczytaj /home/forseti/Kod/randomgen-nest2/app/doc/2026-12-05_18-59-glitnir-cms-multiple-content-roots-handoff.md. W projekcie /home/forseti/Kod/glitnir zaimplementuj oficjalną obsługę osobnej rejestracji CMS z własnymi źródłami, publikacją i assetami. Zachowaj zgodność dotychczasowej konfiguracji, potwierdź izolację testem integracyjnym i udokumentuj publiczne API. W tym wątku pracuj wyłącznie w Glitnirze.
```
