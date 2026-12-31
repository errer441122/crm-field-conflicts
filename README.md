🇮🇹 [Leggi in italiano](README.it.md)

# Who changed this field?

**For whoever looks after HubSpot**, when a salesperson says: "that customer was mine, and now they are not".

An example. At night the ERP writes that a customer's salesperson is Marco. Two minutes later an automation puts Anna back. It happens almost every week, HubSpot shows no error, and nobody knows why the name keeps changing.

![The page: one real ticket moves 11 times between the same two teams in 5 weeks](assets/page-en.png)

**[Open the page](https://errer441122.github.io/crm-field-conflicts/?lang=en)**: it opens on real data.

## How to use it

1. **Download the history of the field** from HubSpot. It is a file that says who wrote each value, and when.
2. **Open it in the page.** The file stays on your computer and nothing changes in HubSpot.
3. **Look at who writes, then check.** The page shows who writes and what to check. Sometimes the file does not say which automation it was: then it is only a hypothesis, and the page explains how to confirm it. After the change, repeat: it tells you whether it worked.

## What it found in real data

One year of changes to the "assigned team" field at an IT company: public, anonymous data. It is not a CRM, but the field works like "assigned salesperson".

- **714 tickets out of 24,545 bounce** between two teams, 2,051 returns in all. The most frequent pair has 167 of them.
- **They stay open longer:** 16.9 days, against 5.1 for tickets that never moved (medians). This does not prove that the moves are the cause: they may also be the hardest tickets.

## And after the fix?

Those data show no fix. This part runs on a second example, **an invented company with HubSpot and simulated numbers**:

- **How often it happens:** 38 customers out of 203, and the name went back 682 times in 12 weeks.
- **Who did it:** in the file HubSpot says "automation", but not which one. The page rules out those that cannot have done it. If one is left, it shows it as a hypothesis and asks you to confirm it in HubSpot's logs. If that is not enough, it does not recommend a change: it first explains how to find the automation, with a customer and a time to look for.
- **Whether it worked:** correcting only the names is not enough, because two minutes later they change again. Once the wrong writer is stopped, the problem is solved for 24 customers. The page also says that the other 14 still change, and moves on to those.

![Solved for 24 customers, 14 still changing: the comparison before and after](assets/before-and-after.png)

## Limits

- **The trial on a HubSpot test account is ready but has not been run yet.** No company has used the tool so far.
- In the real data, users are numbers: there is no way to know whether a person or a program is behind them.
- HubSpot keeps the last 45 values for contacts and 20 for companies: old conflicts cannot be seen.
- HubSpot does not describe the columns of its file. I read it in three possible shapes, but have not tried it on a real file yet.
- A value that goes back is sometimes intended. A person decides who owns the field.
- Similar tools exist, for example maps of automations and copies of field history. The point here is the check after the fix.

## For those who want to look inside

One page, no server: `docs/regole.js` holds the rules, `docs/azienda.js` the invented company, `docs/richieste.js` the real tickets. `node dati/prepara.mjs` builds them from the original file. `node --test` runs 23 tests, including cases that are not conflicts and a fake HubSpot. File names and comments are in Italian.

`node hubspot/prova.mjs` repeats the experiment with real automations and 40 invented contacts. It works only in a test account: anywhere else it stops before writing. The permissions the key needs are listed at the top of the file.

MIT licence. Real data: Amaral, Fantinato, Peres (2018), [Incident management process enriched event log](https://doi.org/10.24432/C57S4H), UCI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); only the "assigned team" field is included here, for tickets that came back at least once. The Geist and Newsreader typefaces have their own licences in `docs/fonts/`.
