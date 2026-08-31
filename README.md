# Atelier 47 — website

Production build of the "Atelier 47 Homepage" Claude Design. Static HTML, CSS and
vanilla JavaScript: no build step, no dependencies, no framework.

## Structure

```
index.html          Homepage (nav, hero, stats, services, garage, projects, process, booking, footer)
legal.html          Legal notice
privacy.html        Privacy notice
assets/css/styles.css
assets/js/main.js
assets/img/         12 photographs used by the design
```

## Running locally

Any static file server works, for example:

```bash
npx --yes serve .
```

Then open the printed URL. Opening `index.html` straight from the filesystem also
works; only the Google Fonts request needs a network connection.

## Deploying

Upload the folder as-is to any static host (Netlify, Vercel, GitHub Pages, OVH,
S3 + CloudFront…). There is nothing to compile.

## Wiring up the booking form

The form validates in the browser and confirms the request. With no backend
configured it also offers a pre-filled email so a request still reaches the
workshop.

To post to a real endpoint, set the constant at the top of `assets/js/main.js`:

```js
var FORM_ENDPOINT = 'https://example.com/api/booking';
```

It sends `POST` with JSON: `{ name, phone, vehicle, need, notes }` and treats any
2xx response as success. `CONTACT_EMAIL` on the next line controls the fallback
address.

## Before going live

- Fill in the placeholders in `legal.html` (registration number, VAT, hosting
  provider) and confirm `privacy.html` against how requests are actually stored.
- Replace the Instagram link in the footer with the workshop's real profile.
- The photographs are Pexels stock images; swap in the workshop's own photos by
  replacing the files in `assets/img/` (keep the filenames, or update the `src`
  and `width`/`height` attributes to match).
- `index.html` carries `AutoRepair` JSON-LD structured data — check the address,
  phone, hours and rating are accurate before publishing.

## Scroll reveal gate

The site opens behind a full-bleed photograph (`assets/img/gate.jpg`) that splits
from the centre as you scroll. Progress is accumulated directly from the scroll
input, so the halves sit exactly where you have scrolled to — down opens, up
closes, with no easing in between. The page is held at the top for the duration,
so what shows through the widening gap is the real site, already in place.

It disarms itself when it would be unusable: on a deep link such as `/#contact`,
and when JavaScript is unavailable (the gate is `display: none` until the inline
script in `index.html` adds `gate-armed` to `<html>`). It can always be dismissed
with the Skip button, Escape, End, or the first Tab press.

The effect deliberately runs regardless of `prefers-reduced-motion` — it is the
site's intended entrance, and the reveal tracks the scroll rather than playing an
animation at the visitor. The site-wide reduced-motion rules further down the
stylesheet (smooth scrolling, section fade-ins) are untouched.

To tune the distance, change `WHEEL_FACTOR` / `TOUCH_FACTOR` at the top of the
gate section in `assets/js/main.js`. To remove the effect entirely, delete the
`reveal-gate` markup and the inline script from `index.html`.

`gate.jpg` is its own photograph — a technician working under a car on the lift —
and is not reused anywhere else on the site.

## Durcissement sécurité (suite à audit)

**Polices auto-hébergées** — Archivo/Barlow/Barlow Condensed ne sont plus
chargées depuis Google Fonts. Les fichiers `.woff2` (sous-ensemble latin
uniquement) sont dans `assets/fonts/`, déclarés par `assets/css/fonts.css`.
Ça évite qu'une requête tierce transmette l'IP du visiteur à Google à
chaque page — exigence de consentement RGPD établie par la jurisprudence en
France et en Allemagne pour ce point précis.

**En-têtes de sécurité** — chaque page pose un Content-Security-Policy et un
Referrer-Policy via `<meta>` (ce qu'une balise meta peut réellement
délivrer). `frame-ancestors`, `X-Frame-Options`, `Permissions-Policy` et
HSTS ne passent pas par une balise meta : ils sont dans des fichiers de
config prêts à l'emploi à la racine du projet, détectés automatiquement
selon l'hébergeur choisi :

- `_headers` — Netlify, Cloudflare Pages
- `vercel.json` — Vercel
- `.htaccess` — Apache (mutualisé classique)
- `nginx.conf.snippet` — Nginx (à coller manuellement dans le bloc `server`)

**Si le contenu d'un des deux petits scripts en ligne change**
(`index.html`, `legal.html`, `privacy.html`), le hachage sha256 dans le CSP
doit être recalculé — sinon le script sera bloqué silencieusement par le
navigateur. Le CSP est volontairement strict (`script-src` par hachage, pas
`unsafe-inline`) : c'est la contrepartie.

**Anti-clickjacking côté client** — chaque page casse son propre affichage
si elle est chargée dans une iframe cross-origin (`self !== top`), en
complément des en-têtes serveur ci-dessus qui restent la protection
primaire (une iframe malveillante peut retirer `allow-top-navigation`
d'un sandbox et neutraliser la protection JS seule).

**Anti-spam sur le formulaire** — champ piège invisible (`#f-company`,
classe `.hp-field`) : un vrai visiteur ne le voit ni ne le remplit jamais ;
un script qui coche tous les champs à l'aveugle si. Toute soumission avec
ce champ rempli est traitée comme silencieusement acceptée (même message
de succès) mais rien n'est réellement envoyé — pour ne pas indiquer au bot
qu'il a été repéré. **Le jour où `FORM_ENDPOINT` est branché sur un vrai
backend**, cette vérification doit être répétée côté serveur : un piège
purement client-side ne protège pas un backend contre un bot qui poste
directement en JSON sans exécuter le JS de la page.

## Design decisions carried over

Colours, type scale, spacing and the hairline grid come straight from the design
source. The accent is `oklch(0.74 0.16 48)` with a `#fa8746` fallback for engines
without OKLCH support. The hero photograph is top-aligned to match the crop saved
with the design.

Behaviour added to make the design functional: mobile menu below 900px, active
section highlighting, sticky-header-aware anchor scrolling, service cards that
preselect the matching need in the booking form, a keyboard-accessible chip
group, form validation, and a subtle scroll reveal that is disabled under
`prefers-reduced-motion`.
