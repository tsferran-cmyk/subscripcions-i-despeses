# Compàs

Gestor de despeses i ingressos planificats en català. Obre [index.html](./index.html) en un navegador modern. No cal instal·lar dependències. Per servir-lo en un domini, utilitza HTTPS.

Les dades es desen només al navegador (localStorage). Canviar de navegador, perfil o origen no les transfereix. Esborrar les dades del lloc les elimina. GitHub només conté el codi.

- A Etiquetes, crea grups amb valors separats per comes. Marca tants valors com calgui a cada entrada.
- A Entrades, obre una fitxa per afegir imports amb data d’efecte, pauses, represes o una data de fi. Desa els canvis de nom i etiquetes abans d’obrir una acció.
- La pausa i el final exclouen la data indicada. La represa la inclou i respecta el calendari inicial. Els mesos curts utilitzen l’últim dia disponible.
- Al resum, tria un any i un mes. La mitjana és la suma de les despeses filtrades de l’any dividida per 12. Els ingressos només intervenen en el saldo, no redueixen la mitjana.
