import psycopg2
import re
import sys
import os

# Connect to database using credentials from .env
DB_URL = "aws-0-ap-southeast-1.pooler.supabase.com"
DB_NAME = "postgres"
DB_USER = "postgres.lygsnlknbkochocevupx"
DB_PASS = "Yaliads#2003"

def get_connection():
    return psycopg2.connect(
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASS,
        host=DB_URL,
        port=5432,
        sslmode="require"
    )

def main():
    print("Starting handbook reprocessing...")
    conn = get_connection()
    cur = conn.cursor()

    # 1. Official 121 Courses from Annex (a)
    # code -> (name, total_intake, stream, duration_years, degree_title, min_eligibility)
    courses_data = {
        '001': {
            'name': 'Medicine',
            'intake': 2095,
            'stream': 'Biological Science',
            'duration': 5.0,
            'degree': 'Bachelor of Medicine, Bachelor of Surgery',
            'eligibility': 'At least two ‘C’ grades and a ‘S’ grade in Biology, Chemistry and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '002': {
            'name': 'Dental Surgery',
            'intake': 130,
            'stream': 'Biological Science',
            'duration': 5.0,
            'degree': 'Bachelor of Dental Surgery',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '003': {
            'name': 'Veterinary Science',
            'intake': 110,
            'stream': 'Biological Science',
            'duration': 5.0,
            'degree': 'Bachelor of Veterinary Science',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '004': {
            'name': 'Agriculture',
            'intake': 820,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Agriculture',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Biology and one of Agricultural Science, Physics or Chemistry at the G.C.E. (Advanced Level) Examination.'
        },
        '005': {
            'name': 'Food Science & Nutrition',
            'intake': 165,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Food Science & Nutrition',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '006': {
            'name': 'Biological Science',
            'intake': 1683,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science in Biological Science / Bachelor of Science Honours',
            'eligibility': 'At least ‘S’ grades in Chemistry, Biology and one of Agricultural Science, Physics or Chemistry at the G.C.E. (Advanced Level) Examination.'
        },
        '007': {
            'name': 'Applied Sciences (Biological Science)',
            'intake': 425,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science in Applied Sciences / Bachelor of Science Honours',
            'eligibility': 'At least ‘S’ grades in Chemistry, Biology and one of Agricultural Science, Physics or Chemistry at the G.C.E. (Advanced Level) Examination.'
        },
        '008': {
            'name': 'Engineering',
            'intake': 2238,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of the Science of Engineering Honours',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Combined Mathematics and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '009': {
            'name': 'Engineering (EM)',
            'intake': 80,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of the Science of Engineering Honours in Earth Resources Engineering',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Combined Mathematics and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '010': {
            'name': 'Engineering (TM)',
            'intake': 98,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of the Science of Engineering Honours in Textile & Apparel Engineering',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Combined Mathematics and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '011': {
            'name': 'Quantity Surveying',
            'intake': 152,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Quantity Surveying',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics or Higher Mathematics, Physics or Chemistry or Accounting, and a Credit Pass in English and Mathematics at G.C.E. (O/L).'
        },
        '012': {
            'name': 'Computer Science',
            'intake': 716,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science in Computer Science / Bachelor of Science Honours in Computer Science',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics, Higher Mathematics or Physics and related subjects at the G.C.E. (Advanced Level) Examination.'
        },
        '013': {
            'name': 'Physical Science',
            'intake': 2312,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science in Physical Science / Bachelor of Science Honours',
            'eligibility': 'At least ‘S’ grades in Combined Mathematics, Chemistry or Physics, and a third subject from approved Physical Science subjects at the G.C.E. (A/L) Examination.'
        },
        '014': {
            'name': 'Surveying Science',
            'intake': 165,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Surveying Sciences',
            'eligibility': 'At least three ‘S’ grades in Physics, Combined Mathematics and any other subject from the approved list at the G.C.E. (Advanced Level) Examination.'
        },
        '015': {
            'name': 'Applied Sciences (Physical Science)',
            'intake': 778,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science in Applied Sciences / Bachelor of Science Honours',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics, Physics and Chemistry at the G.C.E. (Advanced Level) Examination.'
        },
        '016': {
            'name': 'Management',
            'intake': 5474,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Business Administration Honours / Bachelor of Science Honours in Management',
            'eligibility': 'At least ‘S’ grades in three subjects of the Commerce Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '017': {
            'name': 'Real Estate Management and Valuation',
            'intake': 70,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Real Estate Management and Valuation',
            'eligibility': 'At least ‘S’ grades in three subjects of the Commerce Stream at the G.C.E. (Advanced Level) Examination, with Economics or Business Studies.'
        },
        '018': {
            'name': 'Commerce',
            'intake': 884,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Commerce Honours',
            'eligibility': 'At least ‘S’ grades in three subjects of the Commerce Stream at the G.C.E. (Advanced Level) Examination, with Accounting and Business Studies.'
        },
        '019': {
            'name': 'Arts (including Additional Intake)',
            'intake': 6983,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts / Bachelor of Arts Honours',
            'eligibility': 'At least ‘S’ grades for three subjects of the Arts Stream at the G.C.E. (Advanced Level) Examination, selected according to UGC basket rules.'
        },
        '020': {
            'name': 'Arts (SP) - Mass Media',
            'intake': 110,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Mass Media',
            'eligibility': 'At least ‘S’ grades in any three subjects at the G.C.E. (Advanced Level) Examination and a pass in the Practical/Aptitude Test.'
        },
        '021': {
            'name': 'Arts (SAB)',
            'intake': 350,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts / Bachelor of Arts Honours',
            'eligibility': 'At least ‘S’ grades for three subjects in Arts Stream or Commerce Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '022': {
            'name': 'Management Studies (TV)',
            'intake': 462,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management / Bachelor of Science Honours in Management',
            'eligibility': 'At least ‘S’ grades in three subjects in any stream at the G.C.E. (A/L) Examination and at least a Credit Pass (C) in English at G.C.E. (O/L).'
        },
        '023': {
            'name': 'Architecture',
            'intake': 100,
            'stream': 'Other Streams',
            'duration': 5.0,
            'degree': 'Bachelor of Architecture Honours',
            'eligibility': 'At least three ‘S’ grades in approved subjects at G.C.E. (A/L), passes in English and Mathematics at G.C.E. (O/L), and a pass in the Aptitude Test.'
        },
        '024': {
            'name': 'Design',
            'intake': 87,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Design Honours',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L), passes in English and Mathematics at G.C.E. (O/L), and a pass in the Aptitude Test.'
        },
        '025': {
            'name': 'Law',
            'intake': 495,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Laws (LL.B.)',
            'eligibility': 'At least three ‘S’ grades in Arts, Commerce, Biological Science, Physical Science or Technology streams, and Credit Passes in English and Sinhala/Tamil at G.C.E. (O/L).'
        },
        '026': {
            'name': 'Information Technology (IT)',
            'intake': 251,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Information Technology',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) with Mathematics, Physics, Chemistry, Economics or ICT, and a Credit Pass in English at G.C.E. (O/L).'
        },
        '027': {
            'name': 'Management and Information Technology (MIT)',
            'intake': 119,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Management and Information Technology',
            'eligibility': 'At least three ‘S’ grades with Mathematics or Higher Mathematics at G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '028': {
            'name': 'Management and Public Policy',
            'intake': 100,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Management and Public Policy',
            'eligibility': 'At least three ‘S’ grades in the Commerce Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '029': {
            'name': 'Communication Studies',
            'intake': 200,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Communication Studies',
            'eligibility': 'At least ‘S’ grades in three subjects of the Arts Stream at the G.C.E. (A/L) Examination and at least a Credit Pass (C) in English at G.C.E. (O/L).'
        },
        '030': {
            'name': 'Urban Informatics and Planning',
            'intake': 88,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Urban Informatics and Planning',
            'eligibility': 'At least three ‘S’ grades in approved subjects at G.C.E. (A/L) and passes in English and Mathematics at G.C.E. (O/L).'
        },
        '031': {
            'name': 'Peace and Conflict Resolution',
            'intake': 33,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Peace and Conflict Resolution',
            'eligibility': 'At least ‘S’ grades in three subjects of the Arts Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '032': {
            'name': 'Ayurveda Medicine and Surgery',
            'intake': 383,
            'stream': 'Indigenous Medicine',
            'duration': 5.0,
            'degree': 'Bachelor of Ayurveda Medicine and Surgery (B.A.M.S.)',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '033': {
            'name': 'Unani Medicine and Surgery',
            'intake': 89,
            'stream': 'Indigenous Medicine',
            'duration': 5.0,
            'degree': 'Bachelor of Unani Medicine and Surgery (B.U.M.S.)',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '034': {
            'name': 'Fashion Design & Product Development',
            'intake': 79,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Design Honours in Fashion Design & Product Development',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) and a pass in the Aptitude Test conducted by University of Moratuwa.'
        },
        '035': {
            'name': 'Food Science & Technology',
            'intake': 220,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Food Science & Technology',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '036': {
            'name': 'Siddha Medicine and Surgery',
            'intake': 247,
            'stream': 'Indigenous Medicine',
            'duration': 5.0,
            'degree': 'Bachelor of Siddha Medicine and Surgery (B.S.M.S.)',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '037': {
            'name': 'Nursing',
            'intake': 573,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Nursing',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '038': {
            'name': 'Information and Communication Technology (ICT)',
            'intake': 285,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Information and Communication Technology Honours',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) with approved subjects and at least a Credit Pass in English and Mathematics at G.C.E. (O/L).'
        },
        '039': {
            'name': 'Agricultural Technology & Management',
            'intake': 221,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Agricultural Technology & Management',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics/Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '041': {
            'name': 'Arts (SP) - Performing Arts',
            'intake': 110,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Performing Arts',
            'eligibility': 'At least ‘S’ grades in three subjects at the G.C.E. (Advanced Level) Examination and a pass in the Practical/Aptitude Test.'
        },
        '050': {
            'name': 'Health Promotion',
            'intake': 103,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Health Promotion',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '051': {
            'name': 'Pharmacy',
            'intake': 239,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Pharmacy',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '052': {
            'name': 'Medical Laboratory Sciences',
            'intake': 226,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Medical Laboratory Sciences',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '053': {
            'name': 'Radiography',
            'intake': 68,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Radiography',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '054': {
            'name': 'Physiotherapy',
            'intake': 111,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Physiotherapy',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '055': {
            'name': 'Environmental Conservation & Management',
            'intake': 109,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Environmental Conservation & Management',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '056': {
            'name': 'Facilities Management',
            'intake': 81,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Facilities Management',
            'eligibility': 'At least three ‘S’ grades in approved subjects at G.C.E. (A/L) and passes in English and Mathematics at G.C.E. (O/L).'
        },
        '057': {
            'name': 'Transport Management & Logistics Engineering (TMLE)',
            'intake': 91,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of the Science of Engineering Honours in Transport Management & Logistics Engineering',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Combined Mathematics and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '058': {
            'name': 'Biochemistry & Molecular Biology',
            'intake': 80,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Biochemistry & Molecular Biology',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '059': {
            'name': 'Industrial Statistics & Mathematical Finance',
            'intake': 121,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Industrial Statistics & Mathematical Finance',
            'eligibility': 'At least three ‘S’ grades with Combined Mathematics, Higher Mathematics or Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '060': {
            'name': 'Statistics & Operations Research',
            'intake': 79,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Statistics & Operations Research',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics, Chemistry and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '062': {
            'name': 'Fisheries & Marine Sciences',
            'intake': 150,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Fisheries & Marine Sciences',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '063': {
            'name': 'Islamic Studies',
            'intake': 278,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Islamic Studies',
            'eligibility': 'At least three ‘S’ grades in the Arts Stream with Islam/Islamic Civilization at the G.C.E. (Advanced Level) Examination.'
        },
        '064': {
            'name': 'Science and Technology',
            'intake': 107,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Science and Technology',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry, Physics or Combined Mathematics at the G.C.E. (Advanced Level) Examination.'
        },
        '065': {
            'name': 'Computer Science & Technology',
            'intake': 101,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Computer Science & Technology',
            'eligibility': 'At least three ‘S’ grades with Combined Mathematics or Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '066': {
            'name': 'Entrepreneurship and Management',
            'intake': 101,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management Honours in Entrepreneurship and Management',
            'eligibility': 'At least three ‘S’ grades in any stream at the G.C.E. (Advanced Level) Examination.'
        },
        '067': {
            'name': 'Animal Production and Food Technology',
            'intake': 108,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Animal Science Honours / Bachelor of Science Honours',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '068': {
            'name': 'Music',
            'intake': 570,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Fine Arts Honours in Music',
            'eligibility': 'At least two Ordinary Passes (S) and a Credit Pass (C) in Music at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '069': {
            'name': 'Dance',
            'intake': 494,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Fine Arts Honours in Dance',
            'eligibility': 'At least two Ordinary Passes (S) and a Credit Pass (C) in Dance at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '070': {
            'name': 'Art & Design',
            'intake': 50,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Fine Arts Honours in Art & Design',
            'eligibility': 'At least two Ordinary Passes (S) and a Credit Pass (C) in Art at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '071': {
            'name': 'Drama & Theatre',
            'intake': 178,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Fine Arts Honours in Drama & Theatre',
            'eligibility': 'At least two Ordinary Passes (S) and a Credit Pass (C) in Drama & Theatre at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '072': {
            'name': 'Visual & Technological Arts',
            'intake': 94,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Fine Arts Honours in Visual & Technological Arts',
            'eligibility': 'At least two Ordinary Passes (S) and a Credit Pass (C) in Art at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '073': {
            'name': 'Export Agriculture',
            'intake': 105,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Export Agriculture',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '075': {
            'name': 'Industrial Information Technology',
            'intake': 100,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Information and Communication Technology Honours',
            'eligibility': 'At least three ‘S’ grades in any stream with Mathematics, Physics, Chemistry or ICT at the G.C.E. (Advanced Level) Examination.'
        },
        '076': {
            'name': 'Mineral Resources and Technology',
            'intake': 106,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Mineral Resources and Technology',
            'eligibility': 'At least three ‘S’ grades in Physics, Chemistry and Combined Mathematics or Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '077': {
            'name': 'Business Information Systems (Honours) (BIS)',
            'intake': 80,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Business Information Systems',
            'eligibility': 'At least three ‘S’ grades in the Commerce Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '079': {
            'name': 'Management and Information Technology (SEUSL)',
            'intake': 170,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Management and Information Technology',
            'eligibility': 'At least three ‘S’ grades in Physical Science, Biological Science or Technology streams at the G.C.E. (Advanced Level) Examination.'
        },
        '081': {
            'name': 'Physical Education',
            'intake': 150,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Physical Education',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '082': {
            'name': 'Sports Science & Management',
            'intake': 178,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Sports Science & Management',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '083': {
            'name': 'Speech and Hearing Sciences',
            'intake': 75,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Speech and Hearing Sciences',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '084': {
            'name': 'Arabic Language',
            'intake': 225,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Arabic Language',
            'eligibility': 'At least three ‘S’ grades in the Arts Stream with Arabic Language at the G.C.E. (Advanced Level) Examination.'
        },
        '085': {
            'name': 'Visual Arts',
            'intake': 120,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Visual Arts Honours',
            'eligibility': 'At least two Ordinary Passes (S) and a Credit Pass (C) in Art at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '086': {
            'name': 'Animal Science & Fisheries',
            'intake': 74,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Animal Science & Fisheries',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '087': {
            'name': 'Food Production & Technology Management',
            'intake': 140,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Food Production & Technology Management',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '088': {
            'name': 'Aquatic Resources Technology',
            'intake': 114,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Aquatic Resources Technology',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '090': {
            'name': 'Hospitality, Tourism and Events Management',
            'intake': 107,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management Honours in Hospitality, Tourism and Events Management',
            'eligibility': 'At least three ‘S’ grades in any stream at the G.C.E. (Advanced Level) Examination.'
        },
        '091': {
            'name': 'Information Technology & Management',
            'intake': 127,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Information Technology & Management',
            'eligibility': 'At least three ‘S’ grades in approved subjects with Mathematics or ICT at G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '092': {
            'name': 'Tourism & Hospitality Management',
            'intake': 181,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Tourism & Hospitality Management',
            'eligibility': 'At least three ‘S’ grades in any stream at the G.C.E. (Advanced Level) Examination.'
        },
        '093': {
            'name': 'Agricultural Resource Management and Technology',
            'intake': 181,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Agricultural Resource Management and Technology',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '094': {
            'name': 'Agribusiness Management',
            'intake': 78,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Agribusiness Management',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '095': {
            'name': 'Green Technology',
            'intake': 72,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Green Technology',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '096': {
            'name': 'Information Systems',
            'intake': 350,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Information Systems',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) with approved subjects, and a Credit Pass in English and Mathematics at G.C.E. (O/L).'
        },
        '097': {
            'name': 'Landscape Architecture',
            'intake': 81,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Landscape Architecture Honours',
            'eligibility': 'At least three ‘S’ grades in approved subjects at G.C.E. (A/L) and passes in English and Mathematics at G.C.E. (O/L), and a pass in the Aptitude Test.'
        },
        '098': {
            'name': 'Translation Studies',
            'intake': 155,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Translation Studies',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) with at least a Credit Pass in English, Sinhala or Tamil.'
        },
        '099': {
            'name': 'Software Engineering',
            'intake': 186,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Software Engineering',
            'eligibility': 'At least three ‘S’ grades in Physical Science, Biological Science or Technology streams with Mathematics, Physics, Chemistry or ICT.'
        },
        '100': {
            'name': 'Film & Television Studies',
            'intake': 50,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Film & Television Studies',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) and a pass in the Aptitude Test conducted by University of Kelaniya.'
        },
        '101': {
            'name': 'Project Management',
            'intake': 101,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management Honours in Project Management',
            'eligibility': 'At least three ‘S’ grades in Commerce, Physical Science, Biological Science or Technology streams at the G.C.E. (Advanced Level) Examination.'
        },
        '102': {
            'name': 'Engineering Technology (ET)',
            'intake': 1331,
            'stream': 'Engineering Technology',
            'duration': 4.0,
            'degree': 'Bachelor of Engineering Technology Honours (BETc)',
            'eligibility': 'At least ‘S’ grades for Engineering Technology (ET), Science for Technology (SFT) and a third subject from approved subjects at the G.C.E. (A/L) Examination.'
        },
        '103': {
            'name': 'Biosystems Technology (BST)',
            'intake': 1320,
            'stream': 'Biosystems Technology',
            'duration': 4.0,
            'degree': 'Bachelor of Biosystems Technology Honours (BBST)',
            'eligibility': 'At least ‘S’ grades for Biosystems Technology (BST), Science for Technology (SFT) and a third subject from approved subjects at the G.C.E. (A/L) Examination.'
        },
        '104': {
            'name': 'Information Communication Technology',
            'intake': 1023,
            'stream': 'Information Communication Technology',
            'duration': 4.0,
            'degree': 'Bachelor of Information Communication Technology Honours (BICT)',
            'eligibility': 'At least ‘S’ grades for Information and Communication Technology (ICT) and two other subjects from the approved list at the G.C.E. (A/L) Examination.'
        },
        '105': {
            'name': 'Teaching English as a Second Language (TESL)',
            'intake': 150,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Teaching English as a Second Language',
            'eligibility': 'At least ‘S’ grade in English and passes in any two other subjects at G.C.E. (A/L) and a pass in the Selection/Aptitude Test.'
        },
        '106': {
            'name': 'Marine and Freshwater Sciences',
            'intake': 100,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Marine and Freshwater Sciences',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '107': {
            'name': 'Food Business Management',
            'intake': 135,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Food Business Management',
            'eligibility': 'At least three ‘S’ grades in Commerce, Biological Science or Technology streams at the G.C.E. (Advanced Level) Examination.'
        },
        '108': {
            'name': 'Physical Science - ICT',
            'intake': 156,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science in Physics and Electronics / Bachelor of Science in Physics and ICT',
            'eligibility': 'At least three ‘S’ grades with Combined Mathematics, Physics and Chemistry or ICT at the G.C.E. (Advanced Level) Examination.'
        },
        '109': {
            'name': 'Business Science',
            'intake': 150,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Business Science Honours',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics, Higher Mathematics or Accounting at G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '110': {
            'name': 'Financial Engineering',
            'intake': 80,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Financial Engineering',
            'eligibility': 'At least three ‘S’ grades with Combined Mathematics or Economics or Accounting at G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '111': {
            'name': 'Geographical Information Science',
            'intake': 75,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Geographical Information Science',
            'eligibility': 'At least three ‘S’ grades in Physical Science, Biological Science or Technology streams with Mathematics, Physics, Chemistry or ICT.'
        },
        '112': {
            'name': 'Social Work',
            'intake': 101,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Social Work Honours',
            'eligibility': 'At least ‘S’ grades in three subjects of the Arts Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '113': {
            'name': 'Financial Mathematics and Industrial Statistics',
            'intake': 50,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Financial Mathematics and Industrial Statistics',
            'eligibility': 'At least three ‘S’ grades with Combined Mathematics, Higher Mathematics or Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '114': {
            'name': 'Human Resource Development',
            'intake': 85,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management Honours in Human Resource Development',
            'eligibility': 'At least three ‘S’ grades in any stream at the G.C.E. (Advanced Level) Examination.'
        },
        '115': {
            'name': 'Occupational Therapy',
            'intake': 50,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Occupational Therapy',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '116': {
            'name': 'Optometry',
            'intake': 60,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Optometry',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '117': {
            'name': 'Artificial Intelligence',
            'intake': 50,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of the Science of Engineering Honours in Artificial Intelligence',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Combined Mathematics and Physics at the G.C.E. (Advanced Level) Examination.'
        },
        '118': {
            'name': 'Applied Chemistry',
            'intake': 60,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Applied Chemistry',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '119': {
            'name': 'Electronics and Computer Science',
            'intake': 80,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Electronics and Computer Science',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics, Physics and Chemistry or ICT at the G.C.E. (Advanced Level) Examination.'
        },
        '127': {
            'name': 'Accounting Information Systems',
            'intake': 50,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management Honours in Accounting Information Systems',
            'eligibility': 'At least three ‘S’ grades in the Commerce Stream with Accounting at the G.C.E. (Advanced Level) Examination.'
        },
        '128': {
            'name': 'Arts-Information Technology',
            'intake': 50,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Information Technology',
            'eligibility': 'At least ‘S’ grades in three subjects of the Arts Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '129': {
            'name': 'Aquatic Bioresources',
            'intake': 50,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Aquatic Bioresources',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '130': {
            'name': 'Urban Bioresources',
            'intake': 50,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Urban Bioresources',
            'eligibility': 'At least three ‘S’ grades in Biology, Chemistry and Physics or Agricultural Science at the G.C.E. (Advanced Level) Examination.'
        },
        '131': {
            'name': 'Financial Economics',
            'intake': 50,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in Financial Economics',
            'eligibility': 'At least three ‘S’ grades in Arts or Commerce streams with Economics at the G.C.E. (Advanced Level) Examination.'
        },
        '132': {
            'name': 'English Language & Applied Linguistics',
            'intake': 50,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Arts Honours in English Language & Applied Linguistics',
            'eligibility': 'At least ‘S’ grade in English at G.C.E. (A/L) and passes in any two other subjects at G.C.E. (A/L).'
        },
        '133': {
            'name': 'Banking and Insurance',
            'intake': 50,
            'stream': 'Commerce',
            'duration': 4.0,
            'degree': 'Bachelor of Business Management Honours in Banking and Insurance',
            'eligibility': 'At least three ‘S’ grades in the Commerce Stream at the G.C.E. (Advanced Level) Examination.'
        },
        '134': {
            'name': 'Creative Music Technology and Production',
            'intake': 50,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Music Honours in Creative Music Technology and Production',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '135': {
            'name': 'Plantation Management and Technology',
            'intake': 216,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Plantation Management and Technology',
            'eligibility': 'At least three ‘S’ grades in Biological Science, Physical Science or Technology streams at the G.C.E. (Advanced Level) Examination.'
        },
        '136': {
            'name': 'Data Science',
            'intake': 65,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Data Science',
            'eligibility': 'At least a ‘C’ grade in Combined Mathematics, Physics or Higher Mathematics and passes in two other approved subjects, and Credit Pass in English at G.C.E. (O/L).'
        },
        '137': {
            'name': 'Primary Education',
            'intake': 125,
            'stream': 'Arts',
            'duration': 4.0,
            'degree': 'Bachelor of Education Honours in Primary Education',
            'eligibility': 'At least three ‘S’ grades in any stream at the G.C.E. (Advanced Level) Examination.'
        },
        '138': {
            'name': 'Medical Imaging Technology',
            'intake': 50,
            'stream': 'Biological Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Medical Imaging Technology',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Biology at the G.C.E. (A/L) and a Credit Pass in English at G.C.E. (O/L).'
        },
        '139': {
            'name': 'Polymer Science and Industrial Management',
            'intake': 50,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Polymer Science and Industrial Management',
            'eligibility': 'At least three ‘S’ grades in Chemistry, Physics and Combined Mathematics or Biology at the G.C.E. (Advanced Level) Examination.'
        },
        '141': {
            'name': 'Sports Science',
            'intake': 50,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Sports Science',
            'eligibility': 'At least three ‘S’ grades in any stream at G.C.E. (A/L) and a pass in the Practical/Aptitude Test.'
        },
        '142': {
            'name': 'Geographical Information Systems (New)',
            'intake': 50,
            'stream': 'Other Streams',
            'duration': 4.0,
            'degree': 'Bachelor of Science Honours in Geographical Information Systems',
            'eligibility': 'At least three ‘S’ grades in Physical Science, Biological Science or Technology streams with Mathematics, Physics, Chemistry or ICT.'
        },
        '143': {
            'name': 'Electronic and Intelligent Systems Engineering (New)',
            'intake': 50,
            'stream': 'Physical Science',
            'duration': 4.0,
            'degree': 'Bachelor of the Science of Engineering Honours in Electronic and Intelligent Systems Engineering',
            'eligibility': 'At least three ‘S’ grades in Combined Mathematics, Physics and Chemistry at the G.C.E. (Advanced Level) Examination.'
        }
    }

    # 2. Standard University Mapping
    uni_name_map = {
        'A': 'University of Colombo',
        'B': 'University of Peradeniya',
        'C': 'University of Sri Jayewardenepura',
        'D': 'University of Kelaniya',
        'E': 'University of Jaffna',
        'F': 'University of Ruhuna',
        'G': 'University of Moratuwa',
        'H': 'Eastern University, Sri Lanka',
        'J': 'South Eastern University of Sri Lanka',
        'K': 'Rajarata University of Sri Lanka',
        'L': 'Sabaragamuwa University of Sri Lanka',
        'M': 'Wayamba University of Sri Lanka',
        'P': 'Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka',
        'R': 'University of Vavuniya, Sri Lanka',
        'S': 'Sripalee Campus, University of Colombo',
        'T': 'University of Colombo School of Computing',
        'U': 'Uva Wellassa University of Sri Lanka',
        'W': 'Trincomalee Campus, Eastern University, Sri Lanka',
        'Y': 'Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka',
        'Z': 'University of the Visual & Performing Arts'
    }

    # 3. Exact University Intakes from Annex (b) for multi-university courses
    # For courses with 1 university, intake = total_intake automatically
    annex_b_intakes = {
        # 001 Medicine (Total: 2095)
        '001A': 224, '001B': 238, '001C': 194, '001D': 199, '001E': 200, '001F': 240,
        '001G': 100, '001H': 120, '001K': 210, '001L': 160, '001M': 160, '001U': 50,
        # 002 Dental Surgery (Total: 130)
        '002B': 100, '002C': 30,
        # 004 Agriculture (Total: 820)
        '004E': 150, '004H': 140, '004K': 175, '004L': 140, '004M': 215,
        # 006 Biological Science (Total: 1683)
        '006A': 155, '006B': 215, '006C': 330, '006D': 221, '006E': 177, '006F': 250, '006H': 125, '006J': 210,
        # 007 Applied Sciences (Bio Sc) (Total: 425)
        '007K': 200, '007L': 104, '007R': 121,
        # 008 Engineering (Total: 2238)
        '008B': 455, '008C': 170, '008E': 195, '008F': 545, '008G': 743, '008J': 130,
        # 012 Computer Science (Total: 716)
        '012C': 50, '012D': 100, '012E': 111, '012F': 100, '012T': 230, '012W': 125,
        # 013 Physical Science (Total: 2312)
        '013A': 300, '013B': 280, '013C': 330, '013D': 362, '013E': 320, '013F': 300, '013H': 200, '013J': 220,
        # 015 Applied Sciences (Phy Sc) (Total: 778)
        '015K': 175, '015L': 100, '015M': 262, '015R': 117, '015W': 124,
        # 016 Management (Total: 5474)
        '016A': 725, '016B': 200, '016C': 950, '016D': 650, '016E': 431, '016F': 700,
        '016H': 180, '016J': 178, '016K': 451, '016L': 386, '016M': 623,
        # 018 Commerce (Total: 884)
        '018C': 125, '018D': 300, '018E': 127, '018H': 180, '018J': 152,
        # 019 Arts (Total: 6983 including additional 900)
        '019A': 652, '019B': 806, '019C': 830, '019D': 1200, '019E': 580, '019F': 552, '019H': 656, '019J': 356, '019K': 451,
        # 022 Management Studies (TV) (Total: 462)
        '022R': 220, '022W': 242,
        # 025 Law (Total: 495)
        '025A': 324, '025B': 70, '025E': 101,
        # 032 Ayurveda Medicine (Total: 383)
        '032A': 207, '032P': 176,
        # 035 Food Science & Technology (Total: 220)
        '035B': 60, '035C': 70, '035L': 90,
        # 036 Siddha Medicine (Total: 247)
        '036E': 123, '036W': 124,
        # 037 Nursing (Total: 573)
        '037A': 115, '037B': 60, '037C': 60, '037E': 78, '037F': 200, '037H': 60,
        # 051 Pharmacy (Total: 239)
        '051B': 45, '051C': 60, '051E': 73, '051F': 61,
        # 052 Medical Laboratory Sciences (Total: 226)
        '052B': 35, '052C': 60, '052E': 72, '052F': 59,
        # 054 Physiotherapy (Total: 111)
        '054A': 60, '054B': 51,
        # 068 Music (Total: 570)
        '068C': 50, '068E': 117, '068Y': 103, '068Z': 300,
        # 069 Dance (Total: 494)
        '069E': 101, '069Y': 93, '069Z': 300,
        # 071 Drama & Theatre (Total: 178)
        '071Y': 104, '071Z': 74,
        # 081 Physical Education (Total: 150)
        '081E': 50, '081L': 100,
        # 082 Sports Science & Management (Total: 178)
        '082C': 92, '082L': 86,
        # 092 Tourism & Hospitality Management (Total: 181)
        '092K': 70, '092L': 111,
        # 096 Information Systems (Total: 350)
        '096C': 50, '096L': 180, '096T': 120,
        # 098 Translation Studies (Total: 155)
        '098D': 25, '098E': 50, '098H': 30, '098L': 50,
        # 099 Software Engineering (Total: 186)
        '099C': 50, '099D': 63, '099L': 73,
        # 102 Engineering Technology (ET) (Total: 1331)
        '102A': 109, '102C': 185, '102D': 100, '102E': 175, '102F': 160, '102K': 125, '102L': 115, '102M': 241, '102U': 121,
        # 103 Biosystems Technology (BST) (Total: 1320)
        '103A': 149, '103C': 133, '103D': 75, '103E': 175, '103F': 100, '103H': 123, '103J': 109, '103K': 100, '103L': 115, '103M': 123, '103U': 118,
        # 104 Information Communication Technology (Total: 1023)
        '104A': 69, '104C': 154, '104D': 100, '104F': 80, '104H': 100, '104J': 120, '104K': 125, '104R': 175, '104U': 100,
        # 105 TESL (Total: 150)
        '105C': 50, '105D': 50, '105L': 50,
        # 108 Physical Science - ICT (Total: 156)
        '108C': 80, '108D': 76,
        # 112 Social Work (Total: 101)
        '112B': 51, '112C': 50
    }

    # 4. Official 24 Aptitude Test Uni-Codes from Page 158
    aptitude_test_codes = {
        '020S', '041S', '023G', '024G', '034G',
        '068C', '068E', '068Y', '068Z',
        '069E', '069Y', '069Z',
        '070E',
        '071Y', '071Z',
        '072Y',
        '081E', '081L',
        '082C', '082L',
        '085Z',
        '097G',
        '100D',
        '141D'
    }

    print("\n--- STEP 1: UPSERT ALL 121 OFFICIAL COURSES INTO `courses` ---")
    course_id_map = {} # code -> UUID
    for code, info in courses_data.items():
        cur.execute("SELECT id FROM courses WHERE code = %s;", (code,))
        row = cur.fetchone()
        if row:
            cid = row[0]
            cur.execute("""
                UPDATE courses
                SET name = %s,
                    stream_name = %s,
                    total_intake = %s,
                    duration_years = %s,
                    degree_title = %s,
                    minimum_eligibility = %s,
                    is_active = true,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = %s;
            """, (info['name'], info['stream'], info['intake'], info['duration'], info['degree'], info['eligibility'], cid))
        else:
            cur.execute("""
                INSERT INTO courses (code, name, stream_name, total_intake, duration_years, degree_title, minimum_eligibility, is_active, details, minimum_requirements)
                VALUES (%s, %s, %s, %s, %s, %s, %s, true, '[]'::jsonb, '{}'::jsonb)
                RETURNING id;
            """, (code, info['name'], info['stream'], info['intake'], info['duration'], info['degree'], info['eligibility']))
            cid = cur.fetchone()[0]
        course_id_map[code] = cid

    print(f"Upserted {len(course_id_map)} courses (codes 001 to 143).")

    print("\n--- STEP 2: RE-LINK ALL `uni_codes` <= 143 TO OFFICIAL COURSES ---")
    # Fetch all uni_codes <= 143
    cur.execute("SELECT id, code, course_name, university_name FROM uni_codes WHERE substring(code from 1 for 3) ~ '^[0-9]+$' AND substring(code from 1 for 3)::int <= 143;")
    db_unicodes = cur.fetchall()
    print(f"Found {len(db_unicodes)} uni_codes <= 143 to process and update.")

    updated_unicodes_count = 0
    for uid, ucode, cname, uname in db_unicodes:
        c_code = ucode[:3]
        suffix = ucode[3:] if len(ucode) > 3 else 'U'
        
        # Determine official course
        c_info = courses_data.get(c_code)
        if not c_info:
            print(f"Warning: No course info for code {c_code} ({ucode})")
            continue

        cid = course_id_map[c_code]
        course_name = c_info['name']
        uni_name = uni_name_map.get(suffix, uname if uname else "State University")
        
        # Determine intake
        if ucode in annex_b_intakes:
            intake = annex_b_intakes[ucode]
        else:
            intake = c_info['intake']

        # Determine degree program
        deg_prog = c_info['degree']
        
        # Determine duration string
        dur_years = c_info['duration']
        dur_str = f"{int(dur_years):02d} years" if dur_years else "04 years"
        
        # Determine aptitude test
        has_apt = (ucode in aptitude_test_codes)

        cur.execute("""
            UPDATE uni_codes
            SET course_id = %s,
                course_name = %s,
                university_name = %s,
                intake = %s,
                degree_program = %s,
                duration = %s,
                aptitude_test = %s,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = %s;
        """, (cid, course_name, uni_name, intake, deg_prog, dur_str, has_apt, uid))
        updated_unicodes_count += 1

    print(f"Updated and filled all blanks for {updated_unicodes_count} uni_codes.")

    print("\n--- STEP 3: DELETE ALL UNI_CODES > 143 ---")
    cur.execute("""
        DELETE FROM uni_codes
        WHERE substring(code from 1 for 3) ~ '^[0-9]+$' AND substring(code from 1 for 3)::int > 143
        RETURNING code;
    """)
    deleted_unicodes = [r[0] for r in cur.fetchall()]
    print(f"Deleted {len(deleted_unicodes)} uni_codes > 143: {deleted_unicodes}")

    print("\n--- STEP 4: DELETE ALL COURSES > 143 ---")
    cur.execute("""
        DELETE FROM courses
        WHERE substring(code from 1 for 3) ~ '^[0-9]+$' AND substring(code from 1 for 3)::int > 143
        RETURNING code;
    """)
    deleted_courses = [r[0] for r in cur.fetchall()]
    print(f"Deleted {len(deleted_courses)} courses > 143: {deleted_courses}")

    # Also clean up extracted_records with code > 143 to prevent stale publishes
    cur.execute("""
        DELETE FROM extracted_records
        WHERE module_type IN ('UNI_CODE', 'UNIVERSITY_COURSE', 'COURSE')
          AND (
            (raw_payload->>'code' ~ '^[0-9]{3}' AND substring(raw_payload->>'code' from 1 for 3)::int > 143)
            OR (raw_payload->>'uniCode' ~ '^[0-9]{3}' AND substring(raw_payload->>'uniCode' from 1 for 3)::int > 143)
          );
    """)
    print("Cleaned up stale extracted_records > 143.")

    conn.commit()
    print("\nChanges committed successfully.")

    print("\n--- STEP 5: VERIFICATION ---")
    cur.execute("SELECT count(*) FROM uni_codes;")
    total_uni_codes = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM uni_codes WHERE substring(code from 1 for 3)::int > 143;")
    gt_unicodes = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM uni_codes WHERE intake IS NULL OR intake = 0;")
    zero_intake_uni = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM uni_codes WHERE degree_program IS NULL OR length(trim(degree_program)) = 0;")
    blank_deg_uni = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM uni_codes WHERE duration IS NULL OR length(trim(duration)) = 0;")
    blank_dur_uni = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM uni_codes WHERE course_id IS NULL;")
    null_cid_uni = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM uni_codes WHERE aptitude_test = true;")
    apt_count = cur.fetchone()[0]

    cur.execute("SELECT count(*) FROM courses;")
    total_courses = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM courses WHERE substring(code from 1 for 3)::int > 143;")
    gt_courses = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM courses WHERE total_intake IS NULL OR total_intake = 0;")
    zero_intake_c = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM courses WHERE degree_title IS NULL OR length(trim(degree_title)) = 0;")
    blank_deg_c = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM courses WHERE duration_years IS NULL;")
    null_dur_c = cur.fetchone()[0]
    cur.execute("SELECT count(*) FROM courses WHERE minimum_eligibility IS NULL OR length(trim(minimum_eligibility)) = 0;")
    blank_elig_c = cur.fetchone()[0]

    print(f"Total uni_codes remaining: {total_uni_codes} (Expected 255-259, > 143: {gt_unicodes})")
    print(f"Uni-codes with 0 or null intake: {zero_intake_uni}")
    print(f"Uni-codes with blank degree_program: {blank_deg_uni}")
    print(f"Uni-codes with blank duration: {blank_dur_uni}")
    print(f"Uni-codes with null course_id: {null_cid_uni}")
    print(f"Uni-codes requiring aptitude test: {apt_count}")

    print(f"\nTotal courses remaining: {total_courses} (Expected 121, > 143: {gt_courses})")
    print(f"Courses with 0 or null total_intake: {zero_intake_c}")
    print(f"Courses with blank degree_title: {blank_deg_c}")
    print(f"Courses with null duration_years: {null_dur_c}")
    print(f"Courses with blank minimum_eligibility: {blank_elig_c}")

    conn.close()
    print("\nReprocessing completed!")

if __name__ == '__main__':
    main()
