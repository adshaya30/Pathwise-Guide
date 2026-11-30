import json
import os

careers_en = {
    "Medicine": "Medicine",
    "Engineering": "Engineering",
    "Computer Science": "Computer Science",
    "Software Engineering": "Software Engineering",
    "Management": "Management",
    "Law": "Law",
    "Architecture": "Architecture",
    "Dental Surgery": "Dental Surgery",
    "Biological Science": "Biological Science",
    "Agriculture": "Agriculture",
    "Physical Science": "Physical Science",
    "Quantity Surveying": "Quantity Surveying",
    "Accountancy": "Accountancy",
    "Accounting": "Accounting",
    "Business Information Systems": "Business Information Systems",
    "Nursing": "Nursing",
    "Pharmacy": "Pharmacy",
    "Information Technology": "Information Technology",
    "Engineering Technology": "Engineering Technology",
    "BioSystems Technology": "BioSystems Technology",
    "Veterinary Science": "Veterinary Science",
    "Information Systems": "Information Systems",
    "Artificial Intelligence": "Artificial Intelligence",
    "Data Science": "Data Science",
    "Fashion Design": "Fashion Design",
    "Town & Country Planning": "Town & Country Planning",
    "Facilities Management": "Facilities Management"
}

careers_ta = {
    "Medicine": "மருத்துவம்",
    "Engineering": "பொறியியல்",
    "Computer Science": "கணினி அறிவியல்",
    "Software Engineering": "மென்பொருள் பொறியியல்",
    "Management": "முகாமைத்துவம்",
    "Law": "சட்டம்",
    "Architecture": "கட்டடக்கலை",
    "Dental Surgery": "பல் அறுவை சிகிச்சை",
    "Biological Science": "உயிரியல் விஞ்ஞானம்",
    "Agriculture": "விவசாயம்",
    "Physical Science": "பௌதிக விஞ்ஞானம்",
    "Quantity Surveying": "அளவையியல் (Quantity Surveying)",
    "Accountancy": "கணக்கியல்",
    "Accounting": "கணக்கியல்",
    "Business Information Systems": "வணிக தகவல் அமைப்புகள்",
    "Nursing": "தாதியியல்",
    "Pharmacy": "மருந்தியல்",
    "Information Technology": "தகவல் தொழில்நுட்பம் (IT)",
    "Engineering Technology": "பொறியியல் தொழில்நுட்பம்",
    "BioSystems Technology": "உயிர்முறைமைகள் தொழில்நுட்பம்",
    "Veterinary Science": "கால்நடை மருத்துவம்",
    "Information Systems": "தகவல் அமைப்புகள்",
    "Artificial Intelligence": "செயற்கை நுண்ணறிவு (AI)",
    "Data Science": "தரவு அறிவியல்",
    "Fashion Design": "ஆடை வடிவமைப்பு",
    "Town & Country Planning": "நகர மற்றும் பிரதேச திட்டமிடல்",
    "Facilities Management": "வசதிகள் முகாமைத்துவம்"
}

