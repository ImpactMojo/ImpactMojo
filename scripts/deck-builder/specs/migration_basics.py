"""Migration and Development 101: deck spec, 100 slides.

Covers South Asia as a whole. Every figure names its source and year on the slide.
Figures read in December 2026.

Build: python3 scripts/deck-builder/build.py migration_basics
"""

SKY, PALE, GREEN, AMBER, SLATE = "#0369A1", "#38BDF8", "#047857", "#B45309", "#94A3B8"


def src(text, *links):
    """A small source line; each link is (label, url)."""
    tail = "; ".join(f"<a href='{u}'>{l}</a>" for l, u in links)
    return {"t": "body", "cls": "sm", "html": (text + " " + tail).strip()}


def p(html):
    return {"t": "body", "html": html}


def bl(*items, color="", sm=False):
    b = {"t": "bullets", "items": list(items)}
    if color:
        b["color"] = color
    if sm:
        b["sm"] = True
    return b


def box(color, html):
    return {"t": "hbox", "color": color, "html": html}


def term(word, d):
    return {"t": "term", "word": word, "def": d}


def table(head, *rows):
    return {"t": "table", "head": head, "rows": [list(r) for r in rows]}


def spaced(blocks):
    """Put a small gap between the blocks of a column."""
    gap = {"t": "raw", "html": '<div style="height:10px"></div>'}
    out = []
    for i, b in enumerate(blocks):
        out += [gap, b] if i else [b]
    return out


def two(left, right, ratio="half"):
    return {"t": "twocol", "ratio": ratio, "left": spaced(left), "right": spaced(right)}


def panel(color, title, html):
    return {"t": "panel", "color": color, "title": title, "html": html}


def stats(*cards):
    return {"t": "stats", "cols": len(cards),
            "cards": [{"num": n, "label": l, "color": c} for n, l, c in cards]}


def slide(label, title, *blocks, size="spacious"):
    s = {"type": "content", "label": label, "title": title, "blocks": list(blocks)}
    if size:
        s[size] = True
    return s


def div(num, word, title):
    return {"type": "divider", "num": num, "label": f"Section {word}", "title": title}


def bars(canvas, title, labels, sets, source, horizontal=True, stacked=False, axis="", top=None):
    """sets: (label, data, colour) or, for one series, a list of bar colours."""
    val = {"beginAtZero": True}
    if top:
        val["max"] = top
    if axis:
        val["title"] = {"display": True, "text": axis}
    cat = {"ticks": {"autoSkip": False}}
    if stacked:
        val["stacked"] = True
        cat["stacked"] = True
    return {"t": "chart", "canvas": canvas, "type": "bar", "title": title, "source": source,
            "data": {"labels": labels,
                     "datasets": [{"label": l, "data": d, "backgroundColor": c} for l, d, c in sets]},
            "options": {"indexAxis": "y" if horizontal else "x",
                        "plugins": {"legend": {"display": len(sets) > 1}},
                        "scales": {"x": val, "y": cat} if horizontal else {"x": cat, "y": val}}}


PLFS = ("MoSPI, Migration in India 2020-21, June 2022",
        "https://mospi.gov.in/sites/default/files/publication_reports/Migration%20in%20India%20RL16082023.pdf")
WDI = ("World Bank, World Development Indicators, updated 16 December 2026",
       "https://data.worldbank.org/indicator/BX.TRF.PWKR.CD.DT")
DESA = ("UN DESA, International Migrant Stock 2024",
        "https://www.un.org/development/desa/pd/content/international-migrant-stock")
CODE = ("Occupational Safety, Health and Working Conditions Code, 2020 (India Code)",
        "https://indiacode.gov.in/server/api/core/bitstreams/3a7333e5-1f94-4f64-aff7-be67c0e63435/content")
UNTC = ("UN Treaty Collection, chapter IV.13",
        "https://treaties.un.org/pages/ViewDetails.aspx?chapter=4&amp;mtdsg_no=IV-13&amp;src=TREATY")
KTM_BAN = ("Kathmandu Post, 2 August 2026",
           "https://kathmandupost.com/national/2026/08/02/nepal-s-kuwait-domestic-worker-ban-fails-to-stop-migration-leaves-thousands-outside-protection")
RQ572 = ("Rajya Sabha Unstarred Question 572, 24 December 2026",
         "https://sansad.in/getFile/annex/272/AU572_ce9gmr.pdf?source=pqars")
SLCAB = ("Cabinet Office of Sri Lanka, decision of 27 June 2022",
         "https://www.cabinetoffice.gov.lk/cab/index.php?Itemid=49&amp;dID=11629&amp;id=16&amp;lang=en&amp;option=com_content&amp;view=article")
NSS64 = ("NSS Report 533, Migration in India 2007-08",
         "https://www.mospi.gov.in/sites/default/files/publication_reports/533_final.pdf")
NEPINT = ("National Statistics Office, Nepal, International Migration, March 2025",
          "https://giwmscdnone.gov.np/media/pdf_upload/VI-International%20Migrationin%20Nepal-Updated%20final%20Web%20Version-26-03-25_hwoglp5.pdf")
SLWOMEN = ("Department of Census and Statistics, Sri Lanka, Gender Statistics Table 11",
           "https://www.statistics.gov.lk/Resource/en/GenderStatistics/Special_Concerns/Table%2011%20Total%20Registration%20of%20Sri%20Lankan%20Overseas%20Migrant%20Workers%20by%20Year%202008%202025.pdf")
BDCMS = ("Bangladesh Bureau of Statistics and ILO, Cost of Migration Survey 2020",
         "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@asia/@ro-bangkok/@ilo-dhaka/documents/publication/wcms_766198.pdf")
NPCOST = ("ILO, Recruitment Cost Survey, Nepal, July 2026",
          "https://www.ilo.org/sites/default/files/2026-07/Recruitment%20Cost%20Survey%20Report%202026-Final_0.pdf")
RIMAP = ("UNHCR Rights Mapping and Analysis Platform, June 2026", "https://rimap.unhcr.org/node/40610")
LOTTERY = ("Mobarak, Sharif and Shrestha, AEJ: Applied Economics, 2023",
           "https://www.aeaweb.org/articles?id=10.1257%2Fapp.20220258")
IDMC = ("IDMC, Global Report on Internal Displacement 2026",
        "https://api.internal-displacement.org/sites/default/files/2026-05/IDMC-GRID-2026-Global-Report-on-Internal-Displacement.pdf")

