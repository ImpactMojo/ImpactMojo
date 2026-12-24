"""Names and directions shared by the two NFHS district builders."""
import re

SYN = [('pashchimi','west'),('pashchim','west'),('paschim','west'),('purba','east'),('purbi','east'),
       ('uttar','north'),('dakshin','south'),('madhya','central'),('purvi','east'),('poorvi','east')]
def nrm(s):
    s=(s or '').lower(); s=re.sub(r'\(.*?\)','',s); s=s.replace('&','and')
    s=re.sub(r'[^a-z0-9]','',s); s=s.replace('district','')
    for a,b in SYN: s=s.replace(a,b)
    return s
def nstate(s):
    # NOTE: state names must NOT go through the district SYN table (which maps
    # uttar->north, madhya->central etc.) or "Uttar Pradesh" -> "northpradesh".
    s=(s or '').lower(); s=re.sub(r'\(.*?\)','',s); s=s.replace('&','and'); s=re.sub(r'[^a-z0-9]','',s)
    s=s.replace('nctof','').replace('nct','').replace('islands','island').replace('orissa','odisha')
    s=s.replace('uttaranchal','uttarakhand').replace('pondicherry','puducherry')
    # merge the two NFHS UTs onto the combined geometry state
    if s in ('damananddiu','dadraandnagarhaveli'): s='dadraandnagarhavelianddamananddiu'
    return s

# --- explicit renamings a fuzzy matcher gets wrong (NFHS name -> geometry name), by norm(state) ---
ALIAS = {
 'uttarpradesh': {'faizabad':'Ayodhya','jyotibaphulenagar':'Amroha','kanshiramnagar':'Kasganj',
    'mahamayanagar':'Hathras','santravidasnagar':'Bhadohi','kheri':'Lakhimpur Kheri','mahrajganj':'Maharajganj'},
 'karnataka': {'bangalore':'Bengaluru Urban','bangalorerural':'Bengaluru Rural','gulbarga':'Kalaburagi',
    'mysore':'Mysuru','bellary':'Ballari','bijapur':'Vijayapura','belgaum':'Belagavi','shimoga':'Shivamogga',
    'tumkur':'Tumakuru','bagalkot':'Bagalkote','chikmagalur':'Chikkamagaluru','chamarajanagar':'Chamarajanagara'},
 'haryana': {'mewat':'Nuh','gurgaon':'Gurugram','dadri':'Charkhi Dadri'},
 'westbengal': {'haora':'Howrah','hugli':'Hooghly','kochbihar':'Cooch Behar','maldah':'Malda',
    'northtwentyfourparganas':'North 24 Parganas','southtwentyfourparganas':'South 24 Parganas',
    'puruliya':'Purulia','paschimbarddhaman':'Paschim Bardhaman'},
 'odisha': {'anugul':'Angul','baleshwar':'Balasore','baudh':'Boudh','debagarh':'Deogarh',
    'jagatsinghapur':'Jagatsinghpur','jajapur':'Jajpur'},
 'gujarat': {'aravali':'Aravalli','kachchh':'Kutch','mahesana':'Mehsana','thedangs':'Dang'},
 'punjab': {'firozpur':'Ferozepur','gurudaspur':'Gurdaspur','muktsar':'Sri Muktsar Sahib',
    'sahibzadaajitsinghnagar':'S.A.S. Nagar'},  # SAS Nagar = Mohali (kept distinct from Nawanshahr)
 'rajasthan': {'chittaurgarh':'Chittorgarh','dhaulpur':'Dholpur','jalor':'Jalore'},
 'maharashtra': {'bid':'Beed','buldana':'Buldhana','gondiya':'Gondia','raigarh':'Raigad'},
 'jammuandkashmir': {'badgam':'Budgam','bandipore':'Bandipora','baramula':'Baramulla','shupiyan':'Shopiyan'},
 'himachalpradesh': {'lahulandspiti':'Lahaul and Spiti'},
 'jharkhand': {'kodarma':'Koderma'},
 'madhyapradesh': {'narsimhapur':'Narsinghpur'},
 'chhattisgarh': {'dantewada':'Dakshin Bastar Dantewada'},
 'tamilnadu': {'kanniyakumari':'Kanyakumari','thenilgiris':'Nilgiris'},
 'sikkim': {'east':'East Sikkim','north':'North Sikkim','south':'South Sikkim','west':'West Sikkim'},
 'telangana': {'jangoan':'Jangaon','komarambheemasifabad':'Komaram Bheem'},
 'tripura': {'unakoti':'Unokoti'},
 'andamanandnicobarisland': {'nicobar':'Nicobars'},
 'andhrapradesh': {'sripottisriramulunellore':'S.P.S. Nellore','ysr':'Y.S.R. Kadapa'},
 'dadraandnagarhavelianddamananddiu': {'dadraandnagarhaveli':'Dadra and Nagar Haveli','daman':'Daman','diu':'Diu'},
}

