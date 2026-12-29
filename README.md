# <a href="https://alevanini98.github.io/origami-rumble/">Origami Rumble</a>

Gioco d'azione 3D per telefono e PC. Si guida una squadra di mostri origami contro orde di nemici e guardiani, dentro un libro pop-up. Si gioca nel browser, si installa come app e funziona anche senza rete.

![Schermata iniziale](docs/titolo.jpg)

![Un combattimento](docs/battaglia.jpg)

<img src="docs/telefono.jpg" alt="Il gioco su telefono" width="280">

## Cosa contiene

- 20 creature originali, 5 elementi, 24 mosse e 7 caratteristiche
- 15 livelli generati a ogni partita, 5 guardiani e una modalità a ondate infinite
- album con squadra da tre, potenziamenti, cambio delle mosse e riciclo
- comandi touch, tastiera, mouse e gamepad
- salvataggio sul dispositivo e, con l'accesso Google, sincronizzato tra dispositivi

## Come è fatto

JavaScript senza framework né passaggi di compilazione, con [Three.js](https://threejs.org) per la grafica.

- **Creature e arene** sono geometria costruita dal codice (`js/fold.js`, `js/creatures.js`, `js/world.js`): nessun modello 3D importato.
- **Animazioni** calcolate a ogni fotogramma su uno scheletro di 16 ossa (`js/rig.js`).
- **Musica ed effetti** sintetizzati con Web Audio (`js/audio.js`).
- **Prestazioni:** effetti a istanze e risoluzione che si adatta al dispositivo.
- **Uso senza rete:** un service worker conserva tutto il gioco; gli aggiornamenti non interrompono mai una partita.
- **Salvataggio:** se due dispositivi hanno partite diverse, sceglie il giocatore (`js/cloud.js`). Le regole in `firestore.rules` limitano ciascuno ai propri dati.

## Provarlo in locale

Serve Node.js 22 o successivo. Le prove usano Chrome installato.

```
npm install
npm start
npm test
```

`npm test` prepara la versione da pubblicare e la prova: comandi, album, installazione, uso senza rete, sincronizzazione simulata tra tre dispositivi e 60 livelli giocati automaticamente.

## Pubblicazione

A ogni push su `main`, GitHub Actions esegue `tools/build.js` e pubblica `_site` su GitHub Pages. Per attivare il salvataggio online si inserisce la configurazione web di Firebase in `js/config.js` e si pubblicano le regole di `firestore.rules`.

## Crediti

Sviluppato con l'aiuto di Claude. Three.js è distribuito con licenza MIT, Firebase JS SDK con licenza Apache 2.0, i caratteri Dela Gothic One e M PLUS Rounded 1c con licenza SIL OFL 1.1. I testi delle licenze sono in `lib/`.
