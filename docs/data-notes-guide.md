# Investigations

An [investigation](https://www.impactmojo.in/DataNotes/) takes one public claim about South Asia, follows it to the public data and gives a verdict. There are 19 investigations, free and without an account.

They were called Data Notes until December 2026, and their addresses still begin with `/DataNotes/`.

## How to read one

1. Guess the answer first.
2. Read two to four charts with their sources.
3. Change one assumption and see whether the verdict survives.
4. Read the verdict, and then what the data cannot show.
5. Download the figures as a CSV file if you want to check them.

## The verdicts

| Verdict | Meaning |
|---|---|
| Holds up | The claim agrees with the best public data on any reasonable reading |
| Partly true | It is right for some years, places or definitions and wrong for others |
| Does not hold up | The data say something different, or the evidence behind the claim is too thin |
| Cannot be known from the data | The figure needed to settle it has not been published |

## The investigations

| Question | Country | Subject | Verdict |
|---|---|---|---|
| [Will adding 50% more seats keep every state’s share of the Lok Sabha?](https://www.impactmojo.in/DataNotes/who-gains-under-each-delimitation-rule.html) | India | Elections | Partly true |
| [Do the names left off the voter rolls come back?](https://www.impactmojo.in/DataNotes/do-names-come-back.html) | India | Elections | Cannot be known from the data |
| [Is the rise in Indian women’s work a rise in paid work?](https://www.impactmojo.in/DataNotes/is-the-rise-in-womens-work-paid.html) | India | Work and pay | Partly true |
| [Did girls’ schooling bring jobs for women in Bangladesh?](https://www.impactmojo.in/DataNotes/did-schooling-bring-jobs-in-bangladesh.html) | Bangladesh | Work and pay | Does not hold up |
| [Did money sent home end poverty in Nepal?](https://www.impactmojo.in/DataNotes/did-remittances-cut-poverty-in-nepal.html) | Nepal | Poverty and pensions | Partly true |
| [How much debt relief did Sri Lanka get?](https://www.impactmojo.in/DataNotes/how-much-debt-relief-did-sri-lanka-get.html) | Sri Lanka | Trade and debt | Partly true |
| [Did Pakistan get the $11 billion it was promised after the floods?](https://www.impactmojo.in/DataNotes/where-did-pakistans-flood-money-go.html) | Pakistan | Public money | Does not hold up |
| [Is the misuse of AI rising?](https://www.impactmojo.in/DataNotes/thirty-seven-threat-groups.html) | World | Technology | Cannot be known from the data |
| [Does all of India’s export growth come from services?](https://www.impactmojo.in/DataNotes/all-the-growth-was-services.html) | India | Trade and debt | Partly true |
| [Does most of the Union’s new borrowing go on old interest?](https://www.impactmojo.in/DataNotes/borrowing-to-pay-for-borrowing.html) | India | Trade and debt | Holds up |
| [Were big schemes budgeted, left unspent and budgeted again?](https://www.impactmojo.in/DataNotes/announced-unspent-announced-again.html) | India | Public money | Holds up |
| [Do the states get 41% of central taxes?](https://www.impactmojo.in/DataNotes/the-41-percent-that-isnt.html) | India | Public money | Does not hold up |
| [Was the rural job guarantee wage frozen?](https://www.impactmojo.in/DataNotes/the-wage-that-ran-to-stand-still.html) | India | Work and pay | Partly true |
| [Were more women than men taken off the voter rolls?](https://www.impactmojo.in/DataNotes/women-and-the-sir.html) | India | Elections | Partly true |
| [Do the states that spend most on welfare have the worst outcomes?](https://www.impactmojo.in/DataNotes/state-welfare-budgets.html) | India | Public money | Does not hold up |
| [Is an Anganwadi worker paid less than the minimum wage?](https://www.impactmojo.in/DataNotes/honorarium-not-a-wage.html) | India | Work and pay | Holds up |
| [Has inflation eaten the ₹200 old-age pension?](https://www.impactmojo.in/DataNotes/the-pension-that-never-got-a-raise.html) | India | Poverty and pensions | Holds up |
| [Has the women’s safety fund been 76% spent?](https://www.impactmojo.in/DataNotes/the-safety-fund-nobody-spends.html) | India | Public money | Partly true |
| [Do women own the homes built in their names?](https://www.impactmojo.in/DataNotes/whose-name-on-the-house.html) | India | Homes and land | Partly true |

## In teaching

Ask the class to write down a guess before opening the case, then to change the assumption and say whether the verdict still stands. The section on what the data cannot show makes a short exercise on allocation and delivery, and on association and cause.

## For contributors: writing one

1. Add the case to `scripts/investigations/cases-1.mjs` or `cases-2.mjs`: the claim with a link to who said it, the guess, the steps with their charts, the verdict, the limits and the sources. The sum the reader can change goes in `M` in `js/investigations.js`.
2. Run `node scripts/investigations/build.mjs`. It writes the pages, the CSV files and the landing page. CI runs it with `--check`.
3. Add the case to `data/data-notes.json`, `data/search-index.json`, `sitemap.xml` and this table, raise `data-notes` in `data/counts.json`, and add a line under `### For Learners` in `docs/changelog.md`.
4. Open every source you cite. Quote a claim only from a page that carries it.

## Related

- [Deep Dives](deep-dives-guide.md), for what to read on a question
- [Data explorers](https://www.impactmojo.in/explorers.html)
