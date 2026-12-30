# Chi ha cambiato questo campo?

> **In English:** two programs connected to HubSpot sometimes write the same field and keep erasing each other, with no error shown. This page reads the field history HubSpot lets you download, finds the contacts involved, tells you which program to stop, and checks later whether it is really over. No AI, nothing uploaded.

**Per chi gestisce HubSpot**, quando un commerciale dice: «quel cliente era mio, adesso non lo è più».

Un esempio. Di notte il gestionale scrive che il commerciale di un cliente è Marco. Due minuti dopo un'automazione rimette Anna. Succede quasi ogni settimana, HubSpot non segnala errori e nessuno sa perché il nome cambia.

![La pagina: due programmi scrivono a turno il commerciale dello stesso cliente, 20 cambi in 12 settimane](assets/pagina.png)

**[Apri la pagina](https://errer441122.github.io/crm-field-conflicts/)**: è già aperta su un esempio inventato.

## Come si usa

1. **Scarica la storia del dato** da HubSpot. È un file con chi ha scritto ogni valore e quando.
2. **Aprila nella pagina.** Il file resta nel tuo computer e in HubSpot non cambia niente.
3. **Ferma chi sbaglia, poi ricontrolla.** La pagina dice chi scrive, che cosa spegnere e quali valori rimettere. Dopo qualche settimana ripeti, e ti dice se ha funzionato.

> **L'azienda della pagina è inventata** e i suoi numeri sono simulati. La prova su un account HubSpot di test è pronta ma non è ancora stata fatta. Nessuna azienda lo ha ancora usato.

## Che cosa si vede nell'esempio

- **Quanto succede:** 38 clienti su 203, e il nome è tornato indietro 682 volte in 12 settimane.
- **Chi è stato:** nel file HubSpot dice «automazione», ma non quale. La pagina esclude quelle che non possono essere state. Se ne resta una, la indica come deduzione e chiede di confermarla nei registri di HubSpot. Se non basta, non consiglia modifiche: spiega prima come trovarla, con un cliente e un orario da cercare.
- **Se ha funzionato:** correggere solo i nomi non basta, dopo due minuti vengono cambiati di nuovo. Fermato chi sbaglia, il problema è risolto per 24 clienti. La pagina dice anche che gli altri 14 cambiano ancora, e passa a quelli.

![Risolto per 24 clienti, altri 14 cambiano ancora: il confronto fra prima e dopo](assets/prima-e-dopo.png)

## I limiti

- HubSpot conserva gli ultimi 45 valori per i contatti e 20 per le aziende: i conflitti vecchi non si vedono.
- HubSpot non descrive le colonne del suo file. Lo leggo in tre forme possibili, ma non l'ho ancora provato su un file vero.
- Un valore che torna indietro a volte è voluto. Chi comanda sul campo lo decide una persona.
- Esistono già strumenti vicini, per esempio mappe delle automazioni e copie della storia dei campi. Qui il punto è il controllo dopo la correzione.

## Per chi vuole guardare dentro

Una pagina sola, senza server: `docs/regole.js` contiene le regole, `docs/azienda.js` l'azienda inventata. `node --test` fa girare 21 prove, con casi che non sono conflitti e un HubSpot finto.

`node hubspot/prova.mjs` ripete l'esperimento con automazioni vere e 40 contatti inventati. Funziona solo in un account di test: altrove si ferma prima di scrivere. I permessi della chiave sono in cima al file.

Licenza MIT. I caratteri Geist e Newsreader hanno le loro licenze in `docs/fonts/`.
