package com.pathwise.backend.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.pathwise.backend.entity.UniCode;
import com.pathwise.backend.repository.CourseRepository;
import com.pathwise.backend.repository.UniCodeRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@Slf4j
public class GeminiExtractionService {

    private final ObjectMapper objectMapper;
    private final UniCodeRepository uniCodeRepository;
    private final CourseRepository courseRepository;
    private final HttpClient httpClient;

    @Value("${pathwise.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${pathwise.gemini.model:gemini-3.5-flash}")
    private String geminiModel;

    public static final List<String> DISTRICT_KEYS = List.of(
            "colombo", "gampaha", "kalutara", "kandy", "matale", "nuwaraEliya",
            "galle", "matara", "hambantota", "jaffna", "kilinochchi", "mannar",
            "vavuniya", "mullaitivu", "batticaloa", "ampara", "trincomalee",
            "kurunegala", "puttalam", "anuradhapura", "polonnaruwa", "badulla",
            "monaragala", "ratnapura", "kegalle"
    );

    public static final List<String> ALL_EXPECTED_DISTRICTS = List.of(
            "COLOMBO", "GAMPAHA", "KALUTARA", "MATALE", "KANDY", "NUWARA ELIYA",
            "GALLE", "MATARA", "HAMBANTOTA", "JAFFNA", "KILINOCHCHI", "MANNAR",
            "MULLAITIVU", "VAVUNIYA", "TRINCOMALEE", "BATTICALOA", "AMPARA",
            "PUTTALAM", "KURUNEGALA", "ANURADHAPURA", "POLONNARUWA",
            "BADULLA", "MONARAGALA", "KEGALLE", "RATNAPURA"
    );



    private static final List<String> NON_UNIVERSITY_DISTRICT_NAMES = List.of(
            "GAMPAHA", "KALUTARA", "MATALE", "NUWARA ELIYA", "GALLE", "MATARA",
            "HAMBANTOTA", "KILINOCHCHI", "MANNAR", "MULLAITIVU", "PUTTALAM",
            "KURUNEGALA", "ANURADHAPURA", "POLONNARUWA", "BADULLA", "MONARAGALA",
            "KEGALLE", "RATNAPURA"
    );

    public static final List<String> KNOWN_UNIVERSITIES = List.of(
            "UNIVERSITY OF COLOMBO SCHOOL OF COMPUTING",
            "UNIVERSITY OF COLOMBO",
            "UNIVERSITY OF PERADENIYA",
            "UNIVERSITY OF SRI JAYEWARDENEPURA",
            "UNIVERSITY OF SRI JAYEWARDENAPURA",
            "UNIVERSITY OF KELANIYA",
            "UNIVERSITY OF MORATUWA",
            "UNIVERSITY OF JAFFNA",
            "UNIVERSITY OF RUHUNA",
            "EASTERN UNIVERSITY, SRI LANKA",
            "EASTERN UNIVERSITY",
            "SOUTH EASTERN UNIVERSITY OF SRI LANKA",
            "SOUTH EASTERN UNIVERSITY",
            "RAJARATA UNIVERSITY OF SRI LANKA",
            "RAJARATA UNIVERSITY",
            "WAYAMBA UNIVERSITY OF SRI LANKA",
            "WAYAMBA UNIVERSITY",
            "SABARAGAMUWA UNIVERSITY OF SRI LANKA",
            "SABARAGAMUWA UNIVERSITY",
            "UVA WELLASSA UNIVERSITY OF SRI LANKA",
            "UVA WELLASSA UNIVERSITY",
            "UNIVERSITY OF THE VISUAL AND PERFORMING ARTS",
            "UNIVERSITY OF THE VISUAL & PERFORMING ARTS",
            "GAMPAHA WICKRAMARACHCHI UNIVERSITY OF INDIGENOUS MEDICINE",
            "GAMPAHA WICKRAMARACHCHI UNIVERSITY",
            "OPEN UNIVERSITY OF SRI LANKA",
            "UNIVERSITY OF VAVUNIYA, SRI LANKA",
            "UNIVERSITY OF VAVUNIYA",
            "SWAMY VIPULANANDA INSTITUTE OF AESTHETIC STUDIES, EASTERN UNIVERSITY, SRI LANKA",
            "SWAMY VIPULANANDA INSTITUTE OF AESTHETIC STUDIES",
            "SWAMY VIPULANANDA INSTITUTE",
            "TRINCOMALEE CAMPUS, EASTERN UNIVERSITY, SRI LANKA",
            "TRINCOMALEE CAMPUS, EASTERN UNIVERSITY",
            "TRINCOMALEE CAMPUS",
            "SRIPALEE CAMPUS, UNIVERSITY OF COLOMBO",
            "SRIPALEE CAMPUS",
            "INSTITUTE OF INDIGENOUS MEDICINE"
    );



    private static final List<String> APPROVED_MODELS = List.of(
            "gemini-3.6-flash",
            "gemini-3.5-flash",
            "gemini-flash-lite-latest",
            "gemini-3.8-flash",
            "gemini-3.7-flash",
            "gemini-flash-latest"
    );

    @Autowired
    public GeminiExtractionService(
            ObjectMapper objectMapper,
            @Autowired(required = false) UniCodeRepository uniCodeRepository,
            @Autowired(required = false) CourseRepository courseRepository) {
        this.objectMapper = objectMapper;
        this.uniCodeRepository = uniCodeRepository;
        this.courseRepository = courseRepository;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public GeminiExtractionService(
            ObjectMapper objectMapper,
            UniCodeRepository uniCodeRepository) {
        this(objectMapper, uniCodeRepository, null);
    }

    public static class ExtractionResult {
        public String pageType;
        public Double confidence;
        public List<Map<String, Object>> items = new ArrayList<>();
        public String rawJson;
    }

    /**
     * Primary entry point: extracts structured records from page using Vision if available,
     * falling back to text analysis and rule-based extraction.
     */
    public ExtractionResult extractFromPage(String base64Image, String pageText, int pageNumber) {
        if ((base64Image == null || base64Image.isBlank()) && (pageText == null || pageText.isBlank())) {
            ExtractionResult empty = new ExtractionResult();
            empty.pageType = "EMPTY";
            empty.confidence = 1.0;
            empty.rawJson = "{}";
            return empty;
        }

        // Check if Gemini Vision can be invoked
        if (geminiApiKey != null && !geminiApiKey.isBlank() && base64Image != null && !base64Image.isBlank()) {
            try {
                boolean isCutoff = isCutoffMarksPage(pageText, pageNumber);
                if (isCutoff) {
                    log.info("Page {} identified as Cutoff Marks table. SKIPPING extraction (Cutoff marks are uploaded directly via XLSX spreadsheet).", pageNumber);
                    ExtractionResult skipped = new ExtractionResult();
                    skipped.pageType = "CUTOFF_SKIPPED";
                    skipped.confidence = 1.0;
                    skipped.items = Collections.emptyList();
                    skipped.rawJson = "{\"status\":\"SKIPPED\",\"reason\":\"Cutoff table extraction skipped. Cutoffs are managed via direct XLSX upload.\"}";
                    return skipped;
                } else if (isSection2Content(pageText)) {
                    log.info("Page {} identified as Section 2 Course content. Running high-precision structured text parser.", pageNumber);
                    ExtractionResult res = new ExtractionResult();
                    res.pageType = "COURSE";
                    res.confidence = 0.98;
                    res.items = extractSection2CoursesAndUniCodes(pageText);
                    try {
                        Map<String, Object> wrapper = new HashMap<>();
                        wrapper.put("pageType", res.pageType);
                        wrapper.put("confidence", res.confidence);
                        wrapper.put("items", res.items);
                        res.rawJson = objectMapper.writeValueAsString(wrapper);
                    } catch (Exception e) {
                        res.rawJson = "{}";
                    }
                    return res;
                } else if (isHandbookTableContent(pageText)) {
                    log.info("Page {} identified as UGC Handbook table/content. Running targeted Vision extraction.", pageNumber);
                    return extractHandbookPageTableVision(base64Image, pageNumber);
                } else {
                    log.info("Page {} has no recognized handbook table structure. Using fast text classification.", pageNumber);
                }
            } catch (Exception e) {
                log.warn("Gemini Vision extraction failed on page {}: {}. Falling back to rule-based extractor.", pageNumber, e.getMessage());
            }
        }

        // Fallback: rule-based extraction from page text
        return ruleBasedExtraction(pageText != null ? pageText : "", pageNumber);
    }

    /**
     * Compatibility overload for callers passing text only.
     */
    public ExtractionResult extractFromPageText(String pageText, int pageNumber) {
        return extractFromPage(null, pageText, pageNumber);
    }

    // ─── CUTOFF TABLE EXTRACTION (5-CHUNK PARTITIONING) ──────────────────────────

    /**
     * Extracts dense landscape Cutoff Marks table by querying Gemini Vision in 5 district groups.
     * Unpivots each group into standard rows and combines them into 25-district records.
     */
    private ExtractionResult extractCutoffsWithChunkingVision(String base64Image, int pageNumber) {
        ExtractionResult result = new ExtractionResult();
        result.pageType = "CUTOFF_SKIPPED";
        result.confidence = 1.0;
        result.items = Collections.emptyList();
        result.rawJson = "{\"status\":\"SKIPPED\",\"reason\":\"Cutoff marks are uploaded directly via XLSX spreadsheet.\"}";
        return result;
    }



    private String combineExtractedCutoffParts(List<String> parts) {
        StringBuilder sb = new StringBuilder();
        sb.append("| District | Course of Study | University | Minimum Z-Score / Cutoff |\n");
        sb.append("|---|---|---|---|\n");

        for (String part : parts) {
            if (part == null || part.isBlank()) continue;
            String cleaned = cleanMarkdownFences(part);
            for (String line : cleaned.split("\\r?\\n")) {
                String trimmed = line.trim();
                if (trimmed.startsWith("|") && !trimmed.toLowerCase().contains("district |") && !trimmed.contains("---")) {
                    sb.append(trimmed).append("\n");
                }
            }
        }
        return sb.toString();
    }

    /**
     * Aggregates unpivoted rows (| District | Course | University | Score |)
     * into 25-district records matching PathWise Cutoff entity schema.
     */
    private List<Map<String, Object>> parseMarkdownToCutoffRecords(String markdown) {
        // Group: (courseName + "|||" + universityName) -> Map<DistrictKey, Score>
        Map<String, Map<String, Object>> courseGroups = new LinkedHashMap<>();
        Map<String, List<String>> nvqGroups = new LinkedHashMap<>();

        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.toLowerCase().contains("district |") || trimmed.contains("---")) {
                continue;
            }

            String[] cells = trimmed.split("\\|");
            if (cells.length >= 5) {
                String rawDistrict = cells[1].trim();
                String course = cells[2].trim();
                String uni = cells[3].trim();
                String scoreStr = cells[4].trim();

                String normDistrict = normalizeDistrictName(rawDistrict);
                String districtKey = toDistrictCamelCase(normDistrict);
                if (districtKey == null || course.isBlank() || uni.isBlank()) {
                    continue;
                }

                String groupKey = course.toUpperCase() + "|||" + uni.toUpperCase();
                Map<String, Object> districtMap = courseGroups.computeIfAbsent(groupKey, k -> new HashMap<>());

                if (scoreStr.toUpperCase().contains("NVQ")) {
                    districtMap.put(districtKey, null);
                    nvqGroups.computeIfAbsent(groupKey, k -> new ArrayList<>()).add(districtKey);
                } else if (scoreStr.equalsIgnoreCase("NQC") || scoreStr.equals("-") || scoreStr.equalsIgnoreCase("N/A") || scoreStr.isBlank()) {
                    districtMap.put(districtKey, null);
                } else {
                    try {
                        // Clean any spacing inside decimals e.g. "2. 3517"
                        String cleanedNum = scoreStr.replaceAll("\\s+", "");
                        double score = Double.parseDouble(cleanedNum);
                        if (score >= 0.0 && score <= 3.0) {
                            districtMap.put(districtKey, score);
                        } else {
                            log.warn("Cutoff score out of valid range [0.0000 - 3.0000]: {} for {} in {}", score, groupKey, districtKey);
                            districtMap.put(districtKey, null);
                        }
                    } catch (NumberFormatException e) {
                        districtMap.put(districtKey, null);
                    }
                }
            }
        }

        List<Map<String, Object>> results = new ArrayList<>();
        for (Map.Entry<String, Map<String, Object>> entry : courseGroups.entrySet()) {
            String[] parts = entry.getKey().split("\\|\\|\\|");
            String course = parts[0];
            String uni = parts.length > 1 ? parts[1] : "";
            Map<String, Object> scores = entry.getValue();

            Map<String, Object> item = new HashMap<>();
            item.put("courseName", course);
            item.put("universityName", uni);

            // Attempt to look up uniCode from repository
            String uniCode = findUniCode(course, uni);
            item.put("uniCode", uniCode != null ? uniCode : "");

            // Populate all 25 districts
            for (String key : DISTRICT_KEYS) {
                item.put(key, scores.get(key));
            }

            List<String> nvqs = nvqGroups.get(entry.getKey());
            if (nvqs != null && !nvqs.isEmpty()) {
                item.put("nvqDistricts", nvqs);
            }

            item.put("validationNotes", validateCutoffDistricts(item));
            results.add(item);
        }

