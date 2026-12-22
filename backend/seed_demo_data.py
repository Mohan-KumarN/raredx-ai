"""
RareDx AI — Demo Data Seeder
Seeds complete working data for dashboard demonstration
"""
import sys, json, uuid
from datetime import datetime, timedelta
import random
sys.path.insert(0, ".")
from database.connection import SessionLocal, engine
from database.models import Base, User, Case, Diagnosis, AgentOutput, Feedback, AuditL
og
from security.auth import get_password_hash
db = SessionLocal()
print("=" * 55)
print(" RareDx AI — Demo Data Seeder")
print("=" * 55)
# ── Clean existing data ──────────────────────────────────
print("\n[1/7] Cleaning old data...")
db.query(AuditLog).delete()
db.query(Feedback).delete()
db.query(AgentOutput).delete()
db.query(Diagnosis).delete()
db.query(Case).delete()
db.commit()
print(" Done.")
# ── Ensure demo user exists ──────────────────────────────
print("\n[2/7] Setting up demo user...")
user = db.query(User).lter(User.email == "doctor@raredx.ai").rst()
if not user:
user = User(
id = str(uuid.uuid4()),
email = "doctor@raredx.ai",
hashed_password = get_password_hash("SecurePass123"),
full_name = "Dr. Mohan Kumar N",
role = "clinician",
created_at = datetime.utcnow(),
)
db.add(user)
db.commit()
db.refresh(user)
print(" Created demo user.")
else:
print(" Demo user exists.")
user_id = user.id
# ── Case denitions ─────────────────────────────────────
CASES_DATA = [
{
"symptoms": ["hepatomegaly","splenomegaly","bone pain","anemia","low platelets","fatigu
e"],
"disease": "Gaucher Disease Type 1",
"orpha": "ORPHA355",
"condence": 0.94,
"approved": True,
"correct": True,
"age": "childhood",
"sex": "Male",
"family": True,
"priority": "urgent",
"days_ago": 1,
"agents_agree": True,
},
{
"symptoms": ["muscle weakness","hypotonia","cardiomyopathy","respiratory failure","exer
cise intolerance"],
"disease": "Pompe Disease",
"orpha": "ORPHA365",
"condence": 0.88,
"approved": True,
"correct": True,
"age": "infancy",
"sex": "Male",
"family": False,
"priority": "critical",
"days_ago": 2,
"agents_agree": True,
},
{
"symptoms": ["ataxia","cognitive decline","neuropathy","muscle weakness","development
al regression"],
"disease": "Metachromatic Leukodystrophy",
"orpha": "ORPHA512",
"condence": 0.82,
"approved": True,
"correct": True,
"age": "childhood",
"sex": "Female",
"family": False,
"priority": "urgent",
"days_ago": 2,
"agents_agree": True,
},
{
"symptoms": ["seizures","cognitive decline","cherry red spot","hypotonia","developmental
regression"],
"disease": "Tay-Sachs Disease",
"orpha": "ORPHA845",
"condence": 0.91,
"approved": True,
"correct": True,
"age": "infancy",
"sex": "Female",
"family": True,
"priority": "critical",
"days_ago": 3,
"agents_agree": True,
},
{
"symptoms": ["muscle weakness","hypotonia","respiratory failure","exercise intolerance","
muscle wasting"],
"disease": "Spinal Muscular Atrophy",
"orpha": "ORPHA70",
"condence": 0.86,
"approved": True,
"correct": True,
"age": "infancy",
"sex": "Female",
"family": False,
"priority": "critical",
"days_ago": 3,
"agents_agree": True,
},
{
"symptoms": ["cognitive decline","tremor","hepatomegaly","elevated liver enzymes","jaund
ice","ataxia"],
"disease": "Wilson Disease",
"orpha": "ORPHA905",
"condence": 0.79,
"approved": True,
"correct": True,
"age": "adolescence",
"sex": "Female",
"family": False,
"priority": "urgent",
"days_ago": 4,
"agents_agree": True,
},
{
"symptoms": ["recurrent infections","hepatomegaly","splenomegaly","low platelets","anem
ia","neuropathy"],
"disease": "Chediak-Higashi Syndrome",
"orpha": "ORPHA167",
"condence": 0.74,
"approved": True,
"correct": True,
"age": "childhood",
"sex": "Male",
"family": True,
"priority": "critical",
"days_ago": 4,
"agents_agree": False,
},
{
"symptoms": ["muscle weakness","myopathy","cataracts","cardiomyopathy","cognitive de
cline","hearing loss"],
"disease": "Myotonic Dystrophy",
"orpha": "ORPHA273",
"condence": 0.77,
"approved": True,
"correct": True,
"age": "young adult",
"sex": "Male",
"family": True,
"priority": "normal",
"days_ago": 5,
"agents_agree": True,
},
{
"symptoms": ["renal failure","hearing loss","proteinuria","hematuria"],
"disease": "Alport Syndrome",
"orpha": "ORPHA63",
"condence": 0.83,
"approved": True,
"correct": True,
"age": "adolescence",
"sex": "Male",
"family": True,
"priority": "urgent",
"days_ago": 5,
"agents_agree": True,
},
{
"symptoms": ["cardiomyopathy","neuropathy","ataxia","muscle weakness","exercise intole
rance"],
"disease": "Friedreich Ataxia",
"orpha": "ORPHA95",
"condence": 0.81,
"approved": True,
"correct": True,
"age": "adolescence",
"sex": "Female",
"family": True,
"priority": "urgent",
"days_ago": 6,
"agents_agree": True,
},
{
"symptoms": ["hepatomegaly","splenomegaly","low platelets","anemia","shortness of brea
th","respiratory failure"],
"disease": "Niemann-Pick Type B",
"orpha": "ORPHA70",
"condence": 0.72,
"approved": False,
"correct": None,
"age": "childhood",
"sex": "Female",
"family": True,
"priority": "urgent",
"days_ago": 0,
"agents_agree": False,
"uncertainty": True,
},
{
"symptoms": ["hepatomegaly","splenomegaly","corneal clouding","cognitive decline","hear
ing loss","coarse features"],
"disease": "MPS Type I",
"orpha": "ORPHA93473",
"condence": 0.89,
"approved": False,
"correct": None,
"age": "childhood",
"sex": "Male",
"family": False,
"priority": "critical",
"days_ago": 0,
"agents_agree": True,
"uncertainty": False,
},
{
"symptoms": ["seizures","cognitive decline","vision loss","ataxia","developmental regressio
n"],
"disease": "Batten Disease",
"orpha": "ORPHA553",
"condence": 0.68,
"approved": False,
"correct": None,
"age": "childhood",
"sex": "Male",
"family": True,
"priority": "critical",
"days_ago": 0,
"agents_agree": False,
"uncertainty": True,
},
]
AGENT_NAMES = ["GP","Neurologist","Geneticist","Radiologist","Immunologist"]
AGENT_TOP3 = {
"Gaucher Disease Type 1": [("Gaucher Disease Type 1",0.94),("Niemann-Pick Type B",0.45
),("Acid Lipase Deciency",0.28)],
"Pompe Disease": [("Pompe Disease",0.88),("Spinal Muscular Atrophy",0.52),("Duche
nne Muscular Dystrophy",0.31)],
"Metachromatic Leukodystrophy":[("Metachromatic Leukodystrophy",0.82),("Krabbe Disea
se",0.48),("Niemann-Pick Type C",0.29)],
"Tay-Sachs Disease": [("Tay-Sachs Disease",0.91),("Niemann-Pick Type C",0.44),("Krab
be Disease",0.27)],
"Spinal Muscular Atrophy": [("Spinal Muscular Atrophy",0.86),("Pompe Disease",0.50),("Duc
henne Muscular Dystrophy",0.34)],
"Wilson Disease": [("Wilson Disease",0.79),("Niemann-Pick Type C",0.42),("Gaucher Di
sease Type 1",0.26)],
"Chediak-Higashi Syndrome": [("Chediak-Higashi Syndrome",0.74),("Wiskott-Aldrich Syndr
ome",0.49),("Niemann-Pick Type B",0.32)],
"Myotonic Dystrophy": [("Myotonic Dystrophy",0.77),("Duchenne Muscular Dystrophy",0
.44),("Friedreich Ataxia",0.28)],
"Alport Syndrome": [("Alport Syndrome",0.83),("Cystinosis",0.46),("Primary Hyperoxaluri
a",0.29)],
"Friedreich Ataxia": [("Friedreich Ataxia",0.81),("Metachromatic Leukodystrophy",0.47),("
Ataxia-Telangiectasia",0.30)],
"Niemann-Pick Type B": [("Niemann-Pick Type B",0.72),("Gaucher Disease Type 1",0.55),(
"Acid Lipase Deciency",0.38)],
"MPS Type I": [("MPS Type I",0.89),("MPS Type II",0.52),("MPS Type III",0.31)],
"Batten Disease": [("Batten Disease",0.68),("Niemann-Pick Type C",0.51),("Metachrom
atic Leukodystrophy",0.37)],
}
TOP5_MAP = {
"Gaucher Disease Type 1": [("Gaucher Disease Type 1","ORPHA355",0.94),("Niemann-Pic
k Type B","ORPHA70",0.45),("Acid Lipase Deciency","ORPHA275",0.28),("MPS Type I","ORPH
A93473",0.18),("Pompe Disease","ORPHA365",0.12)],
"Pompe Disease": [("Pompe Disease","ORPHA365",0.88),("Spinal Muscular Atrophy","
ORPHA70",0.52),("Duchenne Muscular Dystrophy","ORPHA98896",0.31),("Myotonic Dystrop
hy","ORPHA273",0.20),("GSD Type I","ORPHA364",0.14)],
"Metachromatic Leukodystrophy":[("Metachromatic Leukodystrophy","ORPHA512",0.82),("K
rabbe Disease","ORPHA487",0.48),("Niemann-Pick Type C","ORPHA646",0.29),("Adrenoleuk
odystrophy","ORPHA43",0.18),("Canavan Disease","ORPHA141",0.11)],
"Tay-Sachs Disease": [("Tay-Sachs Disease","ORPHA845",0.91),("Niemann-Pick Type C
","ORPHA646",0.44),("Krabbe Disease","ORPHA487",0.27),("Sandho Disease","ORPHA796",
0.17),("GM1 Gangliosidosis","ORPHA354",0.10)],
"Spinal Muscular Atrophy": [("Spinal Muscular Atrophy","ORPHA70",0.86),("Pompe Disease
","ORPHA365",0.50),("Duchenne Muscular Dystrophy","ORPHA98896",0.34),("Myotonic Dyst
rophy","ORPHA273",0.21),("LGMD","ORPHA588",0.13)],
"Wilson Disease": [("Wilson Disease","ORPHA905",0.79),("Niemann-Pick Type C","ORP
HA646",0.42),("Gaucher Disease Type 1","ORPHA355",0.26),("Alpha-1 Antitrypsin","ORPHA6
0",0.16),("Hereditary Hemochromatosis","ORPHA93353",0.10)],
"Chediak-Higashi Syndrome": [("Chediak-Higashi Syndrome","ORPHA167",0.74),("WiskottAldrich Syndrome","ORPHA906",0.49),("Niemann-Pick Type B","ORPHA70",0.32),("Griscelli Sy
ndrome","ORPHA381",0.20),("Gaucher Disease Type 1","ORPHA355",0.12)],
"Myotonic Dystrophy": [("Myotonic Dystrophy","ORPHA273",0.77),("Duchenne Muscula
r Dystrophy","ORPHA98896",0.44),("Friedreich Ataxia","ORPHA95",0.28),("LGMD","ORPHA58
8",0.17),("Pompe Disease","ORPHA365",0.11)],
"Alport Syndrome": [("Alport Syndrome","ORPHA63",0.83),("Cystinosis","ORPHA213",0.
46),("Primary Hyperoxaluria","ORPHA416",0.29),("Nephronophthisis","ORPHA655",0.18),("Bard
et-Biedl","ORPHA110",0.11)],
"Friedreich Ataxia": [("Friedreich Ataxia","ORPHA95",0.81),("Metachromatic Leukodystro
phy","ORPHA512",0.47),("Charcot-Marie-Tooth","ORPHA166024",0.30),("ATAXIA-telangiectasi
a","ORPHA100",0.19),("Spinocerebellar Ataxia","ORPHA98",0.12)],
"Niemann-Pick Type B": [("Niemann-Pick Type B","ORPHA70",0.72),("Gaucher Disease T
ype 1","ORPHA355",0.55),("Acid Lipase Deciency","ORPHA275",0.38),("MPS Type I","ORPHA:
93473",0.22),("Niemann-Pick Type C","ORPHA646",0.14)],
"MPS Type I": [("MPS Type I","ORPHA93473",0.89),("MPS Type II","ORPHA217093",0.
52),("MPS Type III","ORPHA581",0.31),("MPS Type VI","ORPHA61",0.19),("Gaucher Disease Type
1","ORPHA355",0.12)],
"Batten Disease": [("Batten Disease","ORPHA553",0.68),("Niemann-Pick Type C","ORP
HA646",0.51),("Metachromatic Leukodystrophy","ORPHA512",0.37),("Krabbe Disease","ORPH
A487",0.23),("Gaucher Disease Type 2","ORPHA355",0.14)],
}
# ── Seed Cases ───────────────────────────────────────────
print("\n[3/7] Seeding cases...")
created_cases = []
for i, cd in enumerate(CASES_DATA):
case_id = str(uuid.uuid4())
days_ago = cd["days_ago"]
hours = random.randint(1, 20)
created = datetime.utcnow()- timedelta(days=days_ago, hours=hours)
hpo_map = {
"hepatomegaly":"HP0002240","splenomegaly":"HP0001744",
"bone pain":"HP0002653","anemia":"HP0001903",
"low platelets":"HP0001873","fatigue":"HP0012378",
"muscle weakness":"HP0001324","hypotonia":"HP0001252",
"cardiomyopathy":"HP0001638","respiratory failure":"HP0002878",
"exercise intolerance":"HP0003546","ataxia":"HP0001251",
"cognitive decline":"HP0001256","neuropathy":"HP0001251",
"developmental regression":"HP0002376","seizures":"HP0001250",
"cherry red spot":"HP0010729","tremor":"HP0001337",
"elevated liver enzymes":"HP0002910","jaundice":"HP0000952",
"recurrent infections":"HP0002719","shortness of breath":"HP0002094",
"corneal clouding":"HP0007957","hearing loss":"HP0000365",
"coarse features":"HP0000280","cataracts":"HP0000518",
"myopathy":"HP0003198","renal failure":"HP0000083",
"proteinuria":"HP0000093","hematuria":"HP0000790",
"vision loss":"HP0000572","muscle wasting":"HP0003202",
"muscle wasting":"HP0003202",
}
syms = cd["symptoms"]
hpo_list = [hpo_map.get(s, "HP0000001") for s in syms]
case = Case(
id = case_id,
symptoms = json.dumps(syms),
hpo_codes = json.dumps(hpo_list),
onset_age = cd.get("age","childhood"),
family_history = json.dumps({"has_family_history": cd["family"]}),
status = "approved" if cd["approved"] else "pending",
created_at = created,
updated_at = created + timedelta(minutes=random.randint(5,15)),
)
db.add(case)
db.ush()
created_cases.append((case_id, cd, created))
print(f" Case {i+102d}: {cd['disease'][:40]}")
db.commit()
print(f" {len(CASES_DATA)} cases created.")
# ── Seed Diagnoses ───────────────────────────────────────
print("\n[4/7] Seeding diagnoses...")
for case_id, cd, created in created_cases:
disease = cd["disease"]
top5_raw = TOP5_MAP.get(disease, [(disease, "ORPHA000", cd["condence"])])
top5_list = []
for rank, (d, orpha, conf) in enumerate(top5_raw, 1):
top5_list.append({
"rank": rank,
"disease": d,
"orpha_code": orpha,
"condence": round(conf, 3),
})
uncertainty = cd.get("uncertainty", False) or cd["condence"] < 0.60
diag = Diagnosis(
id = str(uuid.uuid4()),
case_id = case_id,
top5_nal = json.dumps(top5_list),
condence_scores = json.dumps({d: c for d,_,c in top5_raw}),
uncertainty_agged = uncertainty,
clinician_approved = cd["approved"],
clinician_notes = "Diagnosis conrmed by clinical review." if cd["approved"] else "",
nal_diagnosis = disease if cd["approved"] else None,
rounds_completed = 1 if cd["agents_agree"] else 2,
consensus_reached = cd["agents_agree"],
meta_agent_used = not cd["agents_agree"],
processing_time = round(random.uniform(4.2, 8.5), 1),
created_at = created + timedelta(minutes=random.randint(5,10)),
)
db.add(diag)
db.commit()
print(f" {len(CASES_DATA)} diagnoses created.")
# ── Seed Agent Outputs ───────────────────────────────────
print("\n[5/7] Seeding agent outputs...")
ao_count = 0
for case_id, cd, created in created_cases:
disease = cd["disease"]
top3_base = AGENT_TOP3.get(disease, [(disease, 0.80),(disease, 0.75),(disease, 0.65)])
for agent_name in AGENT_NAMES:
# Weights
w = {"GP":1.0,"Neurologist":1.2,"Geneticist":1.5,"Radiologist":1.1,"Immunologist":1.2}[agent_na
me]
# Agents agree or not
if cd["agents_agree"]:
conf_base = cd["condence"] * w * random.uniform(0.88, 0.98)
else:
# Some agents disagree
if agent_name in ["GP","Radiologist"]:
conf_base = cd["condence"] * 0.55 * random.uniform(0.80, 0.95)
else:
conf_base = cd["condence"] * w * random.uniform(0.85, 0.96)
conf_base = min(conf_base, 0.99)
# Adjust top3 by agent type
top3 = []
for j, (d, c) in enumerate(top3_base):
jitter = random.uniform(-0.04, 0.04)
top3.append({"rank":j+1,"disease":d,"condence":round(min(c+jitter,0.99),3)})
summary_map = {
"GP": f"Clinical assessment consistent with {disease}. Symptom pattern matches
established criteria.",
"Neurologist": f"Neurological presentation aligns with {disease}. CNS involvement cons
istent with diagnosis.",
"Geneticist": f"Genetic basis strongly supports {disease}. Family history and enzyme d
eciency pattern noted.",
"Radiologist": f"Structural ndings consistent with {disease}. Organ involvement pattern
conrmed.",
"Immunologist": f"Immune markers support {disease}. Inammatory prole matches ex
pected presentation.",
}
ao = AgentOutput(
id = str(uuid.uuid4()),
case_id = case_id,
agent_name = agent_name,
round_number = 1,
top3_diseases = json.dumps(top3),
overall_condence = round(conf_base, 3),
specialist_notes = summary_map[agent_name],
top_disease = top3[0]["disease"],
summary = summary_map[agent_name][:120],
created_at = created + timedelta(minutes=random.randint(1,8)),
)
db.add(ao)
ao_count += 1
db.commit()
print(f" {ao_count} agent outputs created.")
# ── Seed Feedback ────────────────────────────────────────
print("\n[6/7] Seeding feedback...")
fb_count = 0
for case_id, cd, created in created_cases:
if not cd["approved"]:
continue
disease = cd["disease"]
top5_raw = TOP5_MAP.get(disease, [(disease,"ORPHA000",cd["condence"])])
top5_dis = [d for d,_,c in top5_raw]
correct = cd.get("correct", True)
rank = 1 if correct else (top5_dis.index(disease)+1 if disease in top5_dis else None)
fb = Feedback(
id = str(uuid.uuid4()),
case_id = case_id,
system_top1 = top5_dis[0] if top5_dis else disease,
correct_diagnosis = disease,
was_top1_correct = correct,
was_in_top5 = rank is not None,
correct_rank = rank,
clinician_notes = "Conrmed by clinical and laboratory ndings.",
kb_gap_agged = False,
created_at = created + timedelta(minutes=random.randint(12,30)),
)
db.add(fb)
fb_count += 1
db.commit()
print(f" {fb_count} feedback records created.")
# ── Seed Audit Logs ──────────────────────────────────────
print("\n[7/7] Seeding audit logs...")
log_count = 0
for case_id, cd, created in created_cases:
disease = cd["disease"]
top5 = TOP5_MAP.get(disease,[(disease,"ORPHA000",cd["condence"])])
conf = int(cd["condence"]*100)
# Analysis complete log
db.add(AuditLog(
id = str(uuid.uuid4()),
case_id = case_id,
actor_id = user_id,
action = "analysis_complete",
details = json.dumps({"top_disease":disease,"condence":cd["condence"],"rounds":1 if
cd["agents_agree"] else 2}),
ip_address= "127.0.0.1",
created_at= created + timedelta(minutes=random.randint(5,10)),
))
log_count += 1
if cd["approved"]:
db.add(AuditLog(
id = str(uuid.uuid4()),
case_id = case_id,
actor_id = user_id,
action = "diagnosis_approved",
details = json.dumps({"top_disease":disease,"condence":cd["condence"]}),
ip_address= "127.0.0.1",
created_at= created + timedelta(minutes=random.randint(12,25)),
))
log_count += 1
db.commit()
print(f" {log_count} audit logs created.")
# ── Final summary ────────────────────────────────────────
print("\n" + "="*55)
print(" SEEDING COMPLETE!")
print("="*55)
total_cases = db.query(Case).count()
total_diags = db.query(Diagnosis).count()
total_ao = db.query(AgentOutput).count()
total_fb = db.query(Feedback).count()
total_logs = db.query(AuditLog).count()
approved = db.query(Diagnosis).lter(Diagnosis.clinician_approved==True).count()
pending = db.query(Diagnosis).lter(Diagnosis.clinician_approved==False).count()
correct_fb = db.query(Feedback).lter(Feedback.was_top1_correct==True).count()
accuracy = round(correct_fb/total_fb*100,1) if total_fb > 0 else 0
print(f"\n Cases: {total_cases}")
print(f" Diagnoses: {total_diags}")
print(f" Agent Outputs: {total_ao}")
print(f" Feedback: {total_fb}")
print(f" Audit Logs: {total_logs}")
print(f" Approved: {approved}")
print(f" Pending: {pending}")
print(f" Top-1 Accuracy: {accuracy}%")
print(f"\n Dashboard will now show real data!")
print(f" Go to: http://localhost:3000/dashboard")
print("="*55)
db.close()
