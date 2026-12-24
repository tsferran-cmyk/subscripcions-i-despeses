# Compàs

**[Obre Compàs](https://tsferran-cmyk.github.io/subscripcions-i-despeses/)** · Web públic, dades personals al navegador o a Google Drive.

Gestor de despeses i ingressos planificats en català. Obre [index.html](./index.html) en un navegador modern. No cal instal·lar dependències. Per servir-lo en un domini, utilitza HTTPS.

En mode local les dades es desen només al navegador (localStorage). Canviar de navegador, perfil o origen no les transfereix. Esborrar les dades del lloc les elimina. GitHub només conté el codi.

- A Etiquetes, crea grups amb valors separats per comes. Marca tants valors com calgui a cada entrada.
- A Entrades, obre una fitxa per afegir imports amb data d’efecte, pauses, represes o una data de fi. Desa els canvis de nom i etiquetes abans d’obrir una acció.
- La pausa i el final exclouen la data indicada. La represa la inclou i respecta el calendari inicial. Els mesos curts utilitzen l’últim dia disponible.
- Al resum, tria un any i un mes. La mitjana és la suma de les despeses filtrades de l’any dividida per 12. Els ingressos només intervenen en el saldo, no redueixen la mitjana.

## Google Drive i ús multidispositiu

Obre el web amb HTTPS des de l’origen autoritzat de Google de la cartera (https://tsferran-cmyk.github.io). Prem **Connecta Drive** i tria el mateix compte a cada dispositiu. El primer cop confirma la creació de «Compàs - Subscripcions.json». No cal compartir-lo. El permís drive.file permet gestionar fitxers vinculats a l’aplicació, no tota la unitat.

Cada sessió comença en mode local. Connecta abans d’editar. En connectar, es llegeix la versió de Drive; no es fusionen dades locals. Connectat, cada canvi es desa al núvol. Les dades es tornen a llegir cada minut en primer pla, quan tornes al web o amb **Actualitza**. Evita editar alhora: la comprovació prèvia detecta canvis ja desats, però no garanteix exclusió simultània. Si falla la sincronització, revisa l’avís i exporta una còpia abans de reconnectar. Desconnectar torna a les dades locals.

Per migrar des del fitxer local: **Còpies → Exporta**, després **Còpies → Importa** al web abans de la primera connexió. Importar substitueix les dades del mode actiu. No pugis còpies al repositori.

## Mitjana

El marge inicial és ±5 %, configurable per navegador. Els límits s’inclouen a «Al voltant». Prem cada comptador per veure’n els mesos. Es compten els dotze mesos de l’any seleccionat, també els mesos sense despesa.