# NFHS-6 district names that are neither the outline's own name nor in ALIAS.
# Every one is a respelling or a renaming of the same district.
ALIAS6 = {
 'andamanandnicobarisland': {'nicobar': 'nicobars'},
 'assam': {'marigaon': 'morigaon', 'southsalmaramancachar': 'southsalmaramankachar'},
 'chhattisgarh': {'korea': 'koriya', 'bemetara': 'bametara', 'gariyaband': 'gariaband'},
 'gujarat': {'panchmahals': 'panchmahal'},
 'jammuandkashmir': {'poonch': 'punch', 'shopian': 'shopiyan'},
 'jharkhand': {'eastsinghbum': 'eastsinghbhum'},
 'ladakh': {'lehladakh': 'leh'},
 'odisha': {'nabarangpur': 'nabarangapur', 'sonepur': 'subarnapur'},
 'tamilnadu': {'kanchipuram': 'kancheepuram', 'villupuram': 'viluppuram'},
 'telangana': {'hanumakonda': 'warangalurban', 'kumurambheemasifabad': 'komarambheem', 'jagitial': 'jagtial'},
 'tripura': {'sepahijala': 'sipahijala'},
}

# The table build_nfhs.py reads has some districts under the wrong name (#1467).
# Found on 24 December 2026 by comparing NFHS-6's reprint of the NFHS-5 figures,
# and settled with the official NFHS-5 sheets (dhsprogram.com/pubs/pdf/OF43):
#   filed under        belongs to              filed under   belongs to
#   Delhi North        Delhi North East        Delhi South        Delhi South East
#   Delhi North East   Delhi North West        Delhi South East   Delhi South West
#   Delhi North West   Delhi North             Delhi South West   Delhi South
#   UP Mahoba          UP Mahrajganj           UP Mahrajganj      UP Mahoba
#   Jharkhand Sahibganj  Jharkhand Saraikela-Kharsawan (Sahibganj itself was missing)
# nfhs-districts.json was corrected in place. A rebuild from that table brings
# the errors back, and build_nfhs6.py --check then fails.

# Corrections to the NFHS-5 catalogue, by id. The keyword rules in build_nfhs.py
# read "diarrhoea" as bad and so called a rise in children treated for it a
# worsening (#1467). 1 = higher is better, -1 = lower is better, 0 = neither.
DIR5 = {1: 0, 29: 1, 30: 1, 33: 1, 38: -1, 39: 1, 42: 0, 58: 0, 59: 0, 61: 1, 62: 1, 63: 1, 64: -1,
        65: 1, 68: 1, 69: 1, 70: 1, 71: 1, 77: -1, 79: -1, 91: -1, 92: -1, 93: -1, 94: -1, 95: -1,
        96: -1, 97: 1, 98: 1, 99: 1}
UNIT5 = {i: '%' for i in range(77, 83)}
NAME5 = {
 7: 'Population living in households with an improved drinking-water source (%)',
 12: 'Children age 5 years who attended pre-primary school during the school year 2019-20 (%)',
 15: 'Women age 20-24 years married before age 18 years (%)',
 53: 'Children age 12-23 months who have received the first dose of measles-containing vaccine (MCV) (%)',
 54: 'Children age 24-35 months who have received a second dose of measles-containing vaccine (MCV) (%)',
 68: 'Children age 6-8 months receiving solid or semi-solid food and breastmilk (%)',
 70: 'Non-breastfeeding children age 6-23 months receiving an adequate diet (%)',
 76: 'Children under 5 years who are overweight (weight for height) (%)',
 77: 'Women whose Body Mass Index (BMI) is below normal (BMI <18.5 kg/m2) (%)',
 78: 'Women who are overweight or obese (BMI 25.0 kg/m2 or more) (%)',
 79: 'Women who have a high-risk waist-to-hip ratio (%)',
 80: 'Children age 6-59 months who are anaemic (%)',
 81: 'Non-pregnant women age 15-49 years who are anaemic (%)',
 82: 'Pregnant women age 15-49 years who are anaemic (%)',
 88: 'Male Blood sugar level  high (141-160 mg/dl) (%)',
}
DROP5 = {104}   # the same measure as 88 with no value in any district


def fix_nfhs5(payload):
    """Apply the corrections above to nfhs-districts.json, in place."""
    keep = [c for c in payload['catalog'] if c['id'] not in DROP5]
    for c in keep:
        i = c['id']
        c['dir'] = DIR5.get(i, c['dir'])
        c['unit'] = UNIT5.get(i, c['unit'])
        c['name'] = NAME5.get(i, c['name'])
    payload['catalog'] = keep
    for rec in payload['data'].values():
        rec['v'] = rec['v'][:len(keep)]
    payload['meta']['indicators'] = len(keep)
    return payload