careers_si = {
    "Medicine": "වෛද්‍ය විද්‍යාව",
    "Engineering": "ඉංජිනේරු විද්‍යාව",
    "Computer Science": "පරිගණක විද්‍යාව",
    "Software Engineering": "මෘදුකාංග ඉංජිනේරු විද්‍යාව",
    "Management": "කළමනාකරණය",
    "Law": "නීතිය",
    "Architecture": "වාස්තු විද්‍යාව",
    "Dental Surgery": "දන්ත ශල්‍ය වෛද්‍ය විද්‍යාව",
    "Biological Science": "ජීව විද්‍යාත්මක විද්‍යාව",
    "Agriculture": "කෘෂිකර්මය",
    "Physical Science": "භෞතික විද්‍යාව",
    "Quantity Surveying": "ප්‍රමාණ මිනුම්කරණය (Quantity Surveying)",
    "Accountancy": "ගිණුම්කරණය",
    "Accounting": "ගිණුම්කරණය",
    "Business Information Systems": "ව්‍යාපාරික තොරතුරු පද්ධති",
    "Nursing": "හෙද සේවය",
    "Pharmacy": "ඖෂධවේදය",
    "Information Technology": "තොරතුරු තාක්ෂණය (IT)",
    "Engineering Technology": "ඉංජිනේරු තාක්ෂණවේදය",
    "BioSystems Technology": "ජෛව පද්ධති තාක්ෂණවේදය",
    "Veterinary Science": "පශු වෛද්‍ය විද්‍යාව",
    "Information Systems": "තොරතුරු පද්ධති",
    "Artificial Intelligence": "කෘත්‍රිම බුද්ධිය (AI)",
    "Data Science": "දත්ත විද්‍යාව",
    "Fashion Design": "විලාසිතා නිර්මාණය",
    "Town & Country Planning": "නගර හා ග්‍රාම නිර්මාණකරණය",
    "Facilities Management": "පහසුකම් කළමනාකරණය"
}

unis_en = {
    "University of Colombo": "University of Colombo",
    "University of Peradeniya": "University of Peradeniya",
    "University of Moratuwa": "University of Moratuwa",
    "University of Sri Jayewardenepura": "University of Sri Jayewardenepura",
    "University of Kelaniya": "University of Kelaniya",
    "University of Ruhuna": "University of Ruhuna",
    "University of Jaffna": "University of Jaffna",
    "Eastern University, Sri Lanka": "Eastern University, Sri Lanka",
    "South Eastern University of Sri Lanka": "South Eastern University of Sri Lanka",
    "Rajarata University of Sri Lanka": "Rajarata University of Sri Lanka",
    "Wayamba University of Sri Lanka": "Wayamba University of Sri Lanka",
    "Sabaragamuwa University of Sri Lanka": "Sabaragamuwa University of Sri Lanka",
    "Uva Wellassa University of Sri Lanka": "Uva Wellassa University of Sri Lanka",
    "Open University of Sri Lanka": "Open University of Sri Lanka",
    "University of the Visual & Performing Arts": "University of the Visual & Performing Arts",
    "Gampaha Wickramarachchi University of Indigenous Medicine": "Gampaha Wickramarachchi University of Indigenous Medicine",
    "Vavuniya University of Sri Lanka": "Vavuniya University of Sri Lanka",
    "University of Colombo School of Computing (UCSC)": "University of Colombo School of Computing (UCSC)"
}

unis_ta = {
    "University of Colombo": "கொழும்புப் பல்கலைக்கழகம்",
    "University of Peradeniya": "பேராதனைப் பல்கலைக்கழகம்",
    "University of Moratuwa": "மொறட்டுவைப் பல்கலைக்கழகம்",
    "University of Sri Jayewardenepura": "ஸ்ரீ ஜயவர்தனபுர பல்கலைக்கழகம்",
    "University of Kelaniya": "களனிப் பல்கலைக்கழகம்",
    "University of Ruhuna": "ருகுணாப் பல்கலைக்கழகம்",
    "University of Jaffna": "யாழ்ப்பாணப் பல்கலைக்கழகம்",
    "Eastern University, Sri Lanka": "கிழக்குப் பல்கலைக்கழகம், இலங்கை",
    "South Eastern University of Sri Lanka": "தென்கிழக்குப் பல்கலைக்கழகம், இலங்கை",
    "Rajarata University of Sri Lanka": "ரஜரட்ட பல்கலைக்கழகம்",
    "Wayamba University of Sri Lanka": "வயம்ப பல்கலைக்கழகம்",
    "Sabaragamuwa University of Sri Lanka": "சப்ரகமுவ பல்கலைக்கழகம்",
    "Uva Wellassa University of Sri Lanka": "ஊவா வெல்லஸ்ஸ பல்கலைக்கழகம்",
    "Open University of Sri Lanka": "இலங்கை திறந்த பல்கலைக்கழகம்",
    "University of the Visual & Performing Arts": "கட்புல, அரங்கேற்றுக் கலைகள் பல்கலைக்கழகம்",
    "Gampaha Wickramarachchi University of Indigenous Medicine": "கம்பஹா விக்கிரமஆரச்சி சுதேச மருத்துவப் பல்கலைக்கழகம்",
    "Vavuniya University of Sri Lanka": "வவுனியாப் பல்கலைக்கழகம்",
    "University of Colombo School of Computing (UCSC)": "கொழும்பு பல்கலைக்கழக கணினிக் கற்கைநிலையம் (UCSC)"
}

