# Securityrapport – pentest 19-12-2026 03:38 (Europe/Brussels)
**Type run:** volledig (nachtelijke run)
**Repository:** `yannickgijbelsdev/Studio_Wonderland_Release` (publiek) – gescand op commit `29a2dbbfa6343123196f359f0783cb588ff9d604`
**Branch met fixes:** `security/pentest-2026-12-19-0338`

## Samenvatting
| Ernst | Aantal | Opgelost in deze branch |
|---|---|---|
| Kritiek | 0 | 0 |
| Hoog | 1 | 1 |
| Middel | 2 | 1 volledig, 1 deels |
| Laag | 6 | 2 volledig, 3 deels, 1 aanbeveling |
| Info | 4 | – |

Kort: de FastAPI-backend had **geen enkele vorm van authenticatie** op de beheer-endpoints. Iedereen op internet kon alle contactberichten (namen, e-mailadressen, berichten) uitlezen en producties toevoegen, wijzigen of verwijderen. Dat is in deze branch dichtgezet met een beheertoken. Daarnaast is de nieuws-proxy afgeschermd tegen padmanipulatie en zijn een paar afhankelijkheden binnen dezelfde major-versie bijgewerkt.

Geheimen: gitleaks vond niets in de volledige historie. Ook een eigen zoektocht (`.env`-bestanden ooit toegevoegd, MONGO_URL met wachtwoord, JWT-secrets, standaard-adminwachtwoorden, private keys) leverde niets op. Er hoeft niets geroteerd te worden.

## Bevindingen

### 1. [Hoog] Beheer-endpoints zonder authenticatie (contactberichten lekken, producties aanpasbaar) – OPGELOST
- **Bestand:** `backend/server.py` regel 132 (`POST /api/productions`), 150 (`PUT /api/productions/{id}`), 165 (`DELETE /api/productions/{id}`), 191 (`GET /api/contact`) – commit `29a2dbb`
- **Wat is het risico?** Deze endpoints controleerden niet wie de aanvraag deed. `GET /api/contact` geeft tot 500 contactberichten terug met naam, e-mailadres, onderwerp en bericht: persoonsgegevens (AVG/GDPR, mogelijk een meldplichtig datalek). Met de andere drie kon iedereen producties aanmaken, overschrijven of wissen. De repo is publiek, dus de lijst endpoints is voor iedereen leesbaar (ook in `test_result.md`).
- **Hoe zou een aanvaller dit gebruiken (concept):** gewoon de API-route opvragen op het productiedomein en de JSON-lijst met berichten opslaan; of een DELETE-verzoek sturen per productie-id uit de publieke lijst.
- **Fix:** nieuwe dependency `require_admin`: deze vier endpoints vragen nu `Authorization: Bearer <ADMIN_API_TOKEN>` (vergeleken in constante tijd). Is `ADMIN_API_TOKEN` niet ingesteld, dan zijn ze uitgeschakeld (403). De publieke site gebruikt deze endpoints niet (de pagina `Admin.js` wordt nergens gerouteerd, het contactformulier werkt met `mailto:`), dus bezoekers merken niets. `GET /api/productions` en `POST /api/contact` blijven publiek.
  - **Let op:** wil je de endpoints zelf blijven gebruiken, zet dan een lange willekeurige `ADMIN_API_TOKEN` in de `.env` van de backend.
  - **Advies:** kijk in MongoDB (collectie `messages`) of er echte contactberichten in staan. Zo ja: deze waren publiek leesbaar, beoordeel of een melding nodig is.

### 2. [Middel] Padmanipulatie in de nieuws-proxy naar het CMS – OPGELOST
- **Bestand:** `backend/server.py` regel 99 en 112
- **Wat is het risico?** `site`, `category` en `article_id` gingen ongefilterd in de URL naar het CMS (`.../api/news/{site}/{category}`). Met `../` of `?` kon een bezoeker de backend elk ander GET-pad op de CMS-host laten opvragen. Als dat pad JSON met status 200 teruggaf, stuurde de proxy het antwoord door. Zo werd de server een open doorgeefluik naar endpoints die nooit publiek bedoeld waren, vanaf het IP-adres van de server.
- **Hoe zou een aanvaller dit gebruiken (concept):** de parameter `site` vullen met een relatief pad dat uit `/api/news/` klimt, om andere API-routes van het CMS via jouw server op te vragen.
- **Fix:** nieuwe helper `cms_segment()`: elk segment wordt volledig URL-encoded (`/`, `?`, `#` en dergelijke worden letterlijk) en `.`/`..`/leeg/te lang wordt geweigerd. Gewone slugs en id's blijven precies hetzelfde.

