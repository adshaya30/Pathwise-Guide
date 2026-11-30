import json
import os

nav_additions = {
    'en': {
        'career': 'Career',
        'streamsAndSubjects': 'Streams & Subjects',
        'coursesAndDegrees': 'Courses & Degrees',
        'universities': 'Universities',
        'explorePathway': 'Explore Pathway',
        'interests': 'Subject Interests',
        'pathways': 'Possible Pathways',
        'myAlJourney': 'My A/L Journey',
        'assistant': 'Assistant',
        'overview': 'Overview'
    },
    'ta': {
        'career': 'தொழில் இலக்கு',
        'streamsAndSubjects': 'பாடப்பிரிவுகளும் பாடங்களும்',
        'coursesAndDegrees': 'பாடநெறிகளும் பட்டங்களும்',
        'universities': 'பல்கலைக்கழகங்கள்',
        'explorePathway': 'பாதையை ஆராயுங்கள்',
        'interests': 'விருப்பமான பாடங்கள்',
        'pathways': 'சாத்தியமான வழிகள்',
        'myAlJourney': 'என் உ/த பயணம்',
        'assistant': 'உதவியாளர்',
        'overview': 'மேலோட்டம்'
    },
    'si': {
        'career': 'වෘත්තීය ඉලක්ක',
        'streamsAndSubjects': 'ධාරා සහ විෂයයන්',
        'coursesAndDegrees': 'පාඨමාලා සහ උපාධි',
        'universities': 'විශ්වවිද්‍යාල',
        'explorePathway': 'මාර්ගය ගවේෂණය කරන්න',
        'interests': 'විෂය රුචිකත්වයන්',
        'pathways': 'හැකි මාර්ග',
        'myAlJourney': 'මගේ උ/පෙළ ගමන',
        'assistant': 'සහායක',
        'overview': 'දළ විශ්ලේෂණය'
    }
}

