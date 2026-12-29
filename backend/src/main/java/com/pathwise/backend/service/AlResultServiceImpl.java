package com.pathwise.backend.service;

import com.pathwise.backend.dto.afteral.*;
import com.pathwise.backend.entity.AlResult;
import com.pathwise.backend.entity.Cutoff;
import com.pathwise.backend.entity.UniCode;
import com.pathwise.backend.repository.AlResultRepository;
import com.pathwise.backend.repository.CutoffRepository;
import com.pathwise.backend.repository.UniCodeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AlResultServiceImpl implements AlResultService {

    private static final List<String> SRI_LANKA_DISTRICTS = List.of(
            "COLOMBO", "GAMPAHA", "KALUTARA", "KANDY", "MATALE", "NUWARA ELIYA",
            "GALLE", "MATARA", "HAMBANTOTA", "JAFFNA", "KILINOCHCHI", "MANNAR",
            "VAVUNIYA", "MULLAITIVU", "BATTICALOA", "AMPARA", "TRINCOMALEE",
            "KURUNEGALA", "PUTTALAM", "ANURADHAPURA", "POLONNARUWA", "BADULLA",
            "MONARAGALA", "RATNAPURA", "KEGALLE"
    );

    private final AlResultRepository alResultRepository;
    private final EligibilityEngineService eligibilityEngineService;
    private final CutoffRepository cutoffRepository;
    private final UniCodeRepository uniCodeRepository;

    // In-memory evaluation cache (TTL: 60s)
    private record CacheEntry(EligibilityResultDto dto, long expiresAt) {}
    private final Map<String, CacheEntry> cache = new ConcurrentHashMap<>();

    static void validateResults(AlResultRequestDto dto) {
        if (dto != null && dto.getZScore() != null && dto.getZScore().scale() > 4) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Enter a Z-score with at most four decimal places.");
        }
        if (dto != null && ArtsSubjects.isArts(dto.getStream()) && !ArtsSubjects.valid(new HashSet<>(List.of(
                EligibilityEngineServiceImpl.subjectKey(dto.getSubject1()), EligibilityEngineServiceImpl.subjectKey(dto.getSubject2()),
                EligibilityEngineServiceImpl.subjectKey(dto.getSubject3()))))) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Invalid Arts subject combination. Check UGC section 2.2.1.1.");
        }
        if (dto == null || dto.getDistrict() == null || dto.getDistrict().isBlank()
                || dto.getStream() == null || dto.getStream().isBlank() || dto.getZScore() == null
                || !EligibilityEngineServiceImpl.distinctSubjects(dto.getSubject1(), dto.getSubject2(), dto.getSubject3())
                || !EligibilityEngineServiceImpl.validGrade(dto.getSubject1Grade())
                || !EligibilityEngineServiceImpl.validGrade(dto.getSubject2Grade())
                || !EligibilityEngineServiceImpl.validGrade(dto.getSubject3Grade())
                || (dto.getAttemptNumber() != null && dto.getAttemptNumber() < 1)
                || (dto.getCgtMarks() != null && (dto.getCgtMarks() < 0 || dto.getCgtMarks() > 100))
                || (dto.getExamYear() != null && !AdmissionsCycle.matches(dto.getExamYear()))) {
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Check district, stream, year, Z-score, marks and three distinct graded A/L subjects.");
        }
    }

    @Override
    @Transactional
    public AlResultResponseDto saveResults(AlResultRequestDto dto, String userEmail, String anonymousId) {
        validateResults(dto);
        log.debug("Saving After A/L results");

        Optional<AlResult> existingOpt = Optional.empty();
        if (userEmail != null && !userEmail.isBlank()) {
            existingOpt = alResultRepository.findTopByUserEmailOrderByUpdatedAtDesc(userEmail);
        } else if (anonymousId != null && !anonymousId.isBlank()) {
            existingOpt = alResultRepository.findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc(anonymousId);
        }

        AlResult entity = existingOpt.orElseGet(AlResult::new);

        if (userEmail != null && !userEmail.isBlank()) {
            entity.setUserEmail(userEmail);
            entity.setAnonymousId(null);
        } else if (anonymousId != null && !anonymousId.isBlank()) {
            entity.setAnonymousId(anonymousId);
        }

        entity.setStream(dto.getStream().trim());
        entity.setExamYear(AdmissionsCycle.YEAR);
        entity.setDistrict(dto.getDistrict().trim());
        entity.setAttemptNumber(dto.getAttemptNumber() != null ? dto.getAttemptNumber() : 1);

        entity.setSubject1(dto.getSubject1().trim());
        entity.setSubject1Grade(dto.getSubject1Grade().trim().toUpperCase(Locale.ROOT));
        entity.setSubject2(dto.getSubject2().trim());
        entity.setSubject2Grade(dto.getSubject2Grade().trim().toUpperCase(Locale.ROOT));
        entity.setSubject3(dto.getSubject3().trim());
        entity.setSubject3Grade(dto.getSubject3Grade().trim().toUpperCase(Locale.ROOT));

        entity.setEnglishGrade(dto.getEnglishGrade() != null ? dto.getEnglishGrade().trim() : null);
        entity.setCgtMarks(dto.getCgtMarks());
        entity.setZScore(dto.getZScore());

        entity.setOlEnglish(dto.getOlEnglish() != null ? dto.getOlEnglish().trim().toUpperCase(Locale.ROOT) : null);
        entity.setOlMathematics(dto.getOlMathematics() != null ? dto.getOlMathematics().trim().toUpperCase(Locale.ROOT) : null);
        entity.setOlScience(dto.getOlScience() != null ? dto.getOlScience().trim().toUpperCase(Locale.ROOT) : null);
        entity.setOlLanguage(dto.getOlLanguage() != null ? dto.getOlLanguage().trim().toUpperCase(Locale.ROOT) : null);

        AlResult saved = alResultRepository.save(entity);
        AlResultResponseDto response = AlResultResponseDto.fromEntity(saved);

        try {
            EligibilityResultDto eval = eligibilityEngineService.evaluateEligibility(saved);
            response.setEligibilitySummary(eval);
        } catch (Exception e) {
            log.warn("Failed to auto-evaluate eligibility: {}", e.getMessage());
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public AlResultResponseDto getLatestResults(String userEmail, String anonymousId) {
        Optional<AlResult> resultOpt = Optional.empty();
        if (userEmail != null && !userEmail.isBlank()) {
            resultOpt = alResultRepository.findTopByUserEmailOrderByUpdatedAtDesc(userEmail);
        }
        if (resultOpt.isEmpty() && userEmail == null && anonymousId != null && !anonymousId.isBlank()) {
            resultOpt = alResultRepository.findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc(anonymousId);
        }

        if (resultOpt.isEmpty()) {
            return null;
        }

        AlResult entity = resultOpt.get();
        AlResultResponseDto response = AlResultResponseDto.fromEntity(entity);

        try {
            EligibilityResultDto eval = evaluateWithCache(entity);
            response.setEligibilitySummary(eval);
        } catch (Exception e) {
            log.warn("Failed to evaluate eligibility on fetch: {}", e.getMessage());
        }

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public EligibilityResultDto evaluateLatestEligibility(String userEmail, String anonymousId) {
        Optional<AlResult> resultOpt = Optional.empty();
        if (userEmail != null && !userEmail.isBlank()) {
            resultOpt = alResultRepository.findTopByUserEmailOrderByUpdatedAtDesc(userEmail);
        }
        if (resultOpt.isEmpty() && userEmail == null && anonymousId != null && !anonymousId.isBlank()) {
            resultOpt = alResultRepository.findTopByAnonymousIdAndUserEmailIsNullOrderByUpdatedAtDesc(anonymousId);
        }

        if (resultOpt.isEmpty()) {
            // Return empty baseline eligibility if student hasn't entered results yet
            return EligibilityResultDto.builder()
                    .isEligible(false)
                    .ineligibilityReason("Please enter your A/L results first to check eligibility.")
                    .eligibleUniCodes(List.of())
                    .eligibleCourses(List.of())
                    .build();
        }

        return evaluateWithCache(resultOpt.get());
    }

    private EligibilityResultDto evaluateWithCache(AlResult result) {
        String cacheKey = (result.getUserEmail() != null ? result.getUserEmail() : result.getAnonymousId())
                + "::" + result.getId() + "::" + result.getUpdatedAt();

        CacheEntry entry = cache.get(cacheKey);
        if (entry != null && entry.expiresAt() > System.currentTimeMillis()) {
            return entry.dto();
        }

        EligibilityResultDto evaluated = eligibilityEngineService.evaluateEligibility(result);
        cache.put(cacheKey, new CacheEntry(evaluated, System.currentTimeMillis() + 60_000L));
        return evaluated;
    }

    private boolean matchesAcademicYear(String targetYear, String itemYear) {
        if (targetYear == null || targetYear.equalsIgnoreCase("All")) return true;
        if (itemYear == null) return false;
        if (AdmissionsCycle.matches(targetYear)) return AdmissionsCycle.matches(itemYear);
        if (targetYear.equalsIgnoreCase(itemYear)) return true;
        String cleanTarget = targetYear.replace(" ", "");
        String cleanItem = itemYear.replace(" ", "");
        if (cleanTarget.contains("/") && cleanItem.contains("/")) {
            String[] tParts = cleanTarget.split("/");
            String[] iParts = cleanItem.split("/");
            if (tParts[0].equals(iParts[0])) {
                String tEnd = tParts[1].length() == 4 ? tParts[1].substring(2) : tParts[1];
                String iEnd = iParts[1].length() == 4 ? iParts[1].substring(2) : iParts[1];
                return tEnd.equals(iEnd);
            }
        }
        return false;
    }

    @Override
    @Transactional(readOnly = true)
    public List<CutoffResponseDto> getCutoffMarks(String academicYear, String district, String search) {
        List<Cutoff> allCutoffs = cutoffRepository.findAllByOrderByAcademicYearDescUniCodeAsc();

        String targetYear = (academicYear != null && !academicYear.equalsIgnoreCase("All"))
                ? academicYear.trim()
                : null;
        String targetDistrict = (district != null && !district.equalsIgnoreCase("All"))
                ? district.trim().toUpperCase(Locale.ROOT)
                : null;
        String query = (search != null && !search.isBlank())
                ? search.trim().toLowerCase(Locale.ROOT)
                : null;

        Map<String, String> streamsByCode = new HashMap<>();
        for (var row : uniCodeRepository.findCourseStreams()) {
            streamsByCode.put(row.getUniCode().trim().toUpperCase(Locale.ROOT), row.getStreamName());
        }
        List<CutoffResponseDto> results = new ArrayList<>();

        for (Cutoff c : allCutoffs) {
            if (targetYear != null && !matchesAcademicYear(targetYear, c.getAcademicYear())) {
                continue;
            }

            if (query != null) {
                String courseName = c.getCourseName() != null ? c.getCourseName().toLowerCase(Locale.ROOT) : "";
                String uniName = c.getUniversityName() != null ? c.getUniversityName().toLowerCase(Locale.ROOT) : "";
                String uCode = c.getUniCode() != null ? c.getUniCode().toLowerCase(Locale.ROOT) : "";
                if (!courseName.contains(query) && !uniName.contains(query) && !uCode.contains(query)) {
                    continue;
                }
            }

            if (targetDistrict != null) {
                BigDecimal zScore = c.getDistrictCutoff(targetDistrict);
                results.add(CutoffResponseDto.builder()
                        .id(c.getId() != null ? c.getId().toString() : UUID.randomUUID().toString())
                        .academicYear(c.getAcademicYear())
                        .degree(c.getCourseName())
                        .streamName(c.getUniCode() == null ? null : streamsByCode.get(c.getUniCode().trim().toUpperCase(Locale.ROOT)))
                        .university(c.getUniversityName())
                        .district(targetDistrict)
                        .zScore(zScore)
                        .status(zScore != null ? "PUBLISHED" : "N/A")
                        .mediumOfInstruction("English / Bilingual")
                        .build());
            } else {
                // If no specific district requested, list for COLOMBO or first available
                BigDecimal zScore = c.getDistrictCutoff("COLOMBO");
                results.add(CutoffResponseDto.builder()
                        .id(c.getId() != null ? c.getId().toString() : UUID.randomUUID().toString())
                        .academicYear(c.getAcademicYear())
                        .degree(c.getCourseName())
                        .streamName(c.getUniCode() == null ? null : streamsByCode.get(c.getUniCode().trim().toUpperCase(Locale.ROOT)))
                        .university(c.getUniversityName())
                        .district("COLOMBO")
                        .zScore(zScore)
                        .status(zScore != null ? "PUBLISHED" : "N/A")
                        .mediumOfInstruction("English / Bilingual")
                        .build());
            }
        }

        return results;
    }

    @Override
    @Transactional(readOnly = true)
    public List<String> getDistinctAcademicYears() {
        return cutoffRepository.findAllByOrderByAcademicYearDescUniCodeAsc().stream()
                .map(Cutoff::getAcademicYear)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
    }

    @Override
    public List<String> getDistinctDistricts() {
        return SRI_LANKA_DISTRICTS;
    }

    @Override
    @Transactional(readOnly = true)
    public AfterAlCatalogResponseDto getEligibleCourses(String userEmail, String anonymousId, String filter, String search) {
        EligibilityResultDto evaluation = evaluateLatestEligibility(userEmail, anonymousId);
        List<CourseViewDto> courses = filterAndConvertCourses(evaluation, filter, search);

        return AfterAlCatalogResponseDto.builder()
                .summary(summaryWithoutList(evaluation))
                .filter(filter != null && !filter.isBlank() ? filter.trim() : "all")
                .search(search)
                .totalReturned(courses.size())
                .courses(courses)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AfterAlUniversitiesResponseDto getUniversities(String userEmail, String anonymousId, String filter, String search) {
        EligibilityResultDto evaluation = evaluateLatestEligibility(userEmail, anonymousId);
        List<CourseViewDto> filteredCourses = filterAndConvertCourses(evaluation, filter, search);

        // Group by university name
        Map<String, List<CourseViewDto>> byUniversity = new LinkedHashMap<>();
        for (CourseViewDto cv : filteredCourses) {
            String uName = cv.getUniversityName() != null ? cv.getUniversityName() : "General";
            byUniversity.computeIfAbsent(uName, k -> new ArrayList<>()).add(cv);
        }

        List<UniversityGroupDto> groups = new ArrayList<>();
        int idCounter = 1;
        for (Map.Entry<String, List<CourseViewDto>> entry : byUniversity.entrySet()) {
            String uniName = entry.getKey();
            List<CourseViewDto> uCourses = entry.getValue();

            int eligible = 0;
            int needsReview = 0;
            int notEligible = 0;

            for (CourseViewDto c : uCourses) {
                if ("ELIGIBLE".equalsIgnoreCase(c.getEligibilityStatus())) eligible++;
                else if ("NEEDS_REVIEW".equalsIgnoreCase(c.getEligibilityStatus())) needsReview++;
                else notEligible++;
            }

            groups.add(UniversityGroupDto.builder()
                    .id("uni_" + idCounter++)
                    .code(uniName)
                    .name(uniName)
                    .eligibleCount(eligible)
                    .needsReviewCount(needsReview)
                    .notEligibleCount(notEligible)
                    .totalMatchedCount(uCourses.size())
                    .courses(uCourses)
                    .build());
        }

        return AfterAlUniversitiesResponseDto.builder()
                .summary(summaryWithoutList(evaluation))
                .totalUniversities(groups.size())
                .universities(groups)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AfterAlCatalogResponseDto compareCourses(String userEmail, String anonymousId, List<String> uniCodes) {
        EligibilityResultDto evaluation = evaluateLatestEligibility(userEmail, anonymousId);
        Set<String> targetCodes = uniCodes != null ? uniCodes.stream().map(String::trim).map(s -> s.toUpperCase(Locale.ROOT)).collect(Collectors.toSet()) : Set.of();

        List<CourseViewDto> matched = evaluation.getEligibleUniCodes() != null
                ? evaluation.getEligibleUniCodes().stream()
                .filter(item -> item.getUniCode() != null && targetCodes.contains(item.getUniCode().trim().toUpperCase(Locale.ROOT)))
                .map(CourseViewDto::fromMatched)
                .toList()
                : List.of();

        return AfterAlCatalogResponseDto.builder()
                .summary(summaryWithoutList(evaluation))
                .filter("compare")
                .search(null)
                .totalReturned(matched.size())
                .courses(matched)
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public AfterAlCatalogResponseDto getCourseDetail(String userEmail, String anonymousId, String uniCode) {
        EligibilityResultDto evaluation = evaluateLatestEligibility(userEmail, anonymousId);
        List<CourseViewDto> matched = evaluation.getEligibleUniCodes() != null
                ? evaluation.getEligibleUniCodes().stream()
                .filter(item -> item.getUniCode() != null && item.getUniCode().trim().equalsIgnoreCase(uniCode.trim()))
                .map(CourseViewDto::fromMatched)
                .toList()
                : List.of();

        return AfterAlCatalogResponseDto.builder()
                .summary(summaryWithoutList(evaluation))
                .filter("detail")
                .search(uniCode)
                .totalReturned(matched.size())
                .courses(matched)
                .build();
    }

    private List<CourseViewDto> filterAndConvertCourses(EligibilityResultDto evaluation, String filter, String search) {
        if (evaluation == null || evaluation.getEligibleUniCodes() == null) {
            return List.of();
        }

        String f = filter != null ? filter.trim().toLowerCase(Locale.ROOT) : "all";
        String s = search != null ? search.trim().toLowerCase(Locale.ROOT) : null;

        return evaluation.getEligibleUniCodes().stream()
                .filter(c -> {
                    // Filter match
                    if ("high".equals(f) && !"HIGH_CHANCE".equalsIgnoreCase(c.getChanceCategory())) return false;
                    if ("target".equals(f) && !"TARGET_CHANCE".equalsIgnoreCase(c.getChanceCategory())) return false;
                    if ("reach".equals(f) && !"REACH_CHANCE".equalsIgnoreCase(c.getChanceCategory())) return false;
                    if ("eligible".equals(f) && !"ELIGIBLE".equalsIgnoreCase(c.getEligibilityStatus())) return false;
                    if ("needs_review".equals(f) && !"NEEDS_REVIEW".equalsIgnoreCase(c.getEligibilityStatus())) return false;
                    if ("not_eligible".equals(f) && !"NOT_ELIGIBLE".equalsIgnoreCase(c.getEligibilityStatus())) return false;
                    return true;
                })
                .filter(c -> {
                    // Search match
                    if (s == null || s.isBlank()) return true;
                    String course = c.getCourseName() != null ? c.getCourseName().toLowerCase(Locale.ROOT) : "";
                    String degree = c.getDegreeProgram() != null ? c.getDegreeProgram().toLowerCase(Locale.ROOT) : "";
                    String uni = c.getUniversityName() != null ? c.getUniversityName().toLowerCase(Locale.ROOT) : "";
                    String code = c.getUniCode() != null ? c.getUniCode().toLowerCase(Locale.ROOT) : "";
                    return course.contains(s) || degree.contains(s) || uni.contains(s) || code.contains(s);
                })
                .map(CourseViewDto::fromMatched)
                .toList();
    }

    private EligibilityResultDto summaryWithoutList(EligibilityResultDto original) {
        if (original == null) return null;
        return EligibilityResultDto.builder()
                .isEligible(original.isEligible())
                .ineligibilityReason(original.getIneligibilityReason())
                .district(original.getDistrict())
                .studentDistrict(original.getStudentDistrict())
                .stream(original.getStream())
                .studentStream(original.getStudentStream())
                .studentZScore(original.getStudentZScore())
                .attemptNumber(original.getAttemptNumber())
                .isDisadvantagedDistrict(original.isDisadvantagedDistrict())
                .totalEligibleUniCodes(original.getTotalEligibleUniCodes())
                .totalEligibleCourses(original.getTotalEligibleCourses())
                .highChanceCount(original.getHighChanceCount())
                .moderateChanceCount(original.getModerateChanceCount())
                .targetChanceCount(original.getTargetChanceCount())
                .reachChanceCount(original.getReachChanceCount())
                .academicYear(original.getAcademicYear())
                .summaryMessage(original.getSummaryMessage())
                .build();
    }
}