unis_si = {
    "University of Colombo": "කොළඹ විශ්වවිද්‍යාලය",
    "University of Peradeniya": "පේරාදෙණිය විශ්වවිද්‍යාලය",
    "University of Moratuwa": "මොරටුව විශ්වවිද්‍යාලය",
    "University of Sri Jayewardenepura": "ශ්‍රී ජයවර්ධනපුර විශ්වවිද්‍යාලය",
    "University of Kelaniya": "කැලණිය විශ්වවිද්‍යාලය",
    "University of Ruhuna": "රුහුණ විශ්වවිද්‍යාලය",
    "University of Jaffna": "යාපනය විශ්වවිද්‍යාලය",
    "Eastern University, Sri Lanka": "නැගෙනහිර විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව",
    "South Eastern University of Sri Lanka": "අග්නිදිග විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව",
    "Rajarata University of Sri Lanka": "රජරට විශ්වවිද්‍යාලය",
    "Wayamba University of Sri Lanka": "වයඹ විශ්වවිද්‍යාලය",
    "Sabaragamuwa University of Sri Lanka": "සබරගමුව විශ්වවිද්‍යාලය",
    "Uva Wellassa University of Sri Lanka": "ඌව වෙල්ලස්ස විශ්වවිද්‍යාලය",
    "Open University of Sri Lanka": "ශ්‍රී ලංකා විවෘත විශ්වවිද්‍යාලය",
    "University of the Visual & Performing Arts": "සෞන්දර්ය කලා විශ්වවිද්‍යාලය",
    "Gampaha Wickramarachchi University of Indigenous Medicine": "ගම්පහ වික්‍රමආරච්චි දේශීය වෛද්‍ය විශ්වවිද්‍යාලය",
    "Vavuniya University of Sri Lanka": "වවුනියාව විශ්වවිද්‍යාලය",
    "University of Colombo School of Computing (UCSC)": "කොළඹ විශ්වවිද්‍යාල පරිගණක අධ්‍යයනායතනය (UCSC)"
}

files_data = {
    'en': (careers_en, unis_en, 'O/L Pathways'),
    'ta': (careers_ta, unis_ta, 'சா/த பாதைகள்'),
    'si': (careers_si, unis_si, 'සා/පෙළ මාර්ග')
}