SLIDES = [
    {"type": "title", "main": "Migration and<br>Development 101",
     "sub": "Who moves in South Asia, why they move, what the move costs and returns, and which laws "
            "and programmes help",
     "tags": ["100 slides", "South Asia", "Free Forever"]},
    {"type": "toc", "label": "Agenda", "title": "What we cover", "items": [
        {"name": "What counts as migration"},
        {"name": "Size and shape in South Asia"},
        {"name": "Theories of who moves"},
        {"name": "Internal migration and cities"},
        {"name": "Marriage, gender and migration"},
        {"name": "Seasonal and circular labour"},
        {"name": "Work in the Gulf and Malaysia"},
        {"name": "Remittances"},
        {"name": "Families left behind"},
        {"name": "Displacement and climate"},
        {"name": "Rights, law and portability"},
        {"name": "Evidence and programme design"}]},

    # ===================== 1 =====================
    div("01", "One", "What counts as migration and how it is measured"),

    slide("Definition", "A migrant is someone who has changed the place where they usually live",
          two([term("Usual place of residence",
                    "In India's labour force survey, the place where a person has stayed, or intends to "
                    "stay, for six months or more. Someone whose last usual place was different from the "
                    "place of enumeration is a migrant."),
               p("The Census asks for birthplace and place of last residence, so it can count the same person in two ways.")],
              [bl("An internal migrant crosses a village, district or state boundary inside one country.",
                  "An international migrant crosses a national border.",
                  "A short-term or seasonal migrant leaves for part of the year and keeps the same usual "
                  "residence, so the main rate leaves this person out."),
               box("amber", "Before using any migration figure, find out which boundary was crossed and "
                   "how long the person had to stay."),
               src("Definition:", PLFS)]),
          p("Two people show how the rule works. A woman who moves to the next village at "
              "marriage is counted as a migrant for the rest of her life. A man who spends four "
              "months of every year at a brick kiln, and returns home each time, is not.")),

    slide("India's sources", "Five Indian sources count migrants in five different ways",
          table(["Source", "Period", "What it measures", "Migrants as share of people"],
                ["Census", "2011", "Last residence differs from the place of enumeration", "37.6%"],
                ["NSS 64th round", "2007-08", "Usual residence changed, plus a short-term module", "28.5%"],
                ["Periodic Labour Force Survey (PLFS)", "July 2020 to June 2021",
                 "Usual residence changed, plus temporary visitors", "28.9%"],
                ["Multiple Indicator Survey (NSS 78th round)", "2020-21", "Usual residence changed", "29.1%"],
                ["NSS 81st round", "July 2026 to June 2027", "Return, seasonal and out-migration",
                 "Not yet published"]),
          box("cyan", "The two surveys of 2020-21 agree within a fraction of a point. The Census is an older count with a different question, so it should not be joined to them as a trend."),
          src("Sources:", ("EAC-PM working paper, December 2024 (Census total)",
                           "https://eacpm.gov.in/wp-content/uploads/2024/12/FINAL-Internal-Migration-Project.docx-Publication-Version.pdf"),
              NSS64, PLFS, ("Migration Explorer (Multiple Indicator Survey)", "/migration.html"))),

    slide("Trend", "The survey rate for India barely moved between 2007-08 and 2020-21",
          two([bars("mgRate", "Migrants as % of population", ["Rural men", "Urban men", "Rural women", "Urban women"],
                    [("2007-08", [5.4, 25.9, 47.7, 45.6], PALE), ("2020-21", [5.9, 22.5, 48.0, 47.8], SKY)],
                    "NSS 64th round, 2007-08, and PLFS, July 2020 to June 2021", horizontal=False)],
              [p("The all-India rate was 28.5 per cent in 2007-08 and 28.9 per cent in 2020-21. Almost "
                 "half of all women are migrants, against about one man in ten."),
               p("The share of urban men who are migrants fell by 3.4 percentage points."),
               box("amber", "The 2020-21 survey year includes the pandemic, when many workers had gone "
                   "home. The report also states that its sample was not designed for migrants."),
               src("Sources:", NSS64, PLFS)], "a32")),

    slide("Short stays", "Seasonal migrants fall outside the main migration rate",
          stats(("12.6 million", "rural short-term migrants in India, 2007-08", "cyan"),
                ("1.7%", "of rural people were short-term migrants", "green"),
                ("4%", "of the rural workforce, approximately", "amber")),
          two([term("Short-term migrant, NSS 64th round",
                    "A person who stayed away from the village or town for one month or more but less than "
                    "six months in the last 365 days, for employment or in search of it.")],
              [p("The rate was nearly 3 per cent for rural men and under 1 per cent for rural women. "
                 "These workers are listed at home, so the city that hires them does not see them in the "
                 "ordinary migration tables."),
               src("Sources:", NSS64, ("IGIDR Working Paper 2015-07",
                                       "http://www.igidr.ac.in/pdf/publication/WP-2015-07.pdf"))])),

    slide("Undercount", "Three features of survey design hide seasonal workers",
          two([panel("cyan", "Whole households leave",
                     "A household survey visits a house. When a family has gone to a kiln or a cane field "
                     "together, nobody is there to answer."),
               panel("green", "Some cycles are longer than the cut-off",
                     "Brick and cane work can keep people away for more than six months. The 2007-08 "
                     "definition stopped at six.")],
              [panel("amber", "The definition decides who counts",
                     "An absence of less than one month was left out in 2007-08, however often it happened in the year."),
               p("The India Human Development Survey of 2011-12 gave about 13.2 million seasonal migrants, "
                 "close to the official figure of 12.6 million."),
               src("Source:", ("UNFPA India, Internal Migration in India, 2020",
                               "https://india.unfpa.org/sites/default/files/pub-pdf/UNPFA%20Report_2020_Internal%20Migration.pdf"))]),
          box("cyan", "For a local survey, visit twice in the year, ask neighbours about locked houses, "
              "and ask for every absence of 15 days or more in the last twelve months.")),

    slide("Neighbours", "Definitions differ across the region, so rates cannot be ranked",
          table(["Country and source", "Test used", "Result"],
                ["Nepal, Census 2021", "Native-born people living outside their place of birth",
                 "29.2% (women 37.6%, men 20.6%)"],
                ["Pakistan, Census 2023", "Born in a different district", "5.4%, or 13.1 million people"],
                ["Pakistan, Labour Force Survey 2024-25", "Migrants among people aged 10 and above", "7.2%"],
                ["Maldives, Census 2022", "Foreign residents in the population", "26%, or 132,493 people"]),
          box("amber", "Pakistan has two official answers because one source counts birthplace and the "
              "other counts movement among people aged 10 and above. Quote the test with the number."),
          src("Sources:", ("Nepal NSO, March 2025",
                           "https://giwmscdntwo.gov.np/media/pdf_upload/V-Internal%20Migration%20in%20Nepal-Updated%20Final%20Web%20Version-26-03-25_jmoqspb.pdf"),
              ("Pakistan Census 2023",
               "https://www.pbs.gov.pk/wp-content/uploads/2020/07/National-Census-Report-2023.pdf"),
              ("Pakistan LFS 2024-25",
               "https://www.pbs.gov.pk/wp-content/uploads/2020/07/LFS-2024-25-Annual-Report.pdf"),
              ("Maldives Bureau of Statistics, 2024",
               "https://statisticsmaldives.gov.mv/mbs/wp-content/uploads/2024/02/Migration-Report-Census-2022.pdf"))),

    slide("New data", "India's next migration figures arrive after 2027",
          two([{"t": "flow", "steps": ["July 2026<br>NSS 81st round begins", "February 2027<br>Census enumeration",
                                       "June 2027<br>NSS 81st round ends"]},
               p("The 81st round is a full migration survey. It covers return, seasonal and out-migration, "
                 "and its short-term window now runs from 15 days to six months."),
               p("Census 2027 asks for birthplace, last residence, the reason for moving and the length "
                 "of stay.")],
              [box("cyan", "The new short-term window is wider at the lower end. A rise over 2007-08 will "
                   "partly reflect the definition."),
               p("The <a href='/migration.html'>Migration Explorer</a> on this site shows the 2020-21 "
                 "survey by state, sex and sector."),
               src("Sources:", ("Rajya Sabha Question 316, 2 February 2026",
                                "https://sansad.in/getFile/annex/270/AU316_b8lARt.pdf?source=pqars"),
                   ("Indian Express, 13 November 2025",
                    "https://indianexpress.com/article/business/govt-begin-year-long-national-migration-survey-july-2026-10363966"),
                   ("The Hindu, 14 August 2026",
                    "https://www.thehindu.com/news/national/census-2027-to-have-40-questions-including-details-of-caste-covid-vaccination-id-proofs/article71344141.ece"))],
              "a32")),

    # ===================== 2 =====================
    div("02", "Two", "The size and shape of South Asian migration"),

    slide("People abroad", "India has the most people abroad, and Afghanistan has more abroad than Pakistan",
          two([bars("mgStock", "People living abroad, mid-2024 (millions)",
                    ["India", "Bangladesh", "Afghanistan", "Pakistan", "Nepal", "Sri Lanka"],
                    [("Millions", [18.53, 8.71, 7.53, 6.92, 2.64, 1.49], SKY)],
                    "UN DESA, International Migrant Stock 2024")],
              [p("The world had 304 million international migrants in mid-2024, which is 3.7 per cent of "
                 "its population. About 45.9 million of them came from these eight countries."),
               p("Bhutan had 66,145 people abroad and the Maldives 2,773."),
               box("amber", "A stock counts everyone living abroad on one date, including people who left "
                   "decades ago and people displaced by war. It does not show how many leave each year."),
               src("Source:", DESA)], "a32")),

    slide("Destinations", "Each country has its own set of destinations",
          table(["From", "Main destinations of people abroad, mid-2024 (share of the stock)"],
                ["India", "United Arab Emirates 17.5%, United States 17.1%, Saudi Arabia 10.5%"],
                ["Bangladesh", "Saudi Arabia 27.1%, India 26.3%, United Arab Emirates 11.8%"],
                ["Pakistan", "Saudi Arabia 28.0%, United Arab Emirates 13.5%, India 11.1%"],
                ["Afghanistan", "Iran 49.8%, Pakistan 25.5%, Germany 4.8%"],
                ["Nepal", "India 25.2%, Malaysia 19.1%, Saudi Arabia 11.3%"],
                ["Sri Lanka", "India 17.0%, Qatar 10.8%, United Kingdom 10.7%"],
                ["Bhutan", "Nepal 40.1%, Australia 38.3%"]),
          p("India appears as a destination for five of its neighbours. A stock includes people who moved many decades ago, so the shares do not show where new migrants go today."),
          src("Women were 35.8 per cent of Indians abroad and 27.4 per cent of Bangladeshis abroad. Source:", DESA)),

    slide("Region as host", "South Asia is also a destination",
          two([bl("India hosted 4.8 million international migrants in mid-2024. Of these, 47.8 per cent "
                  "came from Bangladesh, 16.0 per cent from Pakistan and 13.8 per cent from Nepal.",
                  "Women were 57.1 per cent of migrants in India. They were 27.4 per cent of Bangladeshis abroad.",
                  "Migrants were 14.2 per cent of the population of the Maldives and 7.0 per cent of "
                  "Bhutan's. In every other country of the region the share was below 2 per cent.")],
              [bars("mgHost", "International migrants as % of population, 2024",
                    ["Maldives", "Bhutan", "Bangladesh", "Pakistan", "Nepal", "India", "Sri Lanka", "Afghanistan"],
                    [("%", [14.2, 7.0, 1.7, 1.7, 1.6, 0.3, 0.2, 0.2], GREEN)],
                    "World Bank, World Development Indicators, December 2026")]),
          src("Sources:", DESA, WDI)),

    slide("Yearly flows", "Four countries sent about 2.6 million workers abroad in one year",
          two([bars("mgFlow", "Workers leaving for jobs abroad (thousands)",
                    ["Bangladesh, 2025", "Pakistan, 2025", "Nepal, 2025/26 (new permits)", "Sri Lanka, 2025"],
                    [("Thousands", [1132.5, 762.5, 406.4, 310.9], AMBER)],
                    "BMET, Economic Survey of Pakistan, Nepal labour permits, Central Bank of Sri Lanka")],
              [p("Nepal also renewed permits, which took its total to 792,187 for the fiscal year. Under the treaty of 1950 Nepalis need no permit to work in India, so that movement is missing."),
               p("India gives emigration clearance only to holders of certain passports going to listed countries, so its count is not comparable."),
               box("amber", "These are administrative counts. One person can appear in more than one year."),
               src("Sources:", ("The Financial Express, 6 April 2026, minister's reply to Parliament", "https://thefinancialexpress.com.bd/national/over-113m-bangladeshis-employed-abroad-in-2025"),
                   ("Department of Foreign Employment, Nepal, permits in 2082/83",
                    "https://dofe.gov.np/content/278/annual-labor-sanction-statement--economic-year-2082-083/"),
                   ("Pakistan Economic Survey 2025-26, chapter 12",
                    "https://finance.gov.pk/survey/chapter_26/12_Population.pdf"),
                   ("Central Bank of Sri Lanka, February 2026",
                    "https://www.cbsl.gov.lk/sites/default/files/cbslweb_documents/statistics/workers_remittances_and_labour_migration_bulletin_2025_q4_e.pdf"))],
              "a32")),

    slide("Nepal over time", "The number of Nepalis recorded abroad tripled between 1991 and 2021",
          two([{"t": "chart", "canvas": "mgNepal", "type": "line",
                "title": "People absent abroad, Nepal census (thousands)",
                "source": "National Statistics Office, Nepal, March 2025",
                "data": {"labels": ["1991", "2001", "2011", "2021"],
                         "datasets": [{"label": "Absent abroad", "data": [658.3, 762.2, 1921.5, 2190.6],
                                       "borderColor": SKY, "backgroundColor": "rgba(3,105,161,.15)",
                                       "fill": True, "tension": 0.25}]},
                "options": {"plugins": {"legend": {"display": False}},
                            "scales": {"y": {"beginAtZero": True}}}}],
              [p("The share of the population abroad rose from 3.4 per cent in 1991 to 7.5 per cent in "
                 "2021. Most of the rise came between 2001 and 2011."),
               p("Women were 10.8 per cent of the absent population in 2001 and 17.8 per cent in 2021."),
               p("Sudurpashchim province had 12.7 per cent of its people abroad and Madhesh had about "
                 "5 per cent."),
               src("Source:", NEPINT)], "a32")),

    slide("Small states", "The two smallest countries show migration in opposite directions",
          two([panel("cyan", "Bhutan is losing young workers",
                     "The number of Bhutanese in Australia rose from 12,424 in 2020 to 25,363 in 2024. "
                     "Monthly departures from Paro airport went from under 500 before the pandemic to over "
                     "5,000 in early 2023. Remittances reached 6.9 per cent of GDP in 2025."),
               src("Source:", ("World Bank, Migration Dynamics in Bhutan, 2025",
                               "https://documents1.worldbank.org/curated/en/099071025222089550/pdf/P509392-07140ea4-b0fa-489b-a384-7e7494758a5e.pdf"), WDI)],
              [panel("green", "The Maldives depends on workers from outside",
                     "The 2022 census counted 132,493 foreigners among 515,132 residents. Bangladeshis were "
                     "56 per cent of them, Indians 25 per cent and Sri Lankans 9 per cent. The number of "
                     "foreigners counted in 2014 was 63,637, which the bureau says was too low."),
               src("Source:", ("Maldives Bureau of Statistics, Migration Report, 2024",
                               "https://statisticsmaldives.gov.mv/mbs/wp-content/uploads/2024/02/Migration-Report-Census-2022.pdf"))]),
          box("amber", "A programme in Bhutan has to plan for staff who leave. A programme in the Maldives "
              "has to reach residents who are not citizens."),
          p("In both countries small numbers matter. Over 5,000 departures in a month is a large movement for Bhutan, whose people abroad numbered 66,145 in mid-2024. About one resident in four of the Maldives holds another nationality.")),

    # ===================== 3 =====================
    div("03", "Three", "Theories of who moves and why"),

    slide("Overview", "Four theories explain different parts of the decision",
          table(["Theory", "Who decides", "Main reason to move", "What it suggests for policy"],
                ["Harris and Todaro, 1970", "The individual", "Higher expected earnings in the city",
                 "New city jobs can attract more migrants than they employ"],
                ["New economics of labour migration, Stark and Bloom, 1985", "The household",
                 "Spreading risk and raising cash where credit and insurance are missing",
                 "Better insurance or credit can change who moves"],
                ["Network theory, Massey and others, 1993", "The individual with contacts",
                 "Earlier migrants lower the cost and the risk",
                 "Flows continue after the first cause has gone"],
                ["Marriage as insurance, Rosenzweig and Stark, 1989", "The family",
                 "Kin in distant places share risk", "Women's moves carry economic value"]),
          src("Sources:", ("Harris and Todaro, AER, 1970", "https://www.aeaweb.org/aer/top20/60.1.126-142.pdf"),
              ("Massey and others, 1993",
               "https://gdsnet.org/Massey_etal1993_Theories_of_international_migration.pdf"),
              ("Rosenzweig and Stark, JPE, 1989", "https://www.journals.uchicago.edu/doi/abs/10.1086/261633"))),

    slide("Harris-Todaro", "In the Harris-Todaro model, people compare the farm wage with an expected city wage",
          two([term("Expected urban wage",
                    "The city wage multiplied by the chance of holding a city job."),
               p("Migration continues while the expected city wage is higher than rural earnings. It slows "
                 "when more job seekers lower the chance of finding work."),
               p("The model assumes an urban minimum wage set above the level that would clear the labour "
                 "market.")],
              [bl("It explains why people keep arriving in cities that already have unemployment.",
                  "It predicts that creating urban jobs alone can raise migration by more than the jobs "
                  "created.",
                  "It points to rural incomes as part of any answer to urban unemployment.", color="green"),
               box("amber", "The model has one decision-maker, no family, no debt and no return. The next "
                   "theories add these."),
               src("Source:", ("Harris and Todaro, American Economic Review, 1970",
                               "https://www.aeaweb.org/aer/top20/60.1.126-142.pdf"))]),
          p("Suppose the city wage is twice the farm wage. The model then predicts that people "
              "will keep arriving until about half of those looking for city work have found it, "
              "because at that point the two expected incomes are equal.")),

    slide("Worked example", "A dummy example shows how the expected wage changes the decision",
          table(["Stage", "Chance of work", "Expected wage", "Farm wage", "Result"],
                ["Before new jobs", "0.50", "300", "320", "Stay"],
                ["After a new factory opens", "0.60", "360", "320", "Move"],
                ["After many people arrive", "0.53", "318", "320", "Stay"]),
          two([p("The city wage is 600 rupees a day throughout. The chance of finding work rises from 0.50 to 0.60 when the "
                 "factory opens, so the expected wage passes the farm wage and people move."),
               p("Their arrival lowers the chance of work again. Movement stops near the point where the two "
                 "wages are equal.")],
              [box("amber", "All the numbers here are dummy values in rupees a day, chosen for teaching."),
               p("Try it with a farm wage of 340. The chance of work would have to stay above 0.57 for "
                 "people to keep moving.")])),

    slide("Household theory", "Households send members away to spread risk",
          two([p("The new economics of labour migration treats the move as a decision of the whole "
                 "household. The household tries to raise income and also to reduce the danger of a bad year."),
               bl("A migrant's wage does not fall when the local harvest fails.",
                  "Remittances can pay for seed, a well or a shop where banks do not lend.",
                  "The household supports the migrant during the search, and the migrant supports the "
                  "household later.")],
              [box("green", "One consequence is that a household may send someone away even when the "
                   "expected city wage is no higher than the farm wage."),
               p("It follows that crop insurance, public works and small loans are part of migration "
                 "policy, because they change the reason for leaving."),
               src("Sources: Stark and Bloom, American Economic Review, 1985, as set out in",
                   ("Massey and others, Population and Development Review, 1993",
                    "https://gdsnet.org/Massey_etal1993_Theories_of_international_migration.pdf"))]),
          p("The theory changes what a survey should ask. It needs to know who in the household "
              "took the decision, who paid for the journey, what the family owes and what the "
              "migrant is expected to send.")),

    slide("Networks", "Earlier migrants make the next move cheaper and safer",
          two([panel("cyan", "Evidence on jobs",
                     "Munshi (2003) followed Mexican migrants in the United States. The same person was more "
                     "likely to have a job, and to hold a better-paid job outside farming, when their "
                     "home network at the destination was larger."),
               src("Source:", ("Munshi, Quarterly Journal of Economics, 2003",
                               "https://academic.oup.com/qje/article/118/2/549/1899587"))],
              [panel("green", "A South Asian case",
                     "Migration from Sylhet in Bangladesh to the United Kingdom grew through family and "
                     "village links between the 1950s and the 1970s. Those who had settled helped relatives and neighbours to follow."),
               src("Source:", ("Federal Agency for Civic Education, Germany, 2015",
                               "https://www.bpb.de/themen/migration-integration/regionalprofile/english-version-country-profiles/216104/international-migration-from-bangladesh"))]),
          box("amber", "Networks also exclude. A village with no earlier migrants pays more for information "
              "and relies on brokers, so programmes should look for places without contacts.")),

    slide("Caste and insurance", "Caste networks help explain why few Indian men move for work",
          two([p("Rural men in India face a large wage gap between village and city, yet few move for good. "
                 "Munshi and Rosenzweig (2016) offer an explanation based on insurance."),
               p("Members of a caste group help each other after a bad harvest or an illness. A family that "
                 "moves to the city risks losing that help, because the group can no longer watch its "
                 "income.")],
              [bl("Households that benefit less from the network are more likely to send a man away.",
                  "The authors estimate that a small improvement in formal insurance would raise migration.",
                  "A related study by Morten finds that access to village risk sharing lowers temporary "
                  "migration.", color="green"),
               src("Sources:", ("Munshi and Rosenzweig, AER, 2016",
                                "https://www.aeaweb.org/articles?id=10.1257%2Faer.20131365"),
                   ("Morten, NBER Working Paper 22159", "https://www.nber.org/papers/w22159"))]),
          box("amber", "The wage gap alone does not show the full cost of moving, because the help that a "
              "family gives up never appears in wage data.")),

    slide("Barriers", "Many costs of moving are not paid in money",
          stats(("35%", "less pay that seasonal migrants would accept to work near home", "amber"),
                ("50%", "more migration between neighbouring districts when no state border lies between", "cyan")),
          two([p("Imbert and Papp studied seasonal migrants from villages where Rajasthan, Madhya Pradesh and Gujarat meet. They would take 35 per cent less on "
                 "local public works to avoid leaving. Travel cost explains little of that gap. Most of it "
                 "reflects the hardship of living and working at the destination."),
               src("Source:", ("Imbert and Papp, Journal of Development Economics, 2020",
                               "https://www.sciencedirect.com/science/article/pii/S0304387820300481"))],
              [p("Kone and others used the 2001 Census. Migration between neighbouring districts in the same "
                 "state was at least 50 per cent larger than between neighbouring districts across a "
                 "state border. They suspect that rations, public jobs and college places tied to the home state "
                 "are part of the reason."),
               src("Source:", ("World Bank Policy Research Working Paper 8244, 2017",
                               "https://documents1.worldbank.org/curated/en/389841511186819498/pdf/WPS8244.pdf"))]),
          box("green", "Both findings mean that a travel grant covers only part of the barrier. Safe "
              "housing at the destination and entitlements that travel with the worker address "
              "the rest.")),

    # ===================== 4 =====================
    div("04", "Four", "Internal migration and cities"),

    slide("Reasons", "Men in India move mainly for work, and women mainly at marriage",
          two([bars("mgReason", "Main reason for migration, India, 2020-21 (% of migrants)",
                    ["Marriage", "Work or looking for work", "Parent or earner moved", "Studies", "Lost job", "All other"],
                    [("Men", [6.2, 42.9, 17.5, 4.7, 6.7, 22.0], SKY),
                     ("Women", [86.8, 1.3, 7.3, 0.6, 0.4, 3.6], AMBER)],
                    "MoSPI, PLFS, July 2020 to June 2021")],
              [p("Work or the search for it was the main reason for 42.9 per cent of migrant men. "
                 "Marriage was the main reason for 86.8 per cent of migrant women."),
               p("Loss of a job was the reason for 6.7 per cent of migrant men. This survey year included "
                 "the national lockdown."),
               box("amber", "Averages for all migrants describe marriage, since most migrants are women. "
                   "Always split the table by sex."),
               src("Source:", PLFS)], "a32")),

    slide("Streams", "Most movement in India is from one rural place to another",
          two([bars("mgStream", "Internal migrants by type of move, 2020-21 (%)",
                    ["Rural to rural", "Rural to urban", "Urban to urban", "Urban to rural"],
                    [("Men", [18.0, 33.5, 27.6, 20.8], SKY), ("Women", [63.3, 15.6, 13.2, 7.8], AMBER)],
                    "MoSPI, PLFS, July 2020 to June 2021, Statement 4", horizontal=False)],
              [p("Taking everyone together, 55.0 per cent of internal migrants moved between rural places. "
                 "Only 18.9 per cent moved from a village to a town."),
               p("Among men, village to town is the largest stream. One man in five moved from a town "
                 "to a village, in a survey year that covered the pandemic."),
               p("In urban areas, 54.4 per cent of internal migrants had come from a rural place."),
               src("Source:", PLFS)], "a32")),

    slide("Distance", "Few migrants cross a state border",
          two([bars("mgState", "Where migrants last lived, India, 2020-21 (%)",
                    ["Rural men", "Urban men", "Rural women", "Urban women", "Everyone"],
                    [("Same state", [62.5, 67.9, 95.8, 84.7, 87.5], SKY),
                     ("Another state", [33.7, 29.9, 4.0, 14.9, 11.8], AMBER),
                     ("Another country", [3.9, 2.3, 0.2, 0.4, 0.7], SLATE)],
                    "MoSPI, PLFS, July 2020 to June 2021, Statement 3", stacked=True, top=100)],
              [p("Only 11.8 per cent of migrants last lived in another state. For men the share is 31.4 "
                 "per cent and for women 7.2 per cent."),
               p("Laws and schemes for inter-state migrants therefore reach a minority of those who move. "
                 "A worker who goes from one district to another in the same state can face the same lack of "
                 "housing and rations without the same legal status."),
               src("Source:", PLFS)], "a32")),

    slide("The 2020 lockdown", "The lockdown of 2020 showed how many workers the records had missed",
          two([bars("mgReturn", "Inter-state migrant workers who returned home, 2020 (hundred thousand)",
                    ["Uttar Pradesh", "Bihar", "West Bengal", "Rajasthan", "Odisha", "Madhya Pradesh"],
                    [("Hundred thousand", [32.5, 15.0, 13.8, 13.1, 8.5, 7.5], AMBER)],
                    "Lok Sabha Unstarred Question 1234, 6 December 2021")],
              [p("The government told Parliament that 11.4 million inter-state migrant workers went back to "
                 "their home states. Between 1 May and 31 August 2020, 4,621 special trains carried 6.3 "
                 "million passengers."),
               box("amber", "The figures come from the states. Gujarat reported none, so the total is a "
                   "minimum."),
               p("In June 2021 the Supreme Court ordered the registration of unorganised workers, dry "
                 "rations and ration portability in every state. Section 11 returns to that order."),
               src("Sources:", ("Question 1234",
                                "https://sansad.in/getFile/loksabhaquestions/annex/177/AU1234.pdf?source=pqals"),
                   ("Question 261, February 2021",
                    "https://sansad.in/getFile/loksabhaquestions/annex/175/AU261.pdf?source=pqals"))], "a32")),

    slide("Living in the city", "Urban services are built for people with a fixed address",
          table(["Need", "What usually blocks a migrant", "A response now in place in India"],
                ["Food", "The ration card is tied to the home village", "One Nation One Ration Card"],
                ["Housing", "A migrant has no local proof of address and no rental contract",
                 "Affordable rental housing under PMAY-Urban 2.0"],
                ["School", "Children arrive in the middle of the term", "Seasonal hostels and transfer cards in some states"],
                ["Social security", "Welfare boards register workers state by state", "e-Shram registration"]),
          two([box("amber", "Rental housing is the smallest of these. By December 2026 the centre had "
                   "sanctioned 13,046 units and 200 were completed and occupied.")],
              [src("Source for housing:", ("Lok Sabha Unstarred Question 700, 24 December 2026",
                                           "https://sansad.in/getFile/lsapps/loksabhaquestions/annex/189/AU700_febSV2.pdf?source=lsapps")),
               src("Rations, schooling and registration are covered in sections 6 and 11.")])),

    slide("Pakistan and Nepal", "Pakistan and Nepal show the same split between men and women",
          two([bars("mgPak", "Reason for living in another district, Pakistan, 2023 (%)",
                    ["Moved with family", "Job or business", "Marriage", "Education"],
                    [("Men", [38.8, 37.4, 1.2, 6.0], SKY), ("Women", [47.2, 3.2, 37.2, 2.6], AMBER)],
                    "Pakistan Bureau of Statistics, Census 2023")],
              [p("In Pakistan 9.0 per cent of urban residents were born in another district, against 3.2 per "
                 "cent of rural residents. In Islamabad the share was 47.4 per cent."),
               p("In Nepal, 29.2 per cent of the native-born population had moved inside the country. The "
                 "share was 32.0 per cent in the Hill region, 28.9 per cent in the Tarai and 13.8 per cent "
                 "in the Mountain region."),
               src("Sources:", ("Pakistan Census 2023",
                                "https://www.pbs.gov.pk/wp-content/uploads/2020/07/National-Census-Report-2023.pdf"),
                   ("Nepal NSO, March 2025",
                    "https://giwmscdntwo.gov.np/media/pdf_upload/V-Internal%20Migration%20in%20Nepal-Updated%20Final%20Web%20Version-26-03-25_jmoqspb.pdf"))],
              "a32")),

    # ===================== 5 =====================
    div("05", "Five", "Marriage, gender and migration"),

    slide("Marriage", "Marriage is the largest cause of migration in India",
          stats(("71.6%", "of all migrants in India gave marriage as the main reason", "cyan"),
                ("86.8%", "of migrant women did so", "amber"),
                ("6.2%", "of migrant men did so", "green")),
          two([p("Where custom has a bride join her husband's family in another village, almost every marriage creates a migrant."),
               p("In Pakistan's Labour Force Survey of 2024-25, marriage accounted for 42.4 per cent of "
                 "migrants of both sexes.")],
              [box("amber", "Because these moves are so common, analysts often drop them. That also drops "
                   "most women from the analysis of migration."),
               src("Sources:", PLFS, ("Pakistan LFS 2024-25",
                                      "https://www.pbs.gov.pk/wp-content/uploads/2020/07/LFS-2024-25-Annual-Report.pdf"))])),

    slide("Marriage as insurance", "Families in South India used distant marriages to share risk",
          two([p("Rosenzweig and Stark studied villages in South India. Parents often married daughters into "
                 "families related by kinship but living far away."),
               p("A distant village has different rain. When the harvest failed at home, in-laws elsewhere "
                 "could send help.")],
              [bl("Households linked by marriage across distance had food consumption that varied less from "
                  "year to year.",
                  "Households with more uncertain farm profits married their daughters farther away.",
                  color="green"),
               box("cyan", "The study gives an economic account of a move that surveys file under a social "
                   "reason."),
               src("Source:", ("Rosenzweig and Stark, Journal of Political Economy, 1989",
                               "https://www.journals.uchicago.edu/doi/abs/10.1086/261633"))]),
          p("When you map the support that a household can call on, ask where its married "
              "daughters and sisters live and whether they send or receive help. A list of "
              "relatives in the same village will miss this.")),

    slide("Reading the data", "The marriage code hides women who also work",
          two([p("The survey records one main reason for the last move. A woman who moved at marriage and "
                 "then took a job in a garment factory is counted under marriage."),
               p("Only 1.3 per cent of migrant women in India gave work or the search for work as the main "
                 "reason in 2020-21.")],
              [panel("green", "Better questions for a survey",
                     "Ask what work the person did before the move, within a year of it and now. Ask who took the "
                     "decision, who paid, and whether the person expected to work."),
               panel("amber", "Better tables",
                     "Tabulate employment status by year of arrival for all migrants. Do not restrict the "
                     "table to those who gave work as the reason.")]),
          src("Figure from:", PLFS),
          box("cyan", "The same problem affects men in reverse. A man who gives work as his reason may "
              "have moved with a wife and children, who appear in the table under other reasons.")),

    slide("Women abroad", "Women's share of Sri Lankan labour migrants fell, then partly recovered",
          two([{"t": "chart", "canvas": "mgSLW", "type": "line",
                "title": "Women as % of registrations for foreign employment, Sri Lanka",
                "source": "Department of Census and Statistics, Sri Lanka. 2025 is provisional",
                "data": {"labels": ["2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019", "2020", "2021",
                                    "2022", "2023", "2024", "2025"],
                         "datasets": [{"label": "Women", "borderColor": AMBER,
                                       "backgroundColor": "rgba(180,83,9,.12)", "fill": True, "tension": 0.25,
                                       "data": [49.0, 40.3, 36.7, 34.4, 34.0, 34.3, 38.6, 39.8, 39.5, 33.7, 39.9,
                                                44.7, 40.7, 38.7]}]},
                "options": {"plugins": {"legend": {"display": False}},
                            "scales": {"y": {"min": 0, "max": 60}}}}],
              [p("Women were 49.0 per cent of registrations in 2012 and 34.0 per cent in 2016. The share "
                 "was 38.7 per cent in 2025, or 120,342 women."),
               p("In Bangladesh women were 5.5 per cent of departures in 2025, which was 62,352 people. The "
                 "number had been 105,466 in 2022."),
               p("Women received 12 per cent of labour approvals in Nepal in 2025/26, renewals included."),
               src("Sources:", SLWOMEN, ("Department of Foreign Employment, Nepal", "https://dofe.gov.np/content/278/annual-labor-sanction-statement--economic-year-2082-083/"), ("Industry Insider Bangladesh, September 2026",
                                         "https://www.industryinsiderbd.com/article/too-many-eggs-in-gulfs-basket"))],
              "a32")),

    slide("Restrictions", "Three governments limit where and when women may take jobs abroad",
          table(["Country", "Rule", "Position at the end of 2026"],
                ["Nepal", "Migration for domestic work to the Gulf stopped in 2017 after a parliamentary "
                 "committee's direction", "Seven conditions for lifting it were set in 2020. It was still in place in August 2026"],
                ["India", "Women with passports that need emigration clearance must be at least 30 to take "
                 "most jobs, nursing excepted, in listed countries",
                 "In force. Recruitment runs through state agencies or directly by a registered employer"],
                ["Sri Lanka", "A family background report was required of mothers with young children",
                 "Replaced in June 2022. Mothers of children aged 2 to 18 submit a childcare plan, and mothers of "
                 "children under two may not go. The minimum age for domestic work is 21"]),
          src("Sources:", KTM_BAN, RQ572, SLCAB, ("Sri Lanka Bureau of Foreign Employment, questions and answers", "https://www.slbfe.lk/faq")),
          box("amber", "The Indian and Sri Lankan rules apply to women only. Nepal's covers all domestic workers, "
              "most of whom are women. Each was presented as protection. The next slide looks at women who go in spite of a rule.")),

    slide("Effects of bans", "A ban moves women onto unofficial routes",
          two([p("About 68,900 Nepalis were working in Kuwaiti homes in 2026, although Nepal had not allowed "
                 "such migration for nine years."),
               bl("Many travel on visit visas arranged by informal networks, or leave through India.",
                  "They have no labour permit, which limits their access to social security, emergency help and "
                  "legal protection.",
                  "The embassy says that the lack of records makes rescue and insurance claims harder.", color="red"),
               src("Sources:", KTM_BAN, ("UN Special Rapporteur on migrants, Nepal visit, 2018",
                                         "https://www.ohchr.org/en/statements-and-speeches/2018/02/end-mission-statement-un-special-rapporteur-human-rights-migrants"))],
              [panel("green", "Protection that does not depend on a ban",
                     "Written contracts checked before departure, a working phone line at the embassy, "
                     "shelter for those who leave an employer, and bilateral agreements that cover domestic "
                     "work."),
               box("amber", "Nepal's National Human Rights Commission recommended in 2026 that the "
                   "restriction be lifted. An evaluation of such a rule has to count the people who left "
                   "without a permit.")])),

    # ===================== 6 =====================
    div("06", "Six", "Seasonal and circular labour"),

    slide("The pattern", "Circular workers leave every year and return every year",
          two([term("Circular migration",
                    "Repeated movement between home and one or more workplaces, without a permanent change "
                    "of residence."),
               {"t": "flow", "steps": ["Monsoon<br>farm work at home", "Advance paid<br>by a contractor",
                                       "Dry season<br>work away", "Return<br>before the rains"]},
               ],
              [bl("Construction workers in India often come in gangs of 8 to 12 through a labour contractor "
                  "and stay four to six months.",
                  "Cane cutters in Maharashtra leave from October to March.",
                  "Brick kiln workers in Nepal work about six months a year."),
               box("amber", "The year has two addresses. A service that asks for one address reaches the "
                   "worker for half the year at most."),
               src("Sources:", ("NIAS and IIT Hyderabad, December 2025",
                                "http://eprints.nias.res.in/3029/1/Migrant_Construction_Labour_NIAS_IITH-2025.pdf"),
                   ("The Hindu, 18 August 2026",
                    "https://www.thehindu.com/news/national/maharashtra/maharashtras-sugarcane-dilemma-cutters-seek-a-way-out-as-mills-turn-to-machines/article71362211.ece"))])),

    slide("Brick kilns", "Brick kilns employ between four and just over five million workers in South Asia",
          table(["Study", "Finding"],
                ["South Asia, ILO, 2017", "4.4 to 5.2 million workers. About 19% were under 18. Estimates put "
                 "up to 68% in forced or bonded labour"],
                ["Nepal, ILO and Central Bureau of Statistics, 2020",
                 "46% of main workers came from India, 32% from other districts and 22% from the same district. "
                 "54% had never been to school"],
                ["Nepal, same survey", "17,032 children were in child labour, which is 9.7% of all workers. "
                 "3.5% of workers were in forced labour"],
                ["Uttar Pradesh, Centre for Education and Communication, 2026",
                 "148 of 172 workers interviewed had taken an advance"]),
          box("amber", "The estimates of forced labour differ by a factor of twenty and the studies use different tests in different places. Read the definition before quoting either."),
          src("Sources:", ("ILO, 2017",
                           "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/@ed_norm/@declaration/documents/publication/wcms_542925.pdf"),
              ("ILO and CBS Nepal, 2020",
               "https://www.ilo.org/sites/default/files/wcmsp5/groups/public/%40asia/%40ro-bangkok/%40ilo-kathmandu/documents/publication/wcms_767621.pdf"),
              ("CEC, March 2026", "https://www.cec-india.org/libpdf/1773125167BKWorkersReport.pdf"))),

    slide("Cane and couples", "In cane cutting, a couple is hired as one worker",
          stats(("1 million", "migrant cane cutters in Maharashtra, approximately", "cyan"),
                ("Half", "of them are women", "amber")),
          two([p("A contractor hires a husband and wife together and pays the husband. The woman's work is part of the unit, and she receives no pay in her own hand."),
               p("A federation of sugar mills disputes the government's number and puts it below 500,000, as younger people leave the trade and machines arrive.")],
              [panel("green", "What a programme can change",
                     "Record each adult as a separate worker with a separate payment. Hold health camps on "
                     "the harvest calendar. Keep hostels open in the home village for school-age children."),
               src("Source for the figures and the hiring practice:",
                   ("The Hindu, 18 August 2026",
                    "https://www.thehindu.com/news/national/maharashtra/maharashtras-sugarcane-dilemma-cutters-seek-a-way-out-as-mills-turn-to-machines/article71362211.ece"))])),

    slide("Advances", "An advance pays for the off-season and ties the worker to one employer",
          two([{"t": "flow", "steps": ["Cash runs out<br>in the monsoon", "Contractor lends<br>an advance",
                                       "Wages set against<br>the debt", "Balance carried<br>to next season"]},
               p("In the Uttar Pradesh survey 86 per cent of kiln workers had taken an advance. The loan helps a family through the months without work. It becomes a hold on the worker when only the contractor keeps the account and the worker cannot leave until it is cleared.")],
              [panel("cyan", "Indian law since November 2025",
                     "Under section 65 of the Occupational Safety, Health and Working Conditions Code, a "
                     "debt that an inter-state migrant worker owes to the contractor or employer ends when "
                     "the employment is completed."),
               bl("Give each worker a written record of the advance and of weekly output.",
                  "Offer a small loan in the monsoon months.", color="green", sm=True),
               src("Sources:", ("CEC, March 2026",
                                "https://www.cec-india.org/libpdf/1773125167BKWorkersReport.pdf"), CODE)])),

    slide("Children", "Children who travel with seasonal workers lose the main part of the school year",
          two([p("The migration season overlaps with the Indian school year. Children who go along miss "
                 "class from about October to March or later."),
               p("A study of 288 children in Nuapada district, Odisha, compared children by where they lived in the season. Children who stayed in a seasonal hostel did better in tests than children who migrated. The children came from seven villages of one block, and the study shows an association."),
               src("Source:", ("World Bank conference presentation, November 2022",
                               "https://thedocs.worldbank.org/en/doc/bce98d8b7bf235b9da6aae5b491ef076-0310022022/related/Leena-Bhattacharya-7Nov-2022-Nepal.pdf"))],
              [panel("green", "Seasonal hostels in Odisha",
                     "In 2025-26 the state ran 35 hostels for 1,367 children in Kalahandi, Balangir and Nuapada. "
                     "Of these children, 614 were girls. UNICEF recorded 164 hostels with over 5,000 "
                     "children in 2019-20."),
               panel("cyan", "Migration cards in Gujarat",
                     "Since 2001 a child who moves takes a card that a school at the destination accepts for "
                     "admission."),
               src("Sources:", ("Lok Sabha Starred Question 222, 9 March 2026",
                                "https://sansad.in/getFile/loksabhaquestions/annex/187/AS222_tmWwuB.pdf?source=pqals"),
                   ("UNICEF on Odisha",
                    "https://www.unicef.org/india/media/7836/file/Improving%20social%20protection%20portability%20for%20Migration-affected%20children%20%E2%80%93%20Odisha.PNG.pdf"),
                   ("UNICEF on Gujarat",
                    "https://www.unicef.org/india/media/7871/file/Improving%20social%20protection%20portability%20for%20Migration-affected%20children%20%E2%80%93%20Gujarat.pdf"))]),
          p("The two hostel counts for Odisha come from different sources and may not cover the same programmes. Ask the district office "
              "how many children are registered this season and how many have already left with "
              "their parents.")),

    slide("Public works", "Rural public works reduced seasonal migration in India",
          two([p("Imbert and Papp looked at districts that received the job guarantee by 2007. They compared districts in seven states that ran it actively with districts in other states."),
               stats(("22%", "estimated fall in short-term migration from districts where the programme ran well", "cyan"),
                     ("0.5%", "rise in urban wages as fewer workers arrived", "green"))],
              [p("Migration from districts where it did not run rose by 5 per cent, because workers there "
                 "took some of the city jobs left open."),
               p("The authors estimate that wages for unskilled urban work would have risen by 4.1 per cent "
                 "if every district had been covered."),
               box("amber", "The study describes the programme as it ran in its first years. It shows that a "
                   "rural scheme changes city labour markets, which a study of villages alone would miss."),
               src("Source:", ("Imbert and Papp, Journal of the European Economic Association, 2020",
                               "https://ideas.repec.org/a/oup/jeurec/v18y2020i2p927-963..html"))])),

    # ===================== 7 =====================
    div("07", "Seven", "Work in the Gulf and Malaysia"),

    slide("Corridors", "Saudi Arabia took about two in three workers from Bangladesh and Pakistan",
          two([bars("mgSaudi", "Workers leaving in 2025, by destination (thousands)",
                    ["Saudi Arabia", "Qatar", "All others"],
                    [("Bangladesh", [755.2, 107.7, 269.6], GREEN), ("Pakistan", [530.3, 68.4, 163.9], AMBER)],
                    "Bangladesh Bureau of Statistics; Economic Survey of Pakistan 2025-26", horizontal=False)],
              [p("Saudi Arabia received 66.7 per cent of Bangladeshi and 69.5 per cent of Pakistani workers "
                 "who left in 2025."),
               p("Dependence on one country is a risk. A change in Saudi rules on quotas or visas would "
                 "reach most sending districts in both countries at once."),
               p("Sri Lanka's flow is more skilled. Of 310,915 departures in 2025, 76.2 per cent were in "
                 "skilled categories."),
               src("Sources:", ("Bangladesh Bureau of Statistics, Statistical Pocketbook 2025, table reproduced by Labour Booking",
                                "https://labourbooking.com/insights/bangladesh-migrant-worker-statistics.html"),
                   ("Pakistan Economic Survey 2025-26",
                    "https://finance.gov.pk/survey/chapter_26/12_Population.pdf"),
                   ("Central Bank of Sri Lanka",
                    "https://www.cbsl.gov.lk/sites/default/files/cbslweb_documents/statistics/workers_remittances_and_labour_migration_bulletin_2025_q4_e.pdf"))],
              "a32")),

    slide("Recruitment chain", "A worker's payment passes through several hands before departure",
          {"t": "flow", "steps": ["Employer<br>issues demand", "Agent abroad<br>sells the visa",
                                  "Licensed agency<br>in the capital", "Local broker<br>in the village",
                                  "Worker pays<br>and borrows"]},
          two([p("In Bangladesh most licensed agencies recruit through informal agents called dalals. The deal is made by word of mouth, and payments are made without a receipt."),
               p("Of the Bangladeshi workers surveyed in 2020, 77.6 per cent had borrowed to pay. Their lenders included relatives, NGOs and moneylenders.")],
              [term("Recruitment cost indicator (SDG 10.7.1)",
                    "The total a worker paid to get the job, divided by monthly earnings in the first job "
                    "abroad. The result is a number of months of pay."),
               box("cyan", "The ILO's principle of fair recruitment is that workers are not charged any recruitment fee or related cost, directly or indirectly.")]),
          src("Sources:", BDCMS, ("ILO, General principles for fair recruitment, 2019",
                              "https://www.ilo.org/publications/general-principles-and-operational-guidelines-fair-recruitment-and"))),

    slide("What workers paid", "Pakistani workers going to Saudi Arabia paid over ten months' wages",
          two([bars("mgCost", "Recruitment cost in months of earnings, 2015-16",
                    ["Pakistan to Saudi Arabia", "India to Saudi Arabia", "Nepal to Saudi Arabia", "Nepal to Qatar",
                     "India to Qatar", "Philippines to Saudi Arabia"],
                    [("Months", [10.5, 4.5, 3.8, 2.9, 1.9, 0.7], [AMBER, SKY, SKY, SKY, SKY, GREEN])],
                    "KNOMAD and ILO surveys, 2015-16, in Migration to the Gulf, 2018")],
              [p("Most surveys asked returning workers what they had paid. In Nepal families answered, and the two samples were small (97 and 89). A Pakistani worker paid US$4,460 "
                 "on average to reach Saudi Arabia, an Indian worker US$1,386 and a Nepali worker US$769."),
               p("Filipino workers paid US$309, less than one month's earnings."),
               box("amber", "The destination is the same for the first three, so the gap points to how recruitment is organised in each home country and what each group earns."),
               src("Source:", ("Gulf Labour Markets and Migration, chapter 11, 2018",
                               "https://gulfmigration.grc.net/media/pubs/book/grm2017book_chapter/Volume%20-%20Migration%20to%20Gulf%20-%20Chapter%2011.pdf"))],
              "a32")),

    slide("Bangladesh", "Bangladeshi workers needed 17.6 months to earn back what they had paid",
          table(["Group", "Average cost (taka)", "Months of earnings"],
                ["All workers", "416,789", "17.6"],
                ["Men", "471,668", "19.1"],
                ["Women", "100,102", "5.6"],
                ["To Saudi Arabia", "436,366", "19.7"],
                ["To Malaysia", "404,448", "16.9"],
                ["To Singapore", "574,241", "15.1"]),
          two([p("The survey covered 8,000 households of workers who left between 2015 and 2018. Average monthly earnings were "
                 "23,693 taka. Skilled workers needed 14.5 months and unskilled workers 20.2.")],
              [box("amber", "Most of the women, 83.8 per cent, went as domestic workers, and that recruitment often costs the worker little or nothing. A low cost says nothing about conditions in the job."),
               src("Source:", BDCMS)]), size=""),

    slide("Nepal", "Nepal capped fees in 2015, and returned workers report paying over three months' wages",
          two([p("In July 2015 Nepal announced a free visa and free ticket policy for seven destinations. "
                 "An agency could charge a worker at most 10,000 rupees."),
               stats(("178,922", "rupees paid on average for a first job abroad", "amber"),
                     ("3.3", "months of earnings, on average", "cyan"))],
              [bl("Workers who used unregistered brokers paid 4.8 months of earnings.",
                  "Half of the workers had paid 166,000 rupees or less.",
                  "The median cost was 3.9 months of earnings for women and 3.8 for men.",
                  "The survey met workers in 2023 who had returned. Some may have left before the cap."),
               box("amber", "In December 2026 Nepal's labour minister said the government was preparing to "
                   "abolish the policy and to amend 67 provisions. Check the position before you use it."),
               src("Sources:", NPCOST, ("ILO profile of the policy, 2021", "https://www.ilo.org/media/383386/download"),
                   ("Spotlight Nepal, 5 December 2026",
                    "https://www.spotlightnepal.com/2026/12/05/free-visa-and-ticket-provision-be-abolished"))]),
          p("The average total was almost 18 times the cap of 10,000 rupees. The two are not "
              "the same item, because the total includes travel, documents, loans and brokers as "
              "well as the agency's fee. It shows how much of the cost lies outside the part that "
              "the rule controls.")),

    slide("Kafala", "Under kafala, a worker's right to stay depends on one employer",
          two([term("Kafala",
                    "A sponsorship system in Gulf and some other Arab states. The employer sponsors the "
                    "worker's entry and residence, and in its older form had to consent before the worker "
                    "changed jobs or left the country."),
               p("The system makes complaint costly. A worker who leaves an abusive employer can lose the "
                 "legal right to remain.")],
              [panel("green", "Qatar's reforms",
                     "Law 19 of 2020 removed the need for the employer's certificate before a change of job. "
                     "Law 17 of 2020 set a minimum wage of 1,000 riyals a month for every nationality and "
                     "sector, domestic work included."),
               box("amber", "The minimum wage has not been raised since it took effect in 2021, according to "
                   "Amnesty International in December 2026."),
               src("Sources:", ("ILO on the reforms in Qatar",
                                "https://www.ilo.org/resource/article/dismantling-kafala-system-and-introducing-minimum-wage-mark-new-era-qatar"),
                   ("Amnesty International, 7 December 2026",
                    "https://www.amnesty.org/en/wp-content/uploads/2026/12/MDE2217482026ENGLISH.pdf"))]),
          p("A change in the law and a change in practice are different things. Ask returned "
              "workers whether they tried to change employer, how long it took and what they were "
              "asked to pay.")),

    slide("Saudi Arabia", "Saudi reforms leave out domestic and farm workers",
          table(["Date", "Event"],
                ["March 2021", "The Labour Reform Initiative lets workers in the private sector change jobs and "
                 "leave the country without the employer's consent, subject to conditions"],
                ["November 2025", "An ILO Governing Body paper records a complaint that domestic and "
                 "agricultural workers remain outside the reform"],
                ["April 2026", "UN human rights experts urge Saudi Arabia to end the kafala system"],
                ["November 2026", "The ILO complaint is closed with a five-year cooperation framework"]),
          two([p("The complaint put the number of excluded workers at 3.6 million. This figure is an "
                 "allegation in the complaint.")],
              [box("amber", "Many South Asian women in the Gulf work in private homes, so the exclusion "
                   "covers them. A briefing before departure should say which law applies to each job."),
               src("Sources:", ("World Bank, August 2026",
                                "https://documents1.worldbank.org/curated/en/099082426125511030/pdf/P179647-22c56640-e898-482d-9b96-166274a2303e.pdf"),
                   ("OHCHR, 29 April 2026",
                    "https://www.ohchr.org/en/press-releases/2026/04/un-experts-urge-saudi-arabia-end-kafala-system-amidst-world-cup-preparations"))])),

    slide("Malaysia", "Recruitment to Malaysia has risen and collapsed more than once",
          two([bars("mgMalay", "Bangladeshi workers leaving for Malaysia",
                    ["2023", "2025"], [("Workers", [351683, 3066], [SKY, AMBER])],
                    "Bangladesh Bureau of Statistics, Statistical Pocketbook 2025", horizontal=False)],
              [p("The number of Bangladeshi workers going to Malaysia fell from 351,683 in 2023 to 3,066 "
                 "in 2025."),
               p("Recruitment also stopped in 2009, after complaints about fraud. In 2013 the two governments agreed to recruit directly and chose workers by lottery. A worker paid about US$520, against about US$4,500 through private agencies. About 10,000 went."),
               box("cyan", "The lottery also made a strong evaluation possible, because chance decided who "
                   "went. Section 12 gives the results."),
               src("Sources:", ("RMMRU, Labour Migration from Bangladesh 2023",
                                "https://www.rmmru.org/newsite/wp-content/uploads/2024/07/Trends-Report-2023.pdf"),
                   ("Bangladesh Bureau of Statistics, Statistical Pocketbook 2025, table reproduced by Labour Booking",
                                "https://labourbooking.com/insights/bangladesh-migrant-worker-statistics.html"),
                   ("World Bank, Towards Safer and More Productive Migration for South Asia, 2020",
                    "https://documents1.worldbank.org/curated/en/903161585816440273/pdf/Towards-Safer-and-More-Productive-Migration-for-South-Asia.pdf"), LOTTERY)],
              "a23")),

    # ===================== 8 =====================
    div("08", "Eight", "Remittances"),

    slide("Amounts", "South Asian households received about US$248 billion from abroad in 2025",
          two([bars("mgRem", "Remittances received, 2025 (US$ billion)",
                    ["India", "Pakistan", "Bangladesh", "Nepal", "Sri Lanka", "Bhutan"],
                    [("US$ billion", [150.7, 40.5, 33.9, 14.7, 8.3, 0.25], SKY)],
                    "World Bank, World Development Indicators, December 2026")],
              [p("India received US$150.7 billion in 2025, the most in the region, and US$83.3 billion in 2019."),
               p("Sri Lanka's inflow fell to US$3.8 billion in 2022, during its economic crisis, and rose to US$8.3 "
                 "billion in 2025. "),
               box("amber", "The series records money sent through banks and licensed firms. Hundi and cash "
                   "carried by hand are mostly missing. Afghanistan's last figure is for 2020."),
               src("Source:", WDI)], "a32")),

    slide("Dependence", "Remittances equal almost a third of Nepal's economy",
          two([bars("mgGdp", "Remittances as % of GDP, 2025",
                    ["Nepal", "Pakistan", "Sri Lanka", "Bangladesh", "Bhutan", "India", "Maldives"],
                    [("% of GDP", [32.3, 9.9, 7.6, 7.4, 6.9, 3.9, 0.1], GREEN)],
                    "World Bank, World Development Indicators, December 2026")],
              [p("India receives the most money and is among the least dependent on it. Nepal receives a tenth "
                 "as much, and the inflow equals 32.3 per cent of its GDP."),
               p("Nepal's ratio was 26.0 per cent in 2024."),
               box("cyan", "Remittances are not part of GDP. The ratio compares the size of two flows and "
                   "helps to judge exposure to a shock abroad."),
               p("See <a href='/by-the-numbers/nepal-remittances.html'>Nepal's remittances by the numbers</a>."),
               src("Source:", WDI)], "a32")),

    slide("Comparison", "In most of the region, remittances exceed foreign investment and aid together",
          table(["US$ billion", "Remittances, 2025", "FDI, 2025", "Official aid, 2023"],
                ["India", "150.71", "40.79", "2.38"],
                ["Pakistan", "40.48", "1.85", "3.96"],
                ["Bangladesh", "33.88", "1.80", "5.68"],
                ["Nepal", "14.70", "0.04", "1.17"],
                ["Sri Lanka", "8.31", "1.04", "0.83"],
                ["Bhutan", "0.25", "0.11", "0.16"],
                ["Maldives", "0.01", "0.86", "0.20"]),
          two([p("FDI is foreign direct investment. In Nepal the remittance inflow was about twelve times aid and investment combined. Bhutan and the Maldives are the exceptions.")],
              [box("amber", "The three flows do different things. Remittances are private income that each family spends as it chooses. They do not pay for public services in the way that aid does."),
               src("Source:", WDI)]), size=""),

    slide("India's sources", "The United States is the largest single source of money sent to India",
          two([bars("mgIndSrc", "Share of remittances to India by source (%)",
                    ["United States", "UAE", "United Kingdom", "Saudi Arabia", "Singapore"],
                    [("2020-21", [23.4, 18.0, 6.8, 5.1, 2.4], PALE), ("2023-24", [27.7, 19.2, 10.8, 6.7, 6.6], SKY)],
                    "Reserve Bank of India, Remittances Survey, March 2025", horizontal=False)],
              [p("The United States was the largest single source in 2023-24, with 27.7 per cent. This "
                 "reflects skilled migrants in high-wage jobs."),
               p("Maharashtra received 20.5 per cent of the money and Kerala 19.7 per cent. Uttar Pradesh "
                 "received 3.0 per cent and Bihar 1.3 per cent."),
               box("amber", "Bihar and Uttar Pradesh send many workers to other states. That money moves "
                   "inside India and appears in no remittance statistic."),
               src("Source:", ("RBI Bulletin, March 2025",
                               "https://www.rbi.org.in/Scripts/BS_ViewBulletin.aspx?Id=23260"))], "a32")),

    slide("Cost of sending", "Sending US$200 to South Asia cost 5.3 per cent in 2025",
          stats(("5.30%", "average cost of sending US$200 to South Asia, July to September 2025", "amber"),
                ("8.46%", "average cost for Sub-Saharan Africa", "cyan"),
                ("3%", "target in the Sustainable Development Goals", "green")),
          two([p("On US$200, 5.30 per cent is US$10.60. At the target of 3 per cent it would be US$6.00. A worker "
                 "who sends US$200 each month would save US$55.20 a year."),
               p("The cost has two parts. One is the fee. The other is the gap between the exchange rate "
                 "offered and the market rate, which is easy to miss.")],
              [bl("Compare the amount received in local currency, which includes both parts.",
                  "Check the price at two or more providers, since they differ.",
                  "Advice before departure should include opening a bank or mobile account for the family.",
                  color="green"),
               src("Source:", ("World Bank, Remittance Prices Worldwide, issue 54, third quarter of 2025",
                               "https://remittanceprices.worldbank.org/sites/default/files/2026-04/RPW_main_report_and_annex_Q325.pdf"))])),

    slide("Poverty in Nepal", "Studies credit migration and the money it brings with a fifth to two fifths of the fall in poverty in Nepal",
          table(["Study", "Period", "Share of the fall in poverty"],
                ["Lokshin and others, 2010", "1995 to 2004", "One fifth, from migration for work"],
                ["Tiwari, 2016", "1995 to 2010", "27%, from remittances"],
                ["Shrestha, 2017", "2001 to 2011", "40%, from migration to the Gulf and Malaysia"],
                ["World Bank, 2024", "2011 to 2023", "About a third, directly from remittances"]),
          two([p("On the poverty line of 2010/11, poverty in Nepal fell from 25.2 per cent to 3.6 per cent by 2022/23. "
                 "On the new and higher line it was 20.3 per cent.")],
              [box("amber", "The answers differ because the periods and methods differ. A simple method takes "
                   "remittances away and counts the poor. A better one also asks what the migrant would "
                   "have earned at home."),
               src("Sources:", ("World Bank, Nepal Country Economic Memorandum, 2025",
                                "https://documents1.worldbank.org/curated/en/099032125103030263/pdf/P179761-430153ad-672c-4418-89c5-ef3740c65113.pdf"),
                   ("Nepal Development Update, April 2024",
                    "https://documents1.worldbank.org/curated/en/099040124010511219/pdf/P500910-408e8a6c-9fda-439d-aa2d-d52cd32db742.pdf"),
                   ("Data Note on Nepal", "/DataNotes/did-remittances-cut-poverty-in-nepal.html"))])),

    slide("Who receives", "Remittances reach many households in Nepal and a few in Kerala",
          two([bars("mgNLSS", "Households receiving remittances, Nepal (%)",
                    ["1995/96", "2003/04", "2010/11", "2022/23"], [("% of households", [23.4, 31.9, 55.8, 76.8], GREEN)],
                    "Nepal Living Standards Survey IV, 2024", horizontal=False, top=100)],
              [p("In Nepal the count includes money from relatives inside the country, which made up 29.3 per cent "
                 "of the amount. India supplied 21.3 per cent."),
               p("In Kerala, remittances rose from 851 billion rupees in 2018 to 2,169 billion in 2023, while "
                 "the share of households receiving them fell from 16 to 12 per cent."),
               box("amber", "A larger total can reach fewer homes. Ask how many households receive money and "
                   "from which income groups."),
               src("Sources:", ("Nepal NSO, June 2024",
                                "https://giwmscdnone.gov.np/media/app/public/36/posts/1719375782_27.pdf"),
                   ("Kerala Migration Survey 2023",
                    "https://iimad.org/wp-content/uploads/2024/06/KMS-2023-Report.pdf"),
                   ("Indian Express, 14 June 2024", "https://indianexpress.com/article/india/more-students-women-emigrating-from-kerala-migration-survey-reveals-9392144"))], "a32")),

    # ===================== 9 =====================
    div("09", "Nine", "Families left behind"),

    slide("Channels", "Migration changes a family through money, time and who decides",
          two([panel("cyan", "Money", "Remittances can pay for food, fees and medicine. The effect depends on how "
                     "much arrives, how regularly, and how much goes to repay the recruitment loan."),
               panel("green", "Time and care", "One adult is missing. A grandparent, an older daughter or the "
                     "remaining parent takes over the work.")],
              [panel("amber", "Decisions", "A wife may gain control of spending and travel. She may also come "
                     "under closer watch by in-laws."),
               panel("indigo", "Expectations", "Children who expect to migrate may see less value in finishing "
                     "school, or more value if the jobs abroad need certificates.")]),
          box("amber", "These effects pull in different directions. The net result has to be measured, and it "
              "differs by which parent leaves, by country and by the size of the debt.")),

    slide("Schooling", "The effect on schooling depends on the country and on which parent leaves",
          table(["Place and study", "Result for children"],
                ["Rural Pakistan, Mansuri, 2006",
                 "Girls' enrolment rose from 35% to 54% and boys' from 73% to 78%. Children worked less"],
                ["Sri Lanka, 2016, data from 1999-2000", "No average effect. Schooling was worse when the mother left and the father "
                 "stayed, and better when the father left"],
                ["Nepal, 2016", "Money from abroad had no measurable effect on schooling or child labour, although families spent more on school"]),
          two([p("In Pakistan the gain was 19 percentage points for girls and 5 for boys.")],
              [box("amber", "Families that send a migrant differ from families that do not. Each study uses a "
                   "method to deal with this, and a simple comparison of averages would mislead."),
               src("Sources:", ("World Bank Working Paper 3945, 2006",
                                "https://documents1.worldbank.org/curated/en/105331468285045459/pdf/wps3945.pdf"),
                   ("International Journal of Educational Development, 2016",
                    "https://www.sciencedirect.com/science/article/pii/S0738059315300092"),
                   ("Journal of Development Studies, 2016",
                    "https://www.tandfonline.com/doi/full/10.1080/00220388.2015.1107045"))]),
          p("The Sri Lankan average of zero hides two opposite effects. A study that does not "
              "separate mothers from fathers would report that migration makes no difference to "
              "schooling.")),

    slide("Children's health", "Reviews find worse mental health, and most of their evidence is from China",
          two([p("A review in The Lancet in 2018 covered 111 studies and 264,967 children in poorer countries. "
                 "Children of migrants had higher risks than other children."),
               table(["Outcome", "Relative risk"],
                     ["Anxiety", "1.85"], ["Depression", "1.52"], ["Wasting", "1.13"], ["Stunting", "1.12"]),
               src("Source:", ("The Lancet, December 2018",
                               "https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(18)32558-3/fulltext"))],
              [box("amber", "Of the 111 studies, 91 were done in China, where internal migration separates "
                   "families under different rules. Use the result in South Asia with care."),
               bl("In Nepal, a study of 5,310 young children found no difference in nutrition or care "
                  "seeking.",
                  "In Bangladesh, a study of 23,402 children under five found no difference in nutrition after "
                  "adjusting for background."),
               src("Sources:", ("Public Health, 2020 (Nepal)",
                                "https://www.sciencedirect.com/science/article/pii/S0033350620302870"),
                   ("Public Health Nutrition, 2019 (Bangladesh)",
                    "https://www.cambridge.org/core/journals/public-health-nutrition/article/does-parental-migration-have-any-impact-on-nutritional-disorders-among-leftbehind-children-in-bangladesh/5E04BE3EC714ABE24B7F10B5D128AE91"))])),

    slide("Wives", "Wives of migrants have more say and carry more work",
          stats(("62.6", "hours of unpaid work a week, wives of migrants, Nepal", "amber"),
                ("54.3", "hours a week, other wives", "cyan")),
          two([p("The Nepal study interviewed women in 373 households in three districts. Wives of migrants "
                 "had more say in decisions and travelled more freely. They also reported about eight more "
                 "unpaid hours each week. The study asked each woman once, so it compares two groups of wives."),
               src("Source:", ("Social Sciences, 2023", "https://www.mdpi.com/2076-0760/12/2/80"))],
              [bl("In India, a national study of 19,737 women found that wives of migrants rated their own "
                  "health lower. Households that received little money explained part of the gap.",
                  "In Kerala, a 2025 study found that wives of migrants were less likely to be in the labour force."),
               src("Sources:", ("Social Science and Medicine, 2021",
                                "https://www.sciencedirect.com/science/article/pii/S0277953621003142"),
                   ("Journal of International Migration and Integration, 2025",
                    "https://link.springer.com/article/10.1007/s12134-025-01320-7"))]),
          box("green", "Ask about decisions and hours of work in the same interview. A project that "
              "reports only on decisions would describe the first difference and miss the second.")),

    slide("For programmes", "Families need regular money, support with care and someone to call",
          table(["Problem", "What a programme can do", "What to measure"],
                ["Money arrives late or irregularly", "Set up an account in the wife's name before departure",
                 "Months in the year with a transfer"],
                ["The recruitment loan absorbs the first year", "Offer lower-cost loans through a bank or cooperative",
                 "Months until the loan is cleared"],
                ["One adult carries all the care", "Extend childcare hours and link carers to groups",
                 "Hours of unpaid work"],
                ["Children are distressed", "Train teachers to notice and refer", "Attendance and a short screening tool"],
                ["No news from the migrant", "Give the family the embassy and helpline numbers",
                 "Families who can name a contact"]),
          box("cyan", "Interview the family member who stayed as well as the migrant. Their accounts of money "
              "sent and received often differ.")),

    # ===================== 10 =====================
    div("10", "Ten", "Refugees, displacement and climate"),

    slide("Terms", "Refugee status is a legal category, and few South Asian states recognise it",
          two([term("Refugee", "A person outside their country who cannot return because of a well-founded fear of "
                    "persecution on grounds listed in the 1951 Refugee Convention."),
               term("Internally displaced person", "A person forced to leave home by conflict or disaster who "
                    "remains inside the country."),
               p("Refugee law does not cover people displaced across a border only by a flood or a drought.")],
              [bl("Afghanistan joined the 1951 Convention in 2005. It is the only state in the region that "
                  "is a party.",
                  "Bangladesh, Bhutan, India, the Maldives, Nepal, Pakistan and Sri Lanka are not parties.",
                  "Iran, which hosts many Afghans, joined in 1976 with reservations."),
               box("amber", "Where a state is not a party, treatment rests on executive orders and court "
                   "decisions, which can change quickly."),
               src("Source:", RIMAP)])),

    slide("Numbers", "Bangladesh and Pakistan host over 2.3 million refugees between them",
          two([bars("mgRef", "Refugees by country of asylum, 2025 (thousands)",
                    ["Bangladesh", "Pakistan", "India", "Afghanistan", "Nepal"],
                    [("Thousands", [1178.0, 1159.0, 238.6, 20.9, 19.6], GREEN)],
                    "UNHCR data in World Development Indicators, December 2026")],
              [p("Bangladesh's number is almost entirely Rohingya people from Myanmar. Pakistan's is almost "
                 "entirely Afghan, and it fell from 1.99 million in 2023."),
               p("The number of refugees from Afghanistan in all countries fell from 5.8 million in 2024 to 2.7 "
                 "million in 2025, as Iran and Pakistan returned people in large numbers."),
               p("UNHCR counted 89,507 Sri Lankans and 63,167 Tibetans among those in India in April 2026."),
               src("Source:", ("World Development Indicators, SM.POP.RHCR.EA",
                               "https://data.worldbank.org/indicator/SM.POP.RHCR.EA"))], "a32")),

    slide("Rohingya", "The Rohingya population in Bangladesh has grown to 1.2 million",
          stats(("1,209,811", "Rohingya refugees in Bangladesh, 30 November 2026", "cyan"),
                ("155,869", "of them recent arrivals", "amber"),
                ("72%", "of the 2026 appeal funded by 1 December", "green")),
          two([p("About 1.18 million people live in camps in Cox's Bazar and 32,946 on the island of Bhasan "
                 "Char. The number was 899,349 at the end of 2018."),
               p("The 2026 response plan asked for US$710.5 million, down from US$934.5 million in 2025.")],
              [bl("The 2026 plan aims to reach up to 1.56 million people, including Bangladeshis who live near the camps.",
                  "The appeal shrank by about a quarter in one year while the number of refugees rose."),
               box("amber", "Plan for a population that will probably still be there next year. Return needs safety "
                   "in Myanmar, which no programme in Bangladesh can provide."),
               src("Sources:", ("UNHCR data portal, Bangladesh", "https://data.unhcr.org/en/country/bgd"),
                   ("OCHA Financial Tracking Service", "https://fts.unocha.org/countries/19/summary/2026"))])),

    slide("Afghans", "About 6.5 million Afghans returned from Iran and Pakistan in three years",
          two([bars("mgAfg", "Returns from Pakistan to Afghanistan (thousands)",
                    ["Sep to Dec 2023", "2024", "2025", "To 5 Dec 2026"],
                    [("Thousands", [490.9, 315.1, 1125.9, 846.0], AMBER)],
                    "UNHCR and IOM flash update 123, December 2026", horizontal=False)],
              [p("Between 15 September 2023 and 31 August 2026, IOM counted 6,473,978 returns from both "
                 "countries. In 2025 alone about 2.9 million people returned, 1.9 million of them from Iran."),
               p("Pakistan's Proof of Registration cards, held by about 1.4 million Afghans, expired on 30 June "
                 "2025. Holders were included in the return plan from that summer."),
               box("amber", "UNHCR reports that in 2025 one million Afghans returned from Pakistan in adverse circumstances or were deported."),
               src("Sources:", ("UNHCR data portal, Afghanistan", "https://data.unhcr.org/en/country/afg"),
                   ("UNHCR, 24 February 2026", "https://data.unhcr.org/en/documents/download/121254"))], "a32")),

    slide("Long exiles", "Two older refugee groups followed very different paths",
          two([panel("cyan", "Sri Lankan Tamils in India",
                     "On 1 June 2025, 57,118 people lived in 105 camps and 32,772 lived outside them. By 31 August 2026 the number in camps was 56,589."),
               src("Sources: Ministry of Home Affairs, Annual Report 2024-25;", ("The Hindu, 25 December 2026", "https://www.thehindu.com/news/national/tamil-nadu/no-provision-for-sri-lankan-tamil-refugees-in-tn-to-acquire-indian-citizenship-foreign-secretary-tells-parliamentary-panel/article71856109.ece"))],
              [panel("green", "Bhutanese in Nepal",
                     "Nepal hosted over 120,000 refugees from Bhutan. Between 2007 and 2016 about 113,500 were resettled in "
                     "eight countries. In 2024, 6,365 remained in Nepal."),
               src("Source:", ("UNHCR submission on Bhutan, 2024",
                               "https://www.refworld.org/sites/default/files/2024-11/bhutan_unhcr_submission_for_upr_47th_session.pdf"))]),
          table(["Lasting solution", "What it requires"],
                ["Return", "Safety at home and the agreement of the home state"],
                ["Local integration", "Legal residence or citizenship from the host state"],
                ["Resettlement", "A third country that will admit people, as eight did for the Bhutanese"])),

    slide("Disasters", "Disasters caused 4.6 million displacements in South Asia in 2025",
          two([bars("mgDis", "New internal displacements by disasters, 2025 (thousands)",
                    ["Pakistan", "India", "Sri Lanka", "Afghanistan", "Bangladesh"],
                    [("Thousands", [3045, 672, 564, 253, 105], SKY)],
                    "IDMC, Global Report on Internal Displacement 2026")],
              [p("Conflict caused a further 548,000. Pakistan had the most displacement from both causes."),
               p("The regional number was 9.2 million in 2024. It rises and falls with the monsoon and with "
                 "cyclones, so one year shows no trend."),
               box("amber", "The unit is a movement. A person evacuated twice is counted twice. Many of "
                   "these are evacuations made before a storm, which save lives."),
               src("Source:", IDMC)], "a32")),

    slide("Climate evidence", "Crop failure, heat and salt moved people more than floods in three studies",
          table(["Study", "Place", "What raised migration", "What had little effect"],
                ["Gray and Mueller, 2012", "Rural Bangladesh, 1,700 households over 15 years", "Crop failure", "Flooding"],
                ["Mueller, Gray and Kosec, 2014", "Rural Pakistan, 1991 to 2012", "Heat stress, for men", "Flooding"],
                ["Chen and Mueller, 2018", "Coastal Bangladesh", "Salt in the soil, for moves within the country. It lowered migration abroad", "Inundation"]),
          two([p("The three studies measured different hazards with different data, and all three found weak effects of flooding. In the first, moderate floods raised short local moves. Damage to crops and soil had stronger effects.")],
              [box("amber", "In Bangladesh, the households hit directly by crop failure were less likely to move "
                   "than their neighbours. Moving costs money that they had lost."),
               src("Sources:", ("PNAS, 2012", "https://pnas.org/content/109/16/6000"),
                   ("Nature Climate Change, 2014", "https://www.nature.com/articles/nclimate2103"),
                   ("Nature Climate Change, 2018", "https://www.nature.com/articles/s41558-018-0313-8"),
                   ("Deep Dive on climate migration", "/DeepDives/climate-migration-south-asia.html"))])),

    slide("Staying and projecting", "Some people cannot leave, and projections depend on policy",
          two([bars("mgGround", "Projected internal climate migrants, South Asia, by 2050 (millions)",
                    ["Pessimistic", "More inclusive development", "More climate-friendly"],
                    [("Average, millions", [35.7, 21.1, 16.9], [AMBER, SKY, GREEN])],
                    "World Bank, Groundswell, South Asia note, 2018", horizontal=False)],
              [p("Groundswell gives scenarios. It does not forecast. The number in the pessimistic case is "
                 "twice the number in the climate-friendly case."),
               p("A study along the Jamuna in Bangladesh followed 1,515 household heads. Among those who stayed, "
                 "82 per cent had chosen to, 13 per cent wanted to leave and could not, and 5 per cent were "
                 "resigned to staying."),
               p("Households that reported erosion were 7.9 points more likely to be stuck. The link was no longer statistically significant once the authors controlled for differences between households and villages."),
               src("Sources:", ("World Bank, 2018",
                                "https://documents1.worldbank.org/curated/en/401511522303177090/pdf/124722-BRI-PUBLIC-NEWSERIES-Groundswell-note-PN2.pdf"),
                   ("Regional Environmental Change, 2025",
                    "https://link.springer.com/article/10.1007/s10113-025-02452-3"))], "a32")),

    # ===================== 11 =====================
    div("11", "Eleven", "Rights, law and portability"),

    slide("India's change of law", "India replaced its 1979 migrant workers' law in November 2025",
          {"t": "flow", "steps": ["1979<br>Inter-State Migrant Workmen Act", "2020<br>Four labour codes passed",
                                  "21 November 2025<br>Codes brought into force", "8 May 2026<br>Central rules notified"]},
          two([p("The 1979 Act covered workers recruited by a contractor in one state for work in "
                 "another. The Occupational Safety, Health and Working Conditions Code, 2020, repeals it."),
               p("The Code's definition also covers a worker who travelled alone and found a job in another "
                 "state.")],
              [bl("The worker must earn no more than 18,000 rupees a month.",
                  "The chapter applies to establishments with ten or more inter-state migrant workers.",
                  "Movement inside one state is outside the definition.", color="red"),
               src("Sources:", CODE, ("PRS review of the 2026 rules",
                                      "https://prsindia.org/files/bills_acts/bills_parliament/2026/Review_Occupational_Safety_Rules_2026.pdf"))]),
          box("amber", "Older manuals, court orders and training material still cite the 1979 Act. Check "
              "the date of any guidance you use, and check whether your state has notified rules "
              "under the Code.")),

    slide("What the Code gives", "The Code gives inter-state workers six specific entitlements",
          table(["Section", "Entitlement"],
                ["21", "Registration on a portal by self-declaration and Aadhaar"],
                ["60", "Suitable working conditions, and a report to both states after a fatal accident or serious injury"],
                ["61", "A yearly lump sum for travel home. The central rules require 180 days of work in "
                 "the preceding 12 months and cover second-class sleeper train fare or a bus fare"],
                ["62", "Schemes so that rations can be drawn in either state, and construction workers' benefits "
                 "can move with them"],
                ["63", "A toll-free helpline, which the government may set up"],
                ["65", "Debt to the contractor or employer ends when the employment is completed"]),
          two([box("amber", "Sections 62 and 63 depend on schemes that governments still have to frame. Ask "
                   "whether your state has notified its own rules.")],
              [src("Sources:", CODE, ("Lok Sabha Question 193, 21 December 2026",
                                      "https://sansad.in/getFile/lsapps/loksabhaquestions/annex/189/AU193_bz7yNJ.pdf?source=lsapps"))])),

    slide("Ration portability", "Rations can move across India, and few are drawn outside the home state",
          two([bars("mgOnorc", "Portable ration transactions on the national dashboard (%)",
                    ["In another shop, same state", "In another state"], [("% of portable transactions", [97.4, 2.6], [SKY, AMBER])],
                    "IMPDS dashboard, Department of Food, read 28 December 2026", top=100)],
              [p("One Nation One Ration Card covers all 36 states and union territories. A cardholder can buy "
                 "grain at any ration shop after a fingerprint or iris check."),
               p("The dashboard showed 35.5 million portable transactions in its reporting month. Only 919,000 "
                 "were in another state, and Delhi had 577,000 of those."),
               box("amber", "Headline totals of ONORC transactions mix the two kinds. For migrants, ask for "
                   "the inter-state number."),
               src("Sources:", ("IMPDS", "https://impds.nic.in/sale"),
                   ("Rajya Sabha Question 206, 22 December 2026",
                    "https://sansad.in/getFile/annex/272/AU206_UsgG9f.pdf?source=pqars"))], "a32")),

    slide("Registration", "India has registered 318 million unorganised workers since 2021",
          stats(("317.8 million", "workers on e-Shram, 14 July 2026", "cyan"),
                ("54%", "of them are women", "amber"),
                ("84.6 million", "registered in Uttar Pradesh", "green")),
          two([p("The Supreme Court ordered registration to be finished by the end of 2021, in its judgment of 29 June "
                 "2021 on migrant workers. It also ordered states to run dry ration schemes, to join ration "
                 "portability by 31 July 2021 and to register establishments and contractors.")],
              [box("amber", "Registration gives a worker a number. It is useful when a scheme uses the number "
                   "to deliver something. Count benefits received as well as cards issued."),
               src("Sources:", ("Lok Sabha Question 3, 20 July 2026",
                                "https://sansad.in/getFile/lsapps/loksabhaquestions/annex/188/AU3_UiQpso.pdf?source=lsapps"),
                   ("Supreme Court of India, 29 June 2021",
                    "https://api.sci.gov.in/supremecourt/2020/11706/11706_2020_36_1501_28166_Order_29-Jun-2021.pdf"))]),
          p("e-Shram was launched on 26 August 2021. Uttar Pradesh, Bihar with 32.5 million and "
              "West Bengal with 26.7 million have the most registered workers, and all three send "
              "many workers to other states.")),

    slide("Laws on going abroad", "Each sending country licenses recruiters under its own law",
          table(["Country", "Main law", "Position at the end of 2026"],
                ["India", "Emigration Act, 1983", "In force. A draft bill to replace it had not been "
                 "introduced in Parliament by 24 December 2026"],
                ["Bangladesh", "Overseas Employment and Migrants Act, 2013", "Amended in 2023, with a further "
                 "ordinance in 2024"],
                ["Nepal", "Foreign Employment Act, 2007", "Amendments under preparation, December 2026"],
                ["Pakistan", "Emigration Ordinance, 1979", "In force, with a new national policy approved in 2026"]),
          two([p("India's Act shows the usual design. A recruiting agent needs a certificate (section 10), a foreign employer must hire through an agent or a permit (section 16), and the worker needs emigration clearance (section 22).")],
              [box("amber", "Licensing reaches the agency in the capital. The informal agent in the village is outside the licence."),
               src("Sources:", ("Rajya Sabha Question 578, December 2026",
                                "https://sansad.in/getFile/annex/272/AU578_ma4ATf.pdf?source=pqars"),
                   ("ILO NATLEX, Bangladesh",
                    "https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=95796"),
                   ("Pakistan Emigration Ordinance", "https://beoe.gov.pk/files/legal-framework/ordinance.pdf"))])),

    slide("Treaties", "Two of the eight countries have joined the UN convention on migrant workers",
          table(["Convention", "South Asian parties"],
                ["UN Convention on Migrant Workers and their Families, 1990",
                 "Sri Lanka (acceded 1996) and Bangladesh (ratified 2011)"],
                ["ILO C97, Migration for Employment, 1949", "None"],
                ["ILO C143, Migrant Workers, 1975", "None"],
                ["ILO C189, Domestic Workers, 2011", "None"],
                ["ILO C190, Violence and Harassment, 2019",
                 "Bangladesh (ratified November 2025) and Sri Lanka (ratified April 2026)"],
                ["1951 Refugee Convention", "Afghanistan (2005)"]),
          two([p("Sending countries ask for better treatment of their workers abroad. Their case is weaker "
                 "when they have not accepted the same duties toward migrants at home.")],
              [src("Sources:", UNTC, ("IMR ratification tracker, October 2026",
                                      "https://theimr.org/ratifications/data/ratifications.csv"),
                   ("ILO on Sri Lanka and C190",
                    "https://www.ilo.org/resource/news/sri-lanka-ratifies-ilo-convention-violence-and-harassment"),
                   RIMAP)])),

    slide("Using a treaty", "Ratification is the start of the work",
          two([{"t": "flow", "steps": ["Sign", "Ratify", "Enters into force", "Domestic law", "Reporting"]},
               p("Bangladesh ratified ILO Convention 190 on 20 November 2025, the first country in South "
                 "Asia to do so. It took effect there on 20 November 2026."),
               p("Sri Lanka ratified on 16 April 2026, and the convention will bind it twelve months later.")],
              [panel("green", "How practitioners use a ratified treaty",
                     "Cite the article in comments on a draft law. Ask for the government's report to the "
                     "supervising committee. Send the committee evidence from field work. Use its published "
                     "comments with officials and donors."),
               box("cyan", "In a country that has not ratified, national law is the stronger ground. The Indian "
                   "Code, for example, can be enforced by an inspector."),
               src("Sources:", ("ILO, November 2025 and April 2026",
                                "https://www.ilo.org/resource/news/sri-lanka-ratifies-ilo-convention-violence-and-harassment"))]),
          p("Each step has its own date. A treaty binds a state only after it enters into force "
              "there, and a worker can usually rely on it in a local court only when national law "
              "gives it effect.")),

    slide("Field checklist", "Six questions show which rights a worker can claim",
          two([bl("Did the worker cross a district, a state or a national border?",
                  "Was the worker recruited by a contractor, or did they come alone?",
                  "How many workers does the establishment have?",
                  "Does a written contract or a wage record exist?")],
              [bl("Which cards does the worker hold, such as a ration card, e-Shram or a labour permit?",
                  "Who holds the worker's documents and who is owed money?"),
               box("amber", "Holding another person's passport or identity card is a warning sign of forced "
                   "labour. Refer the case and do not confront the employer in front of the worker.")]),
          table(["Worker", "First law to check"],
                ["Moved between states in India", "OSH Code, 2020, sections 59 to 65"],
                ["Moved inside one state", "Wage and social security codes, and state rules"],
                ["Going abroad", "The sending country's emigration law and the destination's labour law"],
                ["Refugee", "Orders of the host government and UNHCR documents"])),

    # ===================== 12 =====================
    div("12", "Twelve", "What programmes do and how to design one"),

    slide("Rangpur, 2008", "A bus fare persuaded poor households in Rangpur to send a migrant",
          two([p("In northern Bangladesh the months before the main harvest, from September to November, bring hunger, called monga. "
                 "Bryan, Chowdhury and Mobarak offered households US$8.50, enough for a return bus fare to a nearby city, if someone went to look for work."),
               stats(("22%", "of households were induced to send a migrant", "cyan"),
                     ("8 to 10", "points more likely to send one again one and three years later", "green"))],
              [p("Food and other consumption rose in the families of those induced to go. Information about "
                 "jobs without money had no effect."),
               box("cyan", "The authors' explanation is risk. A very poor family cannot afford a failed trip, "
                   "so it does not try, even when the average return is high."),
               src("Sources:", ("Bryan, Chowdhury and Mobarak, Econometrica, 2014",
                                "http://onlinelibrary.wiley.com/doi/10.3982/ECTA10489/full"),
                   ("International Growth Centre case study",
                    "https://www.theigc.org/case-studies/no-lean-season-migration-escape-seasonal-famine"),
                   ("VoxDev on the 2014 round",
                    "https://voxdev.org/topic/methods-measurement/path-scale-replication-general-equilibrium-effects-and-new-settings"))]),
          p("In a later round, in 2014, more households were offered money in some villages "
              "than in others. Migration rose most where many neighbours were also offered it, by "
              "about 40 percentage points against 25. The authors conclude that people prefer to travel and look for work together.")),

    slide("Scale-up, 2017", "The same programme had no measurable effect at large scale",
          two([p("The charity Evidence Action turned the experiment into a programme called No Lean Season. "
                 "In 2017 loans were offered to 158,155 households."),
               bl("The trial found no significant effect on migration, food, spending or income.",
                  "About 23 per cent of the comparison group sent a migrant, against about 35 per cent in "
                  "earlier years.",
                  "Evidence Action closed the programme in June 2019. It cited the 2017 result and the end of "
                  "its relationship with the local partner.", color="red")],
              [panel("amber", "Possible explanations",
                     "Severe floods hit many areas in 2017 and delayed the work. Staff with loan targets may have chosen people who would have gone anyway. Eligibility had also been widened. The authors call the evidence for each of these weak."),
               box("cyan", "A result from a small trial is evidence about that trial. Test again when the "
                   "programme grows, and publish the result either way."),
               src("Sources:", ("Bryan and others, IGC working paper, 2018",
                                "https://www.theigc.org/sites/default/files/2019/01/Bryan-et-al-2018-working-paper.pdf"),
                   ("Evidence Action, June 2019",
                    "https://www.evidenceaction.org/newsroom/were-shutting-down-no-lean-season-our-seasonal-migration-program-heres-why"))])),

    slide("The Malaysia lottery", "Winning a visa lottery doubled household income in Bangladesh",
          two([bars("mgLot", "Applicants with a migrant abroad, first phase (%)",
                    ["Won the lottery", "Did not win"], [("% migrated", [76, 19], [SKY, SLATE])],
                    "Mobarak, Sharif and Shrestha, 2023", horizontal=False, top=100)],
              [p("Over 1.4 million people applied for 30,000 visas, mostly for work on palm oil plantations. Because winners were "
                 "drawn by chance, comparing them with the others gives the effect of the offer."),
               bl("Earnings of those who migrated tripled.",
                  "Household income doubled, and consumption per person rose by 12 per cent. For those who migrated it rose by 22 per cent.",
                  "Poverty at US$5.50 a day fell by 10 percentage points.",
                  "Women took more decisions, which may last only while the migrant is away.",
                  "The migrant's household started fewer businesses.", sm=True),
               box("cyan", "The scheme charged a small fraction of the private price, so families kept more of the gain."),
               src("Source:", LOTTERY)], "a23")),

    slide("Mobile money", "Teaching families to use mobile money raised what migrants sent",
          stats(("26%", "rise in money sent by those who took it up", "cyan"),
                ("7.5%", "rise in consumption in their village homes", "green"),
                ("70% and 22%", "use of bKash with and without training", "amber")),
          two([p("Lee and others worked with families in Gaibandha, Bangladesh, and their relatives in Dhaka. Half of the "
                 "pairs were chosen by chance for a short training on opening and using a bKash account."),
               p("Extreme poverty fell among the rural families. The overall rural poverty rate did not change.")],
              [box("amber", "The migrants reported worse health than migrants in the comparison group. The "
                   "ability to send money easily may have added to pressure to work long hours."),
               p("The study measured both ends of the transfer. A study of the village alone would have "
                 "reported only the gains."),
               src("Source:", ("Lee and others, AEJ: Applied Economics, 2021",
                               "https://www.aeaweb.org/articles?id=10.1257/app.20190067"))])),

    slide("Information and skills", "Information changes decisions, sometimes in unexpected ways",
          table(["Programme", "What was tried", "Result"],
                ["Nepal, Shrestha, 2020", "Told men applying for passports the true death rate or wage abroad",
                 "Men who had never migrated overstated both. The lower of two true death figures raised migration by 7 "
                 "points, and the higher had no clear effect. Correct wages cut it by 5 to 6"],
                ["Qatar, Seshan and Yang, 2014", "A savings workshop for Indian workers",
                 "More joint decisions with wives, and more saving by those who had saved little"],
                ["Mizoram, India, 2022", "Five weeks of hospitality training and help with placement",
                 "23% had lived abroad, against 3% in the comparison group"]),
          two([p("The Nepal result shows that people can be too afraid as well as too hopeful. Accurate "
                 "information moved them in both directions.")],
              [box("amber", "The Mizoram trial had 392 people, and 63 per cent answered the final survey. Treat its "
                   "size of effect as uncertain."),
               src("Sources:", ("Shrestha, World Bank, 2020",
                                "https://documents1.worldbank.org/curated/en/673881624516104790/pdf/Get-Rich-or-Die-Tryin-Perceived-Earnings-Perceived-Mortality-Rates-and-Migration-Decisions-of-Potential-Work-Migrants-from-Nepal.pdf"),
                   ("World Bank blog on Mizoram, 7 March 2022", "https://blogs.worldbank.org/en/impactevaluations/successful-intervention-boost-international-migration-and-what-it-did-attitudes"))])),

    slide("Wider evidence", "Legal routes have stronger evidence than return schemes",
          table(["Review or study", "Finding"],
                ["McKenzie and Yang, 2015", "Bilateral agreements, remittance products and some financial "
                 "education have worked. Evidence for schemes that bring migrants back is weak"],
                ["Gibson and McKenzie, 2014", "New Zealand's seasonal worker scheme raised income per person by "
                 "over 30% in participating homes in Tonga and Vanuatu. In Vanuatu these families were better off at the start"],
                ["Clemens, 2011", "Published estimates of the gain from removing barriers to labour mobility "
                 "are often 50% to 150% of world output"]),
          two([p("New Zealand's scheme gave priority to Pacific countries. District officers and church and community leaders chose the workers, and in Tonga village committees favoured applicants with low incomes.")],
              [box("amber", "The estimates that Clemens reviews come from economic models with strong "
                   "assumptions. They show the order of size and do not forecast what a policy would do."),
               src("Sources:", ("Gibson and McKenzie, 2014",
                                "https://documents1.worldbank.org/curated/en/992751528466112526/pdf/946470JRN0Box30O0900180rest0a000383.pdf"),
                   ("Clemens, Journal of Economic Perspectives, 2011",
                    "https://pubs.aeaweb.org/doi/10.1257/jep.25.3.83"))])),

    slide("Design steps", "A migration programme starts by naming the cost it will lower",
          {"t": "flow", "steps": ["Map the route<br>and the season", "Name the cost<br>or risk", "Choose who<br>pays and when",
                                  "Work at<br>both ends", "Test before<br>growing"]},
          table(["Barrier", "Example of a response", "Evidence in this course"],
                ["Fear of a failed trip", "A small grant or loan for travel", "Worked in 2008, no effect in 2017"],
                ["Recruitment fees", "Government-to-government hiring", "Large gains in the Malaysia lottery"],
                ["Costly transfers", "Training on mobile money", "More money sent, worse health for migrants"],
                ["Lost entitlements", "Portable rations and benefits", "Low use across state borders"],
                ["Family risk at home", "Public works", "Less seasonal migration"]),
          box("cyan", "Decide at the start whether the aim is to make migration possible, safer or less "
              "necessary. A programme that lowers the cost of leaving will not also reduce departures.")),

    slide("Measuring and ethics", "Track people at both ends and protect what they tell you",
          two([panel("cyan", "Indicators that show change",
                     "Months of pay spent on recruitment. Share with a written contract they can read. Months "
                     "with a transfer home. Days of work lost to injury. Inter-state ration purchases. "
                     "School days missed by children."),
               panel("green", "Following people who move",
                     "Take two phone numbers and a relative's contact. Plan the survey around the season. Report "
                     "how many people could not be found, by group.")],
              [bl("Do not collect passport or identity numbers that you do not need.",
                  "Interview workers away from the employer and the contractor.",
                  "Do not ask about legal status unless the answer will help the person.",
                  "Set out in advance how staff will act on signs of forced labour or abuse.", color="red"),
               box("amber", "Success is a better outcome for those who move and those who stay. The number "
                   "of departures, high or low, does not show it.")]),
          p("Surveys lose migrants more often than they lose people who stay. If those who "
              "cannot be found are the ones who did badly, the average for the rest will look too "
              "good.")),

    slide("Exercises", "Practise with real figures and your own district",
          two([panel("cyan", "Exercise 1. Read a rate",
                     "Open the <a href='/migration.html'>Migration Explorer</a>. Find the rate for men and for women in your "
                     "state. Write two sentences that say what was measured and when."),
               panel("green", "Exercise 2. Price a job",
                     "A worker pays 416,789 taka and earns 23,693 a month. Work out the months needed to earn "
                     "back the cost. The answer is about 17.6.")],
              [panel("amber", "Exercise 3. Find the gap",
                     "Your state reports 500,000 portable ration transactions. List the questions you would ask before "
                     "calling this a success for migrants."),
               panel("indigo", "Exercise 4. Design a test",
                     "A donor wants to extend a travel loan to three districts. Set out what you would "
                     "measure, who the comparison group is and what result would stop the programme."),
               p("Continue with <a href='/101-courses/work-labour-livelihoods.html'>Work, Labour and "
                 "Livelihoods 101</a> and <a href='/the-long-view.html#n-migration'>The Long View</a>.")])),

    {"type": "content", "label": "Sources (1)", "spacious": True,
     "title": "Main sources (1 of 2)",
     "blocks": [two([bl(
         f"<a href='{PLFS[1]}'>{PLFS[0]}</a>",
         f"<a href='{NSS64[1]}'>{NSS64[0]}</a>",
         f"<a href='{NEPINT[1]}'>{NEPINT[0]}</a>",
         "<a href='https://www.pbs.gov.pk/wp-content/uploads/2020/07/National-Census-Report-2023.pdf'>Pakistan Bureau of Statistics, National Census Report 2023</a>",
         f"<a href='{DESA[1]}'>{DESA[0]}</a>",
         f"<a href='{WDI[1]}'>{WDI[0]}</a>",
         "<a href='https://www.rbi.org.in/Scripts/BS_ViewBulletin.aspx?Id=23260'>Reserve Bank of India, Bulletin, March 2025</a>",
         "<a href='https://iimad.org/wp-content/uploads/2024/06/KMS-2023-Report.pdf'>IIMAD, Kerala Migration Survey 2023</a>",
         f"<a href='{BDCMS[1]}'>{BDCMS[0]}</a>",
         f"<a href='{NPCOST[1]}'>{NPCOST[0]}</a>")],
         [bl(
             f"<a href='{IDMC[1]}'>{IDMC[0]}</a>",
             "<a href='https://data.unhcr.org/en/country/bgd'>UNHCR operational data portal, Bangladesh and Afghanistan, November 2026</a>",
             f"<a href='{RIMAP[1]}'>{RIMAP[0]}</a>",
             f"<a href='{CODE[1]}'>{CODE[0]}</a>",
             "<a href='https://api.sci.gov.in/supremecourt/2020/11706/11706_2020_36_1501_28166_Order_29-Jun-2021.pdf'>Supreme Court of India, Problems and Miseries of Migrant Labourers, 29 June 2021</a>",
             "<a href='https://indiacode.gov.in/server/api/core/bitstreams/193ec74e-1a83-4c60-a71c-c3dae23ec194/content'>Emigration Act, 1983 (India Code)</a>",
             "<a href='https://natlex.ilo.org/dyn/natlex2/r/natlex/fe/details?p3_isn=95796'>Bangladesh, Overseas Employment and Migrants Act, 2013 (ILO NATLEX)</a>",
             f"<a href='{UNTC[1]}'>{UNTC[0]}</a>",
             "<a href='https://impds.nic.in/sale'>IMPDS portability dashboard</a>")])]},

    {"type": "content", "label": "Sources (2)", "spacious": True,
     "title": "Main sources (2 of 2)",
     "blocks": [two([bl(
         "<a href='https://www.aeaweb.org/aer/top20/60.1.126-142.pdf'>Harris and Todaro, American Economic Review, 1970</a>",
         "<a href='https://gdsnet.org/Massey_etal1993_Theories_of_international_migration.pdf'>Massey and others, Theories of International Migration, 1993</a>",
         "<a href='https://www.journals.uchicago.edu/doi/abs/10.1086/261633'>Rosenzweig and Stark, Journal of Political Economy, 1989</a>",
         "<a href='https://academic.oup.com/qje/article/118/2/549/1899587'>Munshi, Quarterly Journal of Economics, 2003</a>",
         "<a href='https://www.aeaweb.org/articles?id=10.1257%2Faer.20131365'>Munshi and Rosenzweig, American Economic Review, 2016</a>",
         "<a href='https://documents1.worldbank.org/curated/en/389841511186819498/pdf/WPS8244.pdf'>Kone and others, World Bank Working Paper 8244, 2017</a>",
         "<a href='https://www.sciencedirect.com/science/article/pii/S0304387820300481'>Imbert and Papp, Journal of Development Economics, 2020</a>",
         "<a href='https://ideas.repec.org/a/oup/jeurec/v18y2020i2p927-963..html'>Imbert and Papp, Journal of the European Economic Association, 2020</a>",
         "<a href='https://documents1.worldbank.org/curated/en/105331468285045459/pdf/wps3945.pdf'>Mansuri, World Bank Working Paper 3945, 2006</a>")],
         [bl(
             "<a href='https://www.thelancet.com/journals/lancet/article/PIIS0140-6736(18)32558-3/fulltext'>Fellmeth and others, The Lancet, 2018</a>",
             "<a href='https://pnas.org/content/109/16/6000'>Gray and Mueller, PNAS, 2012</a>",
             "<a href='https://documents1.worldbank.org/curated/en/401511522303177090/pdf/124722-BRI-PUBLIC-NEWSERIES-Groundswell-note-PN2.pdf'>World Bank, Groundswell, South Asia note, 2018</a>",
             "<a href='http://onlinelibrary.wiley.com/doi/10.3982/ECTA10489/full'>Bryan, Chowdhury and Mobarak, Econometrica, 2014</a>",
             "<a href='https://www.evidenceaction.org/newsroom/were-shutting-down-no-lean-season-our-seasonal-migration-program-heres-why'>Evidence Action, on closing No Lean Season, June 2019</a>",
             f"<a href='{LOTTERY[1]}'>{LOTTERY[0]}</a>",
             "<a href='https://www.aeaweb.org/articles?id=10.1257/app.20190067'>Lee and others, AEJ: Applied Economics, 2021</a>",
             "<a href='https://pubs.aeaweb.org/doi/10.1257/jep.25.3.83'>Clemens, Journal of Economic Perspectives, 2011</a>")])]},

    {"type": "end",
     "eyebrow": "Migration and Development 101 &middot; Complete",
     "headline": "Ask who moved<br>and what it cost them.",
     "byline": "In India most moves stay inside one state. In India and Nepal, women make more of "
               "them than men. Explore the rest of the ImpactMojo 101 Series, free forever.",
     "ctas": [
         {"label": "More 101 Courses", "href": "https://www.impactmojo.in/101-courses/"},
         {"label": "Explore ImpactMojo", "href": "https://www.impactmojo.in"},
         {"label": "Dataverse", "href": "https://www.impactmojo.in/dataverse.html"}],
     "meta": ["CC BY-NC-ND 4.0", "Free forever", "ImpactMojo 101 Series"]},
]

DECK = {
    "slug": "migration-basics",
    "title": "Migration and Development 101",
    "description": "A free 100-slide course on migration in South Asia: how it is measured, why people move, "
                   "work in the Gulf, remittances, families, refugees, climate, law and what programmes achieve.",
    "slides": SLIDES,
}
