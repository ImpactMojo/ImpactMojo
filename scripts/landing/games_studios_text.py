"""The wording of the Simulations, Free Studio and Pro Studio pages.

build_games_studios.py reads this, checks every entry against the files on disk
and writes the pages. Counts, prices, plans and links are worked out there.
"""
# file name without .html: (the question the game puts to you, its name)
SIMS = {
    'bidding-wars-game': ('How much will you bid when nobody knows what the treasure is worth?', 'Bidding Wars'),
    'climate-action-game': ('Cut emissions or protect people: how do you split 100 credits?', 'Climate Action Challenge'),
    'commons-crisis-game': ('Five families share one sea. How much do you take?', 'Commons Crisis'),
    'cooperation-paradox-game': ('Will you pay for a climate deal that others can ride on?', 'Cooperation Paradox'),
    'counterfactual-game': ('What would have happened anyway?', 'Counterfactual'),
    'digital-ethics-game': ('Would you let an algorithm decide the loan?', "The Algorithm's Dilemma"),
    'econ-concepts-game': ('What went wrong with the cobra bounty?', 'Econ Concepts Puzzle'),
    'externality-game': ('Who pays for the smoke from your factory?', 'Externality'),
    'gender-equity-game': ('A household has 24 hours. Who does the unpaid work?', 'The Care Economy Challenge'),
    'info-asymmetry-game': ('Would you buy a used car you cannot inspect?', 'Information Asymmetry'),
    'network-effects-game': ('When do you join a platform nobody is on yet?', 'Network Effects'),
    'opportunity-cost-game': ('What do you give up to pay for health?', 'Opportunity Cost'),
    'prisoners-dilemma-game': ('Trade fairly, or cheat before you are cheated?', "Prisoners' Dilemma"),
    'public-good-game': ('Do you pay for the village well if others will not?', 'Public Good'),
    'public-health-game': ('An outbreak, ten weeks and a limited budget. Where does it go?', 'Epidemic Response Challenge'),
    'real-middle-india': ('Can a middle-class family live on ₹25,000 a month?', 'The Real Middle'),
    'risk-reward-game': ('The safe path or the risky one?', 'Risk & Reward Explorer'),
    'sel-simulation-game': ('The same school, seen by five different people. What do you notice?', 'SEL Simulation'),
}
SIM_GROUPS = [
    ('One problem, four games', ['prisoners-dilemma-game', 'public-good-game', 'cooperation-paradox-game', 'commons-crisis-game']),
    ('Markets and choices', ['info-asymmetry-game', 'bidding-wars-game', 'externality-game', 'network-effects-game', 'opportunity-cost-game', 'risk-reward-game', 'econ-concepts-game']),
    ('Households, health and schools', ['real-middle-india', 'gender-equity-game', 'public-health-game', 'sel-simulation-game']),
    ('Evidence, climate and technology', ['counterfactual-game', 'climate-action-game', 'digital-ethics-game']),
]

# Games/index.html helps a reader pick one. For each game: the length in rounds
# (or whatever the game counts in), minutes (10 for up to eight rounds and for
# the twelve timed puzzles, 20 for more), subject, and what to do with it in
# twos and with a class. A dash means the game does not suit that company.
SIM_SUBJECTS = [('together', 'working together'), ('markets', 'markets and choices'), ('home', 'households, health and schools'),
                ('climate', 'climate and pollution'), ('evidence', 'evidence and technology')]