### 3. [Middel] Verouderde Vite-devserver bereikbaar vanaf het netwerk – DEELS OPGELOST / AANBEVELING
- **Bestand:** `frontend/package.json` (vite 5.4.11), `dev.sh` regel 33 (`--host 0.0.0.0`), `frontend/vite.config.js` regel 26–30 (`allowedHosts: true`)
- **Wat is het risico?** De Emergent-preview draait de Vite-devserver op alle interfaces en accepteert elke Host-header. Vite 5.4.11 heeft meerdere bekende lekken waarmee bestanden buiten de projectmap uitgelezen kunnen worden (`server.fs.deny`-bypass). Ook is er een kritieke advisory ("network-exposed development server permits remote code execution") die pas in vite 6.4.6 is opgelost.
- **Hoe zou een aanvaller dit gebruiken (concept):** de preview-URL vinden en via een speciaal gevormde URL bestanden van de devserver opvragen, zoals de `.env` met de MongoDB-URL.
- **Fix:** vite bijgewerkt naar 5.4.21 (patchversie, build getest). Daarmee zijn de meeste fs-bypasses dicht. De kritieke advisory en esbuild ≤0.24.2 vragen vite ≥6.4.6 (major), dus **aanbeveling**: upgrade naar vite 6.4.6+ of 7 en zet `allowedHosts` op de echte preview-host in plaats van `true`. Productie draait volgens de documentatie een statische build achter nginx en gebruikt de devserver niet; controleer dat.

### 4. [Laag] CORS: wildcard-origin samen met `allow_credentials=True` – OPGELOST
- **Bestand:** `backend/server.py` regel 31–37
- **Wat is het risico?** Zonder `CORS_ORIGINS` stond CORS op `*` met credentials aan. Starlette kaatst dan de Origin van elke site terug zodra er cookies meekomen. Nu zijn er geen cookies of sessies, dus de impact is klein, maar zodra er ooit inloggen bijkomt, wordt dit direct een lek.
- **Hoe zou een aanvaller dit gebruiken (concept):** een kwaadaardige website laat de browser van een bezoeker met cookies de API aanroepen en leest het antwoord.
- **Fix:** `allow_credentials` staat alleen nog aan als er expliciete origins in `CORS_ORIGINS` staan. De frontend praat via dezelfde origin (`/api`), dus er verandert niets.

### 5. [Laag] `POST /api/contact` zonder limieten – DEELS OPGELOST
- **Bestand:** `backend/server.py` regel 173–188
- **Wat is het risico?** Iedereen kon onbeperkt berichten van willekeurige grootte (tot de body-limiet van de server) in MongoDB zetten: opslag vullen en spam.
- **Hoe zou een aanvaller dit gebruiken (concept):** een script dat in een lus grote berichten post.
- **Fix:** maximale lengte per veld (naam 200, e-mail 320, onderwerp 300, bericht 5000) en alleen strings. **Aanbeveling:** het endpoint wordt door de site niet meer gebruikt (contact gaat via `mailto:`). Overweeg het te verwijderen, of zet er een rate limit op (bijvoorbeeld `limit_req` in nginx).

### 6. [Laag] Kwetsbare backend-afhankelijkheden – DEELS OPGELOST / AANBEVELING
- **Bestand:** `backend/requirements.txt`
- **Wat is het risico?** pip-audit vond 21 advisories: pymongo 4.9.2 (via motor 3.6.0), python-dotenv 1.0.1 en starlette 0.41.3 (via fastapi 0.115.6). De meeste raken functies die deze app niet gebruikt (multipart-formulieren, FileResponse, StaticFiles, GridFS, KMS).
- **Hoe zou een aanvaller dit gebruiken (concept):** vooral DoS-varianten die hier niet bereikbaar zijn; het risico zit in toekomstig gebruik van die functies.
- **Fix:** motor 3.6.0 → 3.7.1, pymongo vastgezet op 4.20.3, python-dotenv → 1.2.2 (zelfde major, import- en API-tests geslaagd). **Aanbeveling:** fastapi upgraden naar een versie met starlette ≥1.3.1 (bijvoorbeeld de 0.167-lijn die A1_Design gebruikt). Dat is een grote sprong, dus test dat apart.

### 7. [Laag] Frontend-afhankelijkheden: kwetsbaar, ongebruikt en zonder lockfile – DEELS OPGELOST / AANBEVELING
- **Bestand:** `frontend/package.json`
- **Wat is het risico?** npm audit (via een tijdelijk gegenereerde lockfile) gaf 1 kritiek, 3 hoog en 1 matig: vite (zie 3), axios 1.18.0 (o.a. prototype pollution, SSRF via redirect), postcss 8.4.49 (bestanden lezen via sourceMappingURL) en zod 3.25.67 (DoS). axios en zod worden in `src/` nergens gebruikt. Er staat ook geen lockfile in de repo (geen `package-lock.json` of `yarn.lock`), dus elke install kan andere transitieve versies binnenhalen.
- **Hoe zou een aanvaller dit gebruiken (concept):** vooral supply chain: zonder lockfile komt een gecompromitteerde transitieve versie ongemerkt mee.
- **Fix:** axios → 1.22.0, postcss → 8.5.35 (minor/patch, build getest). **Aanbeveling:** zod (major 4) en axios verwijderen omdat ze ongebruikt zijn, en een lockfile committen.