        return results;
    }

    // ─── UGC HANDBOOK TARGETED TABLE EXTRACTION ──────────────────────────────────

    /**
     * Executes single-pass Vision extraction for all UGC Handbook domain tables
     * using the 8 canonical UGC Markdown table specifications.
     */
    private ExtractionResult extractHandbookPageTableVision(String base64Image, int pageNumber) {
        String prompt = """
            You are an expert OCR table extractor specialized in UGC Sri Lanka University Admission Handbooks.
            Carefully inspect this page image and extract ANY structured table present into clean Markdown format.

            UGC TABLE SPECIFICATIONS:
            1. PLACES AVAILABLE FOR ADMISSION (Annex A - Total Proposed Intake per Course):
               `| Course Code | Course of Study | Proposed Intake |`
            2. DISTRIBUTION OF PLACES PROPOSED FOR ADMISSION (Annex B - University-Wise Intake):
               `| University | Course of Study | Proposed Intake |`
               CRITICAL UNPIVOTING RULE FOR ANNEX B:
               - When this page contains side-by-side University boxes (e.g. 'University of Colombo', 'University of Peradeniya', etc.), unpivot every box into standard rows:
                 | University | Course of Study | Proposed Intake |
                 | University of Colombo | Medicine | 224 |
                 | University of Colombo | Biological Science | 155 |
               - Do NOT make university names separate column headers. Always standardize to: `University | Course of Study | Proposed Intake`.
            3. UNI-CODES ASSIGNED FOR EACH COURSE OF STUDY:
               `| Course of Study | University | Uni - Code |`
            4. MEDIUM OF INSTRUCTION:
               `| No | University | Medium of Instruction |`
            5. SPECIAL ADMISSION / DIFFERENTLY ABLED CATEGORIES (UGC Section 6.1):
               `| University | Course of Study | Uni-Codes | Differently Abled | Blind (Braille) |`
            6. G.C.E. (O/L) EXAMINATION REQUIREMENTS:
               `| Uni-Codes | Course of Study | Sin. Lang. | Eng. | Mat. | Sci. | Tam. Lang. |`
            7. REQUIREMENT TO PASS THE PRACTICAL/ APTITUDE TEST:
               `| Course of Study | University / Campus / Institute | Uni-Code |`
            8. DISTRICT CUTOFF MARKS TABLE (if present on this page):
               - Unpivot each course & university column into standard 4-column rows:
                 `| District | Course of Study | University | Minimum Z-Score / Cutoff |`
            9. ARTS SUBJECT BASKETS & GUIDANCE (UGC Section 2.2.1 Arts Stream):
               When the page contains '2.2.1 ARTS STREAM' or 'Basket' with 'Guidance for selection of subjects from basket', extract the baskets into standard rows:
               `| Basket Number | Basket Name | Subject | Guidance / Selection Rule |`
               Rules:
               - 'Basket Number': integer (e.g., 1, 2, 3, 4).
               - 'Basket Name': name of the basket (e.g., 'Social Sciences', 'Humanities', 'Aesthetic Studies', 'Languages').
               - 'Subject': individual subject belonging to this basket (e.g., 'Economics', 'History', 'Geography', 'Sinhala', 'Tamil').
               - 'Guidance / Selection Rule': the guidance rule for selecting subjects from this basket (e.g., 'Candidates can select a maximum of two subjects from Basket 1').
            10. SECTION 2: STREAM DETAILS, AVAILABLE COURSES & OFFERING UNIVERSITIES:
               (Essential information for preparation for admission to first degree programmes / Courses of study under each stream / Courses for which students from different subject streams are eligible / Sections starting with 2.2.X.Y)
               `| Stream | Section | Course Code | Course of Study | Proposed Intake | Minimum Eligibility Requirements | Degree Programme | Available University | Duration |`
               CRITICAL RULES FOR SECTION 2:
               - Identify the Stream name for the courses (e.g., 'Arts', 'Commerce', 'Biological Science', 'Physical Science', 'Engineering Technology', 'Biosystems Technology', 'Indigenous Medicine', or 'Other Streams (Different Subject Streams)').
               - If the section heading mentions 'COURSES OF STUDY FOR WHICH STUDENTS FROM DIFFERENT SUBJECT STREAMS ARE ELIGIBLE', set Stream to 'Other Streams (Different Subject Streams)'.
               - Section: the section number if present (e.g., '2.2.4.3', '2.2.1.1').
               - Course Code: 3-digit code (e.g., '010', '001', '016').
               - Course of Study: full course name (e.g., 'Engineering (TM) - Textile & Apparel Engineering', 'Medicine').
               - Proposed Intake: integer number of places (e.g., 98, 200).
               - Minimum Eligibility Requirements: full admission eligibility criteria text.
               - Degree Programme: full degree title awarded (e.g., 'Bachelor of the Science of Engineering Honours in Textile & Apparel Engineering [BScEngHons (Textile & Apparel Engineering)]').
               - Available University: university or universities offering the course (e.g., 'University of Moratuwa'). If multiple universities offer the course, output a separate row for EACH University with the same Course Code and Course of Study.
               - Duration: duration of study (e.g., '04 years', '03 years', '05 years').

            RULES:
            - If this page contains a table, output ONLY the clean Markdown table starting with `|`.
            - Do NOT include markdown code fences (no ```).
            - Do NOT add conversational introductory or concluding text.
            """;

        String markdown = callGeminiVisionWithRetry(base64Image, pageNumber, prompt);
        String cleaned = cleanMarkdownFences(markdown);
        String tableType = identifyTableType(cleaned);

        ExtractionResult result = new ExtractionResult();
        result.confidence = 0.95;

        switch (tableType) {
            case "3. UNI-CODES ASSIGNED FOR EACH COURSE OF STUDY" -> {
                result.pageType = "UNIVERSITY_COURSE";
                result.items = parseMarkdownUniCodes(cleaned);
            }
            case "6. G.C.E. (O/L) EXAMINATION REQUIREMENTS" -> {
                result.pageType = "OL_REQUIREMENT";
                result.items = parseMarkdownOlRequirements(cleaned);
            }
            case "5. SPECIAL ADMISSION / DIFFERENTLY ABLED CATEGORIES" -> {
                result.pageType = "SPECIAL_PROVISION";
                result.items = parseMarkdownSpecialProvisions(cleaned);
            }
            case "7. REQUIREMENT TO PASS THE PRACTICAL/ APTITUDE TEST" -> {
                result.pageType = "APTITUDE";
                result.items = parseMarkdownAptitude(cleaned);
            }
            case "8. DISTRICT CUTOFF MARKS TABLE" -> {
                result.pageType = "CUTOFF_SKIPPED";
                result.items = Collections.emptyList();
            }
            case "1. PLACES AVAILABLE FOR ADMISSION (PROPOSED INTAKE / ANNEX A)" -> {
                result.pageType = "COURSE";
                result.items = parseMarkdownCourses(cleaned);
            }
            case "2. DISTRIBUTION OF PLACES (ANNEX B / UNIVERSITY-WISE INTAKE)" -> {
                result.pageType = "UNIVERSITY_COURSE";
                result.items = parseMarkdownAnnexBUniversityIntakes(cleaned);
            }
            case "9. ARTS SUBJECT BASKETS" -> {
                result.pageType = "ARTS_BASKET";
                result.items = parseMarkdownArtsBaskets(cleaned);
            }
            case "10. SECTION 2: STREAM COURSES AND UNIVERSITIES" -> {
                result.pageType = "COURSE";
                result.items = parseMarkdownStreamCoursesAndUniversities(cleaned);
            }
            default -> {
                if (cleaned.lines().anyMatch(l -> l.trim().startsWith("|"))) {
                    // Generic table fallback inspection
                    result.pageType = "COURSE";
                    result.items = parseMarkdownCourses(cleaned);
                } else {
                    result.pageType = "GENERAL";
                    result.items = Collections.emptyList();
                    result.confidence = 0.80;
                }
            }
        }

        try {
            Map<String, Object> wrapper = new HashMap<>();
            wrapper.put("pageType", result.pageType);
            wrapper.put("confidence", result.confidence);
            wrapper.put("items", result.items);
            result.rawJson = objectMapper.writeValueAsString(wrapper);
        } catch (Exception e) {
            result.rawJson = "{}";
        }

        return result;
    }

    // ─── MARKDOWN TO SCHEMA JSON PARSERS ─────────────────────────────────────────

    private List<Map<String, Object>> parseMarkdownUniCodes(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("course of study |")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 4) {
                String courseName = cells[1].trim().replaceAll("^[ï‚µ•*\\s]+", "").trim();
                String uniName = cells[2].trim().replaceAll("^[ï‚µ•*\\s]+", "").trim();
                String code = cells[3].trim().toUpperCase().replaceAll("[^A-Z0-9/]", "").trim();

                // Check if columns were inadvertently swapped (e.g. university in col 1, course in col 2)
                if (looksLikeUniversity(courseName) && !looksLikeUniversity(uniName) && !uniName.isBlank()) {
                    String temp = courseName;
                    courseName = uniName;
                    uniName = temp;
                }

                // Check if courseName inadvertently absorbed universityName
                if (uniName.isBlank() || looksLikeUniversity(courseName)) {
                    for (String ku : KNOWN_UNIVERSITIES) {
                        int idx = courseName.toUpperCase().lastIndexOf(ku);
                        if (idx != -1 && idx > 0) {
                            uniName = courseName.substring(idx).trim();
                            courseName = courseName.substring(0, idx).trim();
                            break;
                        }
                    }
                }

                courseName = cleanFieldText(courseName);
                courseName = courseName.replaceAll("^[\\uF0B5\\uF0B7\\uF0A7ï‚µ•*§\\-\\s]+", "").trim();
                courseName = courseName.replaceAll("[,\\-–—]+$", "").trim();

                if (!code.isBlank() && (!courseName.isBlank() || !uniName.isBlank())) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("code", code);
                    item.put("courseName", courseName);
                    item.put("universityName", uniName);
                    list.add(item);
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownOlRequirements(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("course of study |") || trimmed.toLowerCase().contains("sin. lang")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 8) {
                String uniCodes = cells[1].trim();
                String course = cells[2].trim();
                String sin = cleanGrade(cells[3]);
                String eng = cleanGrade(cells[4]);
                String mat = cleanGrade(cells[5]);
                String sci = cleanGrade(cells[6]);
                String tam = cleanGrade(cells[7]);
                String notes = cells.length >= 9 ? cells[8].trim() : "";

                if (!uniCodes.isBlank() || !course.isBlank()) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("uniCodes", uniCodes);
                    item.put("courseOfStudy", course);
                    item.put("sinhalaLanguage", sin);
                    item.put("english", eng);
                    item.put("mathematics", mat);
                    item.put("science", sci);
                    item.put("tamilLanguage", tam);
                    item.put("notes", notes);
                    list.add(item);
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownSpecialProvisions(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("differently abled")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 6) {
                String uni = cells[1].trim();
                String course = cells[2].trim();
                String uniCode = cells[3].trim().toUpperCase();
                int differentlyAbled = parseSeatCount(cells[4]);
                int blindBraille = parseSeatCount(cells[5]);

                if (!uniCode.isBlank() || !course.isBlank() || !uni.isBlank()) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("universityName", uni);
                    item.put("courseOfStudy", course);
                    item.put("uniCode", uniCode);
                    item.put("differentlyAbled", differentlyAbled);
                    item.put("blindBraille", blindBraille);
                    list.add(item);
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownAptitude(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("course of study |") || trimmed.toLowerCase().contains("aptitude")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 4) {
                String course = cells[1].trim();
                String uni = cells[2].trim();
                String uniCode = cells[3].trim().toUpperCase();

                if (!course.isBlank() || !uniCode.isBlank()) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("courseOfStudy", course);
                    item.put("universityName", uni);
                    item.put("uniCode", uniCode);
                    list.add(item);
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownCourses(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("course of study |") || trimmed.toLowerCase().contains("proposed intake")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 4) {
                String col1 = cells[1].trim();
                String col2 = cells[2].trim();
                String col3 = cells[3].trim();

                int intake = parseSeatCount(col3);
                Map<String, Object> item = new HashMap<>();
                if (col1.matches("^\\d{3}[A-Z]?$")) {
                    item.put("code", col1);
                    item.put("name", col2);
                } else {
                    String cCode = String.format("%03d", Math.abs(col2.hashCode() % 900) + 100);
                    item.put("code", cCode);
                    item.put("name", col2);
                    item.put("universityName", col1);
                }
                item.put("totalIntake", intake);
                list.add(item);
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownAnnexBUniversityIntakes(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("course of study |") || trimmed.toLowerCase().contains("proposed intake |")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 4) {
                String uniName = cells[1].trim().replaceAll("^[ï‚µ•*\\s]+", "").trim();
                String courseName = cells[2].trim().replaceAll("^[ï‚µ•*\\s]+", "").trim();
                String intakeStr = cells[3].trim();

                if (looksLikeUniversity(courseName) && !looksLikeUniversity(uniName)) {
                    String temp = uniName;
                    uniName = courseName;
                    courseName = temp;
                }

                if (courseName.isBlank() || uniName.isBlank() || courseName.equalsIgnoreCase("Total")) {
                    continue;
                }

                int intake = parseSeatCount(intakeStr);
                String normUni = normalizeUniversityName(uniName);
                String key = normUni.toUpperCase() + "|||" + courseName.toUpperCase();
                if (!seen.contains(key)) {
                    seen.add(key);
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("moduleType", "UNIVERSITY_COURSE");
                    item.put("universityName", normUni);
                    item.put("courseName", courseName);
                    item.put("intake", intake);

                    String cCode = findCourseCode(courseName);
                    String uCode = findUniCode(courseName, normUni);
                    if (uCode == null || uCode.isBlank()) {
                        uCode = deriveUniCode(cCode, normUni);
                    }
                    item.put("code", uCode);
                    list.add(item);
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownStreamCoursesAndUniversities(String markdown) {
        List<Map<String, Object>> list = new ArrayList<>();
        Set<String> seenCourses = new HashSet<>();
        Set<String> seenUniCodes = new HashSet<>();
        String currentStream = "Other Streams (Different Subject Streams)";

        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---") || trimmed.toLowerCase().contains("course of study |")) {
                continue;
            }
            String[] cells = trimmed.split("\\|");
            if (cells.length >= 4) {
                String streamCol = "";
                String sectionCol = "";
                String codeCol = "";
                String courseCol = "";
                String intakeCol = "0";
                String eligCol = "";
                String degreeCol = "";
                String uniCol = "";
                String durationCol = "";

                if (cells.length >= 9) {
                    // 9-column format: | Stream | Section | Course Code | Course of Study | Proposed Intake | Minimum Eligibility Requirements | Degree Programme | Available University | Duration |
                    streamCol = cells[1].trim();
                    sectionCol = cells[2].trim();
                    codeCol = cells[3].trim().replaceAll("[^0-9A-Za-z]", "").toUpperCase();
                    courseCol = cleanFieldText(cells[4]);
                    intakeCol = cells[5].trim();
                    eligCol = cleanFieldText(cells[6]);
                    degreeCol = cleanFieldText(cells[7]);
                    uniCol = cleanFieldText(cells[8]);
                    durationCol = cells.length >= 10 ? cleanFieldText(cells[9]) : "";
                } else {
                    // Legacy 4/5-column format: | Stream | Course of Study | Offering University | Minimum Eligibility / Requirements |
                    streamCol = cells[1].trim();
                    courseCol = cleanFieldText(cells[2]);
                    uniCol = cleanFieldText(cells[3]);
                    eligCol = cells.length >= 5 ? cleanFieldText(cells[4]) : "";
                }

                if (!streamCol.isBlank() && !streamCol.equalsIgnoreCase("Stream")) {
                    currentStream = normalizeStreamName(streamCol);
                } else if (!sectionCol.isBlank()) {
                    if (sectionCol.startsWith("2.2.1")) currentStream = "Arts";
                    else if (sectionCol.startsWith("2.2.2")) currentStream = "Commerce";
                    else if (sectionCol.startsWith("2.2.3")) currentStream = "Biological Science";
                    else if (sectionCol.startsWith("2.2.4")) {
                        if (courseCol.toLowerCase().contains("engineering") || courseCol.toLowerCase().contains("technology") || courseCol.toLowerCase().contains("textile")) {
                            currentStream = "Engineering Technology";
                        } else {
                            currentStream = "Physical Science";
                        }
                    } else if (sectionCol.startsWith("2.2.5")) currentStream = "Engineering Technology";
                    else if (sectionCol.startsWith("2.2.6")) currentStream = "Biosystems Technology";
                    else if (sectionCol.startsWith("2.2.7")) currentStream = "Indigenous Medicine";
                }

                if (courseCol.isBlank()) continue;

                if (courseCol.matches("^2\\.\\d+.*$") || courseCol.matches("^[0-9.]+$")) {
                    if (!eligCol.isBlank() && !eligCol.toLowerCase().startsWith("at least") && !eligCol.toLowerCase().startsWith("minimum")) {
                        courseCol = eligCol;
                        eligCol = "";
                    } else if (!degreeCol.isBlank()) {
                        courseCol = degreeCol;
                        degreeCol = "";
                    }
                }

                if (codeCol.isBlank() || !codeCol.matches("^[0-9]{3}$")) {
                    String std = lookupStandardCourseCode(courseCol);
                    if (std != null) {
                        codeCol = std;
                    } else {
                        Matcher cm = Pattern.compile("(?i)(?:course\\s*code\\s*[:\\-–—.]*\\s*)([0-9]{3})\\b").matcher(courseCol);
                        if (cm.find()) {
                            codeCol = cm.group(1).trim().toUpperCase();
                            courseCol = courseCol.replaceAll("(?i)\\(?\\s*course\\s*code\\s*[:\\-–—.]*\\s*[0-9]{3}[A-Z]?\\s*\\)?", "").trim();
                        } else {
                            Matcher genericDigits = Pattern.compile("\\b([0-9]{3})\\b").matcher(courseCol);
                            if (genericDigits.find()) {
                                codeCol = genericDigits.group(1);
                            } else {
                                int num = Math.abs(courseCol.hashCode() % 900) + 100;
                                codeCol = String.format("%03d", num);
                            }
                        }
                    }
                }

                int intake = parseSeatCount(intakeCol);
                boolean aptitudeTest = line.toLowerCase().contains("aptitude") || eligCol.toLowerCase().contains("aptitude");

                // 1. Course record for Course Table
                String cKey = codeCol.toUpperCase() + "|||" + courseCol.toUpperCase();
                if (!seenCourses.contains(cKey)) {
                    seenCourses.add(cKey);
                    Map<String, Object> courseItem = new LinkedHashMap<>();
                    courseItem.put("moduleType", "COURSE");
                    courseItem.put("code", codeCol);
                    courseItem.put("name", courseCol);
                    courseItem.put("streamName", currentStream);
                    courseItem.put("totalIntake", intake);
                    if (!eligCol.isBlank()) {
                        courseItem.put("minimumEligibility", eligCol);
                    }
                    if (!degreeCol.isBlank()) {
                        courseItem.put("degreeTitle", degreeCol);
                    }
                    Double durYears = parseDurationYears(durationCol);
                    if (durYears != null) {
                        courseItem.put("durationYears", durYears);
                    }
                    list.add(courseItem);
                }

                // 2. University Course record for Uni-Codes Table
                if (!uniCol.isBlank()) {
                    String[] unis = uniCol.split("[,;/]+");
                    for (String u : unis) {
                        String uName = cleanFieldText(u);
                        if (uName.isBlank()) continue;

                        String offeringKey = codeCol.toUpperCase() + "|||" + uName.toUpperCase();
                        if (!seenUniCodes.contains(offeringKey)) {
                            seenUniCodes.add(offeringKey);
                            Map<String, Object> uniItem = new LinkedHashMap<>();
                            uniItem.put("moduleType", "UNIVERSITY_COURSE");
                            uniItem.put("courseName", courseCol);
                            uniItem.put("universityName", uName);
                            uniItem.put("streamName", currentStream);
                            uniItem.put("intake", intake);
                            if (!degreeCol.isBlank()) {
                                uniItem.put("degreeProgram", degreeCol);
                            }
                            if (!durationCol.isBlank()) {
                                uniItem.put("duration", durationCol);
                            } else {
                                uniItem.put("duration", "04 years");
                            }
                            uniItem.put("aptitudeTest", aptitudeTest);

                            String uCode = findUniCode(courseCol, uName);
                            if (uCode == null || uCode.isBlank()) {
                                uCode = deriveUniCode(codeCol, uName);
                            }
                            uniItem.put("code", uCode);
                            list.add(uniItem);
                        }
                    }
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> parseMarkdownArtsBaskets(String markdown) {
        if (markdown == null || markdown.isBlank()) return Collections.emptyList();

        if (!markdown.contains("|")) {
            return extractArtsBasketRecords(markdown);
        }

        Map<Integer, Map<String, Object>> basketGroups = new LinkedHashMap<>();

        for (String line : markdown.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (!trimmed.startsWith("|") || trimmed.contains("---")) {
                continue;
            }
            String lower = trimmed.toLowerCase();
            if (lower.contains("basket number |") || lower.contains("guidance / selection") || (lower.contains("basket |") && lower.contains("subject |"))) {
                continue;
            }

            String[] rawCells = trimmed.split("\\|");
            List<String> cells = new ArrayList<>();
            for (String c : rawCells) {
                if (c != null) cells.add(c.trim());
            }
            if (!cells.isEmpty() && cells.get(0).isBlank()) {
                cells.remove(0);
            }
            if (!cells.isEmpty() && cells.get(cells.size() - 1).isBlank()) {
                cells.remove(cells.size() - 1);
            }

            int basketNumber = 1;
            String basketName = "Basket 1";
            String subjectName = "";
            String guidance = "";

            if (cells.size() >= 4) {
                String basketNumStr = cells.get(0).replaceAll("[^0-9]", "");
                try {
                    if (!basketNumStr.isBlank()) basketNumber = Integer.parseInt(basketNumStr);
                } catch (NumberFormatException ignored) {}

                basketName = cells.get(1);
                subjectName = cells.get(2).replaceAll("^[\\u2022\\u2023\\u25E6\\u2043\\u2219\\uF0A7\\u00A7*•\\-\\–\\—:\\s\t]+", "").trim();
                guidance = cells.get(3);
            } else if (cells.size() == 3) {
                String rawBasket = cells.get(0);
                Matcher numMatcher = Pattern.compile("(?i)(?:basket|group)?\\s*0?([1-9][0-9]?)").matcher(rawBasket);
                if (numMatcher.find()) {
                    try {
                        basketNumber = Integer.parseInt(numMatcher.group(1));
                    } catch (NumberFormatException ignored) {}
                }
                basketName = rawBasket.replaceAll("(?i)^(?:basket|group)\\s*0?[1-9][0-9]?\\s*[-:–—]?\\s*", "").trim();
                if (basketName.isBlank()) basketName = "Basket " + basketNumber;

                subjectName = cells.get(1).replaceAll("^[\\u2022\\u2023\\u25E6\\u2043\\u2219\\uF0A7\\u00A7*•\\-\\–\\—:\\s\t]+", "").trim();
                guidance = cells.get(2);
            } else if (cells.size() == 2) {
                String rawBasket = cells.get(0);
                Matcher numMatcher = Pattern.compile("(?i)(?:basket|group)?\\s*0?([1-9][0-9]?)").matcher(rawBasket);
                if (numMatcher.find()) {
                    try {
                        basketNumber = Integer.parseInt(numMatcher.group(1));
                    } catch (NumberFormatException ignored) {}
                }
                basketName = rawBasket.replaceAll("(?i)^(?:basket|group)\\s*0?[1-9][0-9]?\\s*[-:–—]?\\s*", "").trim();
                if (basketName.isBlank()) basketName = "Basket " + basketNumber;

                subjectName = cells.get(1).replaceAll("^[\\u2022\\u2023\\u25E6\\u2043\\u2219\\uF0A7\\u00A7*•\\-\\–\\—:\\s\t]+", "").trim();
            }

            if (basketName.isBlank() && basketNumber > 0) {
                basketName = "Basket " + basketNumber;
            }

            if (subjectName.isBlank() || subjectName.equalsIgnoreCase("subject")) {
                continue;
            }

            subjectName = subjectName.replaceAll("\\s+", " ").trim();

            int finalBasketNumber = basketNumber;
            String finalBasketName = basketName;
            Map<String, Object> group = basketGroups.computeIfAbsent(basketNumber, k -> {
                Map<String, Object> map = new LinkedHashMap<>();
                map.put("moduleType", "ARTS_BASKET");
                map.put("basketNumber", finalBasketNumber);
                map.put("basketName", finalBasketName);
                map.put("rulesDescription", "");
                map.put("subjects", new ArrayList<String>());
                return map;
            });

            if (!guidance.isBlank()) {
                String existingRules = (String) group.get("rulesDescription");
                if (existingRules == null || existingRules.isBlank()) {
                    group.put("rulesDescription", guidance);
                } else if (!existingRules.contains(guidance)) {
                    group.put("rulesDescription", existingRules + "; " + guidance);
                }
            }

            @SuppressWarnings("unchecked")
            List<String> subjects = (List<String>) group.get("subjects");
            if (!subjectName.isBlank() && !subjects.contains(subjectName)) {
                subjects.add(subjectName);
            }
        }

        if (basketGroups.isEmpty()) {
            return extractArtsBasketRecords(markdown);
        }

        return new ArrayList<>(basketGroups.values());
    }

    public static String normalizeStreamName(String raw) {
        if (raw == null || raw.isBlank()) return "Other Streams (Different Subject Streams)";
        String lower = raw.trim().toLowerCase();
        if (lower.contains("bio") && lower.contains("tech")) return "Biosystems Technology";
        if (lower.contains("eng") && lower.contains("tech")) return "Engineering Technology";
        if (lower.contains("bio")) return "Biological Science";
        if (lower.contains("phys") || lower.contains("math")) return "Physical Science";
        if (lower.contains("comm") || lower.contains("manage")) return "Commerce";
        if (lower.contains("arts") || lower.contains("humanities")) return "Arts";
        if (lower.contains("indigenous") || lower.contains("ayurved") || lower.contains("siddha") || lower.contains("unani")) return "Indigenous Medicine";
        if (lower.contains("different") || lower.contains("other") || lower.contains("eligible")) {
            return "Other Streams (Different Subject Streams)";
        }
        return raw.trim();
    }

    // ─── GEMINI VISION API CALLER WITH RETRY & EXPONENTIAL BACKOFF ───────────────

    private String callGeminiVisionWithRetry(String base64Image, int pageNumber, String prompt) {
        int maxRetries = 3;
        long backoffMs = 1500;

        for (int i = 0; i < maxRetries; i++) {
            try {
                return executeGeminiVisionRequest(base64Image, prompt);
            } catch (IllegalStateException e) {
                if (e.getMessage() != null && e.getMessage().contains("429")) {
                    log.warn("Gemini Vision 429 rate limit on page {}. Backing off for {} ms (attempt {}/{})...",
                            pageNumber, backoffMs, i + 1, maxRetries);
                    try {
                        Thread.sleep(backoffMs);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new RuntimeException("Interrupted during rate limit backoff", ie);
                    }
                    backoffMs *= 2;
                } else {
                    throw e;
                }
            } catch (Exception ex) {
                if (i == maxRetries - 1) {
                    throw new RuntimeException(ex);
                }
                try {
                    Thread.sleep(backoffMs);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    throw new RuntimeException("Interrupted during backoff", ie);
                }
                backoffMs *= 2;
            }
        }
        throw new RuntimeException("Max retries exceeded for page " + pageNumber);
    }

    private String executeGeminiVisionRequest(String base64Image, String prompt) throws Exception {
        Map<String, Object> requestBody = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(
                                Map.of("text", prompt),
                                Map.of("inlineData", Map.of(
                                        "mimeType", "image/png",
                                        "data", base64Image
                                ))
                        ))
                ),
                "generationConfig", Map.of(
                        "temperature", 0.0,
                        "maxOutputTokens", 8192
                )
        );

        String requestJson = objectMapper.writeValueAsString(requestBody);
        String cleanKey = geminiApiKey != null ? geminiApiKey.trim() : "";

        List<String> modelsToTry = new ArrayList<>();
        if (geminiModel != null && !geminiModel.isBlank()) {
            modelsToTry.add(geminiModel.trim());
        }
        for (String model : APPROVED_MODELS) {
            if (!modelsToTry.contains(model)) {
                modelsToTry.add(model);
            }
        }

        String lastError = "";
        for (String modelName : modelsToTry) {
            String url = String.format("https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
                    modelName, cleanKey);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .header("x-goog-api-key", cleanKey)
                    .POST(HttpRequest.BodyPublishers.ofString(requestJson))
                    .timeout(Duration.ofSeconds(45))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            int statusCode = response.statusCode();

            if (statusCode >= 200 && statusCode < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                JsonNode textNode = root.at("/candidates/0/content/parts/0/text");
                if (!textNode.isMissingNode()) {
                    return textNode.asText().trim();
                }
            }

            if (statusCode == 429) {
                throw new IllegalStateException("Gemini Rate Limit Exceeded (Status 429)");
            }

            lastError = String.format("Status %d for '%s': %s", statusCode, modelName, response.body());
            log.info("Gemini model '{}' returned status {}. Trying fallback model...", modelName, statusCode);
        }

        throw new RuntimeException("All Gemini models failed: " + lastError);
    }

    // ─── CLASSIFICATION & NORMALIZATION HELPERS ──────────────────────────────────

    public boolean isHandbookTableContent(String text) {
        if (text == null || text.isBlank()) return false;
        if (isCutoffMarksPage(text, 0)) return false;
        String lower = text.toLowerCase();

        boolean hasTableKeywords = lower.contains("uni - code") || lower.contains("uni-code") || lower.contains("uni-codes assigned")
                || lower.contains("places available for admission") || lower.contains("proposed intake")
                || lower.contains("distribution of places") || lower.contains("annex a") || lower.contains("annex b")
                || lower.contains("ordinary level") || lower.contains("sin. lang.") || lower.contains("tam. lang.")
                || lower.contains("differently abled") || lower.contains("blind (braille)") || lower.contains("special provision")
                || lower.contains("aptitude test") || lower.contains("practical test") || lower.contains("practical/ aptitude")
                || lower.contains("arts basket") || lower.contains("subject basket") || lower.contains("basket 1")
                || lower.contains("guidance for selection of subjects")
                || lower.contains("guidance for selection of subjects from basket")
                || lower.contains("selection of subjects from basket")
                || (lower.contains("2.2.1") && lower.contains("arts"))
                || lower.contains("medium of instruction")
                || lower.contains("essential information for preparation for admission")
                || lower.contains("different subject streams are eligible")
                || lower.contains("different subject streams")
                || (lower.contains("section 2") && (lower.contains("stream") || lower.contains("first degree programmes")))
                || isSection2Content(text);

        if (hasTableKeywords) return true;

        long linesWithColumns = text.lines()
                .filter(l -> l.contains("\t") || l.split("\\s{3,}").length >= 3)
                .count();

        return linesWithColumns >= 5;
    }

    public boolean isCutoffMarksPage(String text, int pageNumber) {
        if (text == null || text.isBlank()) return false;
        String lower = text.toLowerCase();

        boolean hasCutoffHeading = lower.contains("minimum \"z\" score") || lower.contains("minimum \"z\" scores")
                || lower.contains("minimum 'z' - score") || lower.contains("minimum 'z' score")
                || lower.contains("minimum 'z' scores") || lower.contains("minimum z-score")
                || lower.contains("minimum z score") || lower.contains("minimum z-scores")
                || lower.contains("cutoff") || lower.contains("cut-off")
                || lower.contains("minimum marks for university admission")
                || lower.contains("courses of study of universities, in respect of each district")
                || (lower.contains("academic year") && (lower.contains("after re- scrutiny") || lower.contains("after re-scrutiny") || lower.contains("after rescrutiny")));

        // Handbook table exclusions (only apply if page does NOT have an explicit cutoff heading)
        if (!hasCutoffHeading) {
            if (lower.contains("uni - code") || lower.contains("uni-code") || lower.contains("uni-codes assigned")
                    || lower.contains("places available for admission") || lower.contains("proposed intake")
                    || lower.contains("ordinary level") || lower.contains("sin. lang.") || lower.contains("tam. lang.")
                    || lower.contains("differently abled") || lower.contains("blind (braille)")) {
                return false;
            }
        }

        long uniqueDistrictCount = NON_UNIVERSITY_DISTRICT_NAMES.stream()
                .filter(d -> lower.contains(d.toLowerCase()))
                .count();

        long zScoreDecimalCount = Pattern.compile("[-+]?[0-3]\\s*\\.\\s*\\d{2,4}\\b").matcher(text).results().count();
        long nqcCount = Pattern.compile("(?i)\\b(NQC|N/A|NVQ)\\b").matcher(text).results().count();

        if (hasCutoffHeading) return true;
        if (uniqueDistrictCount >= 2) return true;
        if (zScoreDecimalCount >= 6) return true;
        return (zScoreDecimalCount >= 2 || nqcCount >= 2) && uniqueDistrictCount >= 1;
    }

    public static String identifyTableType(String content) {
        if (content == null || content.isBlank()) return "GENERAL";
        String lower = content.toLowerCase();

        String headerLine = content.lines()
                .filter(l -> l.trim().startsWith("|") && !l.contains("---"))
                .findFirst()
                .orElse("")
                .toLowerCase();

        long decimalZScoreCount = Pattern.compile("[-+]?[0-3]\\.\\d{3,4}\\b").matcher(content).results().count();
        long nqcCount = Pattern.compile("(?i)\\b(NQC|N/A|NVQ)\\b").matcher(content).results().count();
        boolean hasCutoffKeyword = lower.contains("minimum z-score") || lower.contains("minimum \"z\"")
                || lower.contains("minimum 'z'") || lower.contains("cutoff") || lower.contains("cut-off")
                || lower.contains("courses of study of universities, in respect of each district");

        boolean hasDistrictHeaderOrRows = headerLine.contains("district")
                || (lower.contains("colombo") && lower.contains("gampaha") && lower.contains("kalutara") && (decimalZScoreCount >= 2 || nqcCount >= 2));

        if (hasDistrictHeaderOrRows || hasCutoffKeyword || decimalZScoreCount >= 5) {
            return "8. DISTRICT CUTOFF MARKS TABLE";
        }
        if (lower.contains("ordinary level") || lower.contains("o/l requirement") || headerLine.contains("sin. lang") || headerLine.contains("tam. lang")) {
            return "6. G.C.E. (O/L) EXAMINATION REQUIREMENTS";
        }
        if (lower.contains("differently abled") || lower.contains("blind (braille)") || lower.contains("special provision")) {
            return "5. SPECIAL ADMISSION / DIFFERENTLY ABLED CATEGORIES";
        }
        if (headerLine.contains("uni - code") || headerLine.contains("uni-code") || lower.contains("uni-codes assigned")) {
            return "3. UNI-CODES ASSIGNED FOR EACH COURSE OF STUDY";
        }
        if (lower.contains("practical/ aptitude") || lower.contains("aptitude test") || headerLine.contains("aptitude")) {
            return "7. REQUIREMENT TO PASS THE PRACTICAL/ APTITUDE TEST";
        }
        if (isSection2Content(content)
                || lower.contains("essential information for preparation for admission")
                || lower.contains("different subject streams are eligible")
                || lower.contains("different subject streams")
                || headerLine.contains("degree programme")
                || headerLine.contains("degree program")
                || headerLine.contains("minimum eligibility")
                || headerLine.contains("offering university")
                || (headerLine.contains("stream") && headerLine.contains("course"))
                || (headerLine.contains("stream") && headerLine.contains("university"))
                || (headerLine.contains("section") && headerLine.contains("course code"))) {
            return "10. SECTION 2: STREAM COURSES AND UNIVERSITIES";
        }
        if (lower.contains("arts stream") && (lower.contains("basket") || lower.contains("guidance for selection") || lower.contains("selection of subjects"))
                || lower.contains("guidance for selection of subjects from basket")
                || lower.contains("selection of subjects from basket")
                || lower.contains("arts basket") || lower.contains("subject basket")
                || Pattern.compile("(?im)^\\s*(?:basket|group)\\s*0?[1-4]\\b").matcher(content).find()
                || lower.contains("social sciences/ applied social studies")
                || lower.contains("basket 01") || lower.contains("basket 02") || lower.contains("basket 03") || lower.contains("basket 04")
                || (headerLine.contains("basket") && headerLine.contains("subject"))
                || (headerLine.contains("basket number") && headerLine.contains("basket name"))) {
            return "9. ARTS SUBJECT BASKETS";
        }
        if (isAnnexBContent(content)
                || (headerLine.contains("university") && headerLine.contains("course") && (headerLine.contains("intake") || headerLine.contains("proposed intake") || headerLine.contains("no")))) {
            return "2. DISTRIBUTION OF PLACES (ANNEX B / UNIVERSITY-WISE INTAKE)";
        }
        if (lower.contains("places available for admission") || lower.contains("annex a") || lower.contains("annex (a)")
                || (headerLine.contains("course") && headerLine.contains("intake") && !headerLine.contains("eligibility") && !headerLine.contains("degree"))) {
            return "1. PLACES AVAILABLE FOR ADMISSION (PROPOSED INTAKE / ANNEX A)";
        }
        return "GENERAL";
    }

    public static String normalizeDistrictName(String raw) {
        if (raw == null || raw.isBlank()) return "";
        String d = raw.trim().toUpperCase().replaceAll("[^A-Z ]", "").trim();

        if (d.startsWith("KEGAL") || d.equals("KEGALLA") || d.equals("KEGALLE") || d.equals("KEG")) return "KEGALLE";
        if (d.startsWith("RATNA") || d.startsWith("RATHNA") || d.contains("NAPURA")) return "RATNAPURA";
        if (d.startsWith("KURUNE") || d.startsWith("KURU") || d.contains("NEGALA")) return "KURUNEGALA";
        if (d.startsWith("NUWARA") || d.contains("ELIYA") || d.equals("NELIYA")) return "NUWARA ELIYA";
        if (d.startsWith("KILINOCH") || d.startsWith("KILINO")) return "KILINOCHCHI";
        if (d.startsWith("MULLAI") || d.contains("TIVU")) return "MULLAITIVU";
        if (d.startsWith("MONARA") || d.contains("GALA")) return "MONARAGALA";
        if (d.startsWith("POLONNA") || d.contains("RUWA") || d.startsWith("POLON")) return "POLONNARUWA";
        if (d.startsWith("ANURADHA") || d.contains("PURA") || d.startsWith("ANURA")) return "ANURADHAPURA";
        if (d.startsWith("TRINCO") || d.contains("MALEE")) return "TRINCOMALEE";
        if (d.startsWith("BATTICA") || d.contains("LOA") || d.startsWith("BATTI")) return "BATTICALOA";
        if (d.startsWith("HAMBAN") || d.contains("TOTA") || d.startsWith("HAMBA")) return "HAMBANTOTA";

        for (String expected : ALL_EXPECTED_DISTRICTS) {
            if (d.equalsIgnoreCase(expected) || d.contains(expected) || expected.contains(d)) {
                return expected;
            }
        }
        return d;
    }

    private static String toDistrictCamelCase(String normDistrict) {
        if (normDistrict == null || normDistrict.isBlank()) return null;
        return switch (normDistrict.toUpperCase()) {
            case "COLOMBO" -> "colombo";
            case "GAMPAHA" -> "gampaha";
            case "KALUTARA" -> "kalutara";
            case "KANDY" -> "kandy";
            case "MATALE" -> "matale";
            case "NUWARA ELIYA" -> "nuwaraEliya";
            case "GALLE" -> "galle";
            case "MATARA" -> "matara";
            case "HAMBANTOTA" -> "hambantota";
            case "JAFFNA" -> "jaffna";
            case "KILINOCHCHI" -> "kilinochchi";
            case "MANNAR" -> "mannar";
            case "VAVUNIYA" -> "vavuniya";
            case "MULLAITIVU" -> "mullaitivu";
            case "BATTICALOA" -> "batticaloa";
            case "AMPARA" -> "ampara";
            case "TRINCOMALEE" -> "trincomalee";
            case "KURUNEGALA" -> "kurunegala";
            case "PUTTALAM" -> "puttalam";
            case "ANURADHAPURA" -> "anuradhapura";
            case "POLONNARUWA" -> "polonnaruwa";
            case "BADULLA" -> "badulla";
            case "MONARAGALA" -> "monaragala";
            case "RATNAPURA" -> "ratnapura";
            case "KEGALLE" -> "kegalle";
            default -> null;
        };
    }

    private Set<String> extractDistrictsFromMarkdown(String text) {
        Set<String> set = new HashSet<>();
        if (text == null) return set;
        for (String line : text.split("\\r?\\n")) {
            String trimmed = line.trim();
            if (trimmed.startsWith("|") && !trimmed.toLowerCase().contains("district |") && !trimmed.contains("---")) {
                String[] cells = trimmed.split("\\|");
                if (cells.length >= 2) {
                    String norm = normalizeDistrictName(cells[1].trim());
                    if (ALL_EXPECTED_DISTRICTS.contains(norm)) {
                        set.add(norm);
                    }
                }
            }
        }
        return set;
    }

    private String cleanMarkdownFences(String text) {
        if (text == null) return "";
        String s = text.trim();
        if (s.startsWith("```markdown")) s = s.substring("```markdown".length());
        else if (s.startsWith("```")) s = s.substring(3);
        if (s.endsWith("```")) s = s.substring(0, s.length() - 3);
        return s.trim();
    }

    private String cleanGrade(String g) {
        if (g == null) return "";
        String s = g.trim();
        if (s.equals("-") || s.equals("–") || s.equals("—")) return "";
        return s;
    }

    private int parseSeatCount(String s) {
        if (s == null) return 0;
        String cleaned = s.trim();
        if (cleaned.equals("-") || cleaned.equals("–") || cleaned.equals("—") || cleaned.equalsIgnoreCase("nil") || cleaned.equalsIgnoreCase("none")) {
            return 0;
        }
        try {
            return Integer.parseInt(cleaned);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    public static Double parseDurationYears(String s) {
        if (s == null || s.isBlank()) return null;
        try {
            Matcher m = Pattern.compile("([0-9]+(?:\\.[0-9]+)?)").matcher(s);
            if (m.find()) {
                return Double.parseDouble(m.group(1));
            }
        } catch (Exception ignored) {}
        return null;
    }

    private String findUniCode(String courseName, String universityName) {
        if (uniCodeRepository == null) return null;
        try {
            List<UniCode> all = uniCodeRepository.findAll();
            for (UniCode u : all) {
                if (u.getCourseName() != null && u.getCourseName().equalsIgnoreCase(courseName)) {
                    if (universityName == null || universityName.isBlank() ||
                            (u.getUniversityName() != null && u.getUniversityName().equalsIgnoreCase(universityName))) {
                        return u.getCode();
                    }
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    public static String validateCutoffDistricts(Map<String, Object> cutoffItem) {
        if (cutoffItem == null) return "Empty record";
        int presentCount = 0;
        int nvqCount = 0;
        List<String> missing = new ArrayList<>();

        Set<String> nvqSet = new LinkedHashSet<>();
        Object nvqObj = cutoffItem.get("nvqDistricts");
        if (nvqObj instanceof List<?> list) {
            for (Object o : list) if (o != null) nvqSet.add(o.toString().toLowerCase().trim());
        } else if (nvqObj instanceof String str) {
            for (String s : str.split(",")) if (!s.isBlank()) nvqSet.add(s.toLowerCase().trim());
        }

        for (String district : DISTRICT_KEYS) {
            String snake = district.replaceAll("([a-z])([A-Z])", "$1_$2").toLowerCase();
            boolean hasKey = cutoffItem.containsKey(district) || cutoffItem.containsKey(snake);
            Object val = cutoffItem.getOrDefault(district, cutoffItem.get(snake));

            boolean isNvq = nvqSet.contains(district.toLowerCase())
                    || (val != null && val.toString().toUpperCase().contains("NVQ"));

            if (isNvq) {
                nvqCount++;
                nvqSet.add(district.toLowerCase());
            } else if (hasKey && val != null && !val.toString().isBlank() && !val.toString().equalsIgnoreCase("null") && !val.toString().equals("-")) {
                presentCount++;
            } else if (!hasKey) {
                missing.add(district);
                cutoffItem.put(district, null);
            }
        }

        if (!nvqSet.isEmpty()) {
            cutoffItem.put("nvqDistricts", new ArrayList<>(nvqSet));
        }

        if (missing.isEmpty()) {
            if (nvqCount > 0) {
                return String.format("Verified: Complete 25-district data (%d active cutoffs, %d NVQ districts).", presentCount, nvqCount);
            }
            return String.format("Verified: Complete 25-district data (%d districts with active cutoffs).", presentCount);
        } else {
            return String.format("Validation Note: %d district keys were missing in extraction and auto-filled with null: [%s]. (%d cutoffs, %d NVQ)",
                    missing.size(), String.join(", ", missing), presentCount, nvqCount);
        }
    }

    private List<String> getDynamicUniversities() {
        if (uniCodeRepository == null) return Collections.emptyList();
        try {
            return uniCodeRepository.findAll().stream()
                    .map(UniCode::getUniversityName)
                    .filter(name -> name != null && !name.isBlank())
                    .distinct()
                    .sorted((a, b) -> Integer.compare(b.length(), a.length()))
                    .toList();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    // ─── UPGRADED RULE-BASED FALLBACK ───────────────────────────────────────────

    public ExtractionResult ruleBasedExtraction(String text, int pageNumber) {
        ExtractionResult result = new ExtractionResult();
        String lower = text.toLowerCase();

        if (isCutoffMarksPage(text, pageNumber) || lower.contains("minimum z-score") || lower.contains("minimum \"z\"") || lower.contains("minimum 'z'") || lower.contains("cutoff") || lower.contains("cut-off")
                || (lower.contains("colombo") && lower.contains("gampaha") && lower.contains("kalutara"))) {
            log.info("Page {} identified as Cutoff Marks table in rule-based fallback. SKIPPING extraction (Cutoff data managed via XLSX).", pageNumber);
            result.pageType = "CUTOFF_SKIPPED";
            result.confidence = 1.0;
            result.items = Collections.emptyList();
            result.rawJson = "{\"status\":\"SKIPPED\",\"reason\":\"Cutoff table extraction skipped per system configuration. Cutoffs are managed via direct XLSX upload.\"}";
        } else if (lower.contains("ordinary level") || lower.contains("(o/l)") || lower.contains("o/l examination") || (lower.contains("sin. lang") && lower.contains("eng."))) {
            result.pageType = "OL_REQUIREMENT";
            result.confidence = 0.90;
            result.items = extractOlRequirementRecords(text);
        } else if (lower.contains("differently abled") || lower.contains("blind") || lower.contains("braille") || lower.contains("special provision")) {
            result.pageType = "SPECIAL_PROVISION";
            result.confidence = 0.90;
            result.items = extractSpecialProvisionRecords(text);
        } else if (lower.contains("uni-code") || lower.contains("uni - code") || lower.contains("unicode") || lower.contains("uni -code") || (lower.contains("university") && Pattern.compile("\\b[0-9]{3}[A-Z]\\b").matcher(text).find())) {
            result.pageType = "UNIVERSITY_COURSE";
            result.confidence = 0.88;
            result.items = extractUniCodeRecords(text);
        } else if (lower.contains("aptitude test") || lower.contains("practical test")) {
            result.pageType = "APTITUDE";
            result.confidence = 0.88;
            result.items = extractAptitudeRecords(text);
        } else if (lower.contains("arts stream") && (lower.contains("basket") || lower.contains("guidance for selection") || lower.contains("selection of subjects"))
                || lower.contains("guidance for selection of subjects from basket")
                || lower.contains("selection of subjects from basket")
                || lower.contains("arts basket") || lower.contains("subject basket")
                || Pattern.compile("(?im)^\\s*(?:basket|group)\\s*0?[1-4]\\b").matcher(text).find()
                || lower.contains("social sciences/ applied social studies")
                || lower.contains("basket 01") || lower.contains("basket 02") || lower.contains("basket 03") || lower.contains("basket 04")) {
            result.pageType = "ARTS_BASKET";
            result.confidence = 0.88;
            result.items = extractArtsBasketRecords(text);
        } else if (isSection2Content(text)) {
            result.pageType = "COURSE";
            result.confidence = 0.95;
            result.items = extractSection2CoursesAndUniCodes(text);
        } else if (isAnnexBContent(text)) {
            result.pageType = "UNIVERSITY_COURSE";
            result.confidence = 0.95;
            result.items = extractAnnexBUniversityIntakes(text);
        } else if (lower.contains("course of study") || lower.contains("intake") || lower.contains("proposed intake")) {
            result.pageType = "COURSE";
            result.confidence = 0.85;
            result.items = extractCourseRecords(text);
        } else {
            result.pageType = "GENERAL";
            result.confidence = 0.70;
            result.items = Collections.emptyList();
        }

        try {
            Map<String, Object> wrapper = new HashMap<>();
            wrapper.put("pageType", result.pageType);
            wrapper.put("confidence", result.confidence);
            wrapper.put("items", result.items);
            result.rawJson = objectMapper.writeValueAsString(wrapper);
        } catch (Exception e) {
            result.rawJson = "{}";
        }

        return result;
    }

    private boolean looksLikeUniversity(String s) {
        if (s == null) return false;
        String upper = s.toUpperCase();
        return upper.contains("UNIVERSITY") || upper.contains("CAMPUS") || upper.contains("INSTITUTE")
                || upper.contains("COLLEGE") || upper.contains("UCSC") || upper.contains("UVPA");
    }

    private List<Map<String, Object>> extractUniCodeRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        // Preprocess: merge lines that wrapped across multiple lines in UGC Handbook
        List<String> mergedLines = new ArrayList<>();
        String[] rawLines = text.split("\\r?\\n");
        StringBuilder buffer = new StringBuilder();

        for (String raw : rawLines) {
            String line = raw.trim().replaceAll("^[\\uF0B5\\uF0B7\\uF0A7ï‚µ•*§\\-\\s]+", "").trim();
            if (line.isBlank() || line.toLowerCase().contains("course of study") || line.contains("---")) {
                continue;
            }
            if (buffer.length() > 0) {
                buffer.append(" ").append(line);
            } else {
                buffer.append(line);
            }
            if (buffer.toString().matches(".*\\b\\d{3}[A-Z]?$")) {
                mergedLines.add(buffer.toString());
                buffer.setLength(0);
            }
        }
        if (buffer.length() > 0 && buffer.toString().matches(".*\\b\\d{3}[A-Z]?$")) {
            mergedLines.add(buffer.toString());
        }

        Pattern codeEndPattern = Pattern.compile("^(.*?)\\s+(\\d{3}[A-Z]?)$");
        List<String> allUnis = new ArrayList<>();
        allUnis.addAll(getDynamicUniversities());
        allUnis.addAll(KNOWN_UNIVERSITIES);
        allUnis = allUnis.stream()
                .filter(u -> u != null && !u.isBlank())
                .distinct()
                .sorted((a, b) -> Integer.compare(b.length(), a.length()))
                .toList();

        for (String line : mergedLines) {
            Matcher m = codeEndPattern.matcher(line.trim());
            if (m.find()) {
                String prefix = m.group(1).trim();
                String code = m.group(2).trim().toUpperCase();

                String matchedUni = "";
                String courseName = prefix;

                for (String uni : allUnis) {
                    int idx = prefix.toUpperCase().lastIndexOf(uni.toUpperCase());
                    if (idx != -1 && idx > 0) {
                        courseName = prefix.substring(0, idx).trim();
                        matchedUni = prefix.substring(idx).trim();
                        break;
                    }
                }

                if (matchedUni.isBlank()) {
                    String[] parts = prefix.split("\\s{2,}");
                    if (parts.length >= 2) {
                        courseName = parts[0].trim();
                        matchedUni = parts[1].trim();
                    } else {
                        int hIdx = prefix.lastIndexOf("-");
                        if (hIdx > 0) {
                            courseName = prefix.substring(0, hIdx).trim();
                            matchedUni = prefix.substring(hIdx + 1).trim();
                        }
                    }
                }

                if (looksLikeUniversity(courseName) && !looksLikeUniversity(matchedUni) && !matchedUni.isBlank()) {
                    String temp = courseName;
                    courseName = matchedUni;
                    matchedUni = temp;
                }

                courseName = cleanFieldText(courseName);
                courseName = courseName.replaceAll("^[\\uF0B5\\uF0B7\\uF0A7ï‚µ•*§\\-\\s]+", "").trim();
                courseName = courseName.replaceAll("[,\\-–—]+$", "").trim();

                if (!code.isBlank() && (!courseName.isBlank() || !matchedUni.isBlank())) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("code", code);
                    item.put("courseName", courseName);
                    item.put("universityName", matchedUni);
                    list.add(item);
                }
            }
        }
        return list;
    }

    private List<Map<String, Object>> extractOlRequirementRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        String[] lines = text.split("\\r?\\n");
        Pattern uniCodeLead = Pattern.compile("^([0-9]{3}[A-Z]?(?:\\s*/\\s*[0-9]{3}[A-Z]?)*)\\b");

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isBlank()) continue;

            String lower = line.toLowerCase();
            if (lower.contains("course of study") || lower.contains("sin. lang") || lower.contains("examination requirements")) {
                continue;
            }

            Matcher m = uniCodeLead.matcher(line);
            if (m.find()) {
                String uniCodes = m.group(1).trim();
                String rest = line.substring(m.end()).trim();

                // Extract single-character grade tokens (A, B, C, S with optional asterisks) from the end of the line
                Pattern gradesPattern = Pattern.compile("(\\b[ABCS]\\*?\\b(?:\\s+[ABCS]\\*?)*)$");
                Matcher gm = gradesPattern.matcher(rest);

                String course = rest;
                String[] grades = new String[0];
                if (gm.find()) {
                    course = rest.substring(0, gm.start()).trim();
                    grades = gm.group(1).trim().split("\\s+");
                }

                String sin = "";
                String eng = "";
                String mat = "";
                String sci = "";
                String tam = "";

                if (grades.length >= 5) {
                    sin = cleanGrade(grades[0]);
                    eng = cleanGrade(grades[1]);
                    mat = cleanGrade(grades[2]);
                    sci = cleanGrade(grades[3]);
                    tam = cleanGrade(grades[4]);
                } else {
                    for (String g : grades) {
                        String clean = cleanGrade(g);
                        if (eng.isEmpty()) eng = clean;
                        else if (mat.isEmpty()) mat = clean;
                        else if (sci.isEmpty()) sci = clean;
                    }
                }

                Map<String, Object> item = new HashMap<>();
                item.put("uniCodes", uniCodes);
                item.put("courseOfStudy", course);
                item.put("sinhalaLanguage", sin);
                item.put("english", eng);
                item.put("mathematics", mat);
                item.put("science", sci);
                item.put("tamilLanguage", tam);
                list.add(item);
            }
        }
        return list;
    }

    private List<Map<String, Object>> extractSpecialProvisionRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        String[] lines = text.split("\\r?\\n");
        String currentUniversity = "";
        List<String> dbUnis = getDynamicUniversities();

        Pattern rowPattern = Pattern.compile("^(.*?)\\b(\\d{3}[A-Z]?)\\s+([0-9]+|[-–—]+)\\s+([0-9]+|[-–—]+)\\s*$");

        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.isBlank()) continue;

            String lower = trimmed.toLowerCase();
            if (lower.contains("differently abled") || lower.contains("blind (braille)") || lower.contains("course of study")) {
                continue;
            }

            Matcher m = rowPattern.matcher(trimmed);
            if (m.find()) {
                String prefix = m.group(1).trim();
                String uniCode = m.group(2).trim().toUpperCase();
                int differentlyAbled = parseSeatCount(m.group(3));
                int blindBraille = parseSeatCount(m.group(4));

                String uni = "";
                String course = prefix;

                for (String dbUni : dbUnis) {
                    if (prefix.toLowerCase().startsWith(dbUni.toLowerCase())) {
                        uni = dbUni;
                        course = prefix.substring(dbUni.length()).trim();
                        currentUniversity = uni;
                        break;
                    }
                }
                if (uni.isBlank() && !currentUniversity.isBlank()) {
                    uni = currentUniversity;
                }

                Map<String, Object> item = new HashMap<>();
                item.put("universityName", uni);
                item.put("courseOfStudy", course);
                item.put("uniCode", uniCode);
                item.put("differentlyAbled", differentlyAbled);
                item.put("blindBraille", blindBraille);
                list.add(item);
            }
        }
        return list;
    }

    private List<Map<String, Object>> extractAptitudeRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        Pattern p = Pattern.compile("(?m)^\\s*([A-Za-z &\\-/()]+?)\\s{2,}([A-Za-z0-9 ,&\\-/()]+?)\\s{2,}(\\d{3}[A-Z]?)\\s*$");
        Matcher m = p.matcher(text);
        while (m.find()) {
            Map<String, Object> item = new HashMap<>();
            item.put("courseOfStudy", m.group(1).trim().toUpperCase());
            item.put("universityName", m.group(2).trim().toUpperCase());
            item.put("uniCode", m.group(3).trim().toUpperCase());
            list.add(item);
        }
        return list;
    }

    private List<Map<String, Object>> extractCutoffRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        Pattern p = Pattern.compile("(?m)^\\s*(\\d{3}[A-Z]?)\\s+([A-Za-z &\\(\\)/\\-,]+?)\\s+([A-Za-z &\\(\\)/\\-,]+?)\\s+([0-9.\\-A-Za-z/]+.*)$");
        Matcher m = p.matcher(text);
        while (m.find()) {
            String uniCode = m.group(1).trim();
            String courseName = m.group(2).trim();
            String uniName = m.group(3).trim();
            String scoresPart = m.group(4).trim();

            Map<String, Object> item = new HashMap<>();
            item.put("uniCode", uniCode);
            item.put("courseName", courseName);
            item.put("universityName", uniName);

            List<String> nvqDistricts = new ArrayList<>();
            String[] tokens = scoresPart.split("\\s+");
            int districtIdx = 0;
            for (String tok : tokens) {
                if (districtIdx >= DISTRICT_KEYS.size()) break;
                String dKey = DISTRICT_KEYS.get(districtIdx);
                String upper = tok.trim().toUpperCase();

                if (upper.contains("NVQ")) {
                    item.put(dKey, null);
                    nvqDistricts.add(dKey);
                    districtIdx++;
                } else if (upper.equals("-") || upper.equals("–") || upper.equals("—") || upper.equals("NQC") || upper.equals("N/A")) {
                    item.put(dKey, null);
                    districtIdx++;
                } else {
                    try {
                        double val = Double.parseDouble(tok);
                        if (val >= 0.0 && val <= 3.0) {
                            item.put(dKey, val);
                        } else {
                            item.put(dKey, null);
                        }
                        districtIdx++;
                    } catch (NumberFormatException ignored) {
                        // Skip non-score words if any
                    }
                }
            }
            for (int i = districtIdx; i < DISTRICT_KEYS.size(); i++) {
                item.put(DISTRICT_KEYS.get(i), null);
            }
            if (!nvqDistricts.isEmpty()) {
                item.put("nvqDistricts", nvqDistricts);
            }
            item.put("validationNotes", validateCutoffDistricts(item));
            list.add(item);
        }
        return list;
    }

    private List<Map<String, Object>> extractCourseRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        // 1. Matches UGC Handbook Annex A lines: "001 Medicine - 2095" or "002 Dental Surgery - 130"
        Pattern p1 = Pattern.compile("(?m)^\\s*(\\d{3})\\s+([A-Za-z &(),/\\-]+?)\\s*(?:[-–—:]\\s*|\\s{2,})(\\d{1,5})\\s*$");
        Matcher m1 = p1.matcher(text);
        while (m1.find()) {
            Map<String, Object> item = new HashMap<>();
            item.put("code", m1.group(1).trim());
            item.put("name", m1.group(2).trim());
            item.put("totalIntake", parseSeatCount(m1.group(3)));
            list.add(item);
        }

        // 2. Fallback: Matches "Course Code Course of Study" without explicit intake or with hyphen
        if (list.isEmpty()) {
            Pattern p2 = Pattern.compile("(?i)(?:course\\s*(?:code)?[:\\s]+)?(\\d{3})\\s*[-:]\\s*([A-Za-z &\\-/]+)");
            Matcher m2 = p2.matcher(text);
            while (m2.find()) {
                Map<String, Object> item = new HashMap<>();
                item.put("code", m2.group(1).trim());
                item.put("name", m2.group(2).trim());
                item.put("totalIntake", 100);
                list.add(item);
            }
        }
        return list;
    }

    private List<Map<String, Object>> extractArtsBasketRecords(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        Map<Integer, Map<String, Object>> basketGroups = new LinkedHashMap<>();
        int currentBasketNumber = 1;
        String currentBasketName = "Social Sciences/ Applied Social Studies";

        Pattern basketHeaderPattern = Pattern.compile("(?im)^\\s*(?:basket|group)\\s*0?([1-9][0-9]?)(?:\\s*[-:–—]\\s*|\\s+)(.*?)\\s*[:]?$");
        Pattern guidanceStartPattern = Pattern.compile("(?im)^\\s*guidance\\s+(?:for\\s+selection|and\\s+rules)?\\b.*");
        Pattern ugcHeaderPattern = Pattern.compile("(?i)^(?:university grants commission|academic year|page\\s*\\d+).*$");

        boolean inGuidance = false;
        StringBuilder currentGuidance = new StringBuilder();

        for (String rawLine : text.split("\\r?\\n")) {
            String line = rawLine.trim();
            if (line.isBlank()) continue;

            if (ugcHeaderPattern.matcher(line).matches()) {
                continue;
            }

            Matcher mHeader = basketHeaderPattern.matcher(line);
            if (mHeader.matches() && !line.toLowerCase().contains("from basket") && !line.toLowerCase().contains("guidance")
                    && !line.toLowerCase().contains("need not") && !line.toLowerCase().contains("select")) {
                if (currentBasketNumber > 0 && basketGroups.containsKey(currentBasketNumber)) {
                    String existingRules = currentGuidance.toString().trim();
                    if (!existingRules.isBlank()) {
                        basketGroups.get(currentBasketNumber).put("rulesDescription", existingRules);
                    }
                }
                currentBasketNumber = Integer.parseInt(mHeader.group(1));
                currentBasketName = mHeader.group(2) != null && !mHeader.group(2).isBlank()
                        ? mHeader.group(2).trim()
                        : "Basket " + currentBasketNumber;
                inGuidance = false;
                currentGuidance = new StringBuilder();

                int bNum = currentBasketNumber;
                String bName = currentBasketName;
                basketGroups.computeIfAbsent(bNum, k -> {
                    Map<String, Object> map = new LinkedHashMap<>();
                    map.put("moduleType", "ARTS_BASKET");
                    map.put("basketNumber", bNum);
                    map.put("basketName", bName);
                    map.put("rulesDescription", "");
                    map.put("subjects", new ArrayList<String>());
                    return map;
                });
                continue;
            }

            int bNum = currentBasketNumber;
            String bName = currentBasketName;
            Map<String, Object> group = basketGroups.computeIfAbsent(bNum, k -> {
                Map<String, Object> map = new LinkedHashMap<>();
                map.put("moduleType", "ARTS_BASKET");
                map.put("basketNumber", bNum);
                map.put("basketName", bName);
                map.put("rulesDescription", "");
                map.put("subjects", new ArrayList<String>());
                return map;
            });

            if (guidanceStartPattern.matcher(line).matches()) {
                inGuidance = true;
                currentGuidance.append(line.replaceAll("\\s+", " ").trim()).append("\n");
                continue;
            }

            if (inGuidance) {
                String cleanGuidanceLine = line.replaceAll("^[\\u2022\\u2023\\u25E6\\u2043\\u2219\\uF0A7\\u00A7*•\\-\\–\\—:\\s\t]+", "").trim();
                if (!cleanGuidanceLine.isBlank()) {
                    currentGuidance.append(line.replaceAll("[\\t]+", " ").trim()).append("\n");
                }
            } else {
                if (line.matches("^\\d+\\.\\s*$")) {
                    continue;
                }
                String cleanSub = line.replaceAll("^\\d+\\.\\s*", "").trim();
                cleanSub = cleanSub.replaceAll("^[\\u2022\\u2023\\u25E6\\u2043\\u2219\\uF0A7\\u00A7*•\\-\\–\\—:\\s\t]+", "").trim();
                cleanSub = cleanSub.replaceAll("\\s+", " ").trim();

                if (cleanSub.toLowerCase().startsWith("one subject from technological subjects")) {
                    continue;
                }

                if (!cleanSub.isBlank() && cleanSub.length() > 2) {
                    @SuppressWarnings("unchecked")
                    List<String> subjects = (List<String>) group.get("subjects");
                    if (!subjects.contains(cleanSub)) {
                        subjects.add(cleanSub);
                    }
                }
            }
        }

        if (currentBasketNumber > 0 && basketGroups.containsKey(currentBasketNumber)) {
            String existingRules = currentGuidance.toString().trim();
            if (!existingRules.isBlank()) {
                basketGroups.get(currentBasketNumber).put("rulesDescription", existingRules);
            }
        }

        return new ArrayList<>(basketGroups.values());
    }

    public static boolean isSection2_1(String text) {
        if (text == null || text.isBlank()) return false;
        String lower = text.toLowerCase();
        boolean hasSection2_1 = lower.contains("2.1") && (lower.contains("titles of each course") || lower.contains("essential information"));
        boolean hasStream = Pattern.compile("(?i)\\(\\d+\\)\\s+[A-Za-z\\s]+STREAM").matcher(text).find();
        boolean hasNumberedCourses = Pattern.compile("(?m)^\\s*\\d+\\.\\s+[A-Za-z]").matcher(text).find();
        boolean hasUniBullets = lower.contains("university of") || lower.contains("campus") || lower.contains("institute");
        return (hasSection2_1 || hasStream || hasNumberedCourses) && hasUniBullets && !lower.contains("minimum eligibility requirements");
    }

    public List<Map<String, Object>> extractSection2_1CoursesAndUniCodes(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        String clean = text.replaceAll("(?i)ACADEMIC YEAR \\d{4}/\\d{4}.*?COMMISSION", "");
        String[] lines = clean.split("\\r?\\n");
        String currentStream = normalizeStreamName(text);
        String currentCourse = null;
        String currentCourseCode = null;

        for (String raw : lines) {
            String line = raw.trim();
            if (line.isBlank() || line.toLowerCase().contains("admission to courses")) continue;

            Matcher sm = Pattern.compile("(?i)\\(\\d+\\)\\s*([A-Za-z\\s]+STREAM)").matcher(line);
            if (sm.find()) {
                currentStream = normalizeStreamName(sm.group(1));
                continue;
            }

            Matcher cm = Pattern.compile("^\\s*(\\d+)\\.\\s+([A-Za-z][A-Za-z0-9 &()\\-/\\',]+)").matcher(line);
            if (cm.find()) {
                currentCourse = cleanFieldText(cm.group(2));
                currentCourseCode = lookupStandardCourseCode(currentCourse);
                if (currentCourseCode == null) {
                    currentCourseCode = String.format("%03d", Math.abs(currentCourse.hashCode() % 900) + 100);
                }

                Map<String, Object> cItem = new LinkedHashMap<>();
                cItem.put("moduleType", "COURSE");
                cItem.put("code", currentCourseCode);
                cItem.put("name", currentCourse);
                cItem.put("streamName", currentStream);
                cItem.put("totalIntake", 0);
                list.add(cItem);
                continue;
            }

            if (currentCourse != null) {
                String cl = cleanFieldText(line);
                if (looksLikeUniversity(cl)) {
                    String uName = normalizeUniversityName(cl);
                    String uCode = deriveUniCode(currentCourseCode, uName);

                    Map<String, Object> uniItem = new LinkedHashMap<>();
                    uniItem.put("moduleType", "UNIVERSITY_COURSE");
                    uniItem.put("courseName", currentCourse);
                    uniItem.put("universityName", uName);
                    uniItem.put("streamName", currentStream);
                    uniItem.put("code", uCode);
                    uniItem.put("duration", "04 years");
                    uniItem.put("intake", 0);
                    list.add(uniItem);
                }
            }
        }
        return list;
    }

    public static boolean isSection2Content(String text) {
        if (text == null || text.isBlank()) return false;
        String lower = text.toLowerCase();

        boolean hasSectionPattern = Pattern.compile("(?m)^\\s*2\\.\\d+(?:\\.\\d+)*\\s+").matcher(text).find();
        boolean hasCourseCode = Pattern.compile("(?i)(?:\\(?\\s*course\\s*code\\s*[-:]\\s*[0-9]{3}[A-Z]?\\s*\\)?)").matcher(text).find();
        boolean hasProposedIntake = Pattern.compile("(?i)(?:\\(?\\s*proposed\\s*intake\\s*[-:]\\s*[0-9]+\\s*\\)?)").matcher(text).find();
        boolean hasMinEligibility = lower.contains("minimum eligibility requirements");
        boolean hasDegreeProg = lower.contains("degree programme") || lower.contains("degree program");
        boolean hasAvailUni = lower.contains("available university") || lower.contains("available universities") || lower.contains("offering university");
        boolean hasUniDegreeHeader = lower.contains("names of the universities and the degree programmes")
                || lower.contains("degree programmes available at those universities")
                || lower.contains("names of the universities and the degree programmes offered by them")
                || lower.contains("degree programme is available in following universities");

        if (hasUniDegreeHeader) {
            return true;
        }
        if (isSection2_1(text)) {
            return true;
        }

        if (hasSectionPattern && (hasCourseCode || hasProposedIntake || hasMinEligibility || hasDegreeProg || hasAvailUni)) {
            return true;
        }
        if (hasCourseCode && (hasMinEligibility || hasDegreeProg || hasAvailUni || hasProposedIntake)) {
            return true;
        }
        return false;
    }

    public static Map<String, List<String>> parseUniversitiesAndDegrees(String text, List<String> knownUnis) {
        Map<String, List<String>> result = new LinkedHashMap<>();
        if (text == null || text.isBlank()) return result;

        String clean = text.replaceAll("(?i)ACADEMIC YEAR \\d{4}/\\d{4}.*?COMMISSION", "")
                .replaceAll("(?i)UNIVERSITY GRANTS COMMISSION.*", "");

        String[] lines = clean.split("\\r?\\n");
        String currentUni = null;
        List<String> currentDegrees = new ArrayList<>();

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isBlank()) continue;

            if (Pattern.compile("(?i)names\\s+of\\s+the\\s+universities", Pattern.CASE_INSENSITIVE).matcher(line).find()
                    || Pattern.compile("(?i)degree\\s+programm?e(?:s)?\\s+available\\s+(?:in|at)", Pattern.CASE_INSENSITIVE).matcher(line).find()
                    || Pattern.compile("(?i)degree\\s+programm?e(?:s)?\\s+offered\\s+by\\s+them", Pattern.CASE_INSENSITIVE).matcher(line).find()) {
                continue;
            }

            // Check if this line matches a known university
            String matchedUni = null;
            for (String ku : knownUnis) {
                if (ku != null && !ku.isBlank() && line.toUpperCase().contains(ku.toUpperCase())) {
                    matchedUni = ku;
                    break;
                }
            }

            if (matchedUni != null) {
                if (currentUni != null && !currentDegrees.isEmpty()) {
                    result.computeIfAbsent(currentUni, k -> new ArrayList<>()).addAll(currentDegrees);
                    currentDegrees = new ArrayList<>();
                }
                currentUni = matchedUni;
                continue;
            }

            if (currentUni != null) {
                String cl = line.replaceAll("^[•*§\\-–—:\\s\t\uF0A7\u2022\\d.]+", "").trim();
                if (cl.isBlank()) continue;

                if (Pattern.compile("(?i)^duration\\s*[:\\-–—]\\s*([0-9]+\\s*(?:years?|yrs?|months?))").matcher(cl).find()) {
                    if (!currentDegrees.isEmpty()) {
                        int lastIdx = currentDegrees.size() - 1;
                        currentDegrees.set(lastIdx, currentDegrees.get(lastIdx) + " (" + cl + ")");
                    }
                    continue;
                }

                boolean isDegreeStart = Pattern.compile("(?i)^(?:Bachelor|BSc|B\\.Sc|BBA|BBM|BCom|B\\.Com|BBST|BA|B\\.A|Bachelor's)\\b").matcher(cl).find();
                if (isDegreeStart) {
                    currentDegrees.add(cl);
                } else if (!currentDegrees.isEmpty() && !cl.startsWith("ACADEMIC") && !cl.startsWith("UNIVERSITY") && !Pattern.compile("^2\\.\\d+").matcher(cl).find()) {
                    int lastIdx = currentDegrees.size() - 1;
                    currentDegrees.set(lastIdx, currentDegrees.get(lastIdx) + " " + cl);
                }
            }
        }

        if (currentUni != null && !currentDegrees.isEmpty()) {
            result.computeIfAbsent(currentUni, k -> new ArrayList<>()).addAll(currentDegrees);
        }

        return result;
    }

    public static String cleanFieldText(String s) {
        if (s == null) return "";
        return s.replaceAll("^[•*§\\-–—:\\s\t\uF0A7\u2022\uF0B5\uF0B7ï‚µ]+", "")
                .replaceAll("[\\t\\r\\n]+", " ")
                .replaceAll("\\s{2,}", " ")
                .trim();
    }

    public static String deriveUniCode(String courseCode, String uniName) {
        if (courseCode == null || courseCode.isBlank()) {
            courseCode = "000";
        }
        String cleanCode = courseCode.replaceAll("[^0-9A-Za-z]", "").toUpperCase();
        if (uniName == null || uniName.isBlank()) {
            return cleanCode;
        }
        String upperUni = uniName.toUpperCase();
        String suffix = "";
        if (upperUni.contains("COLOMBO") && !upperUni.contains("SRIPALEE")) suffix = "A";
        else if (upperUni.contains("PERADENIYA")) suffix = "B";
        else if (upperUni.contains("JAYEWARDENE") || upperUni.contains("SJP")) suffix = "C";
        else if (upperUni.contains("KELANIYA")) suffix = "D";
        else if (upperUni.contains("JAFFNA")) suffix = "E";
        else if (upperUni.contains("RUHUNA")) suffix = "F";
        else if (upperUni.contains("MORATUWA")) suffix = "G";
        else if (upperUni.contains("EASTERN") && !upperUni.contains("SOUTH") && !upperUni.contains("TRINCOMALEE") && !upperUni.contains("VIPULANANDA")) suffix = "H";
        else if (upperUni.contains("SOUTH EASTERN") || upperUni.contains("SEUSL")) suffix = "J";
        else if (upperUni.contains("RAJARATA") || upperUni.contains("RUSL")) suffix = "K";
        else if (upperUni.contains("SABARAGAMUWA") || upperUni.contains("SUSL")) suffix = "L";
        else if (upperUni.contains("WAYAMBA") || upperUni.contains("WUSL")) suffix = "M";
        else if (upperUni.contains("VAVUNIYA")) suffix = "R";
        else if (upperUni.contains("UVA") || upperUni.contains("WELLASSA") || upperUni.contains("UWU")) suffix = "U";
        else if (upperUni.contains("SRIPALEE")) suffix = "S";
        else if (upperUni.contains("TRINCOMALEE")) suffix = "T";
        else if (upperUni.contains("SWAMI") || upperUni.contains("SWAMY") || upperUni.contains("VIPULANANDA")) suffix = "V";
        else if (upperUni.contains("VISUAL") || upperUni.contains("PERFORMING") || upperUni.contains("UVPA")) suffix = "P";
        else if (upperUni.contains("GAMPAHA") || upperUni.contains("WICKRAMARACHCHI")) suffix = "W";
        else {
            String initials = upperUni.replaceAll("[^A-Z]", "");
            suffix = initials.length() > 0 ? initials.substring(0, 1) : "U";
        }
        return cleanCode + suffix;
    }

    public List<Map<String, Object>> extractSection2CoursesAndUniCodes(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        Set<String> seenCourses = new HashSet<>();
        Set<String> seenUniCodes = new HashSet<>();
        String currentStream = "Other Streams (Different Subject Streams)";

        Pattern streamPattern = Pattern.compile("(?im)^\\s*(?:2\\.\\d+(?:\\.\\d+)?\\s+)?([A-Za-z &\\-/]+?\\b(?:STREAM|STREAMS)\\b.*?)$");
        Matcher sm = streamPattern.matcher(text);
        if (sm.find()) {
            currentStream = normalizeStreamName(sm.group(1));
        } else {
            currentStream = normalizeStreamName(text);
        }

        Pattern entryPattern = Pattern.compile("(?m)^\\s*(2\\.\\d+(?:\\.\\d+)+)\\s+([^\r\n]+)");
        List<Integer> startIndices = new ArrayList<>();
        List<String> sectionNumbers = new ArrayList<>();
        List<String> courseHeaders = new ArrayList<>();

        Matcher em = entryPattern.matcher(text);
        while (em.find()) {
            String title = em.group(2).trim();
            if (title.toUpperCase().contains("STREAM") || title.toUpperCase().contains("STREAMS")) {
                currentStream = normalizeStreamName(title);
                continue;
            }
            startIndices.add(em.start());
            sectionNumbers.add(em.group(1).trim());
            courseHeaders.add(title);
        }

        if (startIndices.isEmpty()) {
            Pattern ccPattern = Pattern.compile("(?i)(?:^|\\r?\\n)\\s*(?:([^\r\n]+)\\r?\\n)?\\s*\\(?\\s*course\\s*code\\s*[-:]\\s*([0-9]{3}[A-Z]?)");
            Matcher ccm = ccPattern.matcher(text);
            while (ccm.find()) {
                startIndices.add(ccm.start());
                sectionNumbers.add("");
                courseHeaders.add(ccm.group(1) != null ? ccm.group(1).trim() : "");
            }
        }

        if (startIndices.isEmpty() && Pattern.compile("(?i)course\\s*code\\s*[-:]").matcher(text).find()) {
            startIndices.add(0);
            sectionNumbers.add("");
            courseHeaders.add("");
        }

        Pattern codePattern = Pattern.compile("(?i)(?:\\(?\\s*course\\s*code\\s*[:\\-–—.]*\\s*|\\bcode\\s*[:\\-–—.]*\\s*)\\s*([0-9]{3})\\b");
        Pattern intakePattern = Pattern.compile("(?i)(?:\\(?\\s*(?:proposed\\s*intake|total\\s*intake|intake)\\s*[-:–—]\\s*)([0-9]+)");
        Pattern eligPattern = Pattern.compile("(?is)minimum\\s+eligibility\\s+requirements\\s*(?:for\\s+admission\\s*)?[:\\-–—]?\\s*(.+?)(?=(?:[•*§\\-]?\\s*(?:degree\\s*programme|degree\\s*program|available\\s*universit|duration)|\\b2\\.\\d+(?:\\.\\d+)+|\\Z))");
        Pattern degreePattern = Pattern.compile("(?is)(?:[•*§\\-]?\\s*)?degree\\s+programm?e?\\s*[:\\-–—]?\\s*(.+?)(?=(?:[•*§\\-]?\\s*(?:available\\s*universit|duration|minimum\\s*eligibility)|\\b2\\.\\d+(?:\\.\\d+)+|\\Z))");
        Pattern uniPattern = Pattern.compile("(?is)(?:[•*§\\-]?\\s*)?available\\s+universit(?:y|ies)\\s*[:\\-–—]?\\s*(.+?)(?=(?:[•*§\\-]?\\s*(?:duration|degree\\s*programme|minimum\\s*eligibility)|\\b2\\.\\d+(?:\\.\\d+)+|\\Z))");
        Pattern durationPattern = Pattern.compile("(?i)(?:[•*§\\-]?\\s*)?duration\\s*[:\\-–—]?\\s*([0-9]+(?:\\.[0-9]+)?\\s*(?:years?|yrs?|months?))");

        List<String> knownUnis = new ArrayList<>();
        knownUnis.addAll(getDynamicUniversities());
        knownUnis.addAll(KNOWN_UNIVERSITIES);
        knownUnis = knownUnis.stream().filter(u -> u != null && !u.isBlank()).distinct().sorted((a, b) -> Integer.compare(b.length(), a.length())).toList();

        if (isSection2_1(text) && startIndices.isEmpty()) {
            return extractSection2_1CoursesAndUniCodes(text);
        }

        // Check if page is a "Names of the universities and the degree programmes..." continuation page
        boolean isUniDegreeContinuation = Pattern.compile("(?i)names\\s+of\\s+the\\s+universities").matcher(text).find()
                || (text.toUpperCase().contains("BACHELOR") && !text.toUpperCase().contains("COURSE CODE") && !Pattern.compile("(?m)^\\s*2\\.\\d+\\.\\d+").matcher(text).find());

        if (isUniDegreeContinuation && startIndices.isEmpty()) {
            Map<String, List<String>> uniMap = parseUniversitiesAndDegrees(text, knownUnis);
            for (Map.Entry<String, List<String>> entry : uniMap.entrySet()) {
                String uName = entry.getKey();
                List<String> degs = entry.getValue();
                if (degs.isEmpty()) continue;

                Map<String, List<String>> courseToDegrees = new LinkedHashMap<>();
                for (String deg : degs) {
                    String dLower = deg.toLowerCase();
                    if (dLower.contains("commerce")) {
                        courseToDegrees.computeIfAbsent("Commerce", k -> new ArrayList<>()).add(deg);
                    } else if (dLower.contains("real estate")) {
                        courseToDegrees.computeIfAbsent("Real Estate Management and Valuation", k -> new ArrayList<>()).add(deg);
                    } else if (dLower.contains("public policy")) {
                        courseToDegrees.computeIfAbsent("Management and Public Policy", k -> new ArrayList<>()).add(deg);
                    } else {
                        courseToDegrees.computeIfAbsent("Management", k -> new ArrayList<>()).add(deg);
                    }
                }

                for (Map.Entry<String, List<String>> cEntry : courseToDegrees.entrySet()) {
                    String cName = cEntry.getKey();
                    List<String> cDegs = cEntry.getValue();
                    String cCode = "016";

                    String bulleted = cDegs.stream().map(d -> "• " + d).collect(Collectors.joining("\n"));
                    String uCode = deriveUniCode(cCode, uName);

                    Map<String, Object> uniItem = new LinkedHashMap<>();
                    uniItem.put("moduleType", "UNIVERSITY_COURSE");
                    uniItem.put("courseName", cName);
                    uniItem.put("universityName", uName);
                    uniItem.put("intake", 0);
                    uniItem.put("degreeProgram", bulleted);
                    uniItem.put("duration", "04 years");
                    uniItem.put("aptitudeTest", false);
                    uniItem.put("streamName", "Commerce");
                    uniItem.put("code", uCode);
                    list.add(uniItem);
                }
            }
            return list;
        }

        for (int i = 0; i < startIndices.size(); i++) {
            int start = startIndices.get(i);
            int end = (i + 1 < startIndices.size()) ? startIndices.get(i + 1) : text.length();
            String block = text.substring(start, end).trim();

            String secNum = sectionNumbers.get(i);
            String courseName = courseHeaders.get(i);

            String blockStream = currentStream;
            if (secNum.startsWith("2.2.1")) blockStream = "Arts";
            else if (secNum.startsWith("2.2.2")) blockStream = "Commerce";
            else if (secNum.startsWith("2.2.3")) blockStream = "Biological Science";
            else if (secNum.startsWith("2.2.4")) {
                if (courseName.toLowerCase().contains("engineering") || courseName.toLowerCase().contains("technology") || courseName.toLowerCase().contains("textile")) {
                    blockStream = "Engineering Technology";
                } else {
                    blockStream = "Physical Science";
                }
            } else if (secNum.startsWith("2.2.5")) blockStream = "Engineering Technology";
            else if (secNum.startsWith("2.2.6")) blockStream = "Biosystems Technology";
            else if (secNum.startsWith("2.2.7")) blockStream = "Indigenous Medicine";

            // Extract Course Code
            String courseCode = "";
            Matcher cm = codePattern.matcher(block);
            if (cm.find()) {
                courseCode = cm.group(1).trim().toUpperCase();
            }

            // Extract Proposed Intake
            int proposedIntake = 0;
            Matcher im = intakePattern.matcher(block);
            if (im.find()) {
                proposedIntake = parseSeatCount(im.group(1));
            }

            // Extract Minimum Eligibility Requirements
            String minimumEligibility = "";
            Matcher ematch = eligPattern.matcher(block);
            if (ematch.find()) {
                minimumEligibility = cleanFieldText(ematch.group(1));
            }

            // Extract Degree Programme
            String degreeProgramme = "";
            Matcher dm = degreePattern.matcher(block);
            if (dm.find()) {
                degreeProgramme = cleanFieldText(dm.group(1));
            }

            // Extract Available Universities and Degree Programmes
            Map<String, List<String>> blockUniDegrees = parseUniversitiesAndDegrees(block, knownUnis);
            List<String> unis = new ArrayList<>(blockUniDegrees.keySet());

            if (unis.isEmpty()) {
                Matcher um = uniPattern.matcher(block);
                if (um.find()) {
                    String rawUniText = um.group(1).trim();
                    String[] candidateLines = rawUniText.split("[\\r\\n,;]+");
                    for (String cand : candidateLines) {
                        String cleanedU = cleanFieldText(cand);
                        if (cleanedU.isBlank()) continue;
                        boolean matched = false;
                        for (String ku : knownUnis) {
                            if (cleanedU.toUpperCase().contains(ku.toUpperCase()) || ku.toUpperCase().contains(cleanedU.toUpperCase())) {
                                // Prefer title-cased or cleaned text from page
                                String bestName = cleanedU.length() >= ku.length() ? cleanedU : ku;
                                if (!unis.contains(bestName)) unis.add(bestName);
                                matched = true;
                                break;
                            }
                        }
                        if (!matched && looksLikeUniversity(cleanedU)) {
                            if (!unis.contains(cleanedU)) unis.add(cleanedU);
                        }
                    }
                }
            }

            if (unis.isEmpty()) {
                for (String ku : knownUnis) {
                    if (block.toUpperCase().contains(ku.toUpperCase())) {
                        if (!unis.contains(ku)) unis.add(ku);
                    }
                }
            }

            // Extract Duration
            String duration = "";
            Matcher durM = durationPattern.matcher(block);
            if (durM.find()) {
                duration = cleanFieldText(durM.group(1));
            } else {
                Matcher numDur = Pattern.compile("(?i)duration\\s*[:\\-–—]\\s*([0-9]+)").matcher(block);
                if (numDur.find()) {
                    duration = String.format("%02d years", Integer.parseInt(numDur.group(1)));
                }
            }

            // Aptitude test boolean
            boolean aptitudeTest = Pattern.compile("(?i)\\b(?:aptitude\\s*test|practical\\s*test|aptitude)\\b").matcher(block).find();

            // Refine Course Name (strip any inline Course Code or Intake tags from header title)
            courseName = courseName.replaceAll("(?i)\\(?\\s*course\\s*code\\s*[:\\-–—.]*\\s*[0-9]{3}[A-Z]?\\s*\\)?", "").trim();
            courseName = courseName.replaceAll("(?i)\\(?\\s*(?:proposed\\s*intake|total\\s*intake|intake)\\s*[:\\-–—.]*\\s*[0-9]+\\s*\\)?", "").trim();

            if (courseName.isBlank() || courseName.matches("^2\\.\\d+.*$") || courseName.matches("^[0-9.]+$") || courseName.equalsIgnoreCase("STREAM") || courseName.equalsIgnoreCase("STREAMS")) {
                Matcher beforeCC = Pattern.compile("(?im)^\\s*(?:2\\.\\d+(?:\\.\\d+)*\\s*)?([A-Za-z][A-Za-z0-9 &\\(\\)/\\-,]+?)\\s*(?=\\r?\\n\\s*\\(?\\s*course\\s*code)").matcher(block);
                if (beforeCC.find()) {
                    courseName = beforeCC.group(1).trim();
                } else {
                    for (String rawL : block.split("\\r?\\n")) {
                        String cl = rawL.trim();
                        if (!cl.isBlank() && !cl.matches("^2\\.\\d+.*$") && !cl.matches("^[0-9.]+$")
                                && !cl.toLowerCase().startsWith("course code")
                                && !cl.toLowerCase().startsWith("proposed intake")
                                && !cl.toLowerCase().startsWith("minimum eligibility")
                                && !cl.toUpperCase().contains("STREAM")) {
                            courseName = cl.replaceAll("^[•*§\\-\\d.\\s]+", "").trim();
                            break;
                        }
                    }
                }
            }
            courseName = cleanFieldText(courseName);

            // Refine Course Code - must strictly be a 3-digit numeric code (001 - 999)
            if (courseCode.isBlank() || !courseCode.matches("^[0-9]{3}$")) {
                String std = lookupStandardCourseCode(courseName);
                if (std != null) {
                    courseCode = std;
                } else {
                    Matcher genericDigits = Pattern.compile("\\b([0-9]{3})\\b").matcher(block.substring(0, Math.min(250, block.length())));
                    if (genericDigits.find()) {
                        courseCode = genericDigits.group(1);
                    } else {
                        int num = Math.abs(courseName.hashCode() % 900) + 100;
                        courseCode = String.format("%03d", num);
                    }
                }
            }

            // 1. Create COURSE staging item
            String cKey = courseCode.toUpperCase() + "|||" + courseName.toUpperCase();
            if (!seenCourses.contains(cKey)) {
                seenCourses.add(cKey);
                Map<String, Object> courseItem = new LinkedHashMap<>();
                courseItem.put("moduleType", "COURSE");
                courseItem.put("code", courseCode);
                courseItem.put("name", courseName);
                courseItem.put("streamName", blockStream);
                courseItem.put("totalIntake", proposedIntake);
                courseItem.put("minimumEligibility", minimumEligibility);
                if (!degreeProgramme.isBlank()) {
                    courseItem.put("degreeTitle", degreeProgramme);
                } else if (!blockUniDegrees.isEmpty()) {
                    List<String> allUniqueDegrees = blockUniDegrees.values().stream()
                            .flatMap(List::stream)
                            .distinct()
                            .toList();
                    if (!allUniqueDegrees.isEmpty()) {
                        courseItem.put("degreeTitle", allUniqueDegrees.stream().map(d -> "• " + d).collect(Collectors.joining("\n")));
                    }
                }
                Double durYears = parseDurationYears(duration);
                if (durYears != null) {
                    courseItem.put("durationYears", durYears);
                }
                list.add(courseItem);
            }

            // 2. Create UNI_CODE staging items
            if (unis.isEmpty()) {
                unis.add("");
            }
            for (String uName : unis) {
                if (uName.isBlank()) continue;
                String uKey = courseCode.toUpperCase() + "|||" + uName.toUpperCase();
                if (!seenUniCodes.contains(uKey)) {
                    seenUniCodes.add(uKey);
                    Map<String, Object> uniItem = new LinkedHashMap<>();
                    uniItem.put("moduleType", "UNIVERSITY_COURSE");
                    uniItem.put("courseName", courseName);
                    uniItem.put("universityName", uName);
                    uniItem.put("intake", proposedIntake);

                    List<String> uDegs = blockUniDegrees.get(uName);
                    String uDegreeProgram = (uDegs != null && !uDegs.isEmpty())
                            ? uDegs.stream().map(d -> "• " + d).collect(Collectors.joining("\n"))
                            : degreeProgramme;

                    uniItem.put("degreeProgram", uDegreeProgram);
                    uniItem.put("duration", duration.isBlank() ? "04 years" : duration);
                    uniItem.put("aptitudeTest", aptitudeTest);
                    uniItem.put("streamName", blockStream);

                    String uCode = findUniCode(courseName, uName);
                    if (uCode == null || uCode.isBlank() || !uCode.matches("^[0-9]{3}[A-Z]+[0-9]*$")) {
                        uCode = deriveUniCode(courseCode, uName);
                    }
                    uniItem.put("code", uCode);
                    list.add(uniItem);
                }
            }
        }

        return list;
    }

    public static boolean isAnnexBContent(String content) {
        if (content == null || content.isBlank()) return false;
        String lower = content.toLowerCase();
        return lower.contains("distribution of the total number of places proposed for university admission")
                || lower.contains("places proposed for university admission")
                || lower.contains("distribution of the total number of places")
                || lower.contains("distribution of places proposed")
                || ((lower.contains("annex (b)") || lower.contains("annex b")) && (lower.contains("proposed for university admission") || lower.contains("places proposed")));
    }

    public static String normalizeUniversityName(String raw) {
        return toProperUniversityName(raw);
    }

    public static String toProperUniversityName(String name) {
        if (name == null || name.isBlank()) return "";
        String upper = name.replaceAll("\\s+", " ").trim().toUpperCase();
        if (upper.contains("UCSC") || upper.contains("COLOMBO SCHOOL OF COMPUTING")) return "University of Colombo School of Computing";
        if (upper.contains("SRIPALEE")) return "Sripalee Campus, University of Colombo";
        if (upper.contains("TRINCOMALEE")) return "Trincomalee Campus, Eastern University, Sri Lanka";
        if (upper.contains("SWAMY") || upper.contains("VIPULANANDA")) return "Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka";
        if (upper.contains("INDIGENOUS MEDICINE") && !upper.contains("GAMPAHA") && !upper.contains("WICKRAMARACHCHI")) return "Institute of Indigenous Medicine";
        if (upper.contains("GAMPAHA") || upper.contains("WICKRAMARACHCHI")) return "Gampaha Wickramarachchi University of Indigenous Medicine";
        if (upper.contains("COLOMBO")) return "University of Colombo";
        if (upper.contains("PERADENIYA")) return "University of Peradeniya";
        if (upper.contains("JAYEWARDEN")) return "University of Sri Jayewardenepura";
        if (upper.contains("KELANIYA")) return "University of Kelaniya";
        if (upper.contains("MORATUWA")) return "University of Moratuwa";
        if (upper.contains("JAFFNA")) return "University of Jaffna";
        if (upper.contains("RUHUNA")) return "University of Ruhuna";
        if (upper.contains("SOUTH EASTERN") || upper.contains("SEUSL")) return "South Eastern University of Sri Lanka";
        if (upper.contains("EASTERN")) return "Eastern University, Sri Lanka";
        if (upper.contains("RAJARATA") || upper.contains("RUSL")) return "Rajarata University of Sri Lanka";
        if (upper.contains("WAYAMBA") || upper.contains("WUSL")) return "Wayamba University of Sri Lanka";
        if (upper.contains("SABARAGAMUWA") || upper.contains("SUSL")) return "Sabaragamuwa University of Sri Lanka";
        if (upper.contains("UVA") || upper.contains("WELLASSA") || upper.contains("UWU")) return "Uva Wellassa University of Sri Lanka";
        if (upper.contains("VISUAL") || upper.contains("PERFORMING") || upper.contains("UVPA")) return "University of the Visual & Performing Arts";
        if (upper.contains("VAVUNIYA")) return "University of Vavuniya, Sri Lanka";
        if (upper.contains("OPEN UNIVERSITY")) return "Open University of Sri Lanka";
        return name.trim();
    }

    public List<Map<String, Object>> extractAnnexBUniversityIntakes(String text) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (text == null || text.isBlank()) return list;

        Set<String> seen = new HashSet<>();
        List<String> allUnis = new ArrayList<>();
        allUnis.addAll(getDynamicUniversities());
        allUnis.addAll(KNOWN_UNIVERSITIES);
        allUnis = allUnis.stream()
                .filter(u -> u != null && !u.isBlank())
                .distinct()
                .sorted((a, b) -> Integer.compare(b.length(), a.length()))
                .toList();

        String leftUni = "";
        String rightUni = "";

        Pattern twoPairPattern = Pattern.compile("(?i)^([A-Za-z0-9 &(),/\\.\\-]+?)\\s+(\\d{1,5})\\s+([A-Za-z0-9 &(),/\\.\\-]+?)\\s+(\\d{1,5})$");
        Pattern singlePairPattern = Pattern.compile("(?i)^([A-Za-z0-9 &(),/\\.\\-]+?)\\s+(\\d{1,5})$");

        for (String rawLine : text.split("\\r?\\n")) {
            String line = rawLine.replaceAll("\\s+", " ").trim();
            if (line.isBlank() || line.startsWith("===")) {
                leftUni = "";
                rightUni = "";
                continue;
            }

            // Skip page headers, titles, footers
            if (line.matches("(?i)^(?:Annex\\s*[()\\[\\]]?b[()\\[\\]]?|Distribution of the total number|Academic Year|UNIVERSITY GRANTS COMMISSION).*")) {
                continue;
            }

            // Detect University headers in this line
            List<int[]> foundUniSpans = new ArrayList<>();
            List<String> foundUniNames = new ArrayList<>();
            String tempLine = line;

            for (String u : allUnis) {
                int idx = tempLine.toLowerCase().indexOf(u.toLowerCase());
                if (idx != -1) {
                    foundUniSpans.add(new int[]{idx, u.length()});
                    foundUniNames.add(u);
                    tempLine = tempLine.substring(0, idx) + " ".repeat(u.length()) + tempLine.substring(idx + u.length());
                }
            }

            if (!foundUniNames.isEmpty()) {
                List<Integer> order = new ArrayList<>();
                for (int i = 0; i < foundUniSpans.size(); i++) order.add(i);
                order.sort(Comparator.comparingInt(i -> foundUniSpans.get(i)[0]));

                if (order.size() >= 2) {
                    leftUni = normalizeUniversityName(foundUniNames.get(order.get(0)));
                    rightUni = normalizeUniversityName(foundUniNames.get(order.get(1)));
                } else {
                    String uName = normalizeUniversityName(foundUniNames.get(order.get(0)));
                    int idx = foundUniSpans.get(order.get(0))[0];
                    if (idx < 28) {
                        leftUni = uName;
                    } else {
                        rightUni = uName;
                    }
                }
            }

            // Strip university names, "Course of Study No.", and "Total \d+" from line
            String cleanedLine = line;
            for (String u : foundUniNames) {
                cleanedLine = cleanedLine.replaceAll("(?i)" + Pattern.quote(u), " ");
            }
            cleanedLine = cleanedLine.replaceAll("(?i)Course of Study\\s+No\\.?", " ")
                    .replaceAll("(?i)\\bTotal\\s+\\d+\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();

            if (cleanedLine.isBlank()) continue;

            // Pattern 1: Two course-intake pairs
            Matcher m2 = twoPairPattern.matcher(cleanedLine);
            if (m2.find()) {
                String c1 = cleanFieldText(m2.group(1));
                int i1 = parseSeatCount(m2.group(2));
                String c2 = cleanFieldText(m2.group(3));
                int i2 = parseSeatCount(m2.group(4));

                if (!leftUni.isBlank() && c1.length() > 2 && !c1.equalsIgnoreCase("Total")) {
                    addAnnexBItem(list, seen, leftUni, c1, i1);
                }
                if (!rightUni.isBlank() && c2.length() > 2 && !c2.equalsIgnoreCase("Total")) {
                    addAnnexBItem(list, seen, rightUni, c2, i2);
                }
                continue;
            }

            // Pattern 2: Single course-intake pair
            Matcher m1 = singlePairPattern.matcher(cleanedLine);
            if (m1.find()) {
                String c = cleanFieldText(m1.group(1));
                int i = parseSeatCount(m1.group(2));
                if (c.length() > 2 && !c.equalsIgnoreCase("Total")) {
                    int origIdx = line.indexOf(c);
                    String uni = leftUni;
                    if (origIdx >= 28 && !rightUni.isBlank()) {
                        uni = rightUni;
                    } else if (leftUni.isBlank() && !rightUni.isBlank()) {
                        uni = rightUni;
                    }
                    if (!uni.isBlank()) {
                        addAnnexBItem(list, seen, uni, c, i);
                    }
                }
            }
        }

        return list;
    }

    private void addAnnexBItem(List<Map<String, Object>> list, Set<String> seen, String university, String course, int intake) {
        String key = university.toUpperCase() + "|||" + course.toUpperCase();
        if (seen.contains(key)) return;
        seen.add(key);

        Map<String, Object> item = new LinkedHashMap<>();
        item.put("moduleType", "UNIVERSITY_COURSE");
        item.put("universityName", university);
        item.put("courseName", course);
        item.put("intake", intake);

        String cCode = findCourseCode(course);
        String uCode = findUniCode(course, university);
        if (uCode == null || uCode.isBlank()) {
            uCode = deriveUniCode(cCode, university);
        }
        item.put("code", uCode);
        list.add(item);
    }

    public static String lookupStandardCourseCode(String courseName) {
        if (courseName == null || courseName.isBlank()) return null;
        String upper = courseName.toUpperCase().trim();

        // Exact / prefix matching for official UGC courses
        if (upper.equals("ARTS") || upper.startsWith("ARTS (") || upper.equals("ARTS STREAM")) {
            if (upper.contains("SP") || upper.contains("SRIPALEE")) {
                if (upper.contains("PERFORMING")) return "041";
                return "020";
            }
            if (upper.contains("SAB") || upper.contains("SABARAGAMUWA")) return "021";
            return "019";
        }
        if (upper.contains("COMMUNICATION STUDIES")) return "029";
        if (upper.contains("PEACE AND CONFLICT") || upper.contains("PEACE & CONFLICT")) return "031";
        if (upper.contains("ISLAMIC STUDIES")) return "063";
        if (upper.contains("ARABIC LANGUAGE")) return "084";
        if (upper.contains("TEACHING ENGLISH") || upper.contains("TESL")) return "105";
        if (upper.contains("SOCIAL WORK")) return "112";
        if (upper.contains("ARTS - INFORMATION") || upper.contains("ARTS-INFORMATION") || upper.contains("ARTS (IT)") || upper.contains("INFORMATION TECHNOLOGY (ARTS)")) return "128";
        if (upper.contains("MUSIC")) return "068";
        if (upper.contains("DANCE")) return "069";
        if (upper.contains("DRAMA")) return "071";
        if (upper.contains("VISUAL ARTS")) return "085";

        // Commerce & Management
        if (upper.contains("BUSINESS INFORMATION SYSTEMS") || upper.contains("(BIS)")) return "077";
        if (upper.contains("MANAGEMENT AND PUBLIC POLICY") || upper.contains("PUBLIC POLICY")) return "028";
        if (upper.contains("REAL ESTATE")) return "017";
        if (upper.contains("COMMERCE")) return "018";
        if (upper.contains("MANAGEMENT AND INFORMATION TECHNOLOGY") || upper.contains("(MIT)")) {
            if (upper.contains("SEUSL") || upper.contains("SOUTH EAST")) return "079";
            return "027";
        }
        if (upper.contains("BUSINESS SCIENCE")) return "109";
        if (upper.contains("HOSPITALITY") && upper.contains("EVENTS")) return "090";
        if (upper.contains("TOURISM") || upper.contains("HOSPITALITY")) return "092";
        if (upper.contains("MANAGEMENT STUDIES") && (upper.contains("TV") || upper.contains("TRINCOMALEE") || upper.contains("VAVUNIYA"))) return "022";
        if (upper.contains("MANAGEMENT") || upper.contains("BUSINESS ADMINISTRATION") || upper.contains("BUSINESS STUDIES")) return "016";

        // Biological Science / Medicine / Health
        if (upper.startsWith("MEDICINE")) return "001";
        if (upper.startsWith("DENTAL")) return "002";
        if (upper.startsWith("VETERINARY")) return "003";
        if (upper.contains("FOOD SCIENCE & NUTRITION") || upper.contains("FOOD SCIENCE AND NUTRITION")) return "005";
        if (upper.contains("APPLIED SCIENCES (BIOLOGICAL") || upper.contains("APPLIED SCIENCE (BIOLOGICAL")) return "007";
        if (upper.startsWith("AGRICULTUR") || upper.equals("AGRICULTURE")) return "004";
        if (upper.startsWith("BIOLOGICAL SCIENCE") || upper.equals("BIOLOGICAL SCIENCES")) return "006";
        if (upper.contains("NURSING")) return "037";
        if (upper.contains("PHARMACY")) return "051";
        if (upper.contains("MEDICAL LABORATORY")) return "052";
        if (upper.contains("RADIOGRAPHY")) return "053";
        if (upper.contains("PHYSIOTHERAPY")) return "054";
        if (upper.contains("ENVIRONMENTAL CONSERVATION")) return "055";
        if (upper.contains("BIOCHEMISTRY") || upper.contains("MOLECULAR")) return "058";
        if (upper.contains("SPEECH") && upper.contains("HEARING")) return "083";
        if (upper.contains("OPTOMETRY")) return "116";
        if (upper.contains("URBAN BIORESOURCES") || upper.contains("URBAN BIO RESOURCES")) return "130";
        if (upper.contains("AQUATIC BIORESOURCES")) return "129";
        if (upper.contains("AQUATIC RESOURCES")) return "088";
        if (upper.contains("FISHERIES & MARINE") || upper.contains("FISHERIES AND MARINE")) return "062";
        if (upper.contains("ANIMAL SCIENCE & FISHERIES")) return "086";
        if (upper.contains("ANIMAL PRODUCTION")) return "067";
        if (upper.contains("FOOD SCIENCE & TECHNOLOGY") || upper.contains("FOOD SCIENCE AND TECHNOLOGY")) return "035";
        if (upper.contains("FOOD PRODUCTION & TECHNOLOGY") || upper.contains("FOOD PRODUCTION AND TECHNOLOGY")) return "087";
        if (upper.contains("FOOD BUSINESS")) return "107";
        if (upper.contains("HEALTH PROMOTION")) return "050";

        // Physical Science / Engineering / IT
        if (upper.contains("APPLIED SCIENCES (PHYSICAL") || upper.contains("APPLIED SCIENCE (PHYSICAL")) return "015";
        if (upper.contains("ENGINEERING (EM)") || upper.contains("EARTH RESOURCES")) return "009";
        if (upper.contains("TEXTILE") || upper.contains("(TM)") || upper.contains("ENGINEERING (TM)")) return "010";
        if (upper.startsWith("ENGINEERING") && !upper.contains("TECHNOLOGY")) return "008";
        if (upper.startsWith("PHYSICAL SCIENCE") || upper.equals("PHYSICAL SCIENCES")) return "013";
        if (upper.contains("SOFTWARE ENGINEERING")) return "099";
        if (upper.contains("COMPUTER SCIENCE & TECHNOLOGY")) return "065";
        if (upper.contains("COMPUTER SCIENCE")) return "012";
        if (upper.contains("INFORMATION SYSTEMS") && !upper.contains("BUSINESS")) return "096";
        if (upper.contains("INFORMATION TECHNOLOGY (IT)") || upper.equals("INFORMATION TECHNOLOGY")) return "026";
        if (upper.contains("INFORMATION & COMMUNICATION TECHNOLOGY") || upper.contains("INFORMATION COMMUNICATION") || upper.contains("(ICT)")) return "038";
        if (upper.contains("ARCHITECTURE")) return "023";
        if (upper.contains("DESIGN") && !upper.contains("FASHION")) return "024";
        if (upper.contains("FASHION DESIGN")) return "034";
        if (upper.contains("QUANTITY SURVEYING")) return "011";
        if (upper.contains("FACILITIES MANAGEMENT")) return "056";
        if (upper.contains("SURVEYING SCIENCE")) return "014";
        if (upper.contains("URBAN INFORMATICS") || upper.contains("TOWN & COUNTRY") || upper.contains("TOWN AND COUNTRY")) return "030";
        if (upper.contains("TRANSPORT MANAGEMENT") || upper.contains("(TMLE)")) return "057";
        if (upper.contains("INDUSTRIAL STATISTICS & MATHEMATICAL FINANCE") || upper.contains("INDUSTRIAL STATISTICS AND MATHEMATICAL FINANCE")) return "059";
        if (upper.contains("STATISTICS & OPERATIONS RESEARCH") || upper.contains("STATISTICS AND OPERATIONS RESEARCH")) return "060";
        if (upper.contains("FINANCIAL ECONOMICS")) return "131";

        // Technology Stream
        if (upper.contains("ENGINEERING TECHNOLOGY") || upper.contains("(ET)")) return "102";
        if (upper.contains("BIOSYSTEMS TECHNOLOGY") || upper.contains("(BST)")) return "103";

        // Law & Indigenous Medicine
        if (upper.startsWith("LAW")) return "025";
        if (upper.contains("AYURVEDA")) return "032";
        if (upper.contains("UNANI")) return "033";
        if (upper.contains("SIDDHA")) return "036";

        return null;
    }

    private String findCourseCode(String courseName) {
        if (courseName == null || courseName.isBlank()) return "000";
        if (courseRepository != null) {
            try {
                Optional<com.pathwise.backend.entity.Course> opt = courseRepository.findByNameIgnoreCase(courseName.trim());
                if (opt.isPresent() && opt.get().getCode() != null && opt.get().getCode().matches("^[0-9]{3}$")) {
                    return opt.get().getCode();
                }
            } catch (Exception ignored) {}
        }
        String std = lookupStandardCourseCode(courseName);
        if (std != null) return std;
        return String.format("%03d", Math.abs(courseName.hashCode() % 900) + 100);
    }
}