afterOl_data = {
    'en': {
        'common': {
            'viewCourses': 'View Courses',
            'backToCourses': 'Back to Courses',
            'clear': 'Clear',
            'reset': 'Reset',
            'saveCourse': 'Save Course',
            'saved': 'Saved',
            'loading': 'Loading...',
            'loadingSubjects': 'Loading subjects...',
            'loadingStreams': 'Loading stream pathways...',
            'loadingCareers': 'Loading career goals from database...',
            'loadingDegrees': 'Loading university degrees...',
            'loadingHandbook': 'Loading university handbook specifications...'
        },
        'interests': {
            'title': 'Subject Interests',
            'subtitle': 'Select up to 3 subjects you enjoy or want to study to see all matching A/L streams.',
            'searchPlaceholder': 'Search subjects (e.g. Biology, Chemistry, Mathematics, ICT)...',
            'selectedCount': '{{count}}/3 Subjects Selected',
            'matchingStreams': 'Matching A/L Streams ({{count}})',
            'matchesSelected': 'Matches your selected subjects',
            'topRecommendedBadge': 'TOP RECOMMENDED STREAM',
            'admissionInfo': 'Direct university admission across state universities based on national G.C.E. A/L Z-score cutoffs and UGC intake regulations.'
        },
        'goal': {
            'title': 'Career Goals',
            'subtitle': 'Select your dream career goal to discover the required A/L stream and degree pathways.',
            'searchPlaceholder': 'Search career goals (e.g. Software Engineer, Doctor, Architect, Accountant)...',
            'showFewer': 'Show Fewer Careers',
            'exploreMore': 'Explore More Careers ({{count}} Available)',
            'noMatch': 'No career goals matched \"{{query}}\". Try a different search.'
        },
        'pathways': {
            'title': 'Possible Pathways',
            'titleWithCareer': 'Subjects for {{career}}',
            'subtitleSelectStream': 'Select an A/L stream to explore degree pathways and subject requirements for {{career}}',
            'subtitleConfigSubjects': 'Configure your 3 A/L subjects for {{stream}}',
            'selectStream': 'Select A/L Stream',
            'subjectsFor': 'Subjects for {{career}}',
            'selectedGoal': 'Selected goal:',
            'chooseDifferentGoal': 'Choose a different career goal',
            'viewCoursesInDegrees': 'View Courses in Courses & Degrees'
        },
        'studyOptions': {
            'title': 'Courses & Degrees',
            'subtitle': 'Explore all university degree programmes and requirements under your chosen A/L stream.',
            'allStreams': 'All Streams',
            'searchPlaceholder': 'Search degrees or course codes (e.g. Medicine, Engineering, Computer Science)...',
            'showFewer': 'Show Fewer Courses',
            'exploreMore': 'Explore More Courses ({{count}} Available)',
            'noMatch': 'No degree programmes matched \"{{query}}\" for the selected stream.'
        },
        'universities': {
            'title': 'University Offerings & UGC Handbook',
            'subtitle': 'Detailed state university offerings, campus intake capacities, and UGC admissions criteria for each degree programme.',
            'duration': 'DURATION',
            'medium': 'MEDIUM',
            'intake': 'TOTAL NATIONAL INTAKE',
            'seats': 'Seats',
            'degreesOffered': 'DEGREE PROGRAMMES OFFERED',
            'minimumEligibility': 'OFFICIAL UGC G.C.E. (A/L) MINIMUM ELIGIBILITY',
            'specialCriteria': 'G.C.E. (A/L) REQUIREMENTS & SPECIAL CRITERIA',
            'olPrerequisites': 'G.C.E. (O/L) PREREQUISITES & BRIDGING CRITERIA',
            'cutoffTableTitle': 'District-by-District Minimum Cut-Off Marks (Z-Scores)',
            'cutoffTableSubtitle': 'Official UGC cut-off marks for admission to state universities based on G.C.E. (A/L) examination results.',
            'olMatched': 'O/L Requirements Matched',
            'aptitudeTest': 'Aptitude Test Required'
        },
        'saved': {
            'title': 'Saved Courses & Pathways',
            'subtitle': 'Review your bookmarked career goals and university degrees.',
            'viewOfferings': 'View University Offerings',
            'noSavedTitle': 'No Bookmarked Courses Yet',
            'noSavedDesc': 'Bookmark degree programs from Courses & Degrees to save them here for quick access.',
            'browseCourses': 'Browse Courses & Degrees'
        }
    },
    'ta': {
        'common': {
            'viewCourses': 'பாடநெறிகளைப் பார்க்க',
            'backToCourses': 'மீண்டும் பாடநெறிகளுக்கு',
            'clear': 'அழி',
            'reset': 'மீட்டமை',
            'saveCourse': 'பாடநெறியைச் சேமி',
            'saved': 'சேமிக்கப்பட்டது',
            'loading': 'ஏற்றப்படுகிறது...',
            'loadingSubjects': 'பாடங்கள் ஏற்றப்படுகின்றன...',
            'loadingStreams': 'பாடப்பிரிவுகள் ஏற்றப்படுகின்றன...',
            'loadingCareers': 'தொழில் இலக்குகள் ஏற்றப்படுகின்றன...',
            'loadingDegrees': 'பல்கலைக்கழகப் பட்டங்கள் ஏற்றப்படுகின்றன...',
            'loadingHandbook': 'பல்கலைக்கழக கையேட்டு விவரங்கள் ஏற்றப்படுகின்றன...'
        },
        'interests': {
            'title': 'விருப்பமான பாடங்கள்',
            'subtitle': 'பொருத்தமான உயர்தரப் பாடப்பிரிவுகளைக் காண நீங்கள் விரும்பும் 3 பாடங்கள் வரை தெரிவுசெய்யுங்கள்.',
            'searchPlaceholder': 'பாடங்களைத் தேடுங்கள் (எ.கா: உயிரியல், இரசாயனவியல், கணிதம், ICT)...',
            'selectedCount': '{{count}}/3 பாடங்கள் தெரிவுசெய்யப்பட்டன',
            'matchingStreams': 'பொருத்தமான உயர்தரப் பாடப்பிரிவுகள் ({{count}})',
            'matchesSelected': 'நீங்கள் தெரிவுசெய்த பாடங்களுக்குப் பொருந்துகிறது',
            'topRecommendedBadge': 'சிறந்த பரிந்துரைக்கப்பட்ட பாடப்பிரிவு',
            'admissionInfo': 'தேசிய க.பொ.த. உயர்தர Z-Score வெட்டுப்புள்ளிகள் மற்றும் UGC மாணவர் அனுமதி ஒழுங்குவிதிகளின்படி அரச பல்கலைக்கழகங்களுக்கு நேரடி அனுமதி.'
        },
        'goal': {
            'title': 'தொழில் இலக்குகள்',
            'subtitle': 'தேவையான உயர்தரப் பாடப்பிரிவு மற்றும் பட்டப்படிப்பு வழிகளைக் கண்டறிய உங்கள் தொழில் இலக்கைத் தெரிவுசெய்யுங்கள்.',
            'searchPlaceholder': 'தொழில் இலக்குகளைத் தேடுங்கள் (எ.கா: மென்பொருள் பொறியாளர், மருத்துவர், கட்டிடக் கலைஞர்)...',
            'showFewer': 'குறைவான தொழில்களைக் காட்டுக',
            'exploreMore': 'மேலும் தொழில்களை ஆராயுங்கள் ({{count}} உள்ளன)',
            'noMatch': '\"{{query}}\" என்ற பெயரில் தொழில் இலக்குகள் எதுவும் கிடைக்கவில்லை. வேறு தேடலை முயற்சிக்கவும்.'
        },
        'pathways': {
            'title': 'சாத்தியமான வழிகள்',
            'titleWithCareer': '{{career}} க்கான பாடங்கள்',
            'subtitleSelectStream': '{{career}} க்கான பட்டப்படிப்பு வழிகள் மற்றும் பாடத் தேவைகளை ஆராய ஓர் உயர்தரப் பாடப்பிரிவைத் தெரிவுசெய்யுங்கள்',
            'subtitleConfigSubjects': '{{stream}} க்கான உங்கள் 3 உயர்தரப் பாடங்களை ஒழுங்கமைக்கவும்',
            'selectStream': 'உயர்தரப் பாடப்பிரிவைத் தெரிவுசெய்க',
            'subjectsFor': '{{career}} க்கான பாடங்கள்',
            'selectedGoal': 'தெரிவுசெய்யப்பட்ட இலக்கு:',
            'chooseDifferentGoal': 'வேறு தொழில் இலக்கைத் தெரிவுசெய்க',
            'viewCoursesInDegrees': 'பாடநெறிகளையும் பட்டங்களையும் பார்க்க'
        },
        'studyOptions': {
            'title': 'பாடநெறிகளும் பட்டங்களும்',
            'subtitle': 'உங்கள் உயர்தரப் பாடப்பிரிவுக்குக் கிடைக்கக்கூடிய அனைத்துப் பல்கலைக்கழகப் பட்டப்படிப்புகளையும் ஆராயுங்கள்.',
            'allStreams': 'அனைத்துப் பாடப்பிரிவுகளும்',
            'searchPlaceholder': 'பட்டப்படிப்புகள் அல்லது பாடநெறி இலக்கங்களைத் தேடுங்கள் (எ.கா: மருத்துவம், பொறியியல்)...',
            'showFewer': 'குறைவான படிப்புகளைக் காட்டுக',
            'exploreMore': 'மேலும் படிப்புகளை ஆராயுங்கள் ({{count}} உள்ளன)',
            'noMatch': 'தெரிவுசெய்த பாடப்பிரிவில் \"{{query}}\" என்ற பட்டப்படிப்புகள் எதுவும் கிடைக்கவில்லை.'
        },
        'universities': {
            'title': 'பல்கலைக்கழக வாய்ப்புகளும் UGC கையேடும்',
            'subtitle': 'ஒவ்வொரு பட்டப்படிப்பிற்குமான அரச பல்கலைக்கழக வாய்ப்புகள், அனுமதி எண்ணிக்கை மற்றும் UGC தகுதி நிபந்தனைகள்.',
            'duration': 'கால அளவு',
            'medium': 'கற்பிக்கும் மொழி',
            'intake': 'மொத்த தேசிய அனுமதி எண்ணிக்கை',
            'seats': 'இடங்கள்',
            'degreesOffered': 'வழங்கப்படும் பட்டப்படிப்புகள்',
            'minimumEligibility': 'உத்தியோகபூர்வ UGC க.பொ.த. (உ/த) குறைந்தபட்சத் தகுதி',
            'specialCriteria': 'க.பொ.த. (உ/த) தேவைகளும் விசேட நிபந்தனைகளும்',
            'olPrerequisites': 'க.பொ.த. (சா/த) தகுதி நிபந்தனைகள்',
            'cutoffTableTitle': 'மாவட்ட வாரியான குறைந்தபட்ச வெட்டுப்புள்ளிகள் (Z-Scores)',
            'cutoffTableSubtitle': 'க.பொ.த. (உ/த) பரீட்சை முடிவுகளின் அடிப்படையில் அரச பல்கலைக்கழக அனுமதிக்கான உத்தியோகபூர்வ UGC வெட்டுப்புள்ளிகள்.',
            'olMatched': 'சா/த தகுதிகள் பொருந்துகின்றன',
            'aptitudeTest': 'அபிவிருத்திப் பரீட்சை (Aptitude Test) தேவை'
        },
        'saved': {
            'title': 'சேமிக்கப்பட்ட படிப்புகளும் வழிகளும்',
            'subtitle': 'நீங்கள் சேமித்த தொழில் இலக்குகளையும் பல்கலைக்கழகப் பட்டங்களையும் மதிப்பாய்வு செய்யுங்கள்.',
            'viewOfferings': 'பல்கலைக்கழக வாய்ப்புகளைப் பார்க்க',
            'noSavedTitle': 'சேமிக்கப்பட்ட படிப்புகள் இன்னும் இல்லை',
            'noSavedDesc': 'பாடநெறிகளும் பட்டங்களும் பக்கத்திலிருந்து உங்களுக்கு விருப்பமான பட்டப்படிப்புகளை இங்கே சேமிக்கலாம்.',
            'browseCourses': 'பட்டப்படிப்புகளை ஆராய்க'
        }
    },
    'si': {
        'common': {
            'viewCourses': 'පාඨමාලා බලන්න',
            'backToCourses': 'නැවත පාඨමාලා වෙත',
            'clear': 'මකන්න',
            'reset': 'නැවත සකසන්න',
            'saveCourse': 'පාඨමාලාව සුරකින්න',
            'saved': 'සුරකින ලදි',
            'loading': 'පූරණය වෙමින් පවතී...',
            'loadingSubjects': 'විෂයයන් පූරණය වෙමින් පවතී...',
            'loadingStreams': 'ධාරා මාර්ග පූරණය වෙමින් පවතී...',
            'loadingCareers': 'වෘත්තීය ඉලක්ක පූරණය වෙමින් පවතී...',
            'loadingDegrees': 'විශ්වවිද්‍යාල උපාධි පූරණය වෙමින් පවතී...',
            'loadingHandbook': 'විශ්වවිද්‍යාල අත්පොත් විස්තර පූරණය වෙමින් පවතී...'
        },
        'interests': {
            'title': 'විෂය රුචිකත්වයන්',
            'subtitle': 'ගැලපෙන උසස් පෙළ ධාරාවන් බැලීමට ඔබ කැමති විෂයයන් 3ක් දක්වා තෝරන්න.',
            'searchPlaceholder': 'විෂයයන් සොයන්න (උදා: ජීව විද්‍යාව, රසායන විද්‍යාව, ගණිතය, ICT)...',
            'selectedCount': 'විෂයයන් {{count}}/3ක් තෝරාගෙන ඇත',
            'matchingStreams': 'ගැලපෙන උසස් පෙළ ධාරාවන් ({{count}})',
            'matchesSelected': 'ඔබ තෝරාගත් විෂයයන්ට ගැලපේ',
            'topRecommendedBadge': 'ඉහළම නිර්දේශිත ධාරාව',
            'admissionInfo': 'ජාතික අ.පො.ස. උසස් පෙළ Z-ලකුණු කඩයිම් සහ UGC ඇතුළත් කිරීමේ රෙගුලාසි මත පදනම්ව රාජ්‍ය විශ්වවිද්‍යාල සඳහා සෘජු ප්‍රවේශය.'
        },
        'goal': {
            'title': 'වෘත්තීය ඉලක්ක',
            'subtitle': 'අවශ්‍ය උසස් පෙළ ධාරාව සහ උපාධි මාර්ග සොයා ගැනීමට ඔබේ සිහින වෘත්තීය ඉලක්කය තෝරන්න.',
            'searchPlaceholder': 'වෘත්තීය ඉලක්ක සොයන්න (උදා: මෘදුකාංග ඉංජිනේරු, වෛද්‍ය, ගෘහ නිර්මාණ ශිල්පී)...',
            'showFewer': 'අඩු වෘත්තීන් පෙන්වන්න',
            'exploreMore': 'තවත් වෘත්තීන් ගවේෂණය කරන්න ({{count}}ක් ඇත)',
            'noMatch': '\"{{query}}\" සඳහා වෘත්තීය ඉලක්ක කිසිවක් හමු නොවීය. වෙනත් සෙවුමක් උත්සාහ කරන්න.'
        },
        'pathways': {
            'title': 'හැකි මාර්ග',
            'titleWithCareer': '{{career}} සඳහා විෂයයන්',
            'subtitleSelectStream': '{{career}} සඳහා උපාධි මාර්ග සහ විෂය අවශ්‍යතා ගවේෂණය කිරීමට උසස් පෙළ ධාරාවක් තෝරන්න',
            'subtitleConfigSubjects': '{{stream}} සඳහා ඔබේ උසස් පෙළ විෂයයන් 3 සකසන්න',
            'selectStream': 'උසස් පෙළ ධාරාව තෝරන්න',
            'subjectsFor': '{{career}} සඳහා විෂයයන්',
            'selectedGoal': 'තෝරාගත් ඉලක්කය:',
            'chooseDifferentGoal': 'වෙනත් වෘත්තීය ඉලක්කයක් තෝරන්න',
            'viewCoursesInDegrees': 'පාඨමාලා සහ උපාධි තුළ බලන්න'
        },
        'studyOptions': {
            'title': 'පාඨමාලා සහ උපාධි',
            'subtitle': 'ඔබ තෝරාගත් උසස් පෙළ ධාරාව යටතේ ඇති සියලුම විශ්වවිද්‍යාල උපාධි පාඨමාලා ගවේෂණය කරන්න.',
            'allStreams': 'සියලුම ධාරාවන්',
            'searchPlaceholder': 'උපාධි හෝ පාඨමාලා කේත සොයන්න (උදා: වෛද්‍ය, ඉංජිනේරු, පරිගණක විද්‍යා)...',
            'showFewer': 'අඩු පාඨමාලා පෙන්වන්න',
            'exploreMore': 'තවත් පාඨමාලා ගවේෂණය කරන්න ({{count}}ක් ඇත)',
            'noMatch': 'තෝරාගත් ධාරාව සඳහා \"{{query}}\" ගැලපෙන උපාධි පාඨමාලා හමු නොවීය.'
        },
        'universities': {
            'title': 'විශ්වවිද්‍යාල අවස්ථා සහ UGC අත්පොත',
            'subtitle': 'එක් එක් උපාධි පාඨමාලාව සඳහා රාජ්‍ය විශ්වවිද්‍යාල අවස්ථා, බඳවා ගැනීමේ ධාරිතාව සහ UGC ප්‍රවේශ නිර්ණායක.',
            'duration': 'කාලසීමාව',
            'medium': 'මාධ්‍යය',
            'intake': 'මුළු ජාතික ඇතුළත් කිරීම්',
            'seats': 'ආසන',
            'degreesOffered': 'පිරිනමනු ලබන උපාධි පාඨමාලා',
            'minimumEligibility': 'නිල UGC අ.පො.ස. (උ/පෙළ) අවම සුදුසුකම්',
            'specialCriteria': 'අ.පො.ස. (උ/පෙළ) අවශ්‍යතා සහ විශේෂ නිර්ණායක',
            'olPrerequisites': 'අ.පො.ස. (සා/පෙළ) පූර්ව අවශ්‍යතා',
            'cutoffTableTitle': 'දිස්ත්‍රික්ක අනුව අවම කඩයිම් ලකුණු (Z-ලකුණු)',
            'cutoffTableSubtitle': 'අ.පො.ස. (උ/පෙළ) විභාග ප්‍රතිඵල මත පදනම්ව රාජ්‍ය විශ්වවිද්‍යාල ප්‍රවේශය සඳහා වන නිල UGC කඩයිම් ලකුණු.',
            'olMatched': 'සා/පෙළ අවශ්‍යතා ගැලපේ',
            'aptitudeTest': 'අභියෝග්‍යතා පරීක්ෂණය අවශ්‍යයි'
        },
        'saved': {
            'title': 'සුරැකි පාඨමාලා සහ මාර්ග',
            'subtitle': 'ඔබ සුරැකි වෘත්තීය ඉලක්ක සහ විශ්වවිද්‍යාල උපාධි සමාලෝචනය කරන්න.',
            'viewOfferings': 'විශ්වවිද්‍යාල අවස්ථා බලන්න',
            'noSavedTitle': 'තවම සුරැකි පාඨමාලා නොමැත',
            'noSavedDesc': 'පාඨමාලා සහ උපාධි පිටුවෙන් ඔබ කැමති උපාධි මෙහි සුරැකිය හැක.',
            'browseCourses': 'පාඨමාලා සහ උපාධි බලන්න'
        }
    }
}

