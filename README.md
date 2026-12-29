# Chi ha cambiato questo campo?

> **In English:** two automations, or an automation and the ERP, keep overwriting the same CRM field. Nothing shows an error. This page reads the field history HubSpot lets you export, counts the contacts involved, narrows down which automation it was, and checks whether the fix really worked. No AI, nothing uploaded.

**Per chi gestisce il CRM** in un'azienda B2B, quando i commerciali dicono «il cliente era mio, ora non lo è più».

| | |
| --- | --- |
| **Che cosa entra** | la storia di un campo, scaricata da HubSpot, e l'elenco delle automazioni che lo scrivono |
| **Che cosa esce** | quanti contatti, chi li riscrive, che cosa cambiare, i valori da rimettere, e un prima e dopo |
| **Un esempio** | ogni notte il gestionale rimette Marco, due minuti dopo un'automazione rimette Anna |

![La pagina: 38 contatti su 203 cambiano avanti e indietro, con i due conflitti e i loro autori](assets/pagina.png)

> **L'azienda della pagina è inventata** e i suoi numeri sono simulati. La prova su un account HubSpot di test è pronta ma non è ancora stata fatta. Nessuna azienda lo ha ancora usato.

## Le tre domande

**Quanto pesa?** Nell'esempio 38 contatti su 203. In dodici settimane 682 cambi hanno solo annullato quello di prima.

**Chi è stato?** Il file di HubSpot dice «automazione», ma non quale. La pagina esclude quelle spente, quelle che scrivono un altro valore e quelle che partono una volta sola. Se ne resta una, la indica come deduzione. Se ne restano due, lo dice.

**La correzione ha funzionato?** Rimettere i valori non basta: nell'esempio vengono riscritti dopo due minuti. Tolta la causa, quel conflitto si ferma e l'altro, non corretto, continua. Per questo il file con i valori da rimettere si sblocca solo dopo.

![Prima e dopo: tolta la causa il primo conflitto si ferma, il secondo, non corretto, continua](assets/prima-e-dopo.png)

## I limiti

- HubSpot conserva gli ultimi 45 valori per i contatti e 20 per le aziende: i conflitti vecchi non si vedono.
- HubSpot non descrive le colonne del suo file. Lo leggo in tre forme possibili, ma non l'ho ancora provato su un file vero.
- Un valore che torna indietro a volte è voluto. Chi comanda sul campo lo decide una persona.
- Esistono già strumenti vicini, per esempio mappe delle automazioni e copie della storia dei campi. Qui il punto è il controllo dopo la correzione.

## Per chi vuole guardare dentro

Una pagina sola, senza server: `docs/regole.js` contiene le regole, `docs/azienda.js` l'azienda inventata. `node --test` fa girare 21 prove, con casi che non sono conflitti e un HubSpot finto.

`node hubspot/prova.mjs` ripete l'esperimento con automazioni vere e 40 contatti inventati. Funziona solo in un account di test: altrove si ferma prima di scrivere. I permessi della chiave sono in cima al file.

Licenza MIT.
