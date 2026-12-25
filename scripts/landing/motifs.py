"""The Sargam icon and tile colour of each flagship course."""
from sargam import tile

M = {
    "devecon": ("Insights", "blue"), "pubpol": ("Building", "blue"), "pubchoice": ("Ballot", "blue"),
    "livelihoods": ("Barn", "blue"), "social-protection": ("Umbrella", "blue"), "esg": ("Globe_detailed", "blue"),
    "mel": ("Target", "violet"), "causal": ("Flow_branch", "violet"), "gender-mel": ("Checklist", "violet"),
    "dataviz": ("Bar_chart", "violet"), "powerBI": ("Dashboard", "violet"), "devai": ("Memory", "violet"),
    "llms": ("AI_chat", "violet"),
    "gender": ("Book", "sky"), "nothing-about-us": ("Mic", "sky"), "sel": ("Heart", "sky"),
    "law": ("Hammer_alt", "slate"), "poa": ("Shield", "slate"), "social-movements": ("Flag_alt_4", "slate"),
    "gandhi": ("Quote", "slate"),
    "intervention": ("Layers", "blue"), "media": ("Video", "blue"), "nvc-rj": ("Chat", "blue"),
}


def svg(k):
    return tile(*M[k])
