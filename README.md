# Compàs

**[Obre Compàs](https://tsferran-cmyk.github.io/subscripcions-i-despeses/)** · Web públic, dades personals al navegador o a Google Drive.

Gestor de despeses i ingressos planificats en català. Obre [index.html](./index.html) en un navegador modern. No cal instal·lar dependències. Per servir-lo en un domini, utilitza HTTPS.

En mode local les dades es desen només al navegador (localStorage). Canviar de navegador, perfil o origen no les transfereix. Esborrar les dades del lloc les elimina. GitHub només conté el codi.

- A Entrades, crea una despesa amb el pressupost (per exemple, «Coses de casa»). En una altra despesa, tria aquest pressupost a «Depèn de». El vincle s’aplica a tota l’entrada i només el pressupost compta al resum. Per desvincular-la, selecciona «Cartera principal».
- A Subcarteres, tria un mes per comparar els imports previstos del pressupost i de les despeses vinculades. No s’arrosseguen saldos entre mesos. Només hi ha un nivell i cal desvincular les despeses abans d’esborrar el pressupost.
- A Etiquetes, crea grups amb valors separats per comes. Marca tants valors com calgui a cada entrada.
- A Entrades, obre una fitxa per afegir imports amb data d’efecte, pauses, represes o una data de fi. Desa els canvis de nom i etiquetes abans d’obrir una acció.
- La pausa i el final exclouen la data indicada. La represa la inclou i respecta el calendari inicial. Els mesos curts utilitzen l’últim dia disponible.
- Al resum, tria un dels 12 mesos a partir de l’actual. La mitjana és la suma de les despeses filtrades del període dividida per 12. Els ingressos només intervenen en el saldo, no redueixen la mitjana.

## Google Drive i ús multidispositiu

Obre el web amb HTTPS des de l’origen autoritzat de Google de la cartera (https://tsferran-cmyk.github.io). Prem **Connecta Drive** i tria el mateix compte a cada dispositiu. El primer cop confirma la creació de «Compàs - Subscripcions.json». No cal compartir-lo. El permís drive.file permet gestionar fitxers vinculats a l’aplicació, no tota la unitat.

Cada canvi es desa al dispositiu. Amb Drive connectat, es fusionen automàticament entrades i grups per identificador en desar, recuperar la xarxa, tornar a la pestanya i cada minut en primer pla. Si dues versions del mateix registre han canviat, tria quina conservar. En importar, la segona versió és la del fitxer. Desconnectar manté les dades locals. Quan caduca el permís o acabes la sessió del navegador, torna a connectar el mateix compte.

Drive guarda un únic JSON: es comparen registres, però si hi ha canvis es transfereix el fitxer complet. Sense ETag hi ha una segona lectura, no una garantia d’exclusió simultània. Evita editar alhora en diverses pestanyes.

A Opcions pots instal·lar Compàs des de la web HTTPS i exportar còpies. Per eliminar una entrada amb tot l’historial, obre-la i tria Esborra.