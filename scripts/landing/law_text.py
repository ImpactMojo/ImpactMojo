"""The words of the law front pages. See build_law.py."""
STOOD_ON = "25 December 2026"
RTI, FCRA, LAND, POSH = "rti-act-social-sector", "fcra-social-sector", "land-forest-rights-social-sector", "posh-act-social-sector"
CSR, CHILD, RPWD, NGO = "csr-law-social-sector", "child-protection-social-sector", "rpwd-act-social-sector", "ngo-governance-compliance"
NEPAL = "nepal-ngo-law"
NEPAL_ON = "30 December 2026"

# time, what for, guide, days
CLOCK = [
    ("48 hours", "for a reply to an RTI request about life or liberty", RTI, 2),
    ("30 days", "for a reply to any other RTI request", RTI, 30),
    ("45 days", "to tell the Home Ministry about new trustees, a new address or a new bank account", FCRA, 45),
    ("60 days", "to petition against a rejected forest rights claim", LAND, 60),
    ("90 days", "to complete a sexual harassment inquiry", POSH, 90),
]
SITUATIONS = [
    ("A foreign donor wants to fund us", "You need registration or prior permission from the Ministry of Home Affairs before the money arrives. The first receipt must be in a designated account at the State Bank of India's New Delhi Main Branch, and you cannot pass the money on to another organisation. Prior permission covers one donor and one project.", FCRA, "Open the FCRA steps", "Globe_detailed", "blue"),
    ("A company is offering CSR money", "A company can fund you as an implementing organisation only if you have a CSR registration number (Form CSR-1), tax registration and approval for donor deductions. Unless the company or a government set you up, you also need a three-year record in the same kind of work.", CSR, "Open the CSR steps", "Briefcase", "violet"),
    ("Someone at work reports sexual harassment", "With ten or more workers the complaint goes to your Internal Committee. With fewer it goes to the district's Local Committee. She has three months from the last incident to complain, which can be extended by three more, and the inquiry must finish within 90 days.", POSH, "Open the POSH steps", "Shield_alert", "sky"),
    ("A child tells our staff about abuse", "Report it to the Special Juvenile Police Unit or the local police. The duty falls on every person who knows of an offence or fears that one is likely, and failing to report an offence is itself punishable. Child Helpline 1098 runs at all hours.", CHILD, "Open the child protection steps", "Umbrella", "blue"),
    ("We need a record the government holds", "Any citizen can ask a public authority. The central fee is ₹10, you give no reasons, and the reply is due in 30 days, or 48 hours where life or liberty is at stake. If nothing comes, file a first appeal within the next 30 days.", RTI, "Open the RTI steps", "Search", "violet"),
    ("We are hiring, or running services for the public", "Every private establishment, NGOs included, must have an Equal Opportunity Policy and register a copy with the Commissioner. With 20 or more employees you also name a Liaison Officer. Plan a way for people to ask for reasonable accommodation, with a named owner and a budget.", RPWD, "Open the disability rights steps", "User_alt_4", "sky"),
    ("A village faces eviction or loses its land", "Find out first which law is being used to take the land. A family whose forest rights claim is rejected must be told in person and given reasons, and has sixty days to petition the next committee.", LAND, "Open the land and forest steps", "Home_detailed", "blue"),
    ("We are setting up, or closing the year's accounts", "A trust, a society and a Section 8 company carry different duties. All of them now register and file under the Income-tax Act, 2025, and the donation statement, the audit report and the return each have their own date.", NGO, "Open the yearly calendar", "Clipboard_check", "violet"),
    ("We work in Nepal, or are about to", "A foreign organisation needs the Social Welfare Council's permission before it starts, and then signs an agreement with the Council. A Nepali organisation needs the Council's approval for a project paid for with foreign or government assistance, and the Council has up to 45 days to give it.", NEPAL, "Open the Nepal steps", "Map", "sky"),
]
DATES = [
    ("2026-12-31", "FCRA annual return in Form FC-4 for 2025-26, and the audited accounts on your website", FCRA),
    ("2027-04-30", "Tax deducted at source in March is deposited", NGO),
    ("2027-05-13", "Duties under the Digital Personal Data Protection Act begin, including a parent's verifiable consent for children's data", CHILD),
    ("2027-05-31", "Statement of donations filed, and a certificate given to every donor", NGO),
    ("2027-06-21", "Form FC-6F, filed once by every association registered under the FCRA before 22 June 2026", FCRA),
    ("2027-07-31", "Return of income for a trust or society whose accounts need no audit", NGO),
    ("2027-09-30", "Annual general meeting of a Section 8 company, and the audit report where the return is due on 31 October", NGO),
    ("2027-10-31", "Return of income for a Section 8 company, and for a trust or society that must be audited", NGO),
]
# guide, name, what is in it, one figure from the guide, what the figure is, tone
GUIDES = [
    (FCRA, "The FCRA", "Foreign money: registration, the Delhi account, the 20% limit on administrative spending, and how a registration is lost.", "20%", "of the year's foreign money, at most, on administration", "blue"),
    (NGO, "Running an NGO", "Trust, society or Section 8 company, tax registration, returns, board conflicts and a calendar of yearly dates.", "31 May", "last day to file the statement of donations", "violet"),
    (CSR, "CSR law", "What companies must spend, what they may spend it on, and what they will ask of you.", "2%", "of average net profit, which a qualifying company must spend", "sky"),
    (POSH, "The POSH Act", "The Internal Committee, field staff, complaints against people from other organisations, and the deadlines.", "10", "workers, and you need an Internal Committee", "slate"),
    (CHILD, "Child protection laws", "The duty to report, staff checks, child care institutions and photographs of children.", "1098", "the child helpline, open at all hours", "sky"),
    (RPWD, "The RPwD Act", "Equal opportunity, reasonable accommodation, accessibility and disability in programme design.", "21", "disabilities the Act names, up from 7 in 1995", "blue"),
    (RTI, "The RTI Act", "Applications that get answered, appeals, the rewritten privacy clause, and when your NGO must answer one.", "₹10", "to ask under the central rules, with no reasons given", "slate"),
    (LAND, "Land, forest and resource rights", "Acquisition, Forest Rights Act claims, PESA, land records and the 2023 forest amendment.", "47.07%", "of forest rights claims had a title by 31 October 2026", "violet"),
    (NEPAL, "Working in Nepal", "Registration, foreign money, staff, harassment, children, surveys and information requests under the law of Nepal.", "45 days", "at most, for the Social Welfare Council to decide on a project", "blue"),
]
CHANGED = [
    ("8 Dec 2026", "In Nepal, an ordinance says that probation or the kind of contract is no reason to refuse minimum pay, safety or social security. It ends in early March 2027 unless Parliament passes an Act to replace it.", NEPAL),
    ("18 Nov 2026", "New guidelines set how the extent of a disability is assessed.", RPWD),
    ("22 Jun 2026", "Each FCRA registration now names its purposes and its States, and an organisation must have used ₹10 lakh of foreign money in two years to count as active.", FCRA),
    ("27 May 2026", "Companies may put up to 10% of a year's CSR spending into zero coupon instruments issued by non-profits on a Social Stock Exchange.", CSR),
    ("1 Apr 2026", "The Income-tax Act, 2025 replaced the 1961 Act. Sections 332 and 354 now cover registration and donor deductions.", NGO),
    ("Nov 2025", "The privacy exemption in the RTI Act was rewritten. Petitions against the change are before the Supreme Court.", RTI),
]
# topic, icon, themes it gathers
TOPICS = [
    ("Gender", "User_alt_2", ["gender", "sexuality", "workplace"]),
    ("Children", "Umbrella", ["children", "nutrition"]),
    ("Education", "Book", ["education"]),
    ("Health", "Hospital", ["health"]),
    ("Work and wages", "Wallet", ["labour", "wages", "bonded-labour", "forced-labour", "migration"]),
    ("Caste and equality", "Equalizer", ["caste", "equality"]),
    ("Land and forests", "Map", ["land", "forests", "forest-rights", "adivasi", "displacement", "rehabilitation", "mining"]),
    ("Housing and cities", "City", ["housing", "urban", "shelter", "livelihood", "sanitation"]),
    ("Environment", "Sunny_snowing", ["environment", "pollution", "climate", "eia", "clearance", "conservation"]),
    ("Disability", "User_alt_4", ["disability", "accessibility"]),
    ("Food and entitlements", "Assignment", ["food", "entitlements", "welfare"]),
    ("Information and privacy", "Eye", ["transparency", "privacy", "identity", "data"]),
    ("NGOs and funding", "Building", ["civil-society", "funding", "advocacy", "pil"]),
    ("Police and custody", "Shield_police", ["police", "custody", "justice", "legal-aid"]),
]
# question, case id, icon, the answer in one sentence
QUESTIONS = [
    ("Can one NGO pass foreign money to another?", "noel-harper-2022", "Globe_detailed", "No. The Court upheld the 2020 amendment that bars any transfer."),
    ("Must the police register a complaint?", "lalita-kumari-2013", "Shield_police", "Yes, when it discloses a cognizable offence. A 2024 law now allows a short enquiry first for some offences."),
    ("Does the RTI Act cover our organisation?", "thalappalam-2013", "Search", "It does if government owns, controls or substantially finances it. The person asking has to show that."),
    ("Can a home be demolished because its owner is accused of a crime?", "demolition-directions-2024", "Home_detailed", "No. An unauthorised building still needs a notice, a hearing and 15 days."),
    ("Is work paid below the minimum wage forced labour?", "pudr-asiad-1982", "Wallet", "Yes. The Court read Article 23 to include the force of poverty."),
    ("Can a hospital make an injured person wait for the police?", "parmanand-katara-1989", "Hospital", "No. Every doctor, in a government hospital or outside it, must treat first."),
    ("Is a woman on daily wages owed maternity benefit?", "mcd-female-workers-2000", "User_alt_2", "Yes. The Court found nothing in the law that kept it for regular employees."),
    ("Does a divorced Muslim woman's maintenance stop after iddat?", "danial-latifi-2001", "Wallet", "No. The husband must provide for her future beyond it, and pay within the iddat period."),
    ("Can a mine go ahead if forest dwellers object?", "niyamgiri-2013", "Map", "In Niyamgiri the Court sent the question of religious and cultural rights to the Gram Sabhas first. It did not decide for other projects."),
]
# title, one line, [(case id, what it added)]
THREADS = [
    ("Reservation, and how far it goes", "The 1951 ruling led to the first amendment of the Constitution. The argument since has been about the ceiling, promotions and who is left out.", [
        ("champakam-dorairajan-1951", "College seats cannot be divided by caste and religion. Parliament changed the Constitution in reply"),
        ("balaji-mysore-1962", "Reservation should generally stay under 50 per cent"),
        ("nm-thomas-1975", "Equality of opportunity itself allows the State to help disadvantaged groups"),
        ("indra-sawhney-1992", "27 per cent for backward classes stands, without the better-off among them"),
        ("nagaraj-2006", "Reservation in promotion is allowed, if the State first collects the data"),
        ("davinder-singh-2024", "States may divide the Scheduled Castes into groups for reservation")]),
    ("Contract and temporary staff", "Who is the employer, and when does a temporary post become a permanent one? The answer has narrowed since 2001.", [
        ("hussainbhai-calicut-1978", "Whoever has economic control over the workers is the employer, whatever the contract says"),
        ("air-india-contract-labour-1996", "When contract labour is prohibited, the main employer must take the workers on"),
        ("sail-nuww-2001", "It does not follow automatically. The workers must show that the contract was a sham"),
        ("umadevi-2006", "Staff hired outside open recruitment have no right to be made permanent")]),
    ("Work and a fair wage", "Can poverty force someone to work, and what does the State owe a person freed from bondage?", [
        ("bijay-cotton-mills-1954", "A minimum wage is a fair limit on business, even where poor workers would accept less"),
        ("pudr-asiad-1982", "Work paid below the minimum wage is forced labour, and a public body answers for its contractors"),
        ("bandhua-1984", "Where forced labour is shown, the Court presumes bondage until the employer or the State disproves it"),
        ("neeraja-chaudhary-1984", "Release is not enough, because freed workers without support fall back into bondage")]),
    ("A roof, and notice before losing it", "The Court has called shelter a right since the 1980s and has still allowed most evictions, on conditions.", [
        ("olga-tellis-1985", "Eviction takes away a livelihood, so hear people first. The removals themselves were allowed"),
        ("chameli-singh-1995", "Shelter is part of the right to life. The people whose land was taken for housing lost their case"),
        ("nawab-khan-1996", "Nobody has a right to live on a footpath, and other housing need not come first in every eviction"),
        ("sudama-singh-2010", "Delhi cannot refuse to relocate eligible families because their homes stood on road land"),
        ("ajay-maken-2019", "In Delhi, survey, consult and rehouse before any slum is cleared"),
        ("demolition-directions-2024", "Notice, a hearing and 15 days before a demolition, and none as a punishment for crime")]),
    ("Rights at the police station", "Protections written by judges from the 1970s to the 1990s are now largely in statute.", [
        ("hussainara-1979", "A speedy trial and a free lawyer are part of the right to life and liberty"),
        ("khatri-1980", "The free lawyer is owed from the first time a person is brought before a magistrate"),
        ("rudul-sah-1983", "The Supreme Court can order the State to pay for unlawful detention"),
        ("nilabati-behera-1993", "The State pays when a person dies in its custody, and cannot plead sovereign immunity"),
        ("dk-basu-1996", "Eleven steps for every arrest, from a signed memo to a medical examination every 48 hours"),
        ("lalita-kumari-2013", "The police must register a complaint that discloses a cognizable offence")]),
    ("A child's right to school", "A dispute over college fees led to a duty on private schools to admit poorer children.", [
        ("mohini-jain-1992", "Charging capitation fees denies a right to education that comes from the right to life"),
        ("unni-krishnan-1993", "Schooling is free until the age of fourteen. After that it depends on what the State can afford"),
        ("tma-pai-2002", "Private institutions may set their own fees and may not profiteer"),
        ("unaided-schools-2012", "The 2009 Act stands. Unaided schools that are not minority schools admit 25% of the entry class from weaker sections")]),
    ("A safe place to work", "Court guidelines stood in for a law from 1997 until Parliament passed one in 2013.", [
        ("vishaka-1997", "Every employer needs a way to complain, with a committee headed by a woman, until there is a law"),
        ("ak-chopra-1999", "Harassment does not need physical contact"),
        ("medha-kotwal-2012", "The guidelines had not been followed, so a committee's report must count as the disciplinary inquiry"),
        ("aureliano-2023", "With the Act ten years old, governments are told to check that the committees exist")]),
    ("Food as an entitlement", "Orders in one long case became sections of the National Food Security Act in 2013.", [
        ("pucl-midday-meal-2003", "States that had not begun cooked school meals must start in their poorest districts"),
        ("pucl-icds-2007", "An anganwadi that exists only on paper breaks the Court's order"),
        ("swaraj-abhiyan-2016", "In a drought, a household gets its grain with or without a ration card")]),
]
