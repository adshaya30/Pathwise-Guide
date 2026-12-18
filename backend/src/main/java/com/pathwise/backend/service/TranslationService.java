package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.CourseViewDto;
import com.pathwise.backend.dto.afteral.UniversityGroupDto;
import com.pathwise.backend.dto.translation.CourseTranslationDto;
import com.pathwise.backend.dto.translation.TranslationStatsDto;
import com.pathwise.backend.dto.translation.UniversityTranslationDto;
import com.pathwise.backend.entity.Course;
import com.pathwise.backend.entity.CourseTranslation;
import com.pathwise.backend.entity.UniversityTranslation;
import com.pathwise.backend.repository.CourseRepository;
import com.pathwise.backend.repository.CourseTranslationRepository;
import com.pathwise.backend.repository.UniCodeRepository;
import com.pathwise.backend.repository.UniversityTranslationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TranslationService {

    private final CourseRepository courseRepository;
    private final UniCodeRepository uniCodeRepository;
    private final CourseTranslationRepository courseTranslationRepository;
    private final UniversityTranslationRepository universityTranslationRepository;

    public static final String DEFAULT_LANGUAGE = "en";
    public static final Set<String> SUPPORTED_LANGUAGES = Set.of("en", "ta", "si");

    public String sanitizeLanguage(String lang) {
        if (lang == null || lang.isBlank()) {
            return DEFAULT_LANGUAGE;
        }
        String clean = lang.trim().toLowerCase();
        if (clean.length() > 2) {
            clean = clean.substring(0, 2);
        }
        return SUPPORTED_LANGUAGES.contains(clean) ? clean : DEFAULT_LANGUAGE;
    }

    /**
     * Resolves course translations map for a specific language (approved only for students).
     */
    public Map<UUID, CourseTranslation> getApprovedCourseTranslations(String lang) {
        String language = sanitizeLanguage(lang);
        if (DEFAULT_LANGUAGE.equals(language)) {
            return Collections.emptyMap();
        }
        return courseTranslationRepository.findByLanguageCode(language).stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus()))
                .collect(Collectors.toMap(CourseTranslation::getCourseId, t -> t, (a, b) -> a));
    }

    /**
     * Resolves university translations map for a specific language (approved only for students).
     */
    public Map<String, UniversityTranslation> getApprovedUniversityTranslations(String lang) {
        String language = sanitizeLanguage(lang);
        if (DEFAULT_LANGUAGE.equals(language)) {
            return Collections.emptyMap();
        }
        return universityTranslationRepository.findByLanguageCode(language).stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus()))
                .collect(Collectors.toMap(
                        t -> t.getUniversityName().trim().toLowerCase(),
                        t -> t,
                        (a, b) -> a
                ));
    }

    /**
     * Apply translation to a single Course entity into a CourseView or copy
     */
    public Course applyTranslation(Course original, String lang) {
        String language = sanitizeLanguage(lang);
        if (DEFAULT_LANGUAGE.equals(language) || original == null) {
            return original;
        }
        Optional<CourseTranslation> transOpt = courseTranslationRepository
                .findByCourseIdAndLanguageCodeAndStatus(original.getId(), language, "APPROVED");
        return applyApprovedTranslation(original, transOpt.orElse(null));
    }

    /** Uses a preloaded approved translation to avoid a query for each course. */
    public Course applyApprovedTranslation(Course original, CourseTranslation t) {
        if (original == null || t == null) return original;
        return Course.builder()
                .id(original.getId())
                .code(original.getCode())
                .name(t.getCourseName() != null && !t.getCourseName().isBlank() ? t.getCourseName() : original.getName())
                .streamId(original.getStreamId())
                .streamName(original.getStreamName())
                .totalIntake(original.getTotalIntake())
                .minimumEligibility(t.getMinimumEligibility() != null && !t.getMinimumEligibility().isBlank() ? t.getMinimumEligibility() : original.getMinimumEligibility())
                .durationYears(original.getDurationYears())
                .degreeTitle(t.getDegreeTitle() != null && !t.getDegreeTitle().isBlank() ? t.getDegreeTitle() : original.getDegreeTitle())
                .details(original.getDetails())
                .minimumRequirements(original.getMinimumRequirements())
                .isActive(original.getIsActive())
                .createdAt(original.getCreatedAt())
                .updatedAt(original.getUpdatedAt())
                .build();
    }

    /**
     * Translates a list of CourseViewDto items
     */
    public void translateCourseViews(List<CourseViewDto> list, String lang) {
        String language = sanitizeLanguage(lang);
        if (DEFAULT_LANGUAGE.equals(language) || list == null || list.isEmpty()) {
            return;
        }
        Map<String, CourseTranslation> courseByCode = new HashMap<>();
        List<Course> allCourses = courseRepository.findAll();
        Map<UUID, Course> courseById = allCourses.stream()
                .collect(Collectors.toMap(Course::getId, c -> c, (a, b) -> a));

        List<CourseTranslation> translations = courseTranslationRepository.findByLanguageCode(language).stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus()))
                .toList();
        for (CourseTranslation t : translations) {
            Course c = courseById.get(t.getCourseId());
            if (c != null && c.getCode() != null) {
                courseByCode.put(c.getCode().trim().toLowerCase(), t);
                if (c.getName() != null) {
                    courseByCode.put(c.getName().trim().toLowerCase(), t);
                }
            }
        }

        Map<String, UniversityTranslation> uniTrans = getApprovedUniversityTranslations(language);

        for (CourseViewDto item : list) {
            if (item == null) continue;

            // University translation
            if (item.getUniversityName() != null) {
                UniversityTranslation ut = uniTrans.get(item.getUniversityName().trim().toLowerCase());
                if (ut != null && ut.getDisplayName() != null && !ut.getDisplayName().isBlank()) {
                    item.setUniversityName(ut.getDisplayName());
                }
            }

            // Course name translation
            CourseTranslation ct = null;
            if (item.getCourseCode() != null) {
                ct = courseByCode.get(item.getCourseCode().trim().toLowerCase());
            }
            if (ct == null && item.getCourseName() != null) {
                ct = courseByCode.get(item.getCourseName().trim().toLowerCase());
            }
            if (ct != null) {
                if (ct.getCourseName() != null && !ct.getCourseName().isBlank()) {
                    item.setCourseName(ct.getCourseName());
                }
                if (ct.getDegreeTitle() != null && !ct.getDegreeTitle().isBlank()) {
                    item.setDegreeProgram(ct.getDegreeTitle());
                }
            }
        }
    }

    /**
     * Translates a list of UniversityGroupDto items
     */
    public void translateUniversityGroups(List<UniversityGroupDto> groups, String lang) {
        String language = sanitizeLanguage(lang);
        if (DEFAULT_LANGUAGE.equals(language) || groups == null || groups.isEmpty()) {
            return;
        }
        Map<String, UniversityTranslation> uniTrans = getApprovedUniversityTranslations(language);
        for (UniversityGroupDto group : groups) {
            if (group == null) continue;
            if (group.getName() != null) {
                UniversityTranslation ut = uniTrans.get(group.getName().trim().toLowerCase());
                if (ut != null && ut.getDisplayName() != null && !ut.getDisplayName().isBlank()) {
                    group.setName(ut.getDisplayName());
                }
            }
            if (group.getCourses() != null) {
                translateCourseViews(group.getCourses(), language);
            }
        }
    }

    // =========================================================================
    // SEEDING DEFAULT TRANSLATIONS
    // =========================================================================

    @org.springframework.context.event.EventListener(org.springframework.boot.context.event.ApplicationReadyEvent.class)
    @Transactional
    public void seedDefaultTranslationsIfEmpty() {
        try {
            seedUniversities();
            seedCourses();
        } catch (Exception e) {
            log.warn("Notice during translation seeding: {}", e.getMessage());
        }
    }

    private void seedUniversities() {
        if (!universityTranslationRepository.findByLanguageCode("ta").isEmpty()) {
            log.info("University translations already present for ta.");
            return;
        }
        log.info("Seeding university translations for en, ta, and si...");
        Map<String, String[]> uniMap = new LinkedHashMap<>();
        uniMap.put("University of Colombo", new String[]{"University of Colombo", "கொழும்பு பல்கலைக்கழகம்", "කොළඹ විශ්වවිද්‍යාලය"});
        uniMap.put("University of Peradeniya", new String[]{"University of Peradeniya", "பேராதனைப் பல்கலைக்கழகம்", "පේරාදෙණිය විශ්වවිද්‍යාලය"});
        uniMap.put("University of Sri Jayewardenepura", new String[]{"University of Sri Jayewardenepura", "ஸ்ரீ ஜயவர்தனபுர பல்கலைக்கழகம்", "ශ්‍රී ජයවර්ධනපුර විශ්වවිද්‍යාලය"});
        uniMap.put("University of Kelaniya", new String[]{"University of Kelaniya", "களனி பல்கலைக்கழகம்", "කැලණිය විශ්වවිද්‍යාලය"});
        uniMap.put("University of Jaffna", new String[]{"University of Jaffna", "யாழ்ப்பாணப் பல்கலைக்கழகம்", "යාපනය විශ්වවිද්‍යාලය"});
        uniMap.put("University of Ruhuna", new String[]{"University of Ruhuna", "ருஹுணு பல்கலைக்கழகம்", "රුහුණ විශ්වවිද්‍යාලය"});
        uniMap.put("University of Moratuwa", new String[]{"University of Moratuwa", "மொறட்டுவ பல்கலைக்கழகம்", "මොරටුව විශ්වවිද්‍යාලය"});
        uniMap.put("Eastern University, Sri Lanka", new String[]{"Eastern University, Sri Lanka", "கிழக்குப் பல்கலைக்கழகம், இலங்கை", "නැගෙනහිර විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව"});
        uniMap.put("Rajarata University of Sri Lanka", new String[]{"Rajarata University of Sri Lanka", "ரஜரட்ட பல்கலைக்கழகம், இலங்கை", "රජරට විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව"});
        uniMap.put("Sabaragamuwa University of Sri Lanka", new String[]{"Sabaragamuwa University of Sri Lanka", "சபரகமுவ பல்கலைக்கழகம், இலங்கை", "සබරගමුව විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව"});
        uniMap.put("Wayamba University of Sri Lanka", new String[]{"Wayamba University of Sri Lanka", "வயம்ப பல்கலைக்கழகம், இலங்கை", "වයඹ විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව"});
        uniMap.put("Uva Wellassa University of Sri Lanka", new String[]{"Uva Wellassa University of Sri Lanka", "ஊவா வெல்லஸ்ஸ பல்கலைக்கழகம், இலங்கை", "ඌව වෙල්ලස්ස විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව"});
        uniMap.put("South Eastern University of Sri Lanka", new String[]{"South Eastern University of Sri Lanka", "தென்கிழக்குப் பல்கலைக்கழகம், இலங்கை", "ශ්‍රී ලංකා අග්නිදිග විශ්වවිද්‍යාලය"});
        uniMap.put("University of Vavuniya, Sri Lanka", new String[]{"University of Vavuniya, Sri Lanka", "வவுனியா பல்கலைக்கழகம், இலங்கை", "වවුනියාව විශ්වවිද්‍යාලය, ශ්‍රී ලංකාව"});
        uniMap.put("University of Colombo School of Computing", new String[]{"University of Colombo School of Computing", "கொழும்பு பல்கலைக்கழக கணினியியல் பள்ளி", "කොළඹ විශ්වවිද්‍යාල පරිගණක විද්‍යාලය"});
        uniMap.put("Trincomalee Campus, Eastern University, Sri Lanka", new String[]{"Trincomalee Campus, Eastern University, Sri Lanka", "திருகோணமலை வளாகம், கிழக்குப் பல்கலைக்கழகம்", "ත්‍රිකුණාමලය මණ්ඩපය, නැගෙනහිර විශ්වවිද්‍යාලය"});
        uniMap.put("Sripalee Campus, University of Colombo", new String[]{"Sripalee Campus, University of Colombo", "ஸ்ரீபாலி வளாகம், கொழும்பு பல்கலைக்கழகம்", "ශ්‍රීපාලී මණ්ඩපය, කොළඹ විශ්වවිද්‍යාලය"});
        uniMap.put("Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka", new String[]{"Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka", "கம்பஹா விக்ரமாராச்சி சுதேச மருத்துவப் பல்கலைக்கழகம்", "ගම්පහ වික්‍රමාරච්චි දේශීය වෛද්‍ය විශ්වවිද්‍යාලය"});
        uniMap.put("Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka", new String[]{"Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka", "சுவாமி விபுலானந்தா அழகியல் கற்கைகள் நிறுவனம், கிழக்குப் பல்கலைக்கழகம்", "ස්වාමි විපුලානන්ද සෞන්දර්ය අධ්‍යයන ආයතනය, නැගෙනහිර විශ්වවිද්‍යාලය"});
        uniMap.put("SWAMY VIPULANANDA INSTITUTE OF AESTHETIC STUDIES, EASTERN UNIVERSITY, SRI LANKA", new String[]{"Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka", "சுவாமி விபுலானந்தா அழகியல் கற்கைகள் நிறுவனம், கிழக்குப் பல்கலைக்கழகம்", "ස්වාමි විපුලානන්ද සෞන්දර්ය අධ්‍යයන ආයතනය, නැගෙනහිර විශ්වවිද්‍යාලය"});
        uniMap.put("University of the Visual & Performing Arts", new String[]{"University of the Visual & Performing Arts", "காட்சி மற்றும் நிகழ்த்துகைக் கலைகள் பல்கலைக்கழகம்", "සෞන්දර්ය කලා විශ්වවිද්‍යාලය"});

        List<UniversityTranslation> toSave = new ArrayList<>();
        for (var entry : uniMap.entrySet()) {
            String orig = entry.getKey();
            String[] names = entry.getValue();
            toSave.add(UniversityTranslation.builder().universityName(orig).languageCode("en").displayName(names[0]).status("APPROVED").build());
            toSave.add(UniversityTranslation.builder().universityName(orig).languageCode("ta").displayName(names[1]).status("APPROVED").build());
            toSave.add(UniversityTranslation.builder().universityName(orig).languageCode("si").displayName(names[2]).status("APPROVED").build());
        }
        universityTranslationRepository.saveAll(toSave);
        log.info("Saved {} university translations.", toSave.size());
    }

    private void seedCourses() {
        if (!courseTranslationRepository.findByLanguageCode("ta").isEmpty()) {
            log.info("Course translations already present for ta.");
            return;
        }
        log.info("Seeding course translations for en, ta, and si...");
        List<Course> courses = courseRepository.findAll();
        List<CourseTranslation> toSave = new ArrayList<>();

        for (Course c : courses) {
            toSave.add(CourseTranslation.builder()
                    .courseId(c.getId())
                    .languageCode("en")
                    .courseName(c.getName())
                    .degreeTitle(c.getDegreeTitle())
                    .status("APPROVED")
                    .build());

            toSave.add(CourseTranslation.builder()
                    .courseId(c.getId())
                    .languageCode("ta")
                    .courseName(mapTamilCourseName(c.getName()))
                    .degreeTitle(c.getDegreeTitle())
                    .status("APPROVED")
                    .build());

            toSave.add(CourseTranslation.builder()
                    .courseId(c.getId())
                    .languageCode("si")
                    .courseName(mapSinhalaCourseName(c.getName()))
                    .degreeTitle(c.getDegreeTitle())
                    .status("APPROVED")
                    .build());
        }

        courseTranslationRepository.saveAll(toSave);
        log.info("Saved {} course translations.", toSave.size());
    }

    public static String mapTamilCourseName(String name) {
        if (name == null) return "";
        String n = name.toLowerCase();
        if (n.contains("medicine") && !n.contains("indigenous") && !n.contains("siddha") && !n.contains("unani")) return "மருத்துவம்";
        if (n.contains("dental")) return "பல் அறுவை சிகிச்சை";
        if (n.contains("veterinary")) return "கால்நடை மருத்துவம்";
        if (n.contains("agriculture")) return "விவசாயம்";
        if (n.contains("food science")) return "உணவு விஞ்ஞானம் மற்றும் போசணை";
        if (n.contains("biological science")) return "உயிரியல் விஞ்ஞானம்";
        if (n.contains("engineering technology")) return "பொறியியல் தொழினுட்பம்";
        if (n.contains("biosystems technology")) return "உயிரமைப்புக்கள் தொழினுட்பம்";
        if (n.contains("engineering") && !n.contains("technology")) return "பொறியியல்";
        if (n.contains("computer science")) return "கணினி விஞ்ஞானம்";
        if (n.contains("artificial intelligence")) return "செயற்கை நுண்ணறிவு";
        if (n.contains("software engineering")) return "மென்பொருள் பொறியியல்";
        if (n.contains("information communication technology") || n.contains("ict")) return "தகவல் மற்றும் தொடர்பாடல் தொழில்நுட்பம்";
        if (n.contains("information systems")) return "தகவல் அமைப்புகள்";
        if (n.contains("information technology")) return "தகவல் தொழில்நுட்பம்";
        if (n.contains("physical science")) return "பௌதிக விஞ்ஞானம்";
        if (n.contains("management") || n.contains("business administration")) return "முகாமைத்துவம்";
        if (n.contains("law")) return "சட்டம்";
        if (n.contains("arts")) return "கலைகள்";
        if (n.contains("nursing")) return "தாதியியல்";
        if (n.contains("pharmacy")) return "மருந்தியல்";
        if (n.contains("physiotherapy")) return "உடற்பிசியோதெரபி";
        if (n.contains("radiography")) return "கதிரியக்கவியல்";
        if (n.contains("medical laboratory")) return "மருத்துவ ஆய்வுகூட விஞ்ஞானங்கள்";
        if (n.contains("architecture")) return "கட்டிடக்கலை";
        if (n.contains("quantity surveying")) return "அளவையியல்";
        if (n.contains("fashion design")) return "ஆடை வடிவமைப்பு";
        if (n.contains("indigenous medicine")) return "சுதேச மருத்துவம்";
        if (n.contains("siddha")) return "சித்த மருத்துவம்";
        if (n.contains("unani")) return "யுனானி மருத்துவம்";
        return name;
    }

    public static String mapSinhalaCourseName(String name) {
        if (name == null) return "";
        String n = name.toLowerCase();
        if (n.contains("medicine") && !n.contains("indigenous") && !n.contains("siddha") && !n.contains("unani")) return "වෛද්‍ය විද්‍යාව";
        if (n.contains("dental")) return "දන්ත ශල්‍ය වෛද්‍ය විද්‍යාව";
        if (n.contains("veterinary")) return "පශු වෛද්‍ය විද්‍යාව";
        if (n.contains("agriculture")) return "කෘෂිකර්මය";
        if (n.contains("food science")) return "ආහාර විද්‍යාව හා පෝෂණය";
        if (n.contains("biological science")) return "ජීව විද්‍යාව";
        if (n.contains("engineering technology")) return "ඉංජිනේරු තාක්ෂණවේදය";
        if (n.contains("biosystems technology")) return "ජෛව පද්ධති තාක්ෂණවේදය";
        if (n.contains("engineering") && !n.contains("technology")) return "ඉංජිනේරු විද්‍යාව";
        if (n.contains("computer science")) return "පරිගණක විද්‍යාව";
        if (n.contains("artificial intelligence")) return "කෘතිම බුද්ධිය";
        if (n.contains("software engineering")) return "මෘදුකාංග ඉංජිනේරු විද්‍යාව";
        if (n.contains("information communication technology") || n.contains("ict")) return "තොරතුරු හා සන්නිවේදන තාක්ෂණය";
        if (n.contains("information systems")) return "තොරතුරු පද්ධති";
        if (n.contains("information technology")) return "තොරතුරු තාක්ෂණය";
        if (n.contains("physical science")) return "භෞතික විද්‍යාව";
        if (n.contains("management") || n.contains("business administration")) return "කළමනාකරණය";
        if (n.contains("law")) return "නීතිය";
        if (n.contains("arts")) return "කලා";
        if (n.contains("nursing")) return "හෙද විද්‍යාව";
        if (n.contains("pharmacy")) return "ඖෂධවේදය";
        if (n.contains("physiotherapy")) return "භෞතචිකිත්සාව";
        if (n.contains("radiography")) return "විකිරණවේදය";
        if (n.contains("medical laboratory")) return "වෛද්‍ය රසායනාගාර විද්‍යා";
        if (n.contains("architecture")) return "ගෘහ නිර්මාණ ශිල්පය";
        if (n.contains("quantity surveying")) return "ප්‍රමාණ සමීක්ෂණය";
        if (n.contains("fashion design")) return "විලාසිතා නිර්මාණකරණය";
        if (n.contains("indigenous medicine")) return "දේශීය වෛද්‍ය විද්‍යාව";
        if (n.contains("siddha")) return "සිද්ධ වෛද්‍ය විද්‍යාව";
        if (n.contains("unani")) return "යුනානි වෛද්‍ය විද්‍යාව";
        return name;
    }

    // =========================================================================
    // ADMIN TRANSLATION MANAGEMENT METHODS
    // =========================================================================

    public List<CourseTranslationDto> getAllCourseTranslations(String language, String status) {
        List<Course> courses = courseRepository.findAll();
        Map<UUID, Course> courseMap = courses.stream().collect(Collectors.toMap(Course::getId, c -> c, (a, b) -> a));

        List<CourseTranslation> list;
        if (language != null && !language.isBlank()) {
            list = courseTranslationRepository.findByLanguageCode(sanitizeLanguage(language));
        } else {
            list = courseTranslationRepository.findAll();
        }

        if (status != null && !status.isBlank()) {
            list = list.stream().filter(t -> status.equalsIgnoreCase(t.getStatus())).toList();
        }

        return list.stream().map(t -> {
            Course c = courseMap.get(t.getCourseId());
            return CourseTranslationDto.builder()
                    .id(t.getId())
                    .courseId(t.getCourseId())
                    .courseCode(c != null ? c.getCode() : null)
                    .originalCourseName(c != null ? c.getName() : null)
                    .languageCode(t.getLanguageCode())
                    .courseName(t.getCourseName())
                    .degreeTitle(t.getDegreeTitle())
                    .description(t.getDescription())
                    .minimumEligibility(t.getMinimumEligibility())
                    .status(t.getStatus())
                    .build();
        }).collect(Collectors.toList());
    }

    public List<UniversityTranslationDto> getAllUniversityTranslations(String language, String status) {
        List<UniversityTranslation> list;
        if (language != null && !language.isBlank()) {
            list = universityTranslationRepository.findByLanguageCode(sanitizeLanguage(language));
        } else {
            list = universityTranslationRepository.findAll();
        }

        if (status != null && !status.isBlank()) {
            list = list.stream().filter(t -> status.equalsIgnoreCase(t.getStatus())).toList();
        }

        return list.stream().map(t -> UniversityTranslationDto.builder()
                .id(t.getId())
                .universityName(t.getUniversityName())
                .languageCode(t.getLanguageCode())
                .displayName(t.getDisplayName())
                .description(t.getDescription())
                .status(t.getStatus())
                .build()
        ).collect(Collectors.toList());
    }

    @Transactional
    public CourseTranslationDto saveOrUpdateCourseTranslation(CourseTranslationDto dto) {
        String lang = sanitizeLanguage(dto.getLanguageCode());
        Course course = courseRepository.findById(dto.getCourseId())
                .orElseThrow(() -> new IllegalArgumentException("Course not found: " + dto.getCourseId()));

        CourseTranslation translation = courseTranslationRepository
                .findByCourseIdAndLanguageCode(course.getId(), lang)
                .orElse(CourseTranslation.builder()
                        .courseId(course.getId())
                        .languageCode(lang)
                        .build());

        translation.setCourseName(dto.getCourseName());
        translation.setDegreeTitle(dto.getDegreeTitle() != null ? dto.getDegreeTitle() : course.getDegreeTitle());
        translation.setDescription(dto.getDescription());
        translation.setMinimumEligibility(dto.getMinimumEligibility());
        translation.setStatus(dto.getStatus() != null ? dto.getStatus().toUpperCase() : "DRAFT");

        CourseTranslation saved = courseTranslationRepository.save(translation);
        return CourseTranslationDto.builder()
                .id(saved.getId())
                .courseId(saved.getCourseId())
                .courseCode(course.getCode())
                .originalCourseName(course.getName())
                .languageCode(saved.getLanguageCode())
                .courseName(saved.getCourseName())
                .degreeTitle(saved.getDegreeTitle())
                .description(saved.getDescription())
                .minimumEligibility(saved.getMinimumEligibility())
                .status(saved.getStatus())
                .build();
    }

    @Transactional
    public UniversityTranslationDto saveOrUpdateUniversityTranslation(UniversityTranslationDto dto) {
        String lang = sanitizeLanguage(dto.getLanguageCode());
        if (dto.getUniversityName() == null || dto.getUniversityName().isBlank()) {
            throw new IllegalArgumentException("University name is required");
        }

        UniversityTranslation translation = universityTranslationRepository
                .findByUniversityNameAndLanguageCode(dto.getUniversityName().trim(), lang)
                .orElse(UniversityTranslation.builder()
                        .universityName(dto.getUniversityName().trim())
                        .languageCode(lang)
                        .build());

        translation.setDisplayName(dto.getDisplayName());
        translation.setDescription(dto.getDescription());
        translation.setStatus(dto.getStatus() != null ? dto.getStatus().toUpperCase() : "DRAFT");

        UniversityTranslation saved = universityTranslationRepository.save(translation);
        return UniversityTranslationDto.builder()
                .id(saved.getId())
                .universityName(saved.getUniversityName())
                .languageCode(saved.getLanguageCode())
                .displayName(saved.getDisplayName())
                .description(saved.getDescription())
                .status(saved.getStatus())
                .build();
    }

    @Transactional
    public boolean updateCourseTranslationStatus(UUID id, String status) {
        Optional<CourseTranslation> opt = courseTranslationRepository.findById(id);
        if (opt.isPresent()) {
            CourseTranslation t = opt.get();
            t.setStatus(status.toUpperCase());
            courseTranslationRepository.save(t);
            return true;
        }
        return false;
    }

    @Transactional
    public boolean updateUniversityTranslationStatus(UUID id, String status) {
        Optional<UniversityTranslation> opt = universityTranslationRepository.findById(id);
        if (opt.isPresent()) {
            UniversityTranslation t = opt.get();
            t.setStatus(status.toUpperCase());
            universityTranslationRepository.save(t);
            return true;
        }
        return false;
    }

    public TranslationStatsDto getTranslationStats() {
        long totalCourses = courseRepository.count();
        long totalUnis = uniCodeRepository.findAll().stream()
                .map(u -> u.getUniversityName() != null ? u.getUniversityName().trim() : "")
                .filter(name -> !name.isEmpty())
                .distinct()
                .count();

        long approvedTamilCourses = courseTranslationRepository.findByLanguageCode("ta").stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus())).count();
        long approvedSinhalaCourses = courseTranslationRepository.findByLanguageCode("si").stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus())).count();
        long draftCourseTranslations = courseTranslationRepository.findByStatus("DRAFT").size();

        long approvedTamilUnis = universityTranslationRepository.findByLanguageCode("ta").stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus())).count();
        long approvedSinhalaUnis = universityTranslationRepository.findByLanguageCode("si").stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus())).count();
        long draftUniTranslations = universityTranslationRepository.findByStatus("DRAFT").size();

        return TranslationStatsDto.builder()
                .totalCourses(totalCourses)
                .approvedTamilCourses(approvedTamilCourses)
                .approvedSinhalaCourses(approvedSinhalaCourses)
                .draftCourseTranslations(draftCourseTranslations)
                .totalUniversities(totalUnis)
                .approvedTamilUniversities(approvedTamilUnis)
                .approvedSinhalaUniversities(approvedSinhalaUnis)
                .draftUniversityTranslations(draftUniTranslations)
                .build();
    }

    public Map<String, Object> getMissingTranslations(String lang) {
        String language = sanitizeLanguage(lang);
        List<Course> allCourses = courseRepository.findAll();
        Set<UUID> translatedCourseIds = courseTranslationRepository.findByLanguageCode(language).stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus()))
                .map(CourseTranslation::getCourseId)
                .collect(Collectors.toSet());

        List<Map<String, Object>> missingCourses = allCourses.stream()
                .filter(c -> !translatedCourseIds.contains(c.getId()))
                .map(c -> {
                    Map<String, Object> map = new HashMap<>();
                    map.put("courseId", c.getId());
                    map.put("code", c.getCode());
                    map.put("name", c.getName());
                    map.put("stream", c.getStreamName());
                    return map;
                })
                .collect(Collectors.toList());

        Set<String> allUnis = uniCodeRepository.findAll().stream()
                .map(u -> u.getUniversityName() != null ? u.getUniversityName().trim() : "")
                .filter(name -> !name.isEmpty())
                .collect(Collectors.toSet());

        Set<String> translatedUnis = universityTranslationRepository.findByLanguageCode(language).stream()
                .filter(t -> "APPROVED".equalsIgnoreCase(t.getStatus()))
                .map(u -> u.getUniversityName().trim().toLowerCase())
                .collect(Collectors.toSet());

        List<String> missingUnis = allUnis.stream()
                .filter(u -> !translatedUnis.contains(u.toLowerCase()))
                .sorted()
                .collect(Collectors.toList());

        Map<String, Object> result = new HashMap<>();
        result.put("language", language);
        result.put("missingCourseCount", missingCourses.size());
        result.put("missingCourses", missingCourses);
        result.put("missingUniversityCount", missingUnis.size());
        result.put("missingUniversities", missingUnis);
        return result;
    }
}