for lang, (careers, unis, ol_pathways) in files_data.items():
    path = f'frontend/i18n/locales/{lang}/translation.json'
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    data['careerNames'] = careers
    data['universitiesList'] = unis
    data['streams']['O/L Pathways'] = ol_pathways
    
    # Extra common labels
    if 'afterOl' in data and 'universities' in data['afterOl']:
        if lang == 'en':
            data['afterOl']['universities']['participating'] = 'Participating State Universities & Intakes'
            data['afterOl']['universities']['uniCode'] = 'Uni-Code'
            data['afterOl']['universities']['uniCampus'] = 'University Campus'
            data['afterOl']['universities']['offeredProgram'] = 'Offered Degree Program'
            data['afterOl']['universities']['intakeCol'] = 'Intake'
            data['afterOl']['universities']['saveCol'] = 'Save'
            data['afterOl']['universities']['totalSummed'] = 'Total Summed Campus Intake:'
            data['afterOl']['universities']['closeDetails'] = 'Close Details'
            data['afterOl']['universities']['sourceNote'] = 'Source: Official University Grants Commission (UGC) Sri Lanka Admissions Handbook'
            data['afterOl']['pathways']['mandatorySubjects'] = 'MANDATORY SUBJECTS'
            data['afterOl']['pathways']['electiveSubjects'] = 'ELECTIVE'
            data['afterOl']['pathways']['mandatory'] = 'MANDATORY'
            data['afterOl']['pathways']['clearSelection'] = 'Clear Selection'
            data['afterOl']['pathways']['changeStream'] = 'Change Stream'
        elif lang == 'ta':
            data['afterOl']['universities']['participating'] = 'பங்கேற்கும் அரச பல்கலைக்கழகங்கள் & அனுமதி இடங்கள்'
            data['afterOl']['universities']['uniCode'] = 'பல்கலைக்கழக குறியீடு'
            data['afterOl']['universities']['uniCampus'] = 'பல்கலைக்கழக வளாகம்'
            data['afterOl']['universities']['offeredProgram'] = 'வழங்கப்படும் பட்டப்படிப்பு'
            data['afterOl']['universities']['intakeCol'] = 'இடங்கள்'
            data['afterOl']['universities']['saveCol'] = 'சேமி'
            data['afterOl']['universities']['totalSummed'] = 'மொத்த பல்கலைக்கழக சேர்க்கை:'
            data['afterOl']['universities']['closeDetails'] = 'விவரங்களை மூடுக'
            data['afterOl']['universities']['sourceNote'] = 'மூலம்: உத்தியோகபூர்வ பல்கலைக்கழக மானியங்கள் ஆணைக்குழு (UGC) இலங்கை மாணவர் அனுமதி கையேடு'
            data['afterOl']['pathways']['mandatorySubjects'] = 'கட்டாயப் பாடங்கள்'
            data['afterOl']['pathways']['electiveSubjects'] = 'விருப்பத் தெரிவுப் பாடங்கள்'
            data['afterOl']['pathways']['mandatory'] = 'கட்டாயம்'
            data['afterOl']['pathways']['clearSelection'] = 'தெரிவை அழிக்க'
            data['afterOl']['pathways']['changeStream'] = 'பிரிவை மாற்றுக'
        elif lang == 'si':
            data['afterOl']['universities']['participating'] = 'සහභාගී වන රාජ්‍ය විශ්වවිද්‍යාල සහ බඳවා ගැනීම්'
            data['afterOl']['universities']['uniCode'] = 'විශ්වවිද්‍යාල කේතය'
            data['afterOl']['universities']['uniCampus'] = 'විශ්වවිද්‍යාල පරිශ්‍රය'
            data['afterOl']['universities']['offeredProgram'] = 'පිරිනමන උපාධි පාඨමාලාව'
            data['afterOl']['universities']['intakeCol'] = 'බඳවා ගැනීම'
            data['afterOl']['universities']['saveCol'] = 'සුරකින්න'
            data['afterOl']['universities']['totalSummed'] = 'මුළු විශ්වවිද්‍යාල බඳවා ගැනීම:'
            data['afterOl']['universities']['closeDetails'] = 'තොරතුරු වසන්න'
            data['afterOl']['universities']['sourceNote'] = 'මූලාශ්‍රය: නිල විශ්වවිද්‍යාල ප්‍රතිපාදන කොමිෂන් සභාව (UGC) ශ්‍රී ලංකා ප්‍රවේශ අත්පොත'
            data['afterOl']['pathways']['mandatorySubjects'] = 'අනිවාර්ය විෂයයන්'
            data['afterOl']['pathways']['electiveSubjects'] = 'තෝරාගත හැකි විෂයයන්'
            data['afterOl']['pathways']['mandatory'] = 'අනිවාර්ය'
            data['afterOl']['pathways']['clearSelection'] = 'තේරීම ඉවත් කරන්න'
            data['afterOl']['pathways']['changeStream'] = 'ධාරාව වෙනස් කරන්න'

    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

print("Enriched all locale files successfully.")
