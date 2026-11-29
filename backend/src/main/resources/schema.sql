-- PathWise Database Schema for Supabase PostgreSQL

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Documents table
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    total_pages INT DEFAULT 0,
    processed_pages INT DEFAULT 0,
    status VARCHAR(50) NOT NULL DEFAULT 'UPLOADED',
    error_message TEXT,
    storage_url VARCHAR(1000),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE documents ADD COLUMN IF NOT EXISTS storage_url VARCHAR(1000);

-- Extraction Jobs table
CREATE TABLE IF NOT EXISTS extraction_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'QUEUED',
    progress_percent INT DEFAULT 0,
    current_step VARCHAR(255),
    total_items_extracted INT DEFAULT 0,
    error_message TEXT,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Document Pages table (PDF text & classification staging)
CREATE TABLE IF NOT EXISTS document_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    raw_text TEXT,
    page_type VARCHAR(100) DEFAULT 'UNKNOWN',
    status VARCHAR(50) DEFAULT 'PENDING',
    extracted_json JSONB,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_document_page UNIQUE (document_id, page_number)
);

-- Extracted Records table (Review & staging before publish)
CREATE TABLE IF NOT EXISTS extracted_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    page_number INT,
    module_type VARCHAR(50) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    raw_payload JSONB NOT NULL,
    validation_notes TEXT,
    rejection_reason TEXT,
    reviewed_by VARCHAR(100),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    published_record_id VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Streams table
CREATE TABLE IF NOT EXISTS streams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE streams ALTER COLUMN code DROP NOT NULL;
ALTER TABLE streams DROP CONSTRAINT IF EXISTS streams_code_key;

-- Subjects table
CREATE TABLE IF NOT EXISTS subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    basket_category VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Stream Subjects linking table
CREATE TABLE IF NOT EXISTS stream_subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stream_id UUID REFERENCES streams(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
    is_mandatory BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_stream_subject UNIQUE (stream_id, subject_id)
);

-- Arts Baskets table
CREATE TABLE IF NOT EXISTS arts_baskets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    basket_number INT NOT NULL,
    basket_name VARCHAR(255) NOT NULL,
    rules_description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE arts_baskets DROP COLUMN IF EXISTS min_subjects_required;
ALTER TABLE arts_baskets DROP COLUMN IF EXISTS max_subjects_allowed;

-- Arts Basket Subjects table
CREATE TABLE IF NOT EXISTS arts_basket_subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    basket_id UUID REFERENCES arts_baskets(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
    subject_name VARCHAR(255) NOT NULL,
    subject_code VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_basket_subject UNIQUE (basket_id, subject_id)
);

-- Courses table
CREATE TABLE IF NOT EXISTS courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    stream_id UUID REFERENCES streams(id) ON DELETE SET NULL,
    stream_name VARCHAR(100),
    total_intake INT,
    minimum_eligibility TEXT,
    duration_years NUMERIC(3,1) DEFAULT 4.0,
    degree_title VARCHAR(255),
    details JSONB NOT NULL DEFAULT '[]'::jsonb,
    minimum_requirements JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE courses ADD COLUMN IF NOT EXISTS total_intake INT;
ALTER TABLE courses ADD COLUMN IF NOT EXISTS minimum_eligibility TEXT;

-- Uni-Codes table
CREATE TABLE IF NOT EXISTS uni_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    course_id UUID REFERENCES courses(id) ON DELETE CASCADE,
    course_name VARCHAR(255) NOT NULL,
    university_name VARCHAR(255) NOT NULL,
    intake INT,
    degree_program VARCHAR(255),
    duration VARCHAR(100),
    aptitude_test BOOLEAN DEFAULT false,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE uni_codes ADD COLUMN IF NOT EXISTS intake INT;
ALTER TABLE uni_codes ADD COLUMN IF NOT EXISTS degree_program TEXT;
ALTER TABLE uni_codes ADD COLUMN IF NOT EXISTS duration TEXT;
ALTER TABLE uni_codes ADD COLUMN IF NOT EXISTS aptitude_test BOOLEAN DEFAULT false;
ALTER TABLE uni_codes ALTER COLUMN course_id DROP NOT NULL;
ALTER TABLE courses ALTER COLUMN name TYPE TEXT;
ALTER TABLE courses ALTER COLUMN degree_title TYPE TEXT;
ALTER TABLE uni_codes ALTER COLUMN course_name TYPE TEXT;
ALTER TABLE uni_codes ALTER COLUMN university_name TYPE TEXT;
ALTER TABLE uni_codes ALTER COLUMN degree_program TYPE TEXT;
ALTER TABLE uni_codes ALTER COLUMN duration TYPE TEXT;