SIM_FIT = {
    'prisoners-dilemma-game': ('10 rounds', 20, 'together',
        'One of you argues for trading fairly and the other for cheating. Agree on one answer before each round.',
        'Take a show of hands before each round, and ask one person on each side for a reason.'),
    'public-good-game': ('10 rounds', 20, 'together', 'Write down your own contribution first, compare, and then enter one number.',
        'Everyone writes a contribution on paper. Enter the average, and read out the lowest and the highest.'),
    'cooperation-paradox-game': ('10 rounds', 20, 'together climate', 'Play it twice, investing every time in one game and saving in the other. Compare the two valleys.',
        'Split the class into three countries. Yours makes the choice and the other two say what they expect of it.'),
    'commons-crisis-game': ('12 seasons', 20, 'together climate', 'Agree on a catch limit before you start, and see how many seasons it lasts.',
        'Vote on the catch each season. Stop at the village meeting in season 4 and let the class argue.'),
    'info-asymmetry-game': ('8 rounds', 10, 'markets', 'One of you speaks for the seller and the other decides whether to buy.',
        'Ask who would buy at the asking price, then show the inspection and ask again.'),
    'bidding-wars-game': ('8 auctions', 10, 'markets', 'Each of you writes a bid in secret. Enter the higher one and see whether it paid.',
        'Collect a bid from every table, enter the highest, and compare it with what the lot was worth.'),
    'externality-game': ('8 rounds', 10, 'markets climate', 'One of you runs the tannery and the other lives downstream. Settle on a number together.',
        'Stop after round 4, before the tax begins, and ask the class what they would do about the river.'),
    'network-effects-game': ('10 rounds', 20, 'markets evidence', 'Before each round, guess how many of the others will join.',
        'Hands go up to join. Count them, and talk about who waited and why.'),
    'opportunity-cost-game': ('6 rounds', 10, 'markets', 'Each of you defends one sector, and nobody defends the third. See what happens to it.',
        'Give each side of the room a sector. They have one minute to ask for money before you divide it.'),
    'risk-reward-game': ('8 rounds', 10, 'markets', 'Choose without speaking, then compare. The rounds where you differ are the ones to talk about.',
        'Count hands for the fixed amount and for the wheel in each round, and watch the count move when gains become losses.'),
    'econ-concepts-game': ('12 timed puzzles', 10, 'markets', 'Take turns, and explain the answer to each other before the next puzzle.',
        'Teams hold up A, B, C or D. It works as a warm-up or as the last ten minutes of a class.'),
    'real-middle-india': ('10 rounds', 20, 'home', 'Guess where the household stands before you begin, and check the guess at the end.',
        'Ask everyone to write down what a middle income is. Then play, and ask who has changed the figure.'),
    'gender-equity-game': ('8 years', 10, 'home', 'Each of you writes down how the 24 units are spent in your own home before you start.',
        'Let the class divide the hours from year 4, when the choice becomes theirs, and defend the division.'),
    'public-health-game': ('10 weeks', 20, 'home', 'One of you speaks for the hospital and the other for prevention. Divide each week\'s money together.',
        'Give four groups a budget line each. They argue for it every week and you enter what they agree.'),
    'sel-simulation-game': ('6 rounds for each role', 10, 'home', 'Play the teacher and the parent, one each, and compare what you noticed about the same child.',
        'Give each group a different role and bring them together to describe the same school.'),
    'counterfactual-game': ('8 scenarios', 10, 'evidence', 'One of you makes the claim and the other says what else could explain it.',
        'Each table picks a design before you reveal the score. Ask the table that scored 0 what tempted them.'),
    'climate-action-game': ('10 decades', 20, 'climate', 'One of you may spend only on cutting emissions and the other only on protecting people.',
        'Divide the class between the two lists of actions and let them bargain over 100 credits each decade.'),
    'digital-ethics-game': ('8 scenarios', 10, 'evidence', 'Decide separately, then compare which of the four measures each of you gave up.',
        'Vote on each scenario. The close votes are the ones worth ten minutes.'),
}