streams_data = {
    'en': {
        'Biological Science Stream': 'Biological Science Stream',
        'Physical Science': 'Physical Science',
        'Commerce Stream': 'Commerce Stream',
        'Engineering Technology': 'Engineering Technology',
        'BioSystems Technology': 'BioSystems Technology',
        'Arts Stream': 'Arts Stream',
        'Other Stream': 'Other Stream'
    },
    'ta': {
        'Biological Science Stream': 'உயிரியல் விஞ்ஞானப் பாடப்பிரிவு',
        'Physical Science': 'பௌதிக விஞ்ஞானம் (கணிதம்)',
        'Commerce Stream': 'வர்த்தகப் பாடப்பிரிவு',
        'Engineering Technology': 'பொறியியல் தொழினுட்பம்',
        'BioSystems Technology': 'உயிர்முறைமைகள் தொழினுட்பம்',
        'Arts Stream': 'கலைப்பிரிவு',
        'Other Stream': 'ஏனைய பாடப்பிரிவுகள்'
    },
    'si': {
        'Biological Science Stream': 'ජීව විද්‍යා ධාරාව',
        'Physical Science': 'භෞතික විද්‍යාව (ගණිතය)',
        'Commerce Stream': 'වාණිජ ධාරාව',
        'Engineering Technology': 'ඉංජිනේරු තාක්ෂණවේදය',
        'BioSystems Technology': 'ජෛව පද්ධති තාක්ෂණවේදය',
        'Arts Stream': 'කලා ධාරාව',
        'Other Stream': 'වෙනත් ධාරා'
    }
}

