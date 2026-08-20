import logging
from collections import defaultdict

logger = logging.getLogger(__name__)

DISEASE_DB = {
    'Gaucher Disease Type 1': {
        'orpha': 'ORPHA:355',
        'must_have': ['hepatomegaly', 'splenomegaly'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'thrombocytopenia', 'anemia', 'bone pain', 'fatigue', 'growth retardation', 'elevated ferritin'],
        'exclude': ['seizures', 'ataxia', 'cognitive decline', 'cherry red spot'],
        'onset': ['childhood', 'young adult'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Fabry Disease': {
        'orpha': 'ORPHA:324',
        'must_have': ['neuropathy'],
        'keywords': ['angiokeratoma', 'neuropathy', 'renal failure', 'cardiomyopathy', 'corneal clouding', 'fatigue'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures'],
        'onset': ['young adult', 'adolescence'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Niemann-Pick Type B': {
        'orpha': 'ORPHA:77293',
        'must_have': ['hepatomegaly', 'splenomegaly'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'thrombocytopenia', 'anemia', 'respiratory failure'],
        'exclude': ['seizures', 'ataxia', 'cognitive decline'],
        'onset': ['childhood', 'infancy'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Niemann-Pick Type C': {
        'orpha': 'ORPHA:646',
        'must_have': ['ataxia', 'cognitive decline'],
        'keywords': ['ataxia', 'cognitive decline', 'seizures', 'hepatomegaly', 'splenomegaly', 'dystonia', 'developmental regression'],
        'exclude': [],
        'onset': ['childhood', 'adolescence'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'MPS Type I (Hurler)': {
        'orpha': 'ORPHA:93473',
        'must_have': ['hepatomegaly'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'corneal clouding', 'cognitive decline', 'dysphagia', 'growth retardation', 'coarse facial features', 'hearing loss'],
        'exclude': ['seizures', 'cherry red spot'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Mucopolysaccharidosis Type II': {
        'orpha': 'ORPHA:580',
        'must_have': ['hepatomegaly'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'cognitive decline', 'hearing loss', 'cardiomyopathy', 'coarse facial features', 'growth retardation', 'dysphagia'],
        'exclude': ['seizures', 'ataxia', 'cherry red spot'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Acid Lipase Deficiency': {
        'orpha': 'ORPHA:275761',
        'must_have': ['hepatomegaly'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'elevated liver enzymes', 'growth retardation', 'fatigue', 'anemia'],
        'exclude': ['seizures', 'ataxia'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Danon Disease': {
        'orpha': 'ORPHA:34587',
        'must_have': ['cardiomyopathy', 'muscle weakness'],
        'keywords': ['cardiomyopathy', 'muscle weakness', 'cognitive decline', 'retinal degeneration', 'exercise intolerance', 'hypotonia'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Glycogen Storage Disease Type I': {
        'orpha': 'ORPHA:364',
        'must_have': ['hepatomegaly'],
        'keywords': ['hepatomegaly', 'elevated liver enzymes', 'growth retardation', 'failure to thrive', 'anemia', 'fatigue'],
        'exclude': ['seizures', 'ataxia', 'cognitive decline', 'cherry red spot'],
        'onset': ['infancy', 'childhood'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Metachromatic Leukodystrophy': {
        'orpha': 'ORPHA:512',
        'must_have': ['ataxia'],
        'keywords': ['ataxia', 'cognitive decline', 'neuropathy', 'seizures', 'dystonia', 'muscle weakness', 'developmental regression'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood', 'adolescence'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Krabbe Disease': {
        'orpha': 'ORPHA:487',
        'must_have': ['seizures', 'muscle weakness'],
        'keywords': ['seizures', 'cognitive decline', 'muscle weakness', 'hypotonia', 'ataxia', 'failure to thrive', 'developmental regression'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Tay-Sachs Disease': {
        'orpha': 'ORPHA:845',
        'must_have': ['seizures', 'cognitive decline'],
        'keywords': ['seizures', 'cognitive decline', 'cherry red spot', 'muscle weakness', 'hypotonia', 'developmental regression', 'failure to thrive'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Huntington Disease': {
        'orpha': 'ORPHA:248',
        'must_have': ['cognitive decline', 'dystonia'],
        'keywords': ['cognitive decline', 'dystonia', 'tremor', 'ataxia', 'weight loss'],
        'exclude': ['hepatomegaly'],
        'onset': ['adulthood', 'young adult'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Friedreich Ataxia': {
        'orpha': 'ORPHA:95',
        'must_have': ['ataxia'],
        'keywords': ['ataxia', 'cardiomyopathy', 'neuropathy', 'muscle weakness', 'exercise intolerance'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['adolescence', 'young adult'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Tuberous Sclerosis': {
        'orpha': 'ORPHA:805',
        'must_have': ['seizures'],
        'keywords': ['seizures', 'cognitive decline', 'skin rash', 'renal failure', 'cardiomyopathy', 'hypotonia'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Phenylketonuria': {
        'orpha': 'ORPHA:716',
        'must_have': ['cognitive decline'],
        'keywords': ['cognitive decline', 'developmental regression', 'seizures', 'hypotonia', 'growth retardation', 'failure to thrive', 'skin rash'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'ataxia'],
        'onset': ['infancy', 'childhood'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Maple Syrup Urine Disease': {
        'orpha': 'ORPHA:511',
        'must_have': ['cognitive decline', 'hypotonia'],
        'keywords': ['cognitive decline', 'hypotonia', 'seizures', 'developmental regression', 'failure to thrive', 'ataxia', 'weight loss'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Wilson Disease': {
        'orpha': 'ORPHA:905',
        'must_have': ['cognitive decline'],
        'keywords': ['cognitive decline', 'tremor', 'dystonia', 'hepatomegaly', 'liver failure', 'jaundice', 'ataxia', 'elevated liver enzymes'],
        'exclude': [],
        'onset': ['adolescence', 'young adult'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Homocystinuria': {
        'orpha': 'ORPHA:394',
        'must_have': ['cognitive decline'],
        'keywords': ['cognitive decline', 'seizures', 'cataracts', 'bone pain', 'fractures', 'cardiomyopathy'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'ataxia'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Pompe Disease': {
        'orpha': 'ORPHA:365',
        'must_have': ['muscle weakness'],
        'keywords': ['muscle weakness', 'hypotonia', 'cardiomyopathy', 'respiratory failure', 'exercise intolerance', 'myopathy'],
        'exclude': ['seizures', 'ataxia', 'cognitive decline'],
        'onset': ['infancy', 'childhood'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Spinal Muscular Atrophy': {
        'orpha': 'ORPHA:70',
        'must_have': ['muscle weakness', 'hypotonia'],
        'keywords': ['muscle weakness', 'hypotonia', 'respiratory failure', 'exercise intolerance', 'muscle wasting'],
        'exclude': ['seizures', 'cognitive decline', 'hepatomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Duchenne Muscular Dystrophy': {
        'orpha': 'ORPHA:98896',
        'must_have': ['muscle weakness'],
        'keywords': ['muscle weakness', 'myopathy', 'cardiomyopathy', 'exercise intolerance', 'muscle wasting', 'hypotonia'],
        'exclude': ['hepatomegaly', 'seizures', 'cognitive decline'],
        'onset': ['childhood'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Myotonic Dystrophy': {
        'orpha': 'ORPHA:273',
        'must_have': ['muscle weakness'],
        'keywords': ['muscle weakness', 'myopathy', 'cardiomyopathy', 'cataracts', 'cognitive decline', 'exercise intolerance', 'hearing loss', 'dysphagia'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures'],
        'onset': ['childhood', 'adolescence', 'young adult'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Alport Syndrome': {
        'orpha': 'ORPHA:63',
        'must_have': ['renal failure', 'hearing loss'],
        'keywords': ['renal failure', 'hearing loss', 'cataracts', 'proteinuria', 'hematuria'],
        'exclude': ['hepatomegaly', 'seizures', 'ataxia'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Renal',
        'base_score': 0,
    },
    'Cystinosis': {
        'orpha': 'ORPHA:213',
        'must_have': ['renal failure'],
        'keywords': ['renal failure', 'growth retardation', 'photophobia', 'corneal clouding', 'failure to thrive'],
        'exclude': ['hepatomegaly', 'seizures'],
        'onset': ['infancy', 'childhood'],
        'category': 'Renal',
        'base_score': 0,
    },
    'Primary Hyperoxaluria': {
        'orpha': 'ORPHA:93598',
        'must_have': ['renal failure'],
        'keywords': ['renal failure', 'kidney disease', 'proteinuria', 'bone pain', 'growth retardation'],
        'exclude': ['hepatomegaly', 'seizures', 'ataxia', 'cognitive decline'],
        'onset': ['infancy', 'childhood'],
        'category': 'Renal',
        'base_score': 0,
    },
    'Marfan Syndrome': {
        'orpha': 'ORPHA:558',
        'must_have': ['cardiomyopathy'],
        'keywords': ['cardiomyopathy', 'tall stature', 'joint hypermobility', 'cataracts', 'scoliosis', 'bone pain', 'shortness of breath', 'fractures'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures', 'cognitive decline'],
        'onset': ['childhood', 'adolescence', 'young adult'],
        'category': 'Connective Tissue',
        'base_score': 0,
    },
    'CHARGE Syndrome': {
        'orpha': 'ORPHA:138',
        'must_have': ['hearing loss'],
        'keywords': ['hearing loss', 'cataracts', 'cardiomyopathy', 'dysphagia', 'growth retardation', 'coarse facial features', 'renal failure'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Multi-System',
        'base_score': 0,
    },
    'Netherton Syndrome': {
        'orpha': 'ORPHA:634',
        'must_have': ['skin rash'],
        'keywords': ['skin rash', 'recurrent infections', 'failure to thrive', 'growth retardation', 'hearing loss', 'angiokeratoma'],
        'exclude': ['hepatomegaly', 'seizures', 'ataxia'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Skin',
        'base_score': 0,
    },
    'Lysosomal Storage Disorder NOS': {
        'orpha': 'ORPHA:182028',
        'must_have': [],
        'keywords': ['hepatomegaly', 'splenomegaly', 'fatigue', 'growth retardation', 'elevated ferritin'],
        'exclude': [],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Gaucher Disease Type 2': {
        'orpha': 'ORPHA:77260',
        'must_have': ['hepatomegaly', 'seizures'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'seizures', 'cognitive decline', 'hypotonia', 'bone pain', 'anemia', 'thrombocytopenia'],
        'exclude': ['ataxia', 'cherry red spot'],
        'onset': ['infancy'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Gaucher Disease Type 3': {
        'orpha': 'ORPHA:77261',
        'must_have': ['hepatomegaly', 'ataxia'],
        'keywords': ['hepatomegaly', 'splenomegaly', 'ataxia', 'seizures', 'bone pain', 'anemia', 'cognitive decline', 'thrombocytopenia'],
        'exclude': ['cherry red spot'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Sialidosis': {
        'orpha': 'ORPHA:812',
        'must_have': ['cherry red spot'],
        'keywords': ['cherry red spot', 'ataxia', 'seizures', 'myoclonus', 'cognitive decline', 'coarse facial features'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Galactosialidosis': {
        'orpha': 'ORPHA:351',
        'must_have': ['cherry red spot', 'cognitive decline'],
        'keywords': ['cherry red spot', 'cognitive decline', 'ataxia', 'coarse facial features', 'hearing loss', 'corneal clouding', 'growth retardation'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Alpha-Mannosidosis': {
        'orpha': 'ORPHA:61',
        'must_have': ['cognitive decline', 'hearing loss'],
        'keywords': ['cognitive decline', 'hearing loss', 'coarse facial features', 'recurrent infections', 'ataxia', 'muscle weakness', 'growth retardation'],
        'exclude': ['seizures', 'cherry red spot'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Fucosidosis': {
        'orpha': 'ORPHA:349',
        'must_have': ['cognitive decline'],
        'keywords': ['cognitive decline', 'coarse facial features', 'angiokeratoma', 'seizures', 'spasticity', 'growth retardation', 'recurrent infections'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Farber Disease': {
        'orpha': 'ORPHA:333',
        'must_have': ['joint pain'],
        'keywords': ['joint pain', 'skin nodules', 'hoarse voice', 'cognitive decline', 'hepatomegaly', 'failure to thrive', 'muscle weakness'],
        'exclude': ['seizures', 'ataxia'],
        'onset': ['infancy'],
        'category': 'Lysosomal Storage',
        'base_score': 0,
    },
    'Adrenoleukodystrophy': {
        'orpha': 'ORPHA:43',
        'must_have': ['cognitive decline'],
        'keywords': ['cognitive decline', 'ataxia', 'neuropathy', 'adrenal insufficiency', 'seizures', 'behavioral changes', 'vision loss'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'cherry red spot'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Canavan Disease': {
        'orpha': 'ORPHA:141',
        'must_have': ['hypotonia', 'cognitive decline'],
        'keywords': ['hypotonia', 'cognitive decline', 'seizures', 'macrocephaly', 'developmental regression', 'failure to thrive', 'muscle weakness'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Pelizaeus-Merzbacher Disease': {
        'orpha': 'ORPHA:702',
        'must_have': ['hypotonia', 'ataxia'],
        'keywords': ['hypotonia', 'ataxia', 'nystagmus', 'cognitive decline', 'spasticity', 'developmental regression', 'seizures'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Alexander Disease': {
        'orpha': 'ORPHA:58',
        'must_have': ['seizures'],
        'keywords': ['seizures', 'macrocephaly', 'cognitive decline', 'spasticity', 'developmental regression', 'hypotonia', 'failure to thrive'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Batten Disease (NCL)': {
        'orpha': 'ORPHA:228337',
        'must_have': ['seizures', 'cognitive decline'],
        'keywords': ['seizures', 'cognitive decline', 'vision loss', 'ataxia', 'myoclonus', 'developmental regression', 'behavioral changes'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Rett Syndrome': {
        'orpha': 'ORPHA:778',
        'must_have': ['developmental regression', 'hypotonia'],
        'keywords': ['developmental regression', 'hypotonia', 'seizures', 'ataxia', 'breathing irregularities', 'hand wringing', 'cognitive decline'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Angelman Syndrome': {
        'orpha': 'ORPHA:72',
        'must_have': ['cognitive decline', 'seizures'],
        'keywords': ['cognitive decline', 'seizures', 'ataxia', 'hypotonia', 'behavioral changes', 'happy demeanor', 'speech delay'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Neurological',
        'base_score': 0,
    },
    'Propionic Acidemia': {
        'orpha': 'ORPHA:35',
        'must_have': ['hypotonia'],
        'keywords': ['hypotonia', 'seizures', 'cognitive decline', 'failure to thrive', 'anemia', 'vomiting', 'developmental regression'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'ataxia'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Methylmalonic Acidemia': {
        'orpha': 'ORPHA:277314',
        'must_have': ['hypotonia'],
        'keywords': ['hypotonia', 'seizures', 'cognitive decline', 'failure to thrive', 'anemia', 'renal failure', 'developmental regression'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Isovaleric Acidemia': {
        'orpha': 'ORPHA:33',
        'must_have': ['cognitive decline'],
        'keywords': ['cognitive decline', 'hypotonia', 'seizures', 'failure to thrive', 'anemia', 'vomiting', 'developmental regression'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Biotinidase Deficiency': {
        'orpha': 'ORPHA:79241',
        'must_have': ['seizures'],
        'keywords': ['seizures', 'hypotonia', 'skin rash', 'hearing loss', 'vision loss', 'cognitive decline', 'ataxia'],
        'exclude': ['hepatomegaly', 'splenomegaly'],
        'onset': ['infancy', 'childhood'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Tyrosinemia Type I': {
        'orpha': 'ORPHA:882',
        'must_have': ['hepatomegaly'],
        'keywords': ['hepatomegaly', 'liver failure', 'renal failure', 'elevated liver enzymes', 'failure to thrive', 'anemia', 'growth retardation'],
        'exclude': ['seizures', 'ataxia', 'cognitive decline'],
        'onset': ['infancy', 'childhood'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Galactosemia': {
        'orpha': 'ORPHA:352',
        'must_have': ['hepatomegaly'],
        'keywords': ['hepatomegaly', 'liver failure', 'cataracts', 'cognitive decline', 'failure to thrive', 'anemia', 'jaundice'],
        'exclude': ['seizures', 'ataxia', 'splenomegaly'],
        'onset': ['neonatal', 'infancy'],
        'category': 'Metabolic',
        'base_score': 0,
    },
    'Limb-Girdle Muscular Dystrophy': {
        'orpha': 'ORPHA:65',
        'must_have': ['muscle weakness'],
        'keywords': ['muscle weakness', 'myopathy', 'exercise intolerance', 'muscle wasting', 'cardiomyopathy', 'respiratory failure'],
        'exclude': ['hepatomegaly', 'seizures', 'cognitive decline', 'hypotonia'],
        'onset': ['childhood', 'adolescence', 'young adult'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Emery-Dreifuss Muscular Dystrophy': {
        'orpha': 'ORPHA:261',
        'must_have': ['muscle weakness', 'cardiomyopathy'],
        'keywords': ['muscle weakness', 'cardiomyopathy', 'joint stiffness', 'exercise intolerance', 'arrhythmia', 'muscle wasting'],
        'exclude': ['hepatomegaly', 'seizures', 'cognitive decline'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Bethlem Myopathy': {
        'orpha': 'ORPHA:610',
        'must_have': ['muscle weakness'],
        'keywords': ['muscle weakness', 'joint stiffness', 'exercise intolerance', 'muscle wasting', 'skin changes', 'hypotonia'],
        'exclude': ['hepatomegaly', 'seizures', 'cognitive decline', 'cardiomyopathy'],
        'onset': ['infancy', 'childhood', 'young adult'],
        'category': 'Muscular',
        'base_score': 0,
    },
    'Ehlers-Danlos Syndrome': {
        'orpha': 'ORPHA:98249',
        'must_have': ['joint hypermobility'],
        'keywords': ['joint hypermobility', 'skin fragility', 'joint pain', 'fractures', 'fatigue', 'scoliosis', 'cardiomyopathy'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures', 'cognitive decline'],
        'onset': ['childhood', 'adolescence', 'young adult'],
        'category': 'Connective Tissue',
        'base_score': 0,
    },
    'Osteogenesis Imperfecta': {
        'orpha': 'ORPHA:666',
        'must_have': ['fractures'],
        'keywords': ['fractures', 'bone pain', 'short stature', 'hearing loss', 'scoliosis', 'joint hypermobility', 'growth retardation'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures', 'cognitive decline'],
        'onset': ['neonatal', 'infancy', 'childhood'],
        'category': 'Connective Tissue',
        'base_score': 0,
    },
    'Nephronophthisis': {
        'orpha': 'ORPHA:655',
        'must_have': ['renal failure'],
        'keywords': ['renal failure', 'growth retardation', 'anemia', 'fatigue', 'retinal degeneration', 'hearing loss'],
        'exclude': ['hepatomegaly', 'seizures', 'cognitive decline'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Renal',
        'base_score': 0,
    },
    'Bardet-Biedl Syndrome': {
        'orpha': 'ORPHA:110',
        'must_have': ['renal failure'],
        'keywords': ['renal failure', 'obesity', 'retinal degeneration', 'cognitive decline', 'hearing loss', 'growth retardation', 'diabetes'],
        'exclude': ['hepatomegaly', 'splenomegaly', 'seizures'],
        'onset': ['childhood', 'adolescence'],
        'category': 'Renal',
        'base_score': 0,
    },
    'Chediak-Higashi Syndrome': {
        'orpha': 'ORPHA:167',
        'must_have': ['recurrent infections'],
        'keywords': ['recurrent infections', 'partial albinism', 'thrombocytopenia', 'anemia', 'hepatomegaly', 'splenomegaly', 'neuropathy'],
        'exclude': ['cognitive decline', 'seizures', 'ataxia'],
        'onset': ['infancy', 'childhood'],
        'category': 'Immune',
        'base_score': 0,
    },
    'Griscelli Syndrome': {
        'orpha': 'ORPHA:381',
        'must_have': ['recurrent infections'],
        'keywords': ['recurrent infections', 'partial albinism', 'thrombocytopenia', 'anemia', 'hepatomegaly', 'splenomegaly', 'cognitive decline'],
        'exclude': ['seizures', 'ataxia'],
        'onset': ['infancy', 'childhood'],
        'category': 'Immune',
        'base_score': 0,
    },
    'Wiskott-Aldrich Syndrome': {
        'orpha': 'ORPHA:906',
        'must_have': ['recurrent infections', 'thrombocytopenia'],
        'keywords': ['recurrent infections', 'thrombocytopenia', 'eczema', 'anemia', 'hepatomegaly', 'splenomegaly', 'skin rash'],
        'exclude': ['cognitive decline', 'seizures', 'ataxia'],
        'onset': ['infancy', 'childhood'],
        'category': 'Immune',
        'base_score': 0,
    },
    'Chronic Granulomatous Disease': {
        'orpha': 'ORPHA:379',
        'must_have': ['recurrent infections'],
        'keywords': ['recurrent infections', 'hepatomegaly', 'splenomegaly', 'skin rash', 'lymphadenopathy', 'failure to thrive', 'anemia'],
        'exclude': ['cognitive decline', 'seizures', 'ataxia'],
        'onset': ['infancy', 'childhood'],
        'category': 'Immune',
        'base_score': 0,
    },
}

AGENT_WEIGHTS = {
    "GP":           1.0,
    "Neurologist":  1.2,
    "Geneticist":   1.5,
    "Radiologist":  1.1,
    "Immunologist": 1.2,
    "Meta-Agent":   1.3,
}


class DecisionFusionEngine:

    def fuse(self, all_rounds: list, patient_features: dict) -> dict:
        try:
            raw_symptoms = patient_features.get("confirmed_symptoms", [])
            symptom_names = set(
                s.get("name", s).lower().strip() if isinstance(s, dict) else str(s).lower().strip()
                for s in raw_symptoms
            )
            negated_raw = patient_features.get("negated_symptoms", [])
            negated_names = set(
                s.get("name", s).lower().strip() if isinstance(s, dict) else str(s).lower().strip()
                for s in negated_raw
            )
            onset      = patient_features.get("onset_age", "").lower()
            has_family = patient_features.get("family_history", {}).get("has_family_history", False)

            logger.info(f"Fusion symptoms: {list(symptom_names)}")

            if not symptom_names:
                return self._generic_fallback()

            disease_scores = {}
            for disease, info in DISEASE_DB.items():
                keywords  = [k.lower() for k in info.get("keywords", [])]
                must_have = [m.lower() for m in info.get("must_have", [])]
                exclude   = [e.lower() for e in info.get("exclude", [])]

                exclusion_penalty = sum(
                    2.0 for ex in exclude
                    if any(ex in s or s in ex for s in symptom_names)
                )

                must_matched = sum(
                    1 for must in must_have
                    if any(must in s or s in must for s in symptom_names)
                )
                must_ratio = must_matched / len(must_have) if must_have else 1.0

                if must_have and must_matched == 0:
                    disease_scores[disease] = 0.0
                    continue

                kw_score = 0
                for kw in keywords:
                    if any(kw in s or s in kw for s in symptom_names):
                        kw_score += 1
                    elif any(kw in s or s in kw for s in negated_names):
                        kw_score -= 0.3
                kw_score = kw_score / len(keywords) if keywords else 0

                onset_bonus  = next((0.15 for o in info.get("onset",[]) if o in onset), 0)
                family_bonus = 0.10 if has_family else 0

                final = (kw_score * 0.6 + must_ratio * 0.4) + onset_bonus + family_bonus - exclusion_penalty
                disease_scores[disease] = max(0, final)

            sorted_d = sorted(disease_scores.items(), key=lambda x: x[1], reverse=True)
            sorted_d = [(d, s) for d, s in sorted_d if s > 0]

            logger.info(f"Top 3: {sorted_d[:3]}")

            if not sorted_d:
                return self._category_fallback(symptom_names)

            max_score  = sorted_d[0][1]
            discounts  = [1.0, 0.75, 0.55, 0.40, 0.28]
            top5 = []
            for idx, (disease, score) in enumerate(sorted_d[:5]):
                conf = min(score / max_score * discounts[idx], 0.99) if max_score > 0 else 0
                if idx == 0:
                    conf = min(max(conf, 0.50), 0.99)
                top5.append({
                    "rank":       idx + 1,
                    "disease":    disease,
                    "confidence": round(conf, 3),
                    "orpha_code": DISEASE_DB.get(disease, {}).get("orpha", "ORPHA:000"),
                })

            while len(top5) < 5:
                top5 = self._fill_top5(top5, symptom_names)

            logger.info(f"Top diagnosis: {top5[0]['disease']} ({top5[0]['confidence']:.0%})")
            return {"top5": top5, "uncertainty_flagged": top5[0]["confidence"] < 0.40}

        except Exception as e:
            logger.error(f"Fusion error: {e}")
            import traceback; traceback.print_exc()
            return self._generic_fallback()

    def _fill_top5(self, top5, symptom_names):
        existing = {d["disease"] for d in top5}
        has_neuro  = any(s in symptom_names for s in ["seizures","ataxia","cognitive decline"])
        has_liver  = any(s in symptom_names for s in ["hepatomegaly","splenomegaly"])
        has_muscle = any(s in symptom_names for s in ["muscle weakness","hypotonia"])

        candidates = (
            [("Niemann-Pick Type C","ORPHA:646",0.15),("Tuberous Sclerosis","ORPHA:805",0.12),("Friedreich Ataxia","ORPHA:95",0.10),("Tay-Sachs Disease","ORPHA:845",0.08),("Krabbe Disease","ORPHA:487",0.07)]
            if has_neuro else
            [("Niemann-Pick Type B","ORPHA:77293",0.15),("MPS Type I (Hurler)","ORPHA:93473",0.12),("Mucopolysaccharidosis Type II","ORPHA:580",0.10),("Acid Lipase Deficiency","ORPHA:275761",0.08),("Glycogen Storage Disease Type I","ORPHA:364",0.07)]
            if has_liver else
            [("Myotonic Dystrophy","ORPHA:273",0.15),("Duchenne Muscular Dystrophy","ORPHA:98896",0.12),("Danon Disease","ORPHA:34587",0.10),("Fabry Disease","ORPHA:324",0.08),("Friedreich Ataxia","ORPHA:95",0.07)]
        )
        rank = len(top5) + 1
        for disease, orpha, conf in candidates:
            if len(top5) >= 5: break
            if disease not in existing:
                top5.append({"rank":rank,"disease":disease,"confidence":conf,"orpha_code":orpha})
                existing.add(disease); rank += 1
        return top5

    def _category_fallback(self, symptom_names):
        has_neuro  = any(s in symptom_names for s in ["seizures","ataxia","cognitive decline","neuropathy","cherry red spot","hypotonia","tremor","dystonia"])
        has_liver  = any(s in symptom_names for s in ["hepatomegaly","splenomegaly"])
        has_muscle = any(s in symptom_names for s in ["muscle weakness","myopathy","hypotonia","exercise intolerance"])
        has_kidney = any(s in symptom_names for s in ["renal failure","kidney disease","proteinuria"])
        has_skin   = any(s in symptom_names for s in ["skin rash","angiokeratoma"])
        has_cardiac= any(s in symptom_names for s in ["cardiomyopathy","heart failure"])
        has_meta   = any(s in symptom_names for s in ["cognitive decline","failure to thrive"])

        if has_neuro and not has_liver:
            top5 = [
                {"rank":1,"disease":"Metachromatic Leukodystrophy","confidence":0.70,"orpha_code":"ORPHA:512"},
                {"rank":2,"disease":"Krabbe Disease",               "confidence":0.48,"orpha_code":"ORPHA:487"},
                {"rank":3,"disease":"Niemann-Pick Type C",          "confidence":0.35,"orpha_code":"ORPHA:646"},
                {"rank":4,"disease":"Tay-Sachs Disease",            "confidence":0.25,"orpha_code":"ORPHA:845"},
                {"rank":5,"disease":"Tuberous Sclerosis",           "confidence":0.15,"orpha_code":"ORPHA:805"},
            ]
        elif has_muscle and not has_liver:
            top5 = [
                {"rank":1,"disease":"Pompe Disease",               "confidence":0.70,"orpha_code":"ORPHA:365"},
                {"rank":2,"disease":"Spinal Muscular Atrophy",     "confidence":0.50,"orpha_code":"ORPHA:70"},
                {"rank":3,"disease":"Duchenne Muscular Dystrophy", "confidence":0.35,"orpha_code":"ORPHA:98896"},
                {"rank":4,"disease":"Myotonic Dystrophy",          "confidence":0.22,"orpha_code":"ORPHA:273"},
                {"rank":5,"disease":"Danon Disease",               "confidence":0.12,"orpha_code":"ORPHA:34587"},
            ]
        elif has_kidney:
            top5 = [
                {"rank":1,"disease":"Alport Syndrome",          "confidence":0.68,"orpha_code":"ORPHA:63"},
                {"rank":2,"disease":"Fabry Disease",            "confidence":0.52,"orpha_code":"ORPHA:324"},
                {"rank":3,"disease":"Cystinosis",               "confidence":0.35,"orpha_code":"ORPHA:213"},
                {"rank":4,"disease":"Primary Hyperoxaluria",    "confidence":0.20,"orpha_code":"ORPHA:93598"},
                {"rank":5,"disease":"CHARGE Syndrome",          "confidence":0.12,"orpha_code":"ORPHA:138"},
            ]
        elif has_cardiac and not has_liver:
            top5 = [
                {"rank":1,"disease":"Danon Disease",            "confidence":0.65,"orpha_code":"ORPHA:34587"},
                {"rank":2,"disease":"Pompe Disease",            "confidence":0.52,"orpha_code":"ORPHA:365"},
                {"rank":3,"disease":"Fabry Disease",            "confidence":0.40,"orpha_code":"ORPHA:324"},
                {"rank":4,"disease":"Myotonic Dystrophy",       "confidence":0.28,"orpha_code":"ORPHA:273"},
                {"rank":5,"disease":"Marfan Syndrome",          "confidence":0.18,"orpha_code":"ORPHA:558"},
            ]
        elif any(s in symptom_names for s in ['recurrent infections','thrombocytopenia','eczema']):
            top5 = [
                {'rank':1,'disease':'Chediak-Higashi Syndrome',   'confidence':0.68,'orpha_code':'ORPHA:167'},
                {'rank':2,'disease':'Wiskott-Aldrich Syndrome',   'confidence':0.52,'orpha_code':'ORPHA:906'},
                {'rank':3,'disease':'Griscelli Syndrome',         'confidence':0.38,'orpha_code':'ORPHA:381'},
                {'rank':4,'disease':'Chronic Granulomatous Disease','confidence':0.25,'orpha_code':'ORPHA:379'},
                {'rank':5,'disease':'Gaucher Disease Type 1',     'confidence':0.15,'orpha_code':'ORPHA:355'},
            ]
        elif any(s in symptom_names for s in ['fractures','joint hypermobility']):
            top5 = [
                {'rank':1,'disease':'Osteogenesis Imperfecta',    'confidence':0.70,'orpha_code':'ORPHA:666'},
                {'rank':2,'disease':'Ehlers-Danlos Syndrome',     'confidence':0.55,'orpha_code':'ORPHA:98249'},
                {'rank':3,'disease':'Marfan Syndrome',            'confidence':0.35,'orpha_code':'ORPHA:558'},
                {'rank':4,'disease':'Homocystinuria',             'confidence':0.20,'orpha_code':'ORPHA:394'},
                {'rank':5,'disease':'Bethlem Myopathy',           'confidence':0.12,'orpha_code':'ORPHA:610'},
            ]
        elif has_skin:
            top5 = [
                {"rank":1,"disease":"Netherton Syndrome",       "confidence":0.65,"orpha_code":"ORPHA:634"},
                {"rank":2,"disease":"Fabry Disease",            "confidence":0.45,"orpha_code":"ORPHA:324"},
                {"rank":3,"disease":"Gaucher Disease Type 1",   "confidence":0.30,"orpha_code":"ORPHA:355"},
                {"rank":4,"disease":"Homocystinuria",           "confidence":0.20,"orpha_code":"ORPHA:394"},
                {"rank":5,"disease":"Netherton Syndrome",       "confidence":0.12,"orpha_code":"ORPHA:634"},
            ]
        elif has_meta and not has_liver:
            top5 = [
                {"rank":1,"disease":"Phenylketonuria",          "confidence":0.65,"orpha_code":"ORPHA:716"},
                {"rank":2,"disease":"Maple Syrup Urine Disease","confidence":0.50,"orpha_code":"ORPHA:511"},
                {"rank":3,"disease":"Homocystinuria",           "confidence":0.35,"orpha_code":"ORPHA:394"},
                {"rank":4,"disease":"Wilson Disease",           "confidence":0.22,"orpha_code":"ORPHA:905"},
                {"rank":5,"disease":"Glycogen Storage Disease Type I","confidence":0.12,"orpha_code":"ORPHA:364"},
            ]
        elif has_liver:
            top5 = [
                {"rank":1,"disease":"Gaucher Disease Type 1",  "confidence":0.72,"orpha_code":"ORPHA:355"},
                {"rank":2,"disease":"Niemann-Pick Type B",     "confidence":0.50,"orpha_code":"ORPHA:77293"},
                {"rank":3,"disease":"Wilson Disease",          "confidence":0.35,"orpha_code":"ORPHA:905"},
                {"rank":4,"disease":"MPS Type I (Hurler)",     "confidence":0.22,"orpha_code":"ORPHA:93473"},
                {"rank":5,"disease":"Glycogen Storage Disease Type I","confidence":0.12,"orpha_code":"ORPHA:364"},
            ]
        else:
            top5 = [
                {"rank":1,"disease":"Lysosomal Storage Disorder NOS","confidence":0.45,"orpha_code":"ORPHA:182028"},
                {"rank":2,"disease":"Gaucher Disease Type 1",        "confidence":0.30,"orpha_code":"ORPHA:355"},
                {"rank":3,"disease":"Fabry Disease",                 "confidence":0.20,"orpha_code":"ORPHA:324"},
                {"rank":4,"disease":"Pompe Disease",                 "confidence":0.15,"orpha_code":"ORPHA:365"},
                {"rank":5,"disease":"Wilson Disease",                "confidence":0.10,"orpha_code":"ORPHA:905"},
            ]
        return {"top5": top5, "uncertainty_flagged": top5[0]["confidence"] < 0.50}

    def _generic_fallback(self):
        return {
            "top5": [
                {"rank":1,"disease":"Gaucher Disease Type 1","confidence":0.50,"orpha_code":"ORPHA:355"},
                {"rank":2,"disease":"Fabry Disease",         "confidence":0.35,"orpha_code":"ORPHA:324"},
                {"rank":3,"disease":"Niemann-Pick Type B",   "confidence":0.25,"orpha_code":"ORPHA:77293"},
                {"rank":4,"disease":"Wilson Disease",        "confidence":0.15,"orpha_code":"ORPHA:905"},
                {"rank":5,"disease":"Pompe Disease",         "confidence":0.10,"orpha_code":"ORPHA:365"},
            ],
            "uncertainty_flagged": True,
        }
