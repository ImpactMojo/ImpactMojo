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