subjects_data = {
    'en': {
        'Combined Mathematics': 'Combined Mathematics',
        'Physics': 'Physics',
        'Chemistry': 'Chemistry',
        'Biology': 'Biology',
        'Agricultural Science': 'Agricultural Science',
        'Accounting': 'Accounting',
        'Business Studies': 'Business Studies',
        'Economics': 'Economics',
        'Business Statistics': 'Business Statistics',
        'Information & Communication Technology (ICT)': 'Information & Communication Technology (ICT)',
        'Engineering Technology (ET)': 'Engineering Technology (ET)',
        'Science for Technology (SFT)': 'Science for Technology (SFT)',
        'BioSystems Technology (BST)': 'BioSystems Technology (BST)',
        'Higher Mathematics': 'Higher Mathematics',
        'Political Science': 'Political Science',
        'Geography': 'Geography',
        'History': 'History',
        'Logic & Scientific Method': 'Logic & Scientific Method',
        'English': 'English',
        'Sinhala': 'Sinhala',
        'Tamil': 'Tamil',
        'Communication and Media Studies': 'Communication and Media Studies',
        'Art': 'Art',
        'Mathematics': 'Mathematics'
    },
    'ta': {
        'Combined Mathematics': 'இணைந்த கணிதம்',
        'Physics': 'பௌதிகவியல்',
        'Chemistry': 'இரசாயனவியல்',
        'Biology': 'உயிரியல்',
        'Agricultural Science': 'விவசாய விஞ்ஞானம்',
        'Accounting': 'கணக்கீடு',
        'Business Studies': 'வணிகக் கல்வி',
        'Economics': 'பொருளாதாரம்',
        'Business Statistics': 'வணிகப் புள்ளிவிவரவியல்',
        'Information & Communication Technology (ICT)': 'தகவல் தொடர்பாடல் தொழினுட்பம் (ICT)',
        'Engineering Technology (ET)': 'பொறியியல் தொழினுட்பம் (ET)',
        'Science for Technology (SFT)': 'தொழினுட்பவியலுக்கான விஞ்ஞானம் (SFT)',
        'BioSystems Technology (BST)': 'உயிர்முறைமைகள் தொழினுட்பம் (BST)',
        'Higher Mathematics': 'உயர் கணிதம்',
        'Political Science': 'அரசியல் விஞ்ஞானம்',
        'Geography': 'புவியியல்',
        'History': 'வரலாறு',
        'Logic & Scientific Method': 'அளவையியலும் விஞ்ஞான முறையும்',
        'English': 'ஆங்கிலம்',
        'Sinhala': 'சிங்களம்',
        'Tamil': 'தமிழ்',
        'Communication and Media Studies': 'தொடர்பாடலும் ஊடகக் கற்கையும்',
        'Art': 'சித்திரம்',
        'Mathematics': 'கணிதம்'
    },
    'si': {
        'Combined Mathematics': 'සංයුක්ත ගණිතය',
        'Physics': 'භෞතික විද්‍යාව',
        'Chemistry': 'රසායන විද්‍යාව',
        'Biology': 'ජීව විද්‍යාව',
        'Agricultural Science': 'කෘෂි විද්‍යාව',
        'Accounting': 'ගිණුම්කරණය',
        'Business Studies': 'ව්‍යාපාර අධ්‍යයනය',
        'Economics': 'ආර්ථික විද්‍යාව',
        'Business Statistics': 'ව්‍යාපාර සංඛ්‍යානය',
        'Information & Communication Technology (ICT)': 'තොරතුරු හා සන්නිවේදන තාක්ෂණය (ICT)',
        'Engineering Technology (ET)': 'ඉංජිනේරු තාක්ෂණවේදය (ET)',
        'Science for Technology (SFT)': 'තාක්ෂණවේදය සඳහා විද්‍යාව (SFT)',
        'BioSystems Technology (BST)': 'ජෛව පද්ධති තාක්ෂණවේදය (BST)',
        'Higher Mathematics': 'උසස් ගණිතය',
        'Political Science': 'දේශපාලන විද්‍යාව',
        'Geography': 'භූගෝල විද්‍යාව',
        'History': 'ඉතිහාසය',
        'Logic & Scientific Method': 'තර්ක ශාස්ත්‍රය සහ විද්‍යාත්මක ක්‍රමය',
        'English': 'ඉංග්‍රීසි',
        'Sinhala': 'සිංහල',
        'Tamil': 'දෙමළ',
        'Communication and Media Studies': 'සන්නිවේදනය හා මාධ්‍ය අධ්‍යයනය',
        'Art': 'චිත්‍ර කලාව',
        'Mathematics': 'ගණිතය'
    }
}

