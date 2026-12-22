# Plants Life

App illustrata per seguire la cura delle piante di casa e della canapa. Ogni pianta è un disegno animato che cambia con le cure: si affloscia se ha sete, ingiallisce con troppa acqua, si impolvera, dorme.

Funziona nel browser e si può installare sul telefono. Non ha server: piante e diario restano sul dispositivo.

## Avvio

```
npm start   # http://localhost:8080
npm test
```

Non c'è nessuna compilazione e nessuna dipendenza da installare.

## Dove si trova cosa

| File | Contenuto |
| --- | --- |
| `js/species.js` | Database: disegno, colori ed esigenze di ogni specie |
| `js/blades.js` | Forme delle foglie |
| `js/engine.js` | L'unico script che anima e dipinge tutte le piante, nei tre stili |
| `js/care.js` | Routine, stato di salute, calendario `.ics` |
| `js/backdrop.js`, `js/stage.js` | Sfondo della serra e collegamento ai canvas |
| `js/app.js`, `js/store.js` | Pagine e dati salvati |

Per aggiungere una specie basta una voce in `js/species.js`.

## Fonti per le cure

I giorni fra un'annaffiatura e l'altra sono stime di partenza, che l'app adatta a vaso, luce, stagione e clima. Luce, temperature, umidità e concime delle prime sei specie seguono:
[Dracaena](https://hgic.clemson.edu/factsheet/dracaena/) e [Dieffenbachia](https://hgic.clemson.edu/factsheet/dieffenbachia/) (Clemson),
[Monstera](https://extension.psu.edu/monstera-as-a-houseplant) e [Pothos](https://extension.psu.edu/pothos-as-a-houseplant) (Penn State),
[Monstera Thai Constellation](https://costafarms.com/blogs/plant-finder/monstera-thai-constellation) (Costa Farms),
[Anthurium clarinervium](https://plantura.garden/uk/?p=1011) (Plantura).

Font: Yeseva One e Figtree, licenza OFL (`fonts/`).