### 8. [Laag] HTML uit het CMS wordt ongefilterd in de pagina gezet – AANBEVELING
- **Bestand:** `frontend/src/components/site/Article.js` regel 120 en 131, `ShowWorld.js` regel 306, `ui.js` regel 142
- **Wat is het risico?** Artikeltekst en bijschriften uit het Clara-CMS gaan via `dangerouslySetInnerHTML` de pagina in. Komt er ooit kwaadaardige HTML in het CMS (gecompromitteerd redacteursaccount of een fout in het CMS), dan draait die als script op studiowonderland.eu. Er zijn geen logins op de site, dus de schade blijft beperkt (defacement, phishing-redirect).
- **Hoe zou een aanvaller dit gebruiken (concept):** via een CMS-account een `<img onerror=…>` in een artikel zetten.
- **Fix (aanbeveling):** de HTML door DOMPurify halen vóór het renderen, of een CSP met `script-src 'self'` in nginx zetten.

### 9. [Laag] Padmanipulatie bij de build via een CMS-slug – OPGELOST
- **Bestand:** `frontend/vite-og-plugin.js` regel 260–273
- **Wat is het risico?** Bij `vite build` maakt de plugin per artikel een map op basis van de slug uit het CMS. Een slug met `../` zou buiten `build/` kunnen schrijven op de buildserver.
- **Hoe zou een aanvaller dit gebruiken (concept):** een artikel met een gemanipuleerde slug in het CMS zetten en wachten op de volgende build.
- **Fix:** slugs met `/`, `\` of `..` worden overgeslagen.

### 10. [Info] Dode beheerpagina zonder login
- **Bestand:** `frontend/src/components/site/Admin.js`
- Wordt nergens gerouteerd, maar is gebouwd zonder enige login. Verwijder hem of zet hem achter echte authenticatie als hij ooit terugkomt.

### 11. [Info] Platformbestanden en testverslagen in de publieke repo
- **Bestand:** `.emergent/*`, `.gitconfig`, `test_result.md`
- Bevatten geen geheimen, wel interne informatie: de job-id, de interne API-URL van Emergent en een volledige beschrijving van alle endpoints. Overweeg ze uit de publieke repo te halen.

### 12. [Info] Backend luistert op 0.0.0.0:8009
- **Bestand:** `dev.sh` regel 22
- Prima in een container. Op een VPS moet de firewall poort 8009 dichthouden, of de backend moet aan `127.0.0.1` binden, zodat nginx de enige ingang blijft.

### 13. [Info] Security-headers niet in de repo
- De nginx-config van productie staat niet in de repo. Controleer daar HSTS, `X-Content-Type-Options`, `Referrer-Policy` en `frame-ancestors`/`X-Frame-Options`. Grote mediabestanden (~190 MB in `frontend/public`) zijn gewone video's en afbeeldingen, geen veiligheidsprobleem.

## Build- en testresultaten (na de fix)
- **Backend:** `python -m py_compile backend/server.py` OK. Installatie in een schone venv met de nieuwe `requirements.txt` OK, `pip check` zonder fouten. Een lokaal testscript (TestClient, gemockte database en gemockte httpx, geen netwerk) bevestigt het volgende: zonder of met fout token geeft elk beheer-endpoint 403, met het juiste token 200; zonder `ADMIN_API_TOKEN` 403; te lange contactvelden 400; CMS-segmenten worden ge-encoded (`../../x` → `..%2F..%2Fx`) en normale slugs blijven gelijk; geen `Access-Control-Allow-Credentials` bij een wildcard.
- **Frontend:** `vite build` slaagt zowel op `main` (basislijn) als op deze branch, met dezelfde set uitvoerbestanden. Tijdens de build kon de plugin het CMS niet bereiken (netwerk geblokkeerd in de testomgeving), dus 0 voorgerenderde artikelen. Dat was in de basislijn ook zo.
- Er is geen lint- of testscript in de frontend. Er zijn geen backend-unittests in de repo (`tests/` is leeg).
- npm audit na de fix: nog 1 kritiek (vite <6.4.6), 1 hoog (zod, ongebruikt), 1 matig (esbuild via vite). Allemaal major-upgrades, zie aanbevelingen.

## Wat nog bij jou ligt
- **`ADMIN_API_TOKEN`** zetten in de backend-`.env` als je de beheer-endpoints wilt blijven gebruiken. Zonder token staan ze uit.
- **Controleer de collectie `messages`** in MongoDB op echte persoonsgegevens; die waren publiek leesbaar (AVG-afweging: melding nodig?).
- **Geen sleutelrotatie of historie-herschrijving nodig:** er zijn geen geheimen gevonden.
- Aanbeveling: vite naar ≥6.4.6 (of 7) en `allowedHosts` beperken (bevinding 3).
- Aanbeveling: fastapi upgraden voor starlette ≥1.3.1 (bevinding 6).
- Aanbeveling: zod en axios verwijderen (ongebruikt) en een lockfile committen (bevinding 7).
- Aanbeveling: DOMPurify of een CSP voor CMS-HTML (bevinding 8).
- Aanbeveling: `Admin.js`, `.emergent/` en `test_result.md` opruimen (bevindingen 10–11).

---
⚠️ Niet mergen of deployen zonder akkoord van Yannick.
