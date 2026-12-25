# Practice files for the statistics handouts

The data and case-study handouts and the data analysis
workbook work from these five files. Every figure is
published. `scripts/handout-statistics.py` prints the statistics the handouts
quote from them.

`nfhs6-districts.csv` has one row for each of 715 districts and is written by
`scripts/build-practice-districts.py` from `data/nfhs/nfhs6-districts.json`. The
figures are percentages from the district fact sheets of the National Family
Health Survey 2023-24 (NFHS-6), published by the International Institute for
Population Sciences. Tables compiled from those sheets by Saket Choudhary and by
N. K. Patra were compared before use. Columns ending in `_2019` hold the 2019-21
figure (NFHS-5) that the same sheet prints beside the new one. An empty cell is a
figure the sheet does not give.

`lok-sabha-2019-2024.csv` holds the two leading parties of 2019 in 491 Lok Sabha
seats, with their 2019 margin and their 2024 result. The sources are Election
Commission of India report 33 for 2019, and the Commission's 2024 results as
collected in the `in-rolls/eci_results` repository. It leaves out Assam and Jammu
and Kashmir, where boundaries changed, Surat, which was not contested in 2024,
parties that split or merged, and independents.

`state-tap-water.csv` holds 34 states and union territories. Household tap
connections are from the reply to Lok Sabha Starred Question 62 of 23 July 2026,
output per head for 2024-25 is from the Ministry of Statistics, and hours of rural
power supply are from the reply to Rajya Sabha Question 3185 of 28 March 2023.

`gdp-growth-south-asia.csv` holds annual growth of gross domestic product for
eight South Asian countries from 1990 to 2025, from the World Bank's World
Development Indicators. `hdi-south-asia-2025.csv` holds the four parts of the
Human Development Index for the same countries, from the statistical annex of
UNDP's Human Development Report 2026. An empty cell is a figure the publisher
does not give. `scripts/data-workbook/build.py` reads both.
