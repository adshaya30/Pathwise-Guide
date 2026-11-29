-- Multilingual & User Preference Migration for PathWise
-- Supports English ('en'), Tamil ('ta'), Sinhala ('si')

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(150) UNIQUE NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'USER',
    preferred_language VARCHAR(5) DEFAULT 'en',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(5) DEFAULT 'en';

INSERT INTO users (email, full_name, role, preferred_language)
VALUES ('2003adshaya@gmail.com', 'Adshaya (Administrator)', 'ADMIN', 'en')
ON CONFLICT (email) DO UPDATE SET preferred_language = COALESCE(users.preferred_language, 'en');

-- 2. Course Translations
CREATE TABLE IF NOT EXISTS course_translations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    language_code VARCHAR(5) NOT NULL,
    course_name TEXT NOT NULL,
    degree_title TEXT,
    description TEXT,
    minimum_eligibility TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_course_translation UNIQUE (course_id, language_code)
);

CREATE INDEX IF NOT EXISTS idx_course_trans_lang ON course_translations(language_code, status);
CREATE INDEX IF NOT EXISTS idx_course_trans_course ON course_translations(course_id);

-- 3. University Translations
CREATE TABLE IF NOT EXISTS university_translations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_name VARCHAR(255) NOT NULL,
    language_code VARCHAR(5) NOT NULL,
    display_name TEXT NOT NULL,
    description TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_university_translation UNIQUE (university_name, language_code)
);

CREATE INDEX IF NOT EXISTS idx_uni_trans_lang ON university_translations(language_code, status);
CREATE INDEX IF NOT EXISTS idx_uni_trans_name ON university_translations(university_name);

-- 4. Initial Seed for Universities (English, Tamil, Sinhala)
INSERT INTO university_translations (university_name, language_code, display_name, status)
VALUES
('University of Colombo', 'en', 'University of Colombo', 'APPROVED'),
('University of Colombo', 'ta', 'கொழும்பு பல்கலைக்கழகம்', 'APPROVED'),
('University of Colombo', 'si', 'කොළඹ විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Peradeniya', 'en', 'University of Peradeniya', 'APPROVED'),
('University of Peradeniya', 'ta', 'பேராதனைப் பல்கலைக்கழகம்', 'APPROVED'),
('University of Peradeniya', 'si', 'පේරාදෙණිය විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Sri Jayewardenepura', 'en', 'University of Sri Jayewardenepura', 'APPROVED'),
('University of Sri Jayewardenepura', 'ta', 'ஸ்ரீ ஜயவர்தனபுர பல்கலைக்கழகம்', 'APPROVED'),
('University of Sri Jayewardenepura', 'si', 'ශ්‍රී ජයවර්ධනපුර විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Kelaniya', 'en', 'University of Kelaniya', 'APPROVED'),
('University of Kelaniya', 'ta', 'களனி பல்கலைக்கழகம்', 'APPROVED'),
('University of Kelaniya', 'si', 'කැලණිය විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Jaffna', 'en', 'University of Jaffna', 'APPROVED'),
('University of Jaffna', 'ta', 'யாழ்ப்பாணப் பல்கலைக்கழகம்', 'APPROVED'),
('University of Jaffna', 'si', 'යාපනය විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Ruhuna', 'en', 'University of Ruhuna', 'APPROVED'),
('University of Ruhuna', 'ta', 'ருஹுணு பல்கலைக்கழகம்', 'APPROVED'),
('University of Ruhuna', 'si', 'රුහුණ විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Moratuwa', 'en', 'University of Moratuwa', 'APPROVED'),
('University of Moratuwa', 'ta', 'மொறட்டுவ பல்கலைக்கழகம்', 'APPROVED'),
('University of Moratuwa', 'si', 'මොරටුව විශ්වවිද්‍යාලය', 'APPROVED'),