-- Dropped legacy standalone tables (districts are captured as 25 columns in cutoffs; universities are captured as university_name attributes in uni_codes/cutoffs; aptitude is a boolean flag in uni_codes)
ALTER TABLE IF EXISTS uni_codes DROP CONSTRAINT IF EXISTS uni_codes_university_id_fkey;
ALTER TABLE IF EXISTS uni_codes DROP COLUMN IF EXISTS university_id;
DROP TABLE IF EXISTS universities CASCADE;
DROP TABLE IF EXISTS aptitude_requirements CASCADE;
DROP TABLE IF EXISTS districts CASCADE;

-- Special Provisions table
CREATE TABLE IF NOT EXISTS special_provisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    university_name VARCHAR(255) DEFAULT '',
    course_of_study VARCHAR(255) DEFAULT '',
    uni_code VARCHAR(50) DEFAULT '',
    differently_abled INT DEFAULT 0,
    blind_braille INT DEFAULT 0,
    category VARCHAR(100) DEFAULT 'BLIND_AND_DIFFERENTLY_ABLED',
    title VARCHAR(255),
    description TEXT,
    eligible_courses JSONB DEFAULT '[]'::jsonb,
    quota_percentage NUMERIC(5,2),
    conditions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE special_provisions ADD COLUMN IF NOT EXISTS university_name VARCHAR(255) DEFAULT '';
ALTER TABLE special_provisions ADD COLUMN IF NOT EXISTS course_of_study VARCHAR(255) DEFAULT '';
ALTER TABLE special_provisions ADD COLUMN IF NOT EXISTS uni_code VARCHAR(50) DEFAULT '';
ALTER TABLE special_provisions ADD COLUMN IF NOT EXISTS differently_abled INT DEFAULT 0;
ALTER TABLE special_provisions ADD COLUMN IF NOT EXISTS blind_braille INT DEFAULT 0;
ALTER TABLE special_provisions ALTER COLUMN title DROP NOT NULL;
ALTER TABLE special_provisions ALTER COLUMN description DROP NOT NULL;
ALTER TABLE special_provisions ALTER COLUMN category DROP NOT NULL;

-- Cutoffs table (Single Table Design with 25 Districts)
CREATE TABLE IF NOT EXISTS cutoffs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uni_code_id UUID REFERENCES uni_codes(id) ON DELETE CASCADE,
    uni_code VARCHAR(50) NOT NULL,
    course_name VARCHAR(255) NOT NULL,
    university_name VARCHAR(255) NOT NULL,
    academic_year VARCHAR(50) NOT NULL,
    colombo NUMERIC(8,4),
    gampaha NUMERIC(8,4),
    kalutara NUMERIC(8,4),
    kandy NUMERIC(8,4),
    matale NUMERIC(8,4),
    nuwara_eliya NUMERIC(8,4),
    galle NUMERIC(8,4),
    matara NUMERIC(8,4),
    hambantota NUMERIC(8,4),
    jaffna NUMERIC(8,4),
    kilinochchi NUMERIC(8,4),
    mannar NUMERIC(8,4),
    vavuniya NUMERIC(8,4),
    mullaitivu NUMERIC(8,4),
    batticaloa NUMERIC(8,4),
    ampara NUMERIC(8,4),
    trincomalee NUMERIC(8,4),
    kurunegala NUMERIC(8,4),
    puttalam NUMERIC(8,4),
    anuradhapura NUMERIC(8,4),
    polonnaruwa NUMERIC(8,4),
    badulla NUMERIC(8,4),
    monaragala NUMERIC(8,4),
    ratnapura NUMERIC(8,4),
    kegalle NUMERIC(8,4),
    nvq_districts TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cutoff_unicode_year UNIQUE (uni_code_id, academic_year)
);

ALTER TABLE cutoffs ADD COLUMN IF NOT EXISTS nvq_districts TEXT;

-- Deduplicate any existing duplicate cutoffs by (uni_code, academic_year)
DELETE FROM cutoffs c1
USING cutoffs c2
WHERE c1.ctid < c2.ctid
  AND UPPER(TRIM(c1.uni_code)) = UPPER(TRIM(c2.uni_code))
  AND TRIM(c1.academic_year) = TRIM(c2.academic_year);