districts_data = {
    'en': {
        'Colombo': 'Colombo', 'Gampaha': 'Gampaha', 'Kalutara': 'Kalutara', 'Kandy': 'Kandy',
        'Matale': 'Matale', 'Nuwara Eliya': 'Nuwara Eliya', 'Galle': 'Galle', 'Matara': 'Matara',
        'Hambantota': 'Hambantota', 'Jaffna': 'Jaffna', 'Kilinochchi': 'Kilinochchi', 'Mannar': 'Mannar',
        'Vavuniya': 'Vavuniya', 'Mullaitivu': 'Mullaitivu', 'Batticaloa': 'Batticaloa', 'Ampara': 'Ampara',
        'Trincomalee': 'Trincomalee', 'Kurunegala': 'Kurunegala', 'Puttalam': 'Puttalam',
        'Anuradhapura': 'Anuradhapura', 'Polonnaruwa': 'Polonnaruwa', 'Badulla': 'Badulla',
        'Monaragala': 'Monaragala', 'Ratnapura': 'Ratnapura', 'Kegalle': 'Kegalle'
    },
    'ta': {
        'Colombo': 'கொழும்பு', 'Gampaha': 'கம்பஹா', 'Kalutara': 'களுத்துறை', 'Kandy': 'கண்டி',
        'Matale': 'மாத்தளை', 'Nuwara Eliya': 'நுவரெலியா', 'Galle': 'காலி', 'Matara': 'மாத்தறை',
        'Hambantota': 'அம்பாந்தோட்டை', 'Jaffna': 'யாழ்ப்பாணம்', 'Kilinochchi': 'கிளிநொச்சி', 'Mannar': 'மன்னார்',
        'Vavuniya': 'வவுனியா', 'Mullaitivu': 'முல்லைத்தீவு', 'Batticaloa': 'மட்டக்களப்பு', 'Ampara': 'அம்பாறை',
        'Trincomalee': 'திருகோணமலை', 'Kurunegala': 'குருநாகல்', 'Puttalam': 'புத்தளம்',
        'Anuradhapura': 'அனுராதபுரம்', 'Polonnaruwa': 'பொலன்னறுவை', 'Badulla': 'பதுளை',
        'Monaragala': 'மொணராகலை', 'Ratnapura': 'இரத்தினபுரி', 'Kegalle': 'கேகாலை'
    },
    'si': {
        'Colombo': 'කොළඹ', 'Gampaha': 'ගම්පහ', 'Kalutara': 'කළුතර', 'Kandy': 'මහනුවර',
        'Matale': 'මාතලේ', 'Nuwara Eliya': 'නුවරඑළිය', 'Galle': 'ගාල්ල', 'Matara': 'මාතර',
        'Hambantota': 'හම්බන්තොට', 'Jaffna': 'යාපනය', 'Kilinochchi': 'කිලිනොච්චිය', 'Mannar': 'මන්නාරම',
        'Vavuniya': 'වවුනියාව', 'Mullaitivu': 'මුලතිව්', 'Batticaloa': 'මඩකලපුව', 'Ampara': 'අම්පාර',
        'Trincomalee': 'ත්‍රිකුණාමලය', 'Kurunegala': 'කුරුණෑගල', 'Puttalam': 'පුත්තලම',
        'Anuradhapura': 'අනුරාධපුරය', 'Polonnaruwa': 'පොළොන්නරුව', 'Badulla': 'බදුල්ල',
        'Monaragala': 'මොණරාගල', 'Ratnapura': 'රත්නපුර', 'Kegalle': 'කෑගල්ල'
    }
}

for lang in ['en', 'ta', 'si']:
    path = f'frontend/i18n/locales/{lang}/translation.json'
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    # 1. Update nav
    if 'nav' not in data: data['nav'] = {}
    data['nav'].update(nav_additions[lang])
    
    # 2. Add afterOl
    data['afterOl'] = afterOl_data[lang]
    
    # 3. Add streams
    data['streams'] = streams_data[lang]
    
    # 4. Add subjects
    data['subjects'] = subjects_data[lang]
    
    # 5. Add districts
    data['districts'] = districts_data[lang]
    
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(f'Successfully updated {path}')
