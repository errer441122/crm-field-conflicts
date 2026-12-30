# Chi ha cambiato questo campo?

> **In English:** two programs connected to HubSpot sometimes write the same field and keep erasing each other, with no error shown. This page reads the field history HubSpot lets you download, finds the contacts involved, points you to what to check first, and tells you later whether the fix worked. It opens on 24,545 real support tickets from public data. No AI, nothing uploaded.

**Per chi gestisce HubSpot**, quando un commerciale dice: «quel cliente era mio, adesso non lo è più».

Un esempio. Di notte il gestionale scrive che il commerciale di un cliente è Marco. Due minuti dopo un'automazione rimette Anna. Succede quasi ogni settimana, HubSpot non segnala errori e nessuno sa perché il nome cambia.

![La pagina: una richiesta vera passa 11 volte fra le stesse due squadre in 5 settimane](assets/pagina.png)

**[Apri la pagina](https://errer441122.github.io/crm-field-conflicts/)**: è già aperta su dati veri.

## Come si usa

1. **Scarica la storia del dato** da HubSpot. È un file con chi ha scritto ogni valore e quando.
2. **Aprila nella pagina.** Il file resta nel tuo computer e in HubSpot non cambia niente.
3. **Controlla chi scrive, poi verifica.** La pagina mostra chi scrive e che cosa controllare. A volte il file non dice quale automazione è stata: allora è solo un'ipotesi, e la pagina spiega come confermarla. Dopo la modifica ripeti, e ti dice se ha funzionato.

## Che cosa ha trovato nei dati veri

Un anno di modifiche al campo «squadra incaricata» in un'azienda informatica: dati pubblici e anonimi. Non è un CRM, ma il campo funziona come «commerciale assegnato».

- **714 richieste su 24.545 rimbalzano** fra due squadre, per 2.051 ritorni in tutto. La coppia più frequente ne ha 167.
- **Restano aperte di più:** 16,9 giorni, contro i 5,1 di quelle mai spostate (valori mediani). Non prova che la causa siano i passaggi: possono essere anche le più difficili.

## E dopo la correzione?

In quei dati non risulta nessuna correzione. Questa parte si prova su un secondo esempio, **un'azienda inventata con HubSpot e numeri simulati**:

- **Quanto succede:** 38 clienti su 203, e il nome è tornato indietro 682 volte in 12 settimane.
- **Chi è stato:** nel file HubSpot dice «automazione», ma non quale. La pagina esclude quelle che non possono essere state. Se ne resta una, la indica come ipotesi e chiede di confermarla nei registri di HubSpot. Se non basta, non consiglia modifiche: spiega prima come trovarla, con un cliente e un orario da cercare.
- **Se ha funzionato:** correggere solo i nomi non basta, dopo due minuti vengono cambiati di nuovo. Fermato chi sbaglia, il problema è risolto per 24 clienti. La pagina dice anche che gli altri 14 cambiano ancora, e passa a quelli.

![Risolto per 24 clienti, altri 14 cambiano ancora: il confronto fra prima e dopo](assets/prima-e-dopo.png)

## I limiti

- **La prova su un account HubSpot di test è pronta ma non è ancora stata fatta.** Nessuna azienda ha ancora usato lo strumento.
- Nei dati veri gli utenti sono numeri: non si sa se dietro c'è una persona o un programma.
- HubSpot conserva gli ultimi 45 valori per i contatti e 20 per le aziende: i conflitti vecchi non si vedono.
- HubSpot non descrive le colonne del suo file. Lo leggo in tre forme possibili, ma non l'ho ancora provato su un file vero.
- Un valore che torna indietro a volte è voluto. Chi comanda sul campo lo decide una persona.
- Esistono già strumenti vicini, per esempio mappe delle automazioni e copie della storia dei campi. Qui il punto è il controllo dopo la correzione.

## Per chi vuole guardare dentro

Una pagina sola, senza server: `docs/regole.js` contiene le regole, `docs/azienda.js` l'azienda inventata, `docs/richieste.js` le richieste vere. `node dati/prepara.mjs` le ricava dal file originale. `node --test` fa girare 23 prove, con casi che non sono conflitti e un HubSpot finto.

`node hubspot/prova.mjs` ripete l'esperimento con automazioni vere e 40 contatti inventati. Funziona solo in un account di test: altrove si ferma prima di scrivere. I permessi della chiave sono in cima al file.

Licenza MIT. Dati veri: Amaral, Fantinato, Peres (2018), [Incident management process enriched event log](https://doi.org/10.24432/C57S4H), UCI, licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); qui c'è solo il campo «squadra incaricata», per le richieste tornate indietro almeno una volta. I caratteri Geist e Newsreader hanno le loro licenze in `docs/fonts/`.