-- Database-level unique constraint to strictly prevent duplicate cutoffs
CREATE UNIQUE INDEX IF NOT EXISTS idx_cutoffs_unicode_academic_year
ON cutoffs (UPPER(TRIM(uni_code)), TRIM(academic_year));
ALTER TABLE aptitude_requirements DROP COLUMN IF EXISTS test_name;
ALTER TABLE aptitude_requirements DROP COLUMN IF EXISTS test_description;
ALTER TABLE aptitude_requirements DROP COLUMN IF EXISTS passing_criteria;
ALTER TABLE aptitude_requirements DROP COLUMN IF EXISTS application_deadline;

-- G.C.E. (Ordinary Level) Examination Requirements table
CREATE TABLE IF NOT EXISTS ol_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uni_codes TEXT NOT NULL,
    course_of_study TEXT NOT NULL,
    sinhala_language TEXT DEFAULT '',
    english TEXT DEFAULT '',
    mathematics TEXT DEFAULT '',
    science TEXT DEFAULT '',
    tamil_language TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Ensure existing ol_requirements columns are TEXT to avoid length truncation
ALTER TABLE ol_requirements ALTER COLUMN uni_codes TYPE TEXT;
ALTER TABLE ol_requirements ALTER COLUMN course_of_study TYPE TEXT;
ALTER TABLE ol_requirements ALTER COLUMN sinhala_language TYPE TEXT;
ALTER TABLE ol_requirements ALTER COLUMN english TYPE TEXT;
ALTER TABLE ol_requirements ALTER COLUMN mathematics TYPE TEXT;
ALTER TABLE ol_requirements ALTER COLUMN science TYPE TEXT;
ALTER TABLE ol_requirements ALTER COLUMN tamil_language TYPE TEXT;

-- Hybrid RAG: Vector extension & Handbook Chunks table
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS handbook_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    section_title VARCHAR(255),
    content TEXT NOT NULL,
    embedding vector(768),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_handbook_chunks_embedding 
ON handbook_chunks USING hnsw (embedding vector_cosine_ops);

-- Key Sri Lankan Universities, Streams, Districts, and Cutoffs are populated dynamically via handbook extraction
-- or admin XLSX/CSV upload, rather than static mock or hardcoded seed inserts.

-- Normalize existing staging records to UNIVERSITY_COURSE
UPDATE extracted_records SET module_type = 'UNIVERSITY_COURSE' WHERE module_type = 'UNI_CODE';

-- After A/L Student Results
CREATE TABLE IF NOT EXISTS al_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email VARCHAR(150),
    anonymous_id VARCHAR(100),
    stream VARCHAR(100) NOT NULL,
    exam_year VARCHAR(20) NOT NULL,
    district VARCHAR(100) NOT NULL,
    attempt_number INT DEFAULT 1,
    subject1 VARCHAR(150) NOT NULL,
    subject1_grade VARCHAR(5) NOT NULL,
    subject2 VARCHAR(150) NOT NULL,
    subject2_grade VARCHAR(5) NOT NULL,
    subject3 VARCHAR(150) NOT NULL,
    subject3_grade VARCHAR(5) NOT NULL,
    english_grade VARCHAR(20),
    cgt_marks INT,
    z_score NUMERIC(8,4) NOT NULL,
    ol_english VARCHAR(5),
    ol_mathematics VARCHAR(5),
    ol_science VARCHAR(5),
    ol_language VARCHAR(5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Saved University Courses
CREATE TABLE IF NOT EXISTS saved_courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_email VARCHAR(150),
    anonymous_id VARCHAR(100),
    uni_code VARCHAR(50) NOT NULL,
    saved_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_saved_course_user UNIQUE (user_email, uni_code),
    CONSTRAINT uk_saved_course_anon UNIQUE (anonymous_id, uni_code)
);

-- Chat Messages & Session History
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    user_email VARCHAR(150),
    anonymous_id VARCHAR(100),
    sender VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    status_badge VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_al_results_anon ON al_results(anonymous_id);
CREATE INDEX IF NOT EXISTS idx_al_results_user ON al_results(user_email);
CREATE INDEX IF NOT EXISTS idx_saved_courses_anon ON saved_courses(anonymous_id);
CREATE INDEX IF NOT EXISTS idx_saved_courses_user ON saved_courses(user_email);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_id);

-- =========================================================================
-- MULTILINGUAL & USER LANGUAGE PREFERENCE SUPPORT
-- =========================================================================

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