# (what you make, the tool's name, the Labs file before -lab.html or an address)
STUDIO = [('Plan a programme','Tools to use before you write the proposal.',[
('A theory of change you can draw and print','Theory of Change Studio','toc'),
('A logframe, one row at a time','LogFrame Builder','logframe-builder'),
('A risk register with someone named against each risk','Risk and Mitigation Studio','risk-mitigation'),
('A community profile that starts from local strengths','Community Engagement Studio','community'),
('A programme shaped with the people who will use it','Design Thinking Studio','design-thinking'),
('A value-chain map with the weak link marked','Livelihoods and Value-Chain Studio','livelihoods-value-chain'),
('A climate adaptation plan with its costs and benefits','Climate Risk and Adaptation Studio','climate-adaptation'),
('A diagram of the causes that keep a problem going','Systems Thinking and Complexity Studio','systems-thinking'),
('A plan for what happens when the grant ends','Resource Sustainability Studio','resource-sustainability')]),
('Measure whether it worked','Tools for indicators, evaluation designs and results.',[
('An MEL plan with indicators, a calendar and a budget','MEL Studio','mel'),
('One indicator in the words each funder uses','MEL Rosetta','mel-rosetta'),
('An evaluation design that fits your rollout','Impact Evaluation Designer','impact-evaluation'),
('An assessment of whether a programme is ready for a trial','RCT Readiness Diagnostic','rct-readiness'),
('What a trial shows when people do not take up the offer','Noncompliance and LATE Studio','noncompliance-late'),
('A way to test messages while the programme runs','Adaptive Experiments','adaptive-experiments'),
('A cost per result, and what to compare it with','Value for Money Studio','value-for-money'),
('Indicators that count people with disabilities','Disability-Inclusive MEL Studio','disability-inclusive-mel'),
('What studies say about teachers and learning','Teacher Evidence Studio','teacher-evidence')]),
('Collect the data','Tools for samples, questionnaires and field days.',[
('A sample size, with the reasoning behind it','Sampling Design Studio','sampling-design'),
('A questionnaire ready to pilot','Survey Design Studio','survey-design'),
('A field calendar and a budget in rupees','Fieldwork Planner Studio','fieldwork-planner'),
('A consent script and an ethics checklist','Ethics and Research Integrity Studio','ethics-research'),
('A plan for mapping and group discussions','Participatory Methods Studio','participatory-methods'),
('A city boundary drawn from where people live','Why City Boundaries Lie','urban-boundaries'),
('Survey data to practise on','DevData Practice','/premium-tools/devdata-practice.html')]),
('Work with other people','Tools for working with partners, opponents and your own team.',[
('A map of who has power and who is affected','Stakeholder Mapping and Power Analysis Studio','stakeholder-mapping'),
('A partnership plan, with a check on each partner','Impact Partnerships Studio','impact-partnerships'),
('Practice for a difficult conversation','NVC and Mediation Practice','nvc-mediation'),
('A group agreement on how to handle disputes','Before We Fall Apart','before-we-fall-apart'),
('A check on how a programme may affect a conflict','Conflict-Sensitive Programming Studio','conflict-sensitive')]),
('Look at gender and power','Tools for finding who decides and who is missing from the data.',[
('A gender analysis with a budget beside it','Gender Analysis Studio','gender-studies'),
('A check for groups missing from your data','Data Feminism and Intersectional Analysis Studio','data-feminism')]),
('Follow policy and public money','Tools for budgets, public systems and advocacy.',[
('A policy problem worked through in eight steps','Policy Analysis Studio','policy-analysis'),
('A scheme budget traced to the district','Budget and Fiscal Analysis Studio','budget-fiscal'),
('An advocacy plan with a target and dates','Policy Advocacy Studio','policy-advocacy'),
('A plan for a digital public service and its risks','Digital Public Infrastructure Studio','dpi')]),
('Write it up','Tools for writing to funders, officials and the public.',[
('A grant proposal, section by section','Grant Writing and Proposal Studio','grant-writing'),
('A two-page policy brief','Policy Brief Writing Studio','policy-brief'),
('One finding written for four kinds of reader','Impact Storytelling Studio','storytelling'),
('A type of chart that suits your data','Chart Selector','/premium-tools/chart-selector-pro.html'),
('A finished chart, with the Python that draws it','Visualization Cookbook','/premium-tools/viz-cookbook.html')])]

# Pro Studio by the job in hand: (id, job, tools). The first line of the page is the owner's.
PRO_LEDE = ('Pro Studio helps you write terms of reference, analyse interviews and prepare research. '
            'Every tool is free to try. A paid plan lets you download your work.')
PRO_JOBS = [
    ('plan', 'Plan a study', ['tor-builder', 'rq-builder']),
    ('interviews', 'Work with interviews', ['vaniscribe', 'qual-insights-lab']),
    ('analyse', 'Analyse data', ['code-converter-pro']),
    ('decide', 'Make a decision', ['advisory-board-pro', 'ai-canvas-pro']),
]
# file: (name, what it does, what is free, what the plan adds)
PRO = {
    'tor-builder': ('ToR Builder', 'Write terms of reference for an evaluation or a study. You answer short questions and the document builds beside you, with a budget that adds itself up.', 'Fill in every section and read the whole document.', 'Copy it, download it or print it.'),
    'rq-builder': ('Research Question Builder', 'Turn a broad topic into one question a study can answer.', 'Work through all five steps and read your question at the end.', 'Copy it or download it.'),
    'vaniscribe': ('VaniScribe', 'Turn a recorded interview in an Indian language into text, or straight into English.', 'Use it with your own key from Sarvam AI, which charges you directly, and download the transcripts.', 'A notebook for long recordings, with each speaker labelled.'),
    'qual-insights-lab': ('Qualitative Insights Lab', 'Mark passages in your interviews with codes, write memos and compare one interview with another.', 'Code as many interviews as you like.', 'Download your coded interviews.'),
    'code-converter-pro': ('Statistical Code Converter', 'Move an analysis between R, Stata, Python and SPSS.', 'Convert your code and read the result.', 'Copy it or download it.'),
    'advisory-board-pro': ('AI Advisory Board', 'Put a hard decision to an economist, a field practitioner, a behavioural scientist and a critic, all played by an AI model, and read what each one says.', 'Use it with your own key from an AI company, which charges you directly.', 'Use it without a key.'),
    'ai-canvas-pro': ('AI Strategy Canvas', 'Answer ten questions before a programme buys or builds anything with AI in it, then score the idea out of 30.', 'Fill in the canvas and score it.', 'Download it or print it.'),
}
# Free in full, so they are listed under Free Studio.
FREE_PAGES = ['chart-selector-pro', 'devdata-practice', 'viz-cookbook']
# In the same folder and listed in the Read menu.
READ_PAGES = ['field-notes']
