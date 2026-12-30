package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.EligibilityResultDto;
import com.pathwise.backend.entity.AlResult;
import com.pathwise.backend.entity.Course;
import com.pathwise.backend.entity.Cutoff;
import com.pathwise.backend.entity.OlRequirement;
import com.pathwise.backend.entity.UniCode;
import com.pathwise.backend.repository.CourseRepository;
import com.pathwise.backend.repository.CutoffRepository;
import com.pathwise.backend.repository.OlRequirementRepository;
import com.pathwise.backend.repository.UniCodeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class EligibilityEngineServiceImpl implements EligibilityEngineService {

    private static final BigDecimal HIGH_CHANCE_THRESHOLD = new BigDecimal("0.0500");
    private static final int MAX_UGC_ATTEMPTS = 3;

    private final UniCodeRepository uniCodeRepository;
    private final CutoffRepository cutoffRepository;
    private final CourseRepository courseRepository;
    private final OlRequirementRepository olRequirementRepository;

    @Override
    @Transactional(readOnly = true)
    public EligibilityResultDto evaluateEligibility(AlResult result) {
        if (result == null) {
            return EligibilityResultDto.builder()
                    .isEligible(false)
                    .ineligibilityReason("No A/L results provided.")
                    .build();
        }

        String rawDistrict = result.getDistrict() != null ? result.getDistrict().trim() : "";
        String normalizedDistrict = rawDistrict.toUpperCase(Locale.ROOT);

        int attempt = result.getAttemptNumber() != null ? result.getAttemptNumber() : 1;
        boolean attemptExceeded = attempt > MAX_UGC_ATTEMPTS;

        boolean hasFailedAl = isGradeF(result.getSubject1Grade())
                || isGradeF(result.getSubject2Grade())
                || isGradeF(result.getSubject3Grade());

        // CGT is stored for the student only. It never affects PathWise matches.
        BigDecimal studentZ = result.getZScore();

        String academicYear = AdmissionsCycle.YEAR;
        List<Cutoff> allCutoffs = cutoffRepository.findAllByOrderByAcademicYearDescUniCodeAsc();
        boolean invalidArts = ArtsSubjects.isArts(result.getStream()) && !ArtsSubjects.valid(new HashSet<>(List.of(
                subjectKey(result.getSubject1()), subjectKey(result.getSubject2()), subjectKey(result.getSubject3()))));
        boolean complete = completeSubjects(result);
        boolean incomplete = invalidArts || !complete ||
                result.getZScore() == null || rawDistrict.isBlank();

        // Map cutoffs by uni_code for fast lookup
        Map<String, Cutoff> cutoffsByUniCode = new HashMap<>();
        for (Cutoff c : allCutoffs) {
            if (AdmissionsCycle.matches(c.getAcademicYear()) && c.getUniCode() != null) {
                cutoffsByUniCode.putIfAbsent(c.getUniCode().trim().toUpperCase(Locale.ROOT), c);
            }
        }

        // Map course metadata by ID, 3-digit Code, and normalized name
        List<Course> allCourses = courseRepository.findAll();
        Map<UUID, Course> courseById = new HashMap<>();
        Map<String, Course> courseByCode = new HashMap<>();
        Map<String, Course> courseByName = new HashMap<>();
        for (Course crs : allCourses) {
            if (crs.getId() != null) {
                courseById.put(crs.getId(), crs);
            }
            if (crs.getCode() != null) {
                courseByCode.putIfAbsent(crs.getCode().trim().toUpperCase(Locale.ROOT), crs);
            }
            if (crs.getName() != null) {
                courseByName.putIfAbsent(normalizeKey(crs.getName()), crs);
            }
        }

        // Map O/L requirements by course name, course code, and individual uni_codes
        List<OlRequirement> allOlReqs = olRequirementRepository.findAll();
        Map<String, OlRequirement> olReqsByCourse = new HashMap<>();
        Map<String, OlRequirement> olReqsByUniCode = new HashMap<>();
        for (OlRequirement ol : allOlReqs) {
            if (ol.getCourseOfStudy() != null) {
                olReqsByCourse.putIfAbsent(normalizeKey(ol.getCourseOfStudy()), ol);
            }
            if (ol.getUniCodes() != null) {
                String[] tokens = ol.getUniCodes().split("[/,\\s]+");
                for (String t : tokens) {
                    if (!t.isBlank()) {
                        olReqsByUniCode.putIfAbsent(t.trim().toUpperCase(Locale.ROOT), ol);
                        String cCode = extractCourseCode(t.trim());
                        if (!cCode.isBlank()) {
                            olReqsByUniCode.putIfAbsent(cCode.toUpperCase(Locale.ROOT), ol);
                        }
                    }
                }
            }
        }

        List<UniCode> allUniCodes = uniCodeRepository.findAll();
        List<EligibilityResultDto.MatchedUniCodeDto> matchedList = new ArrayList<>();

        int highChance = 0;
        int targetChance = 0;
        int reachChance = 0;

        Map<String, Integer> grades = new HashMap<>();
        addAlGrade(grades, result.getSubject1(), result.getSubject1Grade());
        addAlGrade(grades, result.getSubject2(), result.getSubject2Grade());
        addAlGrade(grades, result.getSubject3(), result.getSubject3Grade());

        boolean reviewStream = needsStreamReview(result.getStream(), grades.keySet());
        Map<String, Integer> bestGrades = new HashMap<>(grades);
        bestGrades.replaceAll((subject, grade) -> gradeValue("A"));

        for (UniCode uc : allUniCodes) {
            String uCode = uc.getCode() != null ? uc.getCode().trim() : "";
            String courseName = uc.getCourseName() != null ? uc.getCourseName().trim() : "";
            String uniName = uc.getUniversityName() != null ? uc.getUniversityName().trim() : "";
            String courseCodePrefix = extractCourseCode(uCode);

            // Find cutoff for this uni_code and district
            Cutoff cutoff = cutoffsByUniCode.get(uCode.toUpperCase(Locale.ROOT));
            BigDecimal cutoffValue = null;
            if (cutoff != null) {
                cutoffValue = cutoff.getDistrictCutoff(normalizedDistrict);
            }

            // Cross-reference course metadata: ID -> Code -> Name
            Course courseMeta = null;
            if (uc.getCourseId() != null) {
                courseMeta = courseById.get(uc.getCourseId());
            }
            if (courseMeta == null && !courseCodePrefix.isBlank()) {
                courseMeta = courseByCode.get(courseCodePrefix.toUpperCase(Locale.ROOT));
            }
            if (courseMeta == null) {
                courseMeta = courseByName.get(normalizeKey(courseName));
            }

            String minimumEligibility = courseMeta != null && courseMeta.getMinimumEligibility() != null ? courseMeta.getMinimumEligibility() : "";

            // Enforce published course-specific A/L grade minima independently of Z-score.
            AlGradeCheck alGradeCheck = checkCourseAlGrades(result, courseCodePrefix, grades);
            // Keep grade failures visible. Hide a programme only if these subjects
            // cannot satisfy its rule at any grade, including cross-stream routes.
            if (complete && alGradeCheck.failure() != null
                    && checkCourseAlGrades(result, courseCodePrefix, bestGrades).failure() != null) {
                continue;
            }

            // Check O/L requirements
            OlRequirement olReq = olReqsByUniCode.get(uCode.toUpperCase(Locale.ROOT));
            if (olReq == null && !courseCodePrefix.isBlank()) {
                olReq = olReqsByUniCode.get(courseCodePrefix.toUpperCase(Locale.ROOT));
            }
            if (olReq == null) {
                olReq = olReqsByCourse.get(normalizeKey(courseName));
            }
            if (olReq == null && courseMeta != null) {
                if (courseMeta.getCode() != null) {
                    olReq = olReqsByUniCode.get(courseMeta.getCode().trim().toUpperCase(Locale.ROOT));
                }
                if (olReq == null && courseMeta.getName() != null) {
                    olReq = olReqsByCourse.get(normalizeKey(courseMeta.getName()));
                }
            }
            // A partial name (e.g. Management vs Project Management) is not proof of a shared O/L rule.
            OlCheck ol = new OlCheck();
            // Alternative pathways must not be overridden by flattened import rows.
            if (Set.of("023","024","097").contains(courseCodePrefix)) {
                ol.check("English", result.getOlEnglish(), "S");
                if (grades.getOrDefault("MATHEMATICS",0) < 1) ol.check("Maths", result.getOlMathematics(), "C");
                if ("024".equals(courseCodePrefix)) ol.check("Science", result.getOlScience(), "C");
            } else if ("025".equals(courseCodePrefix)) {
                ol.check("English", result.getOlEnglish(), "C");
                ol.check("Sinhala/Tamil", result.getOlLanguage(), "C");
            } else if ("098".equals(courseCodePrefix)) {
                // Translation Studies: A/L English is an alternative to the O/L pair (PDF p.107).
                if (!hasEnglishPass(result)) {
                    ol.check("English", result.getOlEnglish(), "B");
                    ol.check("Sinhala/Tamil", result.getOlLanguage(), "B");
                }
            } else if (olReq != null) {
                ol.check("Maths", result.getOlMathematics(), olReq.getMathematics());
                ol.check("English", result.getOlEnglish(), olReq.getEnglish());
                ol.check("Science", result.getOlScience(), olReq.getScience());
                ol.check("Sinhala", result.getOlLanguage(), olReq.getSinhalaLanguage());
                ol.check("Tamil", result.getOlLanguage(), olReq.getTamilLanguage());
            }
            // Apply handbook minima even when the imported O/L row is absent.
            // Keep stronger catalogue requirements, without duplicating identical checks.
            if (Set.of("037","051","052","053","054","083").contains(courseCodePrefix))
                ol.check("English", result.getOlEnglish(), "S");
            if (Set.of("034","038","075","091","095","096","110","132","136").contains(courseCodePrefix))
                ol.check("English", result.getOlEnglish(), "C");
            if (Set.of("034","038","075","091","096","110","132").contains(courseCodePrefix))
                ol.check("Maths", result.getOlMathematics(), "C");
            if ("034".equals(courseCodePrefix)) ol.check("Science", result.getOlScience(), "C");
            if (Set.of("020","041").contains(courseCodePrefix)) ol.check("English", result.getOlEnglish(), "S");
            if ("029".equals(courseCodePrefix)) ol.check("English", result.getOlEnglish(), "C");
            if ("128".equals(courseCodePrefix)) ol.check("Maths", result.getOlMathematics(), "C");
            if (Set.of("011","027","056","107").contains(courseCodePrefix)) ol.check("English", result.getOlEnglish(), "C");
            if (Set.of("011","030","056","107","109","137").contains(courseCodePrefix)) ol.check("Maths", result.getOlMathematics(), "C");
            if (Set.of("056","107","137").contains(courseCodePrefix)) ol.check("Science", result.getOlScience(), "C");
            if ("011".equals(courseCodePrefix)) ol.check("Science", result.getOlScience(), "S");
            if ("027".equals(courseCodePrefix)) ol.check("Maths", result.getOlMathematics(), "B");
            if ("030".equals(courseCodePrefix)) ol.check("English", result.getOlEnglish(), "B");
            if ("137".equals(courseCodePrefix)) ol.check("English", result.getOlEnglish(), "S");
            boolean olMet = ol.failures.isEmpty() && ol.missing.isEmpty() && ol.unresolved.isEmpty();
            String olSummary = ol.required.isEmpty() ? null : "Need " + String.join(", ", ol.required);

            // Exact cutoff Z-score check: NO +- 0.005 / 0.05 bonus manipulation
            BigDecimal diff = null;
            String chanceCategory = "HIGH_CHANCE";

            if (cutoffValue != null && studentZ != null) {
                diff = studentZ.subtract(cutoffValue).setScale(4, RoundingMode.HALF_UP);
            }

            boolean hasAptitude = Boolean.TRUE.equals(uc.getAptitudeTest())
                    || Set.of("023","024","097","020","041","034","068","069","070","071","072","085","081", "082", "100", "141").contains(courseCodePrefix);

            // Keyword matches alone cannot establish programme eligibility.
            boolean manualRule = !EXPLICIT_CODES.contains(courseCodePrefix) || "137".equals(courseCodePrefix)
                    || reviewStream || alGradeCheck.review();
            boolean nursing = "037".equals(courseCodePrefix);
            // Strict eligibility evaluation
            String eligibilityStatus;
            String ineligibilityNote = null;

            if (attemptExceeded) {
                eligibilityStatus = "NOT_ELIGIBLE";
                ineligibilityNote = "Maximum attempts (3) exceeded";
            } else if (hasFailedAl) {
                eligibilityStatus = "NOT_ELIGIBLE";
                ineligibilityNote = "Minimum 3 'S' passes in G.C.E. (A/L) required";
            } else if (complete && alGradeCheck.failure() != null) {
                eligibilityStatus = "NOT_ELIGIBLE";
                ineligibilityNote = alGradeCheck.failure();
            } else if (!ol.failures.isEmpty()) {
                eligibilityStatus = "NOT_ELIGIBLE";
                ineligibilityNote = String.join("; ", ol.failures);
            } else if (cutoffValue != null && studentZ != null && studentZ.compareTo(cutoffValue) < 0) {
                // Strict Z-score cutoff requirement: Candidate must meet or exceed cutoff
                eligibilityStatus = "NOT_ELIGIBLE";
                ineligibilityNote = String.format("Z-score (%.4f) below cutoff (%.4f)", studentZ.doubleValue(), cutoffValue.doubleValue());
            } else if (manualRule || nursing || incomplete || cutoffValue == null || !olMet || hasAptitude) {
                eligibilityStatus = "NEEDS_REVIEW";
            } else {
                // Non-aptitude degree: Candidate meets minimum eligibility, O/L, and Z-score cutoff!
                eligibilityStatus = "ELIGIBLE";
            }

            if ("NOT_ELIGIBLE".equals(eligibilityStatus)) {
                chanceCategory = "NOT_ELIGIBLE";
                reachChance++;
            } else if ("NEEDS_REVIEW".equals(eligibilityStatus)) {
                chanceCategory = "NEEDS_REVIEW";
            } else if (diff != null && diff.compareTo(HIGH_CHANCE_THRESHOLD) >= 0) {
                highChance++;
            } else {
                chanceCategory = "TARGET_CHANCE";
                targetChance++;
            }

            String duration = uc.getDuration() != null ? uc.getDuration() : (courseMeta != null && courseMeta.getDurationYears() != null ? courseMeta.getDurationYears() + " Years" : "4 Years");
            Integer intake = uc.getIntake() != null ? uc.getIntake() : (courseMeta != null ? courseMeta.getTotalIntake() : null);

            String prereqNote;
            if (ineligibilityNote != null) {
                prereqNote = ineligibilityNote;
            } else if ("NEEDS_REVIEW".equals(eligibilityStatus)) {
                List<String> steps = new ArrayList<>();
                if (reviewStream || alGradeCheck.review()) steps.add("Confirm your stream and subject combination on the results sheet.");
                if ("137".equals(courseCodePrefix)) steps.add("Confirm O/L Sinhala Language and Literature C (UGC p.115).");
                else if (!EXPLICIT_CODES.contains(courseCodePrefix)) steps.add("Confirm programme-specific requirements in the UGC handbook.");
                if (nursing) steps.add("Confirm the additional Nursing requirements in the UGC handbook (PDF pages 64–65).");
                if (invalidArts) steps.add("Review the Arts subject combination against UGC section 2.2.1.1.");
                if (!complete) steps.add("Enter three distinct A/L subjects and grades.");
                if (studentZ == null) steps.add("Enter your Z-score.");
                if (cutoffValue == null) steps.add("District cutoff unavailable. Check published UGC requirements.");
                if (!ol.unresolved.isEmpty()) steps.add("Check the handbook O/L conditions for " + String.join(", ", ol.unresolved) + ".");
                if (!ol.missing.isEmpty()) steps.add("Enter your O/L grades for " + String.join(", ", ol.missing) + ".");
                if (hasAptitude) steps.add("An aptitude or practical test is required.");
                prereqNote = String.join(" ", steps);
            } else {
                prereqNote = "Minimum Eligibility met";
            }

            EligibilityResultDto.MatchedUniCodeDto item = EligibilityResultDto.MatchedUniCodeDto.builder()
                    .uniCode(uCode)
                    .courseCode(courseCodePrefix)
                    .courseName(courseName)
                    .degreeProgram(uc.getDegreeProgram() != null ? uc.getDegreeProgram() : courseName)
                    .universityName(uniName)
                    .stream(courseMeta != null && courseMeta.getStreamName() != null ? courseMeta.getStreamName() : result.getStream())
                    .mediumOfInstruction("English / Bilingual")
                    .district(rawDistrict)
                    .academicYear(academicYear)
                    .cutoffZScore(cutoffValue)
                    .studentZScore(studentZ)
                    .zScoreDifference(diff)
                    .chanceCategory(chanceCategory)
                    .eligibilityStatus(eligibilityStatus)
                    .selectionMethod(cutoffValue != null ? "MERIT_AND_DISTRICT" : null)
                    .hasAptitudeTest(hasAptitude)
                    .prerequisitesMet(prereqNote)
                    .olRequirementsMet(olMet)
                    .olRequirementsSummary(olSummary)
                    .proposedIntake(intake)
                    .disadvantagedQuotaApplied(false)
                    .durationYears(duration)
                    .durationLabel(duration)
                    .facultyOrSelection(uniName)
                    .alPrerequisitesSummary(minimumEligibility.isBlank() ? null : minimumEligibility)
                    .alMinimumGrade(alGradeCheck.minimum())
                    .aptitudeTestNotes(hasAptitude ? "Requires passing the official University Aptitude Test" : null)
                    .build();

            matchedList.add(item);
        }

        // Sort: HIGH_CHANCE first, then TARGET_CHANCE, then REACH_CHANCE
        matchedList.sort(
                Comparator.comparingInt((EligibilityResultDto.MatchedUniCodeDto m) -> chanceRank(m.getChanceCategory()))
                        .thenComparing(EligibilityResultDto.MatchedUniCodeDto::getZScoreDifference, Comparator.nullsLast(Comparator.reverseOrder()))
                        .thenComparing(EligibilityResultDto.MatchedUniCodeDto::getCourseName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER))
        );

        boolean overallEligible = matchedList.stream().anyMatch(m -> "ELIGIBLE".equals(m.getEligibilityStatus()));
        String ineligibilityReason = null;
        if (attemptExceeded) {
            ineligibilityReason = "Maximum number of attempts (3) for state university admissions exceeded.";
        } else if (hasFailedAl) {
            ineligibilityReason = "Minimum 3 'S' passes in G.C.E. (A/L) required for university admission.";
        }

        if (incomplete && ineligibilityReason == null) ineligibilityReason = "Complete your A/L results for an eligibility decision.";
        if (!overallEligible && ineligibilityReason == null)
            ineligibilityReason = "No confirmed matches. Check individual course requirements and review items.";
        String summaryMessage = String.format(
                "Evaluated %d options for %s (Z-score %s). %d meet the checked requirements and reference cutoff. Admission is not guaranteed.",
                matchedList.size(), rawDistrict, studentZ == null ? "unavailable" : studentZ.toPlainString(), highChance + targetChance
        );

        summaryMessage += " PathWise estimates eligibility without using CGT marks.";
        return EligibilityResultDto.builder()
                .isEligible(overallEligible)
                .ineligibilityReason(ineligibilityReason)
                .district(rawDistrict)
                .studentDistrict(rawDistrict)
                .stream(result.getStream())
                .studentStream(result.getStream())
                .studentZScore(studentZ)
                .attemptNumber(attempt)
                .isDisadvantagedDistrict(false)
                .totalEligibleUniCodes(highChance + targetChance)
                .totalEligibleCourses((int) matchedList.stream().filter(m -> "ELIGIBLE".equals(m.getEligibilityStatus()))
                        .map(EligibilityResultDto.MatchedUniCodeDto::getCourseCode).distinct().count())
                .highChanceCount(highChance)
                .moderateChanceCount(targetChance)
                .targetChanceCount(targetChance)
                .reachChanceCount(reachChance)
                .academicYear(academicYear)
                .eligibleUniCodes(matchedList)
                .eligibleCourses(matchedList)
                .summaryMessage(summaryMessage)
                .build();
    }

    private static int chanceRank(String chance) {
        if ("HIGH_CHANCE".equalsIgnoreCase(chance)) return 1;
        if ("TARGET_CHANCE".equalsIgnoreCase(chance)) return 2;
        if ("NEEDS_REVIEW".equalsIgnoreCase(chance) || "REACH_CHANCE".equalsIgnoreCase(chance)) return 3;
        return 4; // NOT_ELIGIBLE
    }

    // PDF pp. 90–116. A course's display name is never a prerequisite.
    private static boolean fromGroups(Set<String> subjects, Set<String> core, Set<String> other) {
        return !Collections.disjoint(subjects, core)
                && subjects.stream().allMatch(key -> core.contains(key) || other.contains(key));
    }

    private static boolean architecture(Set<String> subjects, boolean landscape) {
        var core = new HashSet<>(Set.of("ART","GEOGRAPHY","BIOLOGY","HIGHERMATHEMATICS","CHEMISTRY","PHYSICS","COMBINEDMATHEMATICS"));
        if (landscape) core.add("AGRICULTURALSCIENCE");
        return fromGroups(subjects, core, Set.of("ACCOUNTING","MATHEMATICS","HINDUCIVILIZATION","SANSKRIT",
                "BUSINESSSTATISTICS","GERMAN","ISLAMICCIVILIZATION","ICT","GREEKROMANCIVILIZATION",
                "GREEKANDROMANCIVILIZATION","POLITICALSCIENCE","ARABIC","ENGLISH","HISTORY","SINHALA",
                "BUSINESSSTUDIES","COMMUNICATIONANDMEDIASTUDIES","JAPANESE","CHRISTIANCIVILIZATION",
                "ECONOMICS","HINDI","PALI","BUDDHISTCIVILIZATION","FRENCH","HOMECONOMICS","TAMIL",
                "CHINESE","AGRICULTURALSCIENCE","LOGICSCIENTIFICMETHOD","KOREAN"));
    }

    private static boolean law(Set<String> subjects) {
        return fromGroups(subjects, Set.of("ACCOUNTING","POLITICALSCIENCE","AGRICULTURALSCIENCE","GEOGRAPHY",
                "BIOLOGY","HIGHERMATHEMATICS","BUSINESSSTATISTICS","HISTORY","BUSINESSSTUDIES",
                "LOGICSCIENTIFICMETHOD","CHEMISTRY","ECONOMICS","PHYSICS","MATHEMATICS","COMBINEDMATHEMATICS",
                "COMMUNICATIONANDMEDIASTUDIES","ICT"), Set.of("BUDDHISM","BUDDHISTCIVILIZATION","ISLAM",
                "ISLAMICCIVILIZATION","CHRISTIANITY","CHRISTIANCIVILIZATION","CHINESE","GREEKROMANCIVILIZATION",
                "GREEKANDROMANCIVILIZATION","ENGLISH","JAPANESE","FRENCH","PALI","GERMAN","SANSKRIT","ARABIC",
                "SINHALA","HINDI","TAMIL","RUSSIAN","HINDUISM","HINDUCIVILIZATION","KOREAN"));
    }

    // These course-code rules mirror explicit above-S A/L minima in the current
    // course catalogue. O/L credit requirements are evaluated separately.
    private record AlGradeCheck(String minimum, String failure, boolean review) {
        AlGradeCheck(String minimum, String failure) { this(minimum, failure, false); }
    }

    // A course rule does not establish which stream was printed on a results sheet.
    // Flag ambiguous trios without rejecting the save or hiding cross-stream options.
    private static boolean needsStreamReview(String stream, Set<String> subjects) {
        return switch (normalizeKey(stream)) {
            case "TECHNOLOGY" -> !subjects.contains("SFT") || subjects.contains("ET") == subjects.contains("BST");
            case "COMMERCE" -> subjects.stream().filter(Set.of("ACCOUNTING","BUSINESSSTUDIES","ECONOMICS")::contains).count() < 2;
            case "PHYSICALSCIENCE" -> Collections.disjoint(subjects, Set.of("COMBINEDMATHEMATICS","HIGHERMATHEMATICS","PHYSICS"));
            case "BIOLOGICALSCIENCE" -> Collections.disjoint(subjects, Set.of("BIOLOGY","AGRICULTURALSCIENCE"));
            default -> false;
        };
    }

    private static AlGradeCheck checkCourseAlGrades(AlResult result, String courseCode,
                                                     Map<String, Integer> grades) {
        if ("001".equals(courseCode)) {
            String minimum = "At least two C grades and one S grade in Biology, Chemistry and Physics at G.C.E. (A/L)";
            List<Integer> required = List.of(grades.getOrDefault("BIOLOGY", 0),
                    grades.getOrDefault("CHEMISTRY", 0), grades.getOrDefault("PHYSICS", 0));
            boolean meets = required.stream().allMatch(g -> g >= 1)
                    && required.stream().filter(g -> g >= 2).count() >= 2;
            return new AlGradeCheck(minimum, meets ? null : "A/L Medicine requirement not met: " + minimum + ".");
        }

        // Sabaragamuwa accepts both Arts and Commerce combinations (PDF p.43).
        if ("021".equals(courseCode) && "Commerce".equalsIgnoreCase(result.getStream()))
            return specificRequirement("018", grades);
        var subjectsOffered = grades.keySet();
        boolean passes = grades.size() == 3 && grades.values().stream().allMatch(g -> g >= 1);
        String stream = normalizeKey(result.getStream());
        boolean bio = stream.equals("BIOLOGICALSCIENCE");
        boolean physical = stream.equals("PHYSICALSCIENCE");
        boolean commerce = stream.equals("COMMERCE");
        boolean arts = ArtsSubjects.isArts(result.getStream()) && ArtsSubjects.valid(subjectsOffered);
        boolean science = physical || bio;
        // Unclassified results cannot establish a stream-dependent route.
        if (!science && !commerce && !arts && !stream.equals("TECHNOLOGY") && STREAM_RULES.contains(courseCode))
            return new AlGradeCheck("Confirm the A/L stream", null, true);
        switch (courseCode) {
            case "129","130": return requirement("Three Biological Science passes", passes && bio);
            case "066","090": return requirement("Three Commerce or science passes", passes && (commerce || science));
            case "111","142": return requirement("Three Arts or science passes", passes && (arts || science));
            case "092": return requirement("Science, Commerce or Arts with Economics, Geography or Business Statistics",
                    passes && (science || commerce || (arts && !Collections.disjoint(subjectsOffered,
                    Set.of("ECONOMICS","GEOGRAPHY","BUSINESSSTATISTICS")))));
            case "131": return requirement("Arts or Commerce with Economics B", passes && (arts || commerce)
                    && grades.getOrDefault("ECONOMICS",0) >= 3);
            case "107": return requirement("Approved science trio or Accounting, Economics and Business Studies", passes &&
                    ((science && Set.of("CHEMISTRY","BIOLOGY","PHYSICS","COMBINEDMATHEMATICS","AGRICULTURALSCIENCE").containsAll(subjectsOffered))
                    || (commerce && subjectsOffered.containsAll(Set.of("ACCOUNTING","ECONOMICS","BUSINESSSTUDIES")))));
            case "027": return requirement("Science stream including C in mathematics or Physics", passes && science &&
                    hasCredits(grades,1,"HIGHERMATHEMATICS","COMBINEDMATHEMATICS","MATHEMATICS","PHYSICS"));
            case "109": return requirement("Physical Science or Commerce passes", passes && (physical || commerce));
        }
        AlGradeCheck specific = specificRequirement(courseCode, grades);
        if (specific != null) return specific;

        List<String> subjects = switch (courseCode) {
            case "068" -> List.of("MUSICCARNATIC","MUSIC", "MUSICORIENTAL", "MUSICWESTERN", "ORIENTALMUSIC", "WESTERNMUSIC");
            case "069" -> List.of("DANCESINHALA","DANCEBHARATHA","DANCE", "DANCEINDIGENOUS", "INDIGENOUSDANCE");
            case "070", "072", "085" -> List.of("ART");
            case "071" -> List.of("DRAMATHEATRESINHALA","DRAMATHEATRETAMIL","DRAMATHEATREENGLISH","DRAMATHEATRE", "DRAMAANDTHEATRE");
            case "098" -> List.of("SINHALA", "TAMIL");
            default -> List.of();
        };
        if (subjects.isEmpty()) return new AlGradeCheck("3 S passes in approved A/L subjects", null);

        String requiredSubject = switch (courseCode) {
            case "068" -> "Music";
            case "069" -> "Dance";
            case "070", "072", "085" -> "Art";
            case "071" -> "Drama & Theatre";
            case "098" -> "Sinhala or Tamil";
            default -> "";
        };
        String minimum = "At least a C grade in " + requiredSubject + " and S grades in the other two G.C.E. (A/L) subjects";
        boolean meets = grades.size() == 3 && grades.values().stream().allMatch(g -> g >= 1)
                && subjects.stream().anyMatch(subject -> grades.getOrDefault(subject, 0) >= 2);
        return new AlGradeCheck(minimum, meets ? null : "A/L subject grade requirement not met: " + minimum + ".");
    }

    private static final Set<String> STREAM_RULES = Set.of("129","130","066","090","111","142","092","131","107","027","109");
    private static final Set<String> EXPLICIT_CODES = Set.of("011","022","023","024","025","027","030","056",
            "066","090","092","097","107","109","111","112","129","130","131","137","142",
            "019","020","041","021","029","031","063","084","105","128",
            "068","069","070","071","072","085","001","002","003","058","008","009","010",
            "012","013","014","015","081","082","098","099","102","103","104",
            "032","033","036","035","037","051","052","053","054","062","083","115","116","138",
            "006","007","050","067","073","088","055","086","094","095","004","039","093","005","087",
            "118","057","143","059","060","108","117","119","136","038",
            "016","017","018","028","077","127","133",
            "026","034","079","064","065","075","076","141","091","096","100","101",
            "106","110","113","114","132","134","135","139");

    static String subjectKey(String subject) {
        return switch (normalizeKey(subject)) {
            case "INFORMATIONCOMMUNICATIONTECHNOLOGYICT", "INFORMATIONANDCOMMUNICATIONTECHNOLOGYICT",
                 "INFORMATIONANDCOMMUNICATIONTECHNOLOGY", "INFORMATIONCOMMUNICATIONTECHNOLOGY" -> "ICT";
            case "SCIENCEFORTECHNOLOGY", "SCIENCEFORTECHNOLOGYSFT" -> "SFT";
            case "ENGINEERINGTECHNOLOGY", "ENGINEERINGTECHNOLOGYET" -> "ET";
            case "BIOSYSTEMSTECHNOLOGY", "BIOSYSTEMSTECHNOLOGYBST" -> "BST";
            case "ACCOUNTANCY" -> "ACCOUNTING";
            case "ENGLISHLANGUAGE","ENGLISHLITERATURE" -> "ENGLISH";
            case "MEDIACOMMUNICATIONSTUDIES","COMMUNICATIONMEDIASTUDIES" -> "COMMUNICATIONANDMEDIASTUDIES";
            case "LOGICANDSCIENTIFICMETHOD" -> "LOGICSCIENTIFICMETHOD";
            case "DANCEINDIGENOUS","INDIGENOUSDANCE" -> "DANCESINHALA";
            case "CARNATICMUSIC" -> "MUSICCARNATIC";
            case "BHARATHADANCE" -> "DANCEBHARATHA";
            default -> normalizeKey(subject);
        };
    }

    static boolean distinctSubjects(String a, String b, String c) {
        var keys = List.of(subjectKey(a), subjectKey(b), subjectKey(c));
        return !keys.contains("") && new HashSet<>(keys).size() == 3;
    }

    private static boolean completeSubjects(AlResult r) {
        return distinctSubjects(r.getSubject1(), r.getSubject2(), r.getSubject3())
            && validGrade(r.getSubject1Grade()) && validGrade(r.getSubject2Grade()) && validGrade(r.getSubject3Grade());
    }

    static boolean validGrade(String grade) {
        return grade != null && grade.strip().matches("(?i)[ABCSF]");
    }

    private static boolean hasEnglishPass(AlResult r) {
        // General English is separate from an A/L main subject.
        var grades = new HashMap<String,Integer>();
        addAlGrade(grades, r.getSubject1(), r.getSubject1Grade());
        addAlGrade(grades, r.getSubject2(), r.getSubject2Grade());
        addAlGrade(grades, r.getSubject3(), r.getSubject3Grade());
        return grades.getOrDefault("ENGLISH", 0) >= 1;
    }

    private static boolean hasCredits(Map<String, Integer> grades, int minimum, String... approved) {
        return Arrays.stream(approved).filter(key -> grades.getOrDefault(key, 0) >= 2).count() >= minimum;
    }

    private static AlGradeCheck requirement(String minimum, boolean meets) {
        return new AlGradeCheck(minimum, meets ? null : "A/L requirement not met: " + minimum + ".");
    }

    // UGC English handbook 2025/26, PDF pages 38–48, 50, 54–55, 57–73, 75–88, 90–116.
    private static AlGradeCheck specificRequirement(String code, Map<String,Integer> grades) {
        Set<String> subjects = grades.keySet();
        boolean passes = subjects.size() == 3 && grades.values().stream().allMatch(g -> g >= 1);
        boolean combined = subjects.contains("COMBINEDMATHEMATICS");
        boolean physics = subjects.contains("PHYSICS");
        boolean chemistry = subjects.contains("CHEMISTRY");
        boolean higher = subjects.contains("HIGHERMATHEMATICS");
        return switch (code) {
            case "022","024","137" -> requirement("Three A/L passes", passes);
            case "011" -> requirement("Combined or Higher Maths with two approved subjects", passes &&
                    fromGroups(subjects, Set.of("COMBINEDMATHEMATICS","HIGHERMATHEMATICS"),
                            Set.of("ACCOUNTING","ECONOMICS","BUSINESSSTATISTICS","BUSINESSSTUDIES","PHYSICS","CHEMISTRY","ICT")));
            case "023","097" -> requirement("Approved architecture subjects", passes && architecture(subjects,"097".equals(code)));
            case "025" -> requirement("Two credits and a pass in approved Law subjects", passes && law(subjects)
                    && grades.values().stream().filter(g -> g >= 2).count() >= 2);
            case "030" -> requirement("Planning subject groups, UGC p.92", passes &&
                    fromGroups(subjects, Set.of("COMBINEDMATHEMATICS","CHEMISTRY","PHYSICS","BIOLOGY"),
                            Set.of("ACCOUNTING","GEOGRAPHY","AGRICULTURALSCIENCE","HIGHERMATHEMATICS","BUSINESSSTUDIES",
                                "LOGICSCIENTIFICMETHOD","BUSINESSSTATISTICS","MATHEMATICS","ICT","BST","SFT","ECONOMICS","ET","POLITICALSCIENCE")));
            case "056" -> requirement("Facilities Management science or accounting route", passes && ((chemistry && combined && physics) ||
                    (subjects.contains("ACCOUNTING") && !Collections.disjoint(subjects,Set.of("ECONOMICS","BUSINESSSTUDIES"))
                    && Set.of("ACCOUNTING","ECONOMICS","BUSINESSSTUDIES","AGRICULTURALSCIENCE","GEOGRAPHY","GERMAN",
                        "COMBINEDMATHEMATICS","HISTORY","POLITICALSCIENCE","ENGLISH","LOGICSCIENTIFICMETHOD","FRENCH","PHYSICS","ICT","KOREAN").containsAll(subjects))));
            case "019","021","128","112" -> requirement("Three approved Arts basket passes", passes && ArtsSubjects.valid(subjects));
            case "020","041" -> requirement("Sripalee Arts subject combination", passes && ArtsSubjects.sripalee(subjects));
            case "029" -> requirement("C in Sinhala, Tamil or English and two passes",
                    passes && hasCredits(grades,1,"SINHALA","TAMIL","ENGLISH"));
            case "031" -> requirement("Three A/L passes", passes);
            case "063" -> requirement("Islam or Islamic Civilization and two passes",
                    passes && (subjects.contains("ISLAM") || subjects.contains("ISLAMICCIVILIZATION")));
            case "084" -> requirement("Arabic and two passes", passes && subjects.contains("ARABIC"));
            case "105" -> requirement("A/L English and two passes", passes && subjects.contains("ENGLISH"));
            case "032","033","036","035","037","052","053","062","083","115","116","138",
                 "002","003","058" -> requirement("S in Biology, Chemistry and Physics",
                    passes && subjects.contains("BIOLOGY") && chemistry && physics);
            case "034","079","100","114","132","134" -> requirement("Three A/L passes", passes);
            case "026" -> requirement("C in Higher Mathematics, Combined Mathematics, Mathematics or Physics",
                    passes && hasCredits(grades, 1, "HIGHERMATHEMATICS","COMBINEDMATHEMATICS","MATHEMATICS","PHYSICS"));
            case "064","065" -> {
                boolean science = "064".equals(code);
                boolean biological = subjects.contains("BIOLOGY") && chemistry && (physics || combined || higher
                        || subjects.contains("MATHEMATICS") || (science && subjects.contains("AGRICULTURALSCIENCE")));
                boolean physical = (combined || higher) && (chemistry || physics)
                        && Set.of("COMBINEDMATHEMATICS","HIGHERMATHEMATICS","BIOLOGY","CHEMISTRY","PHYSICS",
                                science ? "AGRICULTURALSCIENCE" : "ICT").containsAll(subjects);
                yield requirement("Three passes in an approved biological or physical science combination",
                        passes && (biological || physical));
            }
            case "076","106","135","139" -> requirement("Chemistry and an approved science combination",
                    passes && chemistry && ((physics && (combined || subjects.contains("BIOLOGY")))
                    || ("135".equals(code) && subjects.contains("BIOLOGY") && subjects.contains("AGRICULTURALSCIENCE"))));
            case "091" -> requirement("Two credits in approved IT and Management subjects", passes &&
                    hasCredits(grades,2,"HIGHERMATHEMATICS","CHEMISTRY","COMBINEDMATHEMATICS","ACCOUNTING","MATHEMATICS",
                            "BUSINESSSTATISTICS","PHYSICS","ICT"));
            case "101" -> requirement("Two credits in approved Project Management subjects", passes &&
                    hasCredits(grades,2,"ACCOUNTING","MATHEMATICS","COMBINEDMATHEMATICS","BUSINESSSTUDIES","BIOLOGY",
                            "BUSINESSSTATISTICS","AGRICULTURALSCIENCE","ECONOMICS","ET","GEOGRAPHY","BST","ICT"));
            case "110" -> requirement("Accounting, Economics and an approved Financial Engineering elective",
                    passes && subjects.contains("ACCOUNTING") && subjects.contains("ECONOMICS")
                    && !Collections.disjoint(subjects, Set.of("BUSINESSSTUDIES","COMBINEDMATHEMATICS","ICT","HISTORY",
                            "BUSINESSSTATISTICS","POLITICALSCIENCE","AGRICULTURALSCIENCE","PHYSICS","GEOGRAPHY",
                            "LOGICSCIENTIFICMETHOD","LOGICANDSCIENTIFICMETHOD")));
            case "113" -> requirement("Combined Mathematics and two other passes", passes && combined);
            case "016","017","018","028","077","127","133" -> {
                var core = Set.of("ACCOUNTING","ECONOMICS","BUSINESSSTUDIES");
                long count = subjects.stream().filter(core::contains).count();
                var extra = Set.of("AGRICULTURALSCIENCE","GEOGRAPHY","BUSINESSSTATISTICS","GERMAN","COMBINEDMATHEMATICS",
                        "MATHEMATICS","HISTORY","POLITICALSCIENCE","ENGLISH","LOGICSCIENTIFICMETHOD","LOGICANDSCIENTIFICMETHOD","FRENCH","ICT");
                yield switch (code) {
                    case "127" -> requirement("Accounting, Economics or Business Studies, and Business Statistics or ICT",
                            passes && subjects.contains("ACCOUNTING") && count == 2 &&
                            (subjects.contains("BUSINESSSTATISTICS") || subjects.contains("ICT")));
                    case "133" -> requirement("Accounting, Economics and a Commerce subject",
                            passes && subjects.contains("ACCOUNTING") && subjects.contains("ECONOMICS")
                            && (count == 3 || !Collections.disjoint(subjects, extra)));
                    case "077" -> requirement("Two core Commerce subjects and an approved third subject for BIS",
                            passes && count >= 2 && (count == 3 || !Collections.disjoint(subjects, Set.of("ICT","COMBINEDMATHEMATICS",
                                    "LOGICSCIENTIFICMETHOD","LOGICANDSCIENTIFICMETHOD","BUSINESSSTATISTICS","PHYSICS"))));
                    default -> requirement("Two of Accounting, Economics and Business Studies plus an approved third subject",
                            passes && count >= 2 && (count == 3 || !Collections.disjoint(subjects, extra)));
                };
            }
            case "051" -> requirement("C in Chemistry and S in Biology and Physics",
                    passes && grades.getOrDefault("CHEMISTRY",0) >= 2 && subjects.contains("BIOLOGY") && physics);
            case "054","118" -> requirement("S in Chemistry, Physics and an approved third subject",
                    passes && chemistry && physics && (combined || higher || subjects.contains("MATHEMATICS")
                    || subjects.contains("BIOLOGY") || ("118".equals(code) && subjects.contains("AGRICULTURALSCIENCE"))));
            case "006","007","050","067","073","088","055","086","094","095" -> {
                boolean third = physics || subjects.contains("AGRICULTURALSCIENCE") || switch (code) {
                    case "094","095" -> !Collections.disjoint(subjects, Set.of("FOODTECHNOLOGY","BIORESOURCETECHNOLOGY","AGROTECHNOLOGY"));
                    case "086" -> false;
                    case "055" -> combined || subjects.contains("MATHEMATICS");
                    default -> combined || higher || subjects.contains("MATHEMATICS");
                };
                yield requirement("S in Biology, Chemistry and an approved third subject",
                        passes && chemistry && subjects.contains("BIOLOGY") && third);
            }
            case "004","039","093","005","087" -> requirement("S in Chemistry and an approved agriculture combination",
                    passes && chemistry && ((subjects.contains("BIOLOGY") && subjects.contains("AGRICULTURALSCIENCE"))
                    || ((physics || subjects.contains("MATHEMATICS")) &&
                    (subjects.contains("BIOLOGY") || subjects.contains("AGRICULTURALSCIENCE")))));
            case "038","075","096" -> requirement("C in Combined Mathematics, Physics or ICT and two other passes",
                    passes && List.of("COMBINEDMATHEMATICS","PHYSICS","ICT").stream().anyMatch(k -> grades.getOrDefault(k,0) >= 2));
            case "108" -> requirement("S in Combined Mathematics, Physics and ICT",
                    passes && combined && physics && subjects.contains("ICT"));
            case "059","060" -> {
                var allowed = new HashSet<>(Set.of("COMBINEDMATHEMATICS","HIGHERMATHEMATICS","PHYSICS","CHEMISTRY","ICT"));
                if ("060".equals(code)) allowed.addAll(Set.of("BIOLOGY","AGRICULTURALSCIENCE","MATHEMATICS"));
                yield requirement("S in Combined Mathematics and two approved subjects", passes && combined && allowed.containsAll(subjects));
            }
            case "008", "009", "010", "057", "143" -> requirement("S in Combined Mathematics, Chemistry and Physics",
                    passes && combined && chemistry && physics);
            case "012","117","119","136" -> requirement("C in Combined Mathematics, Higher Mathematics or Physics and two other approved passes",
                    passes && Set.of("COMBINEDMATHEMATICS","HIGHERMATHEMATICS","MATHEMATICS","PHYSICS","CHEMISTRY","ICT").containsAll(subjects)
                    && (!subjects.contains("MATHEMATICS") || "012".equals(code) || "117".equals(code))
                    && (!"119".equals(code) || (physics && (combined || higher)))
                    && List.of("COMBINEDMATHEMATICS","PHYSICS","HIGHERMATHEMATICS").stream()
                       .anyMatch(key -> grades.getOrDefault(key,0) >= 2));
            case "013", "015" -> {
                var allowed = new HashSet<>(Set.of("COMBINEDMATHEMATICS","HIGHERMATHEMATICS","AGRICULTURALSCIENCE",
                        "BIOLOGY","CHEMISTRY","PHYSICS"));
                if ("015".equals(code)) allowed.add("ICT");
                yield requirement("Combined or Higher Mathematics, Chemistry or Physics, and an approved third pass",
                        passes && (combined || higher) && (physics || chemistry) && allowed.containsAll(subjects));
            }
            case "014" -> requirement("S in Combined Mathematics, Physics and one other subject", passes && combined && physics);
            case "081", "082", "141" -> requirement("Three A/L passes and a practical test", passes);
            case "099" -> requirement("Combined Mathematics, Physics and Chemistry, Higher Mathematics or ICT",
                    passes && combined && physics && (chemistry || higher || subjects.contains("ICT")));
            case "102","103" -> {
                String technology = "102".equals(code) ? "ET" : "BST";
                var electives = Set.of("ECONOMICS","GEOGRAPHY","HOMECONOMICS","ENGLISH","COMMUNICATIONANDMEDIASTUDIES",
                        "COMMUNICATIONMEDIASTUDIES","ICT","ART","BUSINESSSTUDIES","AGRICULTURALSCIENCE","ACCOUNTING","MATHEMATICS");
                yield requirement("S in " + technology + ", SFT and one approved elective", passes && subjects.contains(technology)
                        && subjects.contains("SFT") && subjects.stream().anyMatch(electives::contains));
            }
            case "104" -> requirement("S in ICT, Science for Technology and either Engineering Technology or Biosystems Technology",
                    passes && subjects.contains("ICT") && subjects.contains("SFT") && (subjects.contains("ET") || subjects.contains("BST")));
            default -> null;
        };
    }

    private static void addAlGrade(Map<String, Integer> grades, String subject, String grade) {
        if (subject == null || subject.isBlank()) return;
        int value = grade == null ? 0 : gradeValue(grade.trim().toUpperCase(Locale.ROOT));
        grades.merge(subjectKey(subject), value, Math::min);
    }

    private static boolean isGradeF(String grade) {
        return grade != null && "F".equalsIgnoreCase(grade.trim());
    }

    private static final class OlCheck {
        final List<String> required = new ArrayList<>();
        final List<String> failures = new ArrayList<>();
        final Set<String> missing = new LinkedHashSet<>();
        final Set<String> unresolved = new LinkedHashSet<>();

        void check(String subject, String grade, String requirement) {
            if (requirement == null || requirement.isBlank()) return;
            boolean language = subject.equals("Sinhala") || subject.equals("Tamil");
            String minimum = (language ? requirement.replaceAll("[^A-Za-z]", "") : requirement.trim())
                    .toUpperCase(Locale.ROOT);
            if (required.contains(subject + " " + minimum)) return;
            required.add(subject + " " + minimum);
            if (!minimum.matches("[ABCS]")) {
                unresolved.add(subject);
            } else if (grade == null || grade.isBlank()) {
                missing.add(language ? "Language (Sinhala/Tamil)" : subject);
            } else if (isGradeLower(grade, minimum)) {
                failures.add("O/L " + subject + " grade " + minimum + " required (obtained: " + grade + ")");
            }
        }
    }

    private static boolean isGradeLower(String studentGrade, String requiredGrade) {
        if (studentGrade == null || requiredGrade == null || requiredGrade.isBlank()) return false;
        int sVal = gradeValue(studentGrade.trim().toUpperCase(Locale.ROOT));
        int rVal = gradeValue(requiredGrade.trim().toUpperCase(Locale.ROOT));
        return sVal < rVal;
    }

    private static int gradeValue(String grade) {
        return switch (grade) {
            case "A" -> 4;
            case "B" -> 3;
            case "C" -> 2;
            case "S" -> 1;
            default -> 0;
        };
    }

    private static String extractCourseCode(String uniCode) {
        if (uniCode == null || uniCode.length() < 3) return uniCode;
        StringBuilder sb = new StringBuilder();
        for (char ch : uniCode.toCharArray()) {
            if (Character.isDigit(ch)) sb.append(ch);
            else break;
        }
        return sb.length() > 0 ? sb.toString() : uniCode;
    }

    private static String normalizeKey(String str) {
        if (str == null) return "";
        return str.trim().toUpperCase(Locale.ROOT)
                .replaceAll("[^A-Z0-9]", "");
    }
}