('Eastern University, Sri Lanka', 'en', 'Eastern University, Sri Lanka', 'APPROVED'),
('Eastern University, Sri Lanka', 'ta', 'கிழக்குப் பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('Eastern University, Sri Lanka', 'si', 'නැගෙනහිර විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව', 'APPROVED'),

('Rajarata University of Sri Lanka', 'en', 'Rajarata University of Sri Lanka', 'APPROVED'),
('Rajarata University of Sri Lanka', 'ta', 'ரஜரட்ட பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('Rajarata University of Sri Lanka', 'si', 'රජරට විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව', 'APPROVED'),

('Sabaragamuwa University of Sri Lanka', 'en', 'Sabaragamuwa University of Sri Lanka', 'APPROVED'),
('Sabaragamuwa University of Sri Lanka', 'ta', 'சபரகமுவ பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('Sabaragamuwa University of Sri Lanka', 'si', 'සබරගමුව විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව', 'APPROVED'),

('Wayamba University of Sri Lanka', 'en', 'Wayamba University of Sri Lanka', 'APPROVED'),
('Wayamba University of Sri Lanka', 'ta', 'வயம்ப பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('Wayamba University of Sri Lanka', 'si', 'වයඹ විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව', 'APPROVED'),

('Uva Wellassa University of Sri Lanka', 'en', 'Uva Wellassa University of Sri Lanka', 'APPROVED'),
('Uva Wellassa University of Sri Lanka', 'ta', 'ஊவா வெல்லஸ்ஸ பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('Uva Wellassa University of Sri Lanka', 'si', 'ඌව වෙල්ලස්ස විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව', 'APPROVED'),

('South Eastern University of Sri Lanka', 'en', 'South Eastern University of Sri Lanka', 'APPROVED'),
('South Eastern University of Sri Lanka', 'ta', 'தென்கிழக்குப் பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('South Eastern University of Sri Lanka', 'si', 'ශ්‍රී ලංකා අග්නිදිග විශ්වවිද්‍යාලය', 'APPROVED'),

('University of Vavuniya, Sri Lanka', 'en', 'University of Vavuniya, Sri Lanka', 'APPROVED'),
('University of Vavuniya, Sri Lanka', 'ta', 'வவுனியா பல்கலைக்கழகம், இலங்கை', 'APPROVED'),
('University of Vavuniya, Sri Lanka', 'si', 'වවුනියාව විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව', 'APPROVED'),

('University of Colombo School of Computing', 'en', 'University of Colombo School of Computing', 'APPROVED'),
('University of Colombo School of Computing', 'ta', 'கொழும்பு பல்கலைக்கழக கணினியியல் பள்ளி', 'APPROVED'),
('University of Colombo School of Computing', 'si', 'කොළඹ විශ්වවිද්‍යාල පරිගණක විද්‍යාලය', 'APPROVED'),

('Trincomalee Campus, Eastern University, Sri Lanka', 'en', 'Trincomalee Campus, Eastern University, Sri Lanka', 'APPROVED'),
('Trincomalee Campus, Eastern University, Sri Lanka', 'ta', 'திருகோணமலை வளாகம், கிழக்குப் பல்கலைக்கழகம்', 'APPROVED'),
('Trincomalee Campus, Eastern University, Sri Lanka', 'si', 'ත්‍රිකුණාමලය මණ්ඩපය, නැගෙනහිර විශ්වවිද්‍යාලය', 'APPROVED'),

('Sripalee Campus, University of Colombo', 'en', 'Sripalee Campus, University of Colombo', 'APPROVED'),
('Sripalee Campus, University of Colombo', 'ta', 'ஸ்ரீபாலி வளாகம், கொழும்பு பல்கலைக்கழகம்', 'APPROVED'),
('Sripalee Campus, University of Colombo', 'si', 'ශ්‍රීපාලී මණ්ඩපය, කොළඹ විශ්වවිද්‍යාලය', 'APPROVED'),

('Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka', 'en', 'Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka', 'APPROVED'),
('Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka', 'ta', 'கம்பஹா விக்ரமாராச்சி சுதேச மருத்துவப் பல்கலைக்கழகம்', 'APPROVED'),
('Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka', 'si', 'ගම්පහ වික්‍රමාරච්චි දේශීය වෛද්‍ය විශ්වවිද්‍යාලය', 'APPROVED'),

('Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka', 'en', 'Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka', 'APPROVED'),
('Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka', 'ta', 'சுவாமி விபுலானந்தா அழகியல் கற்கைகள் நிறுவனம், கிழக்குப் பல்கலைக்கழகம்', 'APPROVED'),
('Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka', 'si', 'ස්වාමි විපුලානන්ද සෞන්දර්ය අධ්‍යයන ආයතනය, නැගෙනහිර විශ්වවිද්‍යාලය', 'APPROVED'),

('University of the Visual & Performing Arts', 'en', 'University of the Visual & Performing Arts', 'APPROVED'),
('University of the Visual & Performing Arts', 'ta', 'காட்சி மற்றும் நிகழ்த்துகைக் கலைகள் பல்கலைக்கழகம்', 'APPROVED'),
('University of the Visual & Performing Arts', 'si', 'සෞන්දර්ය කලා විශ්වවිද්‍යාලය', 'APPROVED')
ON CONFLICT (university_name, language_code) DO NOTHING;

-- 5. Seed Course Translations for existing courses
INSERT INTO course_translations (course_id, language_code, course_name, degree_title, status)
SELECT c.id, 'en', c.name, c.degree_title, 'APPROVED'
FROM courses c
ON CONFLICT (course_id, language_code) DO NOTHING;

INSERT INTO course_translations (course_id, language_code, course_name, degree_title, status)
SELECT c.id, 'ta', 
  CASE 
    WHEN c.name ILIKE '%Medicine%' AND c.name NOT ILIKE '%Indigenous%' THEN 'மருத்துவம்'
    WHEN c.name ILIKE '%Dental%' THEN 'பல் அறுவை சிகிச்சை'
    WHEN c.name ILIKE '%Veterinary%' THEN 'கால்நடை மருத்துவம்'
    WHEN c.name ILIKE '%Agriculture%' THEN 'விவசாயம்'
    WHEN c.name ILIKE '%Biological Science%' THEN 'உயிரியல் விஞ்ஞானம்'
    WHEN c.name ILIKE '%Engineering%' AND c.name NOT ILIKE '%Technology%' THEN 'பொறியியல்'
    WHEN c.name ILIKE '%Computer Science%' THEN 'கணினி விஞ்ஞானம்'
    WHEN c.name ILIKE '%Information%Communication%Technology%' OR c.name ILIKE '%ICT%' THEN 'தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பம்'
    WHEN c.name ILIKE '%Information Technology%' THEN 'தகவல் தொழில்நுட்பம்'
    WHEN c.name ILIKE '%Law%' THEN 'சட்டம்'
    WHEN c.name ILIKE '%Management%' OR c.name ILIKE '%Business Administration%' THEN 'முகாமைத்துவம்'
    WHEN c.name ILIKE '%Arts%' THEN 'கலைகள்'
    WHEN c.name ILIKE '%Engineering Technology%' THEN 'பொறியியல் தொழினுட்பம்'
    WHEN c.name ILIKE '%Biosystems Technology%' THEN 'உயிரமைப்புக்கள் தொழினுட்பம்'
    WHEN c.name ILIKE '%Nursing%' THEN 'தாதியியல்'
    WHEN c.name ILIKE '%Pharmacy%' THEN 'மருந்தியல்'
    WHEN c.name ILIKE '%Physical Science%' THEN 'பௌதிக விஞ்ஞானம்'
    WHEN c.name ILIKE '%Artificial Intelligence%' THEN 'செயற்கை நுண்ணறிவு'
    WHEN c.name ILIKE '%Food Science%' THEN 'உணவு விஞ்ஞானம் மற்றும் போசணை'
    ELSE c.name
  END,
  c.degree_title,
  'APPROVED'
FROM courses c
ON CONFLICT (course_id, language_code) DO NOTHING;

INSERT INTO course_translations (course_id, language_code, course_name, degree_title, status)
SELECT c.id, 'si', 
  CASE 
    WHEN c.name ILIKE '%Medicine%' AND c.name NOT ILIKE '%Indigenous%' THEN 'වෛද්‍ය විද්‍යාව'
    WHEN c.name ILIKE '%Dental%' THEN 'දන්ත ශල්‍ය වෛද්‍ය විද්‍යාව'
    WHEN c.name ILIKE '%Veterinary%' THEN 'පශු වෛද්‍ය විද්‍යාව'
    WHEN c.name ILIKE '%Agriculture%' THEN 'කෘෂිකර්මය'
    WHEN c.name ILIKE '%Biological Science%' THEN 'ජීව විද්‍යාව'
    WHEN c.name ILIKE '%Engineering%' AND c.name NOT ILIKE '%Technology%' THEN 'ඉංජිනේරු විද්‍යාව'
    WHEN c.name ILIKE '%Computer Science%' THEN 'පරිගණක විද්‍යාව'
    WHEN c.name ILIKE '%Information%Communication%Technology%' OR c.name ILIKE '%ICT%' THEN 'තොරතුරු හා සන්නිවේදන තාක්ෂණය'
    WHEN c.name ILIKE '%Information Technology%' THEN 'තොරතුරු තාක්ෂණය'
    WHEN c.name ILIKE '%Law%' THEN 'නීතිය'
    WHEN c.name ILIKE '%Management%' OR c.name ILIKE '%Business Administration%' THEN 'කළමනාකරණය'
    WHEN c.name ILIKE '%Arts%' THEN 'කලා'
    WHEN c.name ILIKE '%Engineering Technology%' THEN 'ඉංජිනේරු තාක්ෂණවේදය'
    WHEN c.name ILIKE '%Biosystems Technology%' THEN 'ජෛව පද්ධති තාක්ෂණවේදය'
    WHEN c.name ILIKE '%Nursing%' THEN 'හෙද විද්‍යාව'
    WHEN c.name ILIKE '%Pharmacy%' THEN 'ඖෂධවේදය'
    WHEN c.name ILIKE '%Physical Science%' THEN 'භෞතික විද්‍යාව'
    WHEN c.name ILIKE '%Artificial Intelligence%' THEN 'කෘතිම බුද්ධිය'
    WHEN c.name ILIKE '%Food Science%' THEN 'ආහාර විද්‍යාව හා පෝෂණය'
    ELSE c.name
  END,
  c.degree_title,
  'APPROVED'
FROM courses c
ON CONFLICT (course_id, language_code) DO NOTHING;
