package com.pathwise.backend.service;

import com.pathwise.backend.entity.Cutoff;
import com.pathwise.backend.entity.UniCode;
import com.pathwise.backend.repository.CourseRepository;
import com.pathwise.backend.repository.CutoffRepository;
import com.pathwise.backend.repository.UniCodeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class CutoffService {

    private final CutoffRepository cutoffRepository;
    private final UniCodeRepository uniCodeRepository;
    private final CourseRepository courseRepository;

    public List<Cutoff> getAllCutoffs(String academicYear) {
        if (academicYear != null && !academicYear.isBlank()) {
            return cutoffRepository.findByAcademicYearOrderByUniCodeAsc(academicYear);
        }
        return cutoffRepository.findAllByOrderByAcademicYearDescUniCodeAsc();
    }

    public Cutoff getCutoffById(UUID id) {
        return cutoffRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Cutoff not found: " + id));
    }

    // Standard UGC Handbook Sri Lanka university keywords mapped to campus letter identifiers
    private static final Map<String, String> STANDARD_UNI_LETTERS = new LinkedHashMap<>();
    static {
        STANDARD_UNI_LETTERS.put("colombo", "C");
        STANDARD_UNI_LETTERS.put("peradeniya", "P");
        STANDARD_UNI_LETTERS.put("sri jayewardenepura", "J");
        STANDARD_UNI_LETTERS.put("jayewardenepura", "J");
        STANDARD_UNI_LETTERS.put("kelaniya", "K");
        STANDARD_UNI_LETTERS.put("moratuwa", "M");
        STANDARD_UNI_LETTERS.put("jaffna", "J");
        STANDARD_UNI_LETTERS.put("ruhuna", "R");
        STANDARD_UNI_LETTERS.put("open university", "O");
        STANDARD_UNI_LETTERS.put("south eastern", "SE");
        STANDARD_UNI_LETTERS.put("eastern", "E");
        STANDARD_UNI_LETTERS.put("rajarata", "RA");
        STANDARD_UNI_LETTERS.put("wayamba", "W");
        STANDARD_UNI_LETTERS.put("sabaragamuwa", "S");
        STANDARD_UNI_LETTERS.put("uva wellassa", "UW");
        STANDARD_UNI_LETTERS.put("vavuniya", "VA");
        STANDARD_UNI_LETTERS.put("gampaha wickramarachchi", "GW");
        STANDARD_UNI_LETTERS.put("visual and performing", "VP");
        STANDARD_UNI_LETTERS.put("visual & performing", "VP");
    }

    private static final Map<String, String> STANDARD_UNI_FULL_NAMES = new LinkedHashMap<>();
    static {
        STANDARD_UNI_FULL_NAMES.put("colombo", "University of Colombo");
        STANDARD_UNI_FULL_NAMES.put("peradeniya", "University of Peradeniya");
        STANDARD_UNI_FULL_NAMES.put("sri jayewardenepura", "University of Sri Jayewardenepura");
        STANDARD_UNI_FULL_NAMES.put("jayewardenepura", "University of Sri Jayewardenepura");
        STANDARD_UNI_FULL_NAMES.put("kelaniya", "University of Kelaniya");
        STANDARD_UNI_FULL_NAMES.put("moratuwa", "University of Moratuwa");
        STANDARD_UNI_FULL_NAMES.put("jaffna", "University of Jaffna");
        STANDARD_UNI_FULL_NAMES.put("ruhuna", "University of Ruhuna");
        STANDARD_UNI_FULL_NAMES.put("open university", "The Open University of Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("south eastern", "South Eastern University of Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("trincomalee campus", "Trincomalee Campus, Eastern University, Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("swami vipulananda", "Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("swamy vipulananda", "Swamy Vipulananda Institute of Aesthetic Studies, Eastern University, Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("eastern", "Eastern University, Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("rajarata", "Rajarata University of Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("wayamba", "Wayamba University of Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("sabaragamuwa", "Sabaragamuwa University of Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("uva wellassa", "Uva Wellassa University");
        STANDARD_UNI_FULL_NAMES.put("vavuniya", "University of Vavuniya, Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("gampaha wickramarachchi", "Gampaha Wickramarachchi University of Indigenous Medicine, Sri Lanka");
        STANDARD_UNI_FULL_NAMES.put("visual and performing", "University of the Visual & Performing Arts");
        STANDARD_UNI_FULL_NAMES.put("visual & performing", "University of the Visual & Performing Arts");
    }

    public record CourseUniParsed(String uniCode, String courseName, String universityName) {}

    public String generateCanonicalUgcCode(String courseName, String uniName) {
        String cKey = courseName != null ? courseName.trim().toLowerCase() : "";
        String uKey = uniName != null ? uniName.trim().toLowerCase() : "";

        // First check if a UniCode with this course and university already exists in the database
        Optional<UniCode> existing = findExistingUniCode(null, courseName, uniName);
        if (existing.isPresent() && existing.get().getCode() != null && !existing.get().getCode().isBlank()) {
            return existing.get().getCode();
        }

        String digits = cKey.replaceAll("[^0-9]", "");
        String cCode = digits.length() >= 3 ? digits.substring(0, 3) : String.format("%03d", Math.abs(cKey.hashCode() % 900) + 100);

        String uLetter = null;
        for (Map.Entry<String, String> entry : STANDARD_UNI_LETTERS.entrySet()) {
            if (uKey.contains(entry.getKey())) {
                uLetter = entry.getValue();
                break;
            }
        }
        if (uLetter == null) {
            String letters = uKey.replaceAll("[^a-zA-Z]", "").toUpperCase();
            uLetter = letters.length() >= 2 ? letters.substring(0, 2) : (letters.length() == 1 ? letters : "U");
        }

        return cCode + uLetter;
    }

    private String normalizeCourseForMatching(String raw) {
        if (raw == null) return "";
        String s = raw.replace("&", " and ")
                .replaceAll("[#*]", " ")
                .replaceAll("\\[.*?\\]", " ")
                .replaceAll("(?i)\\b(bio\\.sc|bio\\s*sc)\\b", "Biological Science")
                .replaceAll("(?i)\\b(phy\\.sc|phy\\s*sc)\\b", "Physical Science")
                .replaceAll("(?i)\\barts\\s*\\(sab\\)\\s*-\\s*[ab]\\b", "Arts (SAB)")
                .replaceAll("(?i)\\bmanagement\\s+studies\\s*\\(tv\\)\\s*-\\s*[ab]\\b", "Management Studies (TV)")
                .replaceAll("(?i)\\belectronic and intelligent systems\\b", "Electronic and Intelligent Systems Engineering (New)")
                .replaceAll("(?i)\\bphysical science -\\s*ict\\b", "Physical Science - ICT")
                .trim();
        if (s.equalsIgnoreCase("arts")) {
            s = "Arts (including Additional Intake)";
        }
        return s.replaceAll("[^A-Za-z0-9]", "").toLowerCase();
    }

    private String normalizeUniForMatching(String raw) {
        if (raw == null) return "";
        String s = raw.toLowerCase().trim();
        if (s.contains("south eastern")) return "southeastern";
        if (s.contains("trincomalee")) return "trincomalee";
        if (s.contains("vipulananda") || s.contains("swami") || s.contains("swamy")) return "vipulananda";
        if (s.contains("eastern")) return "eastern";
        if (s.contains("colombo")) return "colombo";
        if (s.contains("peradeniya")) return "peradeniya";
        if (s.contains("jayewardenepura")) return "jayewardenepura";
        if (s.contains("kelaniya")) return "kelaniya";
        if (s.contains("moratuwa")) return "moratuwa";
        if (s.contains("jaffna")) return "jaffna";
        if (s.contains("ruhuna")) return "ruhuna";
        if (s.contains("rajarata")) return "rajarata";
        if (s.contains("sabaragamuwa")) return "sabaragamuwa";
        if (s.contains("wayamba")) return "wayamba";
        if (s.contains("uva wellassa")) return "uvawellassa";
        if (s.contains("vavuniya")) return "vavuniya";
        if (s.contains("gampaha") || s.contains("wickramarachchi")) return "gampaha";
        if (s.contains("visual") && s.contains("performing")) return "visualandperforming";
        return s.replaceAll("[^a-z0-9]", "");
    }

    @Transactional(readOnly = true)
    public Optional<UniCode> findExistingUniCode(String preferredCode, String courseName, String uniName) {
        String cName = (courseName != null && !courseName.isBlank()) ? courseName.trim() : null;
        String uName = (uniName != null && !uniName.isBlank()) ? uniName.trim() : null;

        // 1. Direct match by preferred code
        String code = (preferredCode != null && !preferredCode.isBlank()) ? preferredCode.trim().toUpperCase() : null;
        if (code != null) {
            Optional<UniCode> byCode = uniCodeRepository.findByCode(code);
            if (byCode.isPresent()) {
                return byCode;
            }
        }

        // 2. Direct match by course and university
        if (cName != null && uName != null) {
            Optional<UniCode> byCourseAndUni = uniCodeRepository.findByCourseNameIgnoreCaseAndUniversityNameIgnoreCase(cName, uName);
            if (byCourseAndUni.isPresent()) {
                return byCourseAndUni;
            }

            // 3. Smart normalized match
            String normCourse = normalizeCourseForMatching(cName);
            String normUni = normalizeUniForMatching(uName);
            List<UniCode> allCandidates = uniCodeRepository.findAll();

            // Pass 1: Exact normalized match across both course and university
            for (UniCode candidate : allCandidates) {
                String cC = normalizeCourseForMatching(candidate.getCourseName());
                String cU = normalizeUniForMatching(candidate.getUniversityName());
                if (!cC.isBlank() && !cU.isBlank() && cC.equals(normCourse) && cU.equals(normUni)) {
                    return Optional.of(candidate);
                }
            }

            // Pass 2: Exact university match and minimal distance contains match
            UniCode bestMatch = null;
            int minLenDiff = Integer.MAX_VALUE;
            for (UniCode candidate : allCandidates) {
                String cC = normalizeCourseForMatching(candidate.getCourseName());
                String cU = normalizeUniForMatching(candidate.getUniversityName());
                if (!cC.isBlank() && !cU.isBlank() && cU.equals(normUni)) {
                    if (cC.equals(normCourse)) {
                        return Optional.of(candidate);
                    } else if (cC.contains(normCourse) || normCourse.contains(cC)) {
                        int diff = Math.abs(cC.length() - normCourse.length());
                        if (diff < minLenDiff) {
                            minLenDiff = diff;
                            bestMatch = candidate;
                        }
                    }
                }
            }
            if (bestMatch != null) {
                return Optional.of(bestMatch);
            }
        }

        return Optional.empty();
    }

    public UniCode resolveOrCreateUniCodeByCourseAndUni(String preferredCode, String courseName, String uniName) {
        return findExistingUniCode(preferredCode, courseName, uniName).orElse(null);
    }

    @Transactional
    public Cutoff createCutoff(Cutoff cutoff) {
        // Auto-fill from UniCode if uniCodeId provided
        if (cutoff.getUniCodeId() != null) {
            UniCode uc = uniCodeRepository.findById(cutoff.getUniCodeId()).orElse(null);
            if (uc != null) {
                if (cutoff.getUniCode() == null || cutoff.getUniCode().isBlank()) cutoff.setUniCode(uc.getCode());
                if (cutoff.getCourseName() == null || cutoff.getCourseName().isBlank()) cutoff.setCourseName(uc.getCourseName());
                if (cutoff.getUniversityName() == null || cutoff.getUniversityName().isBlank()) cutoff.setUniversityName(uc.getUniversityName());
            }
        } else {
            // Try to link to an existing UniCode if one exists in database
            Optional<UniCode> ucOpt = findExistingUniCode(cutoff.getUniCode(), cutoff.getCourseName(), cutoff.getUniversityName());
            if (ucOpt.isPresent()) {
                UniCode uc = ucOpt.get();
                cutoff.setUniCodeId(uc.getId());
                if (cutoff.getUniCode() == null || cutoff.getUniCode().isBlank()) cutoff.setUniCode(uc.getCode());
                if (cutoff.getCourseName() == null || cutoff.getCourseName().isBlank()) cutoff.setCourseName(uc.getCourseName());
                if (cutoff.getUniversityName() == null || cutoff.getUniversityName().isBlank()) cutoff.setUniversityName(uc.getUniversityName());
            }
        }

        // Guarantee uniCode string is populated for display
        if (cutoff.getUniCode() == null || cutoff.getUniCode().isBlank()) {
            cutoff.setUniCode(generateCanonicalUgcCode(cutoff.getCourseName(), cutoff.getUniversityName()));
        }
        if (cutoff.getAcademicYear() == null || cutoff.getAcademicYear().isBlank()) {
            cutoff.setAcademicYear("2024/2025");
        } else {
            cutoff.setAcademicYear(cutoff.getAcademicYear().trim());
        }
        if (cutoff.getUniCode() != null) {
            cutoff.setUniCode(cutoff.getUniCode().trim().toUpperCase());
        }

        // Deduplication: check if cutoff record already exists for this UniCode / Course+Uni in this academic year
        Optional<Cutoff> existingOpt = Optional.empty();
        if (cutoff.getUniCodeId() != null) {
            existingOpt = cutoffRepository.findFirstByUniCodeIdAndAcademicYear(cutoff.getUniCodeId(), cutoff.getAcademicYear());
        }
        if (existingOpt.isEmpty() && cutoff.getUniCode() != null && !cutoff.getUniCode().isBlank()) {
            existingOpt = cutoffRepository.findFirstByUniCodeIgnoreCaseAndAcademicYear(cutoff.getUniCode(), cutoff.getAcademicYear());
        }
        if (existingOpt.isEmpty() && cutoff.getCourseName() != null && !cutoff.getCourseName().isBlank()
                && cutoff.getUniversityName() != null && !cutoff.getUniversityName().isBlank()) {
            existingOpt = cutoffRepository.findFirstByCourseNameIgnoreCaseAndUniversityNameIgnoreCaseAndAcademicYear(
                    cutoff.getCourseName().trim(), cutoff.getUniversityName().trim(), cutoff.getAcademicYear());
        }

        if (existingOpt.isPresent()) {
            Cutoff existing = existingOpt.get();
            copyCutoffFields(existing, cutoff);
            return cutoffRepository.saveAndFlush(existing);
        }

        return cutoffRepository.saveAndFlush(cutoff);
    }

    private void copyCutoffFields(Cutoff target, Cutoff source) {
        if (source.getUniCodeId() != null) target.setUniCodeId(source.getUniCodeId());
        if (source.getUniCode() != null && !source.getUniCode().isBlank()) target.setUniCode(source.getUniCode().trim().toUpperCase());
        if (source.getCourseName() != null && !source.getCourseName().isBlank()) target.setCourseName(source.getCourseName().trim());
        if (source.getUniversityName() != null && !source.getUniversityName().isBlank()) target.setUniversityName(source.getUniversityName().trim());
        if (source.getAcademicYear() != null && !source.getAcademicYear().isBlank()) target.setAcademicYear(source.getAcademicYear().trim());

        // Update all 25 districts from source
        target.setColombo(source.getColombo());
        target.setGampaha(source.getGampaha());
        target.setKalutara(source.getKalutara());
        target.setKandy(source.getKandy());
        target.setMatale(source.getMatale());
        target.setNuwaraEliya(source.getNuwaraEliya());
        target.setGalle(source.getGalle());
        target.setMatara(source.getMatara());
        target.setHambantota(source.getHambantota());
        target.setJaffna(source.getJaffna());
        target.setKilinochchi(source.getKilinochchi());
        target.setMannar(source.getMannar());
        target.setVavuniya(source.getVavuniya());
        target.setMullaitivu(source.getMullaitivu());
        target.setBatticaloa(source.getBatticaloa());
        target.setAmpara(source.getAmpara());
        target.setTrincomalee(source.getTrincomalee());
        target.setKurunegala(source.getKurunegala());
        target.setPuttalam(source.getPuttalam());
        target.setAnuradhapura(source.getAnuradhapura());
        target.setPolonnaruwa(source.getPolonnaruwa());
        target.setBadulla(source.getBadulla());
        target.setMonaragala(source.getMonaragala());
        target.setRatnapura(source.getRatnapura());
        target.setKegalle(source.getKegalle());
        target.setNvqDistricts(source.getNvqDistricts());
    }

    @Transactional
    public Cutoff createCutoffFromMap(java.util.Map<String, Object> payload) {
        Cutoff cutoff = new Cutoff();
        applyMetadata(cutoff, payload);
        populateDistrictsAndNvq(cutoff, payload);
        return createCutoff(cutoff);
    }

    @Transactional
    public Cutoff updateCutoff(UUID id, Cutoff updated) {
        Cutoff existing = getCutoffById(id);

        String targetUniCode = (updated.getUniCode() != null && !updated.getUniCode().isBlank())
                ? updated.getUniCode().trim().toUpperCase() : existing.getUniCode();
        String targetYear = (updated.getAcademicYear() != null && !updated.getAcademicYear().isBlank())
                ? updated.getAcademicYear().trim() : existing.getAcademicYear();

        // Check if another cutoff already has this UniCode and year
        Optional<Cutoff> dupCheck = cutoffRepository.findFirstByUniCodeIgnoreCaseAndAcademicYear(targetUniCode, targetYear);
        if (dupCheck.isPresent() && !dupCheck.get().getId().equals(id)) {
            throw new IllegalArgumentException("A cutoff record for Uni-Code " + targetUniCode + " in academic year " + targetYear + " already exists.");
        }

        existing.setUniCodeId(updated.getUniCodeId());
        existing.setUniCode(targetUniCode);
        existing.setCourseName(updated.getCourseName());
        existing.setUniversityName(updated.getUniversityName());
        existing.setAcademicYear(targetYear);

        // Update all 25 districts
        existing.setColombo(updated.getColombo());
        existing.setGampaha(updated.getGampaha());
        existing.setKalutara(updated.getKalutara());
        existing.setKandy(updated.getKandy());
        existing.setMatale(updated.getMatale());
        existing.setNuwaraEliya(updated.getNuwaraEliya());
        existing.setGalle(updated.getGalle());
        existing.setMatara(updated.getMatara());
        existing.setHambantota(updated.getHambantota());
        existing.setJaffna(updated.getJaffna());
        existing.setKilinochchi(updated.getKilinochchi());
        existing.setMannar(updated.getMannar());
        existing.setVavuniya(updated.getVavuniya());
        existing.setMullaitivu(updated.getMullaitivu());
        existing.setBatticaloa(updated.getBatticaloa());
        existing.setAmpara(updated.getAmpara());
        existing.setTrincomalee(updated.getTrincomalee());
        existing.setKurunegala(updated.getKurunegala());
        existing.setPuttalam(updated.getPuttalam());
        existing.setAnuradhapura(updated.getAnuradhapura());
        existing.setPolonnaruwa(updated.getPolonnaruwa());
        existing.setBadulla(updated.getBadulla());
        existing.setMonaragala(updated.getMonaragala());
        existing.setRatnapura(updated.getRatnapura());
        existing.setKegalle(updated.getKegalle());
        existing.setNvqDistricts(updated.getNvqDistricts());

        return cutoffRepository.saveAndFlush(existing);
    }

    @Transactional
    public Cutoff updateCutoffFromMap(UUID id, java.util.Map<String, Object> payload) {
        Cutoff existing = getCutoffById(id);
        applyMetadata(existing, payload);
        populateDistrictsAndNvq(existing, payload);
        return cutoffRepository.saveAndFlush(existing);
    }

    private void applyMetadata(Cutoff cutoff, java.util.Map<String, Object> p) {
        if (p.containsKey("academicYear") && p.get("academicYear") != null && !p.get("academicYear").toString().isBlank()) {
            cutoff.setAcademicYear(p.get("academicYear").toString().trim());
        } else if (cutoff.getAcademicYear() == null || cutoff.getAcademicYear().isBlank()) {
            cutoff.setAcademicYear("2024/2025");
        }
        if (p.containsKey("uniCode") && p.get("uniCode") != null && !p.get("uniCode").toString().isBlank()) {
            cutoff.setUniCode(p.get("uniCode").toString().trim().toUpperCase());
        }
        if (p.containsKey("courseName") && p.get("courseName") != null) {
            cutoff.setCourseName(p.get("courseName").toString().trim());
        }
        if (p.containsKey("universityName") && p.get("universityName") != null) {
            cutoff.setUniversityName(p.get("universityName").toString().trim());
        }
        if (p.containsKey("uniCodeId") && p.get("uniCodeId") != null && !p.get("uniCodeId").toString().isBlank()) {
            try {
                cutoff.setUniCodeId(UUID.fromString(p.get("uniCodeId").toString().trim()));
            } catch (Exception ignored) {}
        }

        // Link to existing UniCode if available
        if (cutoff.getUniCodeId() == null) {
            Optional<UniCode> ucOpt = findExistingUniCode(cutoff.getUniCode(), cutoff.getCourseName(), cutoff.getUniversityName());
            if (ucOpt.isPresent()) {
                UniCode uc = ucOpt.get();
                cutoff.setUniCodeId(uc.getId());
                if (cutoff.getUniCode() == null || cutoff.getUniCode().isBlank()) cutoff.setUniCode(uc.getCode());
                if (cutoff.getCourseName() == null || cutoff.getCourseName().isBlank()) cutoff.setCourseName(uc.getCourseName());
                if (cutoff.getUniversityName() == null || cutoff.getUniversityName().isBlank()) cutoff.setUniversityName(uc.getUniversityName());
            }
        }
        if (cutoff.getUniCode() == null || cutoff.getUniCode().isBlank()) {
            cutoff.setUniCode(generateCanonicalUgcCode(cutoff.getCourseName(), cutoff.getUniversityName()));
        }
    }

    private void populateDistrictsAndNvq(Cutoff cutoff, java.util.Map<String, Object> p) {
        java.util.Set<String> nvqSet = new java.util.LinkedHashSet<>();
        if (cutoff.getNvqDistricts() != null && !cutoff.getNvqDistricts().isBlank()) {
            for (String s : cutoff.getNvqDistricts().split(",")) {
                if (!s.isBlank()) nvqSet.add(s.trim().toLowerCase());
            }
        }

        // 1. Process explicit nvqDistricts string or collection if present
        if (p.containsKey("nvqDistricts")) {
            Object explicitNvq = p.get("nvqDistricts");
            nvqSet.clear();
            if (explicitNvq instanceof java.util.Collection<?> coll) {
                for (Object o : coll) {
                    if (o != null && !o.toString().isBlank()) nvqSet.add(o.toString().trim().toLowerCase());
                }
            } else if (explicitNvq instanceof String str) {
                for (String s : str.split(",")) {
                    if (!s.isBlank()) nvqSet.add(s.trim().toLowerCase());
                }
            }
        }

        // 2. Process each of the 25 districts if present in p
        updateDistrictIfPresent("colombo", p, nvqSet, cutoff::setColombo);
        updateDistrictIfPresent("gampaha", p, nvqSet, cutoff::setGampaha);
        updateDistrictIfPresent("kalutara", p, nvqSet, cutoff::setKalutara);
        updateDistrictIfPresent("kandy", p, nvqSet, cutoff::setKandy);
        updateDistrictIfPresent("matale", p, nvqSet, cutoff::setMatale);
        updateDistrictIfPresent("nuwaraEliya", p, nvqSet, cutoff::setNuwaraEliya);
        updateDistrictIfPresent("galle", p, nvqSet, cutoff::setGalle);
        updateDistrictIfPresent("matara", p, nvqSet, cutoff::setMatara);
        updateDistrictIfPresent("hambantota", p, nvqSet, cutoff::setHambantota);
        updateDistrictIfPresent("jaffna", p, nvqSet, cutoff::setJaffna);
        updateDistrictIfPresent("kilinochchi", p, nvqSet, cutoff::setKilinochchi);
        updateDistrictIfPresent("mannar", p, nvqSet, cutoff::setMannar);
        updateDistrictIfPresent("vavuniya", p, nvqSet, cutoff::setVavuniya);
        updateDistrictIfPresent("mullaitivu", p, nvqSet, cutoff::setMullaitivu);
        updateDistrictIfPresent("batticaloa", p, nvqSet, cutoff::setBatticaloa);
        updateDistrictIfPresent("ampara", p, nvqSet, cutoff::setAmpara);
        updateDistrictIfPresent("trincomalee", p, nvqSet, cutoff::setTrincomalee);
        updateDistrictIfPresent("kurunegala", p, nvqSet, cutoff::setKurunegala);
        updateDistrictIfPresent("puttalam", p, nvqSet, cutoff::setPuttalam);
        updateDistrictIfPresent("anuradhapura", p, nvqSet, cutoff::setAnuradhapura);
        updateDistrictIfPresent("polonnaruwa", p, nvqSet, cutoff::setPolonnaruwa);
        updateDistrictIfPresent("badulla", p, nvqSet, cutoff::setBadulla);
        updateDistrictIfPresent("monaragala", p, nvqSet, cutoff::setMonaragala);
        updateDistrictIfPresent("ratnapura", p, nvqSet, cutoff::setRatnapura);
        updateDistrictIfPresent("kegalle", p, nvqSet, cutoff::setKegalle);

        cutoff.setNvqDistricts(nvqSet.isEmpty() ? null : String.join(",", nvqSet));
    }

    private void updateDistrictIfPresent(String districtKey, java.util.Map<String, Object> p, java.util.Set<String> nvqSet, java.util.function.Consumer<java.math.BigDecimal> setter) {
        String snake = districtKey.replaceAll("([a-z])([A-Z])", "$1_$2").toLowerCase();
        if (p.containsKey(districtKey) || p.containsKey(snake)) {
            setter.accept(parseDistrictValue(districtKey, p, nvqSet));
        }
    }

    private java.math.BigDecimal parseDistrictValue(String districtKey, java.util.Map<String, Object> p, java.util.Set<String> nvqSet) {
        String snake = districtKey.replaceAll("([a-z])([A-Z])", "$1_$2").toLowerCase();
        Object raw = p.getOrDefault(districtKey, p.get(snake));
        if (raw == null) {
            return null;
        }

        String str = raw.toString().trim();
        if (str.isEmpty() || str.equals("-") || str.equals("–") || str.equals("—")
                || str.equalsIgnoreCase("null") || str.equalsIgnoreCase("n/a")
                || str.equalsIgnoreCase("nqc") || str.equalsIgnoreCase("n.q.c.") || str.equalsIgnoreCase("n.q.c")) {
            nvqSet.remove(districtKey.toLowerCase());
            return null;
        }

        if (str.toUpperCase().contains("NVQ")) {
            nvqSet.add(districtKey.toLowerCase());
            return null;
        }

        try {
            java.math.BigDecimal bd = new java.math.BigDecimal(str.replaceAll("\\s+", ""));
            // UGC Handbook cutoff scores: standard Z-scores range between -4.0000 and 4.0000
            if (bd.compareTo(new java.math.BigDecimal("-4.0000")) < 0 || bd.compareTo(new java.math.BigDecimal("4.0000")) > 0) {
                log.warn("District {} score {} is outside standard UGC Handbook Z-score range [-4.0000, 4.0000]", districtKey, bd);
                return null;
            }
            // If numerical, remove from NVQ set
            nvqSet.remove(districtKey.toLowerCase());
            return bd;
        } catch (Exception e) {
            return null;
        }
    }

    @Transactional
    public void deleteCutoff(UUID id) {
        cutoffRepository.deleteById(id);
    }

    @Transactional
    public void deleteAllCutoffs(String academicYear) {
        if (academicYear != null && !academicYear.isBlank()) {
            List<Cutoff> list = cutoffRepository.findByAcademicYearOrderByUniCodeAsc(academicYear);
            cutoffRepository.deleteAll(list);
        } else {
            cutoffRepository.deleteAll();
        }
    }

    public static final List<String> DISTRICT_KEYS = List.of(
            "colombo", "gampaha", "kalutara", "kandy", "matale", "nuwaraEliya",
            "galle", "matara", "hambantota", "jaffna", "kilinochchi", "mannar",
            "vavuniya", "mullaitivu", "batticaloa", "ampara", "trincomalee",
            "kurunegala", "puttalam", "anuradhapura", "polonnaruwa", "badulla",
            "monaragala", "ratnapura", "kegalle"
    );

    public static final List<String> DISTRICT_LABELS = List.of(
            "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya",
            "Galle", "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar",
            "Vavuniya", "Mullaitivu", "Batticaloa", "Ampara", "Trincomalee",
            "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla",
            "Monaragala", "Ratnapura", "Kegalle"
    );

    /**
     * Batch import cutoff records from JSON payload list.
     * Updates matching records or inserts new ones without wrapping the entire batch in a single aborted transaction.
     */
    public Map<String, Object> batchImportCutoffs(List<Map<String, Object>> rows, String fallbackYear) {
        int created = 0;
        int updated = 0;
        List<String> errors = new ArrayList<>();

        // In-memory lookup cache to guarantee zero duplicate records if the file contains repeated rows
        Map<String, UUID> batchResolvedIds = new HashMap<>();

        for (int i = 0; i < rows.size(); i++) {
            Map<String, Object> row = rows.get(i);
            try {
                String courseName = getStringField(row, "courseName", "courseofstudy", "course");
                String universityName = getStringField(row, "universityName", "university", "offeringuniversity");
                String uniCode = getStringField(row, "uniCode", "code", "coursecode");
                String academicYear = getStringField(row, "academicYear", "year");

                if (academicYear.isBlank() && fallbackYear != null && !fallbackYear.isBlank()) {
                    academicYear = fallbackYear.trim();
                    row.put("academicYear", academicYear);
                } else if (academicYear.isBlank()) {
                    academicYear = "2024/2025";
                    row.put("academicYear", academicYear);
                }

                if (courseName.isBlank() && uniCode.isBlank()) {
                    continue; // Skip empty row
                }

                // Link to UniCode if one already exists in the database; do NOT auto-create dummy courses/unicodes
                Optional<UniCode> ucOpt = findExistingUniCode(uniCode, courseName, universityName);
                UUID uniCodeId = ucOpt.map(UniCode::getId).orElse(null);
                if (uniCode.isBlank()) {
                    if (ucOpt.isPresent() && ucOpt.get().getCode() != null) {
                        uniCode = ucOpt.get().getCode();
                    } else {
                        uniCode = generateCanonicalUgcCode(courseName, universityName);
                    }
                }
                row.put("uniCode", uniCode);
                row.put("uniCodeId", uniCodeId);
                if (courseName.isBlank() && ucOpt.isPresent()) {
                    courseName = ucOpt.get().getCourseName();
                    row.put("courseName", courseName);
                }
                if (universityName.isBlank() && ucOpt.isPresent()) {
                    universityName = ucOpt.get().getUniversityName();
                    row.put("universityName", universityName);
                }

                String keyByCode = (uniCode + "::" + academicYear).toUpperCase();
                String keyByCourseUni = (courseName + "::" + universityName + "::" + academicYear).toLowerCase();

                Optional<Cutoff> existingOpt = Optional.empty();

                // 1. Check in-memory batch cache first
                if (batchResolvedIds.containsKey(keyByCode)) {
                    existingOpt = cutoffRepository.findById(batchResolvedIds.get(keyByCode));
                } else if (batchResolvedIds.containsKey(keyByCourseUni)) {
                    existingOpt = cutoffRepository.findById(batchResolvedIds.get(keyByCourseUni));
                }

                // 2. Check in database
                if (existingOpt.isEmpty()) {
                    existingOpt = cutoffRepository.findFirstByUniCodeIdAndAcademicYear(uniCodeId, academicYear);
                }
                if (existingOpt.isEmpty() && !uniCode.isBlank()) {
                    existingOpt = cutoffRepository.findFirstByUniCodeIgnoreCaseAndAcademicYear(uniCode, academicYear);
                }
                if (existingOpt.isEmpty() && !courseName.isBlank() && !universityName.isBlank()) {
                    existingOpt = cutoffRepository.findFirstByCourseNameIgnoreCaseAndUniversityNameIgnoreCaseAndAcademicYear(
                            courseName, universityName, academicYear);
                }

                if (existingOpt.isPresent()) {
                    Cutoff savedCutoff = updateCutoffFromMap(existingOpt.get().getId(), row);
                    batchResolvedIds.put(keyByCode, savedCutoff.getId());
                    batchResolvedIds.put(keyByCourseUni, savedCutoff.getId());
                    updated++;
                } else {
                    Cutoff savedCutoff = createCutoffFromMap(row);
                    batchResolvedIds.put(keyByCode, savedCutoff.getId());
                    batchResolvedIds.put(keyByCourseUni, savedCutoff.getId());
                    created++;
                }
            } catch (Exception e) {
                log.warn("Error importing row {}: {}", i + 1, e.getMessage(), e);
                errors.add(String.format("Row %d: %s", i + 1, e.getMessage()));
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", true);
        result.put("totalRows", rows.size());
        result.put("created", created);
        result.put("updated", updated);
        result.put("errors", errors);
        return result;
    }

    /**
     * Universal file importer: automatically detects XLSX vs CSV and imports.
     */
    public Map<String, Object> importCutoffsFromFile(InputStream inputStream, String filename, String fallbackYear) throws Exception {
        byte[] fileBytes = inputStream.readAllBytes();
        boolean isXlsx = (filename != null && (filename.toLowerCase().endsWith(".xlsx") || filename.toLowerCase().endsWith(".xls")))
                || (fileBytes.length >= 4 && fileBytes[0] == 0x50 && fileBytes[1] == 0x4B && fileBytes[2] == 0x03 && fileBytes[3] == 0x04);

        if (isXlsx) {
            return importCutoffsFromXlsx(new java.io.ByteArrayInputStream(fileBytes), fallbackYear);
        } else {
            return importCutoffsFromCsv(new java.io.ByteArrayInputStream(fileBytes), fallbackYear);
        }
    }

    /**
     * Parse and import cutoffs from an uploaded XLSX (Excel) input stream using Apache POI.
     */
    public Map<String, Object> importCutoffsFromXlsx(InputStream inputStream, String fallbackYear) throws Exception {
        List<List<String>> sheetRows = new ArrayList<>();
        try (org.apache.poi.ss.usermodel.Workbook workbook = org.apache.poi.ss.usermodel.WorkbookFactory.create(inputStream)) {
            org.apache.poi.ss.usermodel.Sheet sheet = workbook.getSheetAt(0);
            org.apache.poi.ss.usermodel.DataFormatter formatter = new org.apache.poi.ss.usermodel.DataFormatter();
            for (org.apache.poi.ss.usermodel.Row row : sheet) {
                List<String> cells = new ArrayList<>();
                int lastCell = Math.max(row.getLastCellNum(), 0);
                for (int cn = 0; cn < lastCell; cn++) {
                    org.apache.poi.ss.usermodel.Cell cell = row.getCell(cn, org.apache.poi.ss.usermodel.Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);
                    if (cell == null) {
                        cells.add("");
                    } else {
                        cells.add(formatter.formatCellValue(cell).trim());
                    }
                }
                sheetRows.add(cells);
            }
        }
        if (sheetRows.isEmpty()) {
            throw new IllegalArgumentException("The uploaded Excel (XLSX) file is empty.");
        }

        List<String> rawHeaders = sheetRows.get(0);
        Map<String, Integer> colIndex = new HashMap<>();
        for (int i = 0; i < rawHeaders.size(); i++) {
            String clean = rawHeaders.get(i).toLowerCase().replaceAll("[^a-z0-9]", "");
            colIndex.put(clean, i);
        }

        List<Map<String, Object>> parsedRows = new ArrayList<>();
        for (int r = 1; r < sheetRows.size(); r++) {
            List<String> cells = sheetRows.get(r);
            if (cells.isEmpty()) continue;
            Map<String, Object> rowMap = parseRowMap(cells, colIndex);
            if (!rowMap.isEmpty()) {
                parsedRows.add(rowMap);
            }
        }

        return batchImportCutoffs(parsedRows, fallbackYear);
    }

    /**
     * Parse and import cutoffs from an uploaded CSV input stream.
     */
    public Map<String, Object> importCutoffsFromCsv(InputStream inputStream, String fallbackYear) throws Exception {
        List<Map<String, Object>> parsedRows = new ArrayList<>();
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            if (headerLine == null || headerLine.isBlank()) {
                throw new IllegalArgumentException("The uploaded CSV file is empty.");
            }

            List<String> rawHeaders = parseCsvLine(headerLine);
            Map<String, Integer> colIndex = new HashMap<>();
            for (int i = 0; i < rawHeaders.size(); i++) {
                String clean = rawHeaders.get(i).toLowerCase().replaceAll("[^a-z0-9]", "");
                colIndex.put(clean, i);
            }

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.trim().isEmpty()) continue;
                List<String> cells = parseCsvLine(line);
                if (cells.isEmpty()) continue;

                Map<String, Object> rowMap = parseRowMap(cells, colIndex);
                if (!rowMap.isEmpty()) {
                    parsedRows.add(rowMap);
                }
            }
        }

        return batchImportCutoffs(parsedRows, fallbackYear);
    }

    /**
     * Maps extracted cell values to cutoff fields based on matched header columns.
     * Supports both separate (Course, University) and combined ("Course & University") columns.
     */
    private Map<String, Object> parseRowMap(List<String> cells, Map<String, Integer> colIndex) {
        Map<String, Object> rowMap = new HashMap<>();

        // 1. Match separate metadata columns
        setFieldIfPresent(rowMap, "courseName", cells, colIndex, "courseofstudy", "coursename", "course", "name");
        setFieldIfPresent(rowMap, "universityName", cells, colIndex, "university", "universityname", "offeringuniversity", "campus");
        setFieldIfPresent(rowMap, "uniCode", cells, colIndex, "coursecode", "unicode", "code");
        setFieldIfPresent(rowMap, "academicYear", cells, colIndex, "academicyear", "year");

        // 2. Match combined Course & University column (e.g. "Course & University", "Course and University", "Course / University")
        if (!rowMap.containsKey("courseName") || rowMap.get("courseName").toString().isBlank()) {
            String combined = getFieldIfPresent(cells, colIndex, "courseuniversity", "courseanduniversity", "courseuniv", "courseanduniv", "coursesanduniversities");
            if (!combined.isBlank()) {
                CourseUniParsed parsed = parseCourseAndUniversity(combined);
                if (parsed.uniCode() != null && !parsed.uniCode().isBlank() && (!rowMap.containsKey("uniCode") || rowMap.get("uniCode").toString().isBlank())) {
                    rowMap.put("uniCode", parsed.uniCode());
                }
                if (!parsed.courseName().isBlank()) rowMap.put("courseName", parsed.courseName());
                if (!parsed.universityName().isBlank()) rowMap.put("universityName", parsed.universityName());
            }
        }

        // 3. Match 25 district columns
        for (String dKey : DISTRICT_KEYS) {
            String cleanKey = dKey.toLowerCase().replaceAll("[^a-z0-9]", "");
            if (colIndex.containsKey(cleanKey)) {
                int idx = colIndex.get(cleanKey);
                if (idx < cells.size()) {
                    rowMap.put(dKey, cells.get(idx));
                }
            } else if (cleanKey.equals("nuwaraeliya") && colIndex.containsKey("nuwara")) {
                int idx = colIndex.get("nuwara");
                if (idx < cells.size()) rowMap.put(dKey, cells.get(idx));
            } else if (cleanKey.equals("kegalle") && colIndex.containsKey("kegalla")) {
                int idx = colIndex.get("kegalla");
                if (idx < cells.size()) rowMap.put(dKey, cells.get(idx));
            } else if (cleanKey.equals("ratnapura") && colIndex.containsKey("rathnapura")) {
                int idx = colIndex.get("rathnapura");
                if (idx < cells.size()) rowMap.put(dKey, cells.get(idx));
            }
        }

        // 4. Match NVQ Districts
        setFieldIfPresent(rowMap, "nvqDistricts", cells, colIndex, "nvqdistricts", "nvq", "nvqpathways");

        return rowMap;
    }

    /**
     * Splits combined "Course & University" strings into Course Name and University Name,
     * extracting optional leading Uni-Code prefix if present.
     */
    private CourseUniParsed parseCourseAndUniversity(String combined) {
        if (combined == null || combined.isBlank()) {
            return new CourseUniParsed("", "", "");
        }
        String text = combined.trim();

        // 1. Check for leading Uni-Code prefix (e.g. "103C - Course", "103C: Course", "[103C] Course", "(103C) Course")
        String extractedCode = "";
        java.util.regex.Matcher codeMatcher = java.util.regex.Pattern.compile("^[\\[\\(]?([0-9]{3}[A-Za-z]{0,3})[\\]\\)]?\\s*[-:–—|\\s]+\\s*(.*)$").matcher(text);
        if (codeMatcher.matches()) {
            extractedCode = codeMatcher.group(1).trim().toUpperCase();
            text = codeMatcher.group(2).trim();
        }

        // 2. Extract Course and University from remaining text
        String course = "";
        String uni = "";

        // Check parenthetical university: "Course Name (University Name)" only if parenthesis is at the end of text
        int closeParen = text.lastIndexOf(')');
        int openParen = text.lastIndexOf('(');
        if (closeParen == text.length() - 1 && openParen > 0 && closeParen > openParen) {
            String candidateUni = text.substring(openParen + 1, closeParen).trim();
            String uLower = candidateUni.toLowerCase();
            if (uLower.contains("uni") || uLower.contains("campus") || uLower.contains("institute")
                    || STANDARD_UNI_LETTERS.keySet().stream().anyMatch(uLower::contains)) {
                course = text.substring(0, openParen).trim();
                uni = candidateUni;
            }
        }

        // Check " - ", " – ", " — " separator (from right to left)
        if (uni.isBlank()) {
            int dashIdx = text.lastIndexOf(" - ");
            if (dashIdx < 0) dashIdx = text.lastIndexOf(" – ");
            if (dashIdx < 0) dashIdx = text.lastIndexOf(" — ");
            if (dashIdx > 0) {
                course = text.substring(0, dashIdx).trim();
                uni = text.substring(dashIdx + 3).trim();
            }
        }

        // Check " at " separator
        if (uni.isBlank()) {
            int atIdx = text.toLowerCase().lastIndexOf(" at ");
            if (atIdx > 0) {
                course = text.substring(0, atIdx).trim();
                uni = text.substring(atIdx + 4).trim();
            }
        }

        // Match known universities in database or standard list
        if (uni.isBlank()) {
            for (Map.Entry<String, String> entry : STANDARD_UNI_FULL_NAMES.entrySet()) {
                if (text.toLowerCase().contains(entry.getKey())) {
                    uni = entry.getValue();
                    course = text.replaceAll("(?i)" + java.util.regex.Pattern.quote(entry.getKey()), "").trim();
                    course = course.replaceAll("^[-–—,: ()\\[\\]]+|[-–—,: ()\\[\\]]+$", "").trim();
                    break;
                }
            }
        }

        // Fallback for parenthetical university if still not resolved
        if (uni.isBlank() && closeParen == text.length() - 1 && openParen > 0) {
            course = text.substring(0, openParen).trim();
            uni = text.substring(openParen + 1, closeParen).trim();
        }

        if (course.isBlank()) {
            course = text;
        }

        // Clean up course name: strip leading/trailing separators
        course = course.replaceAll("^[-–—,:\\s]+|[-–—,:\\s]+$", "").trim();
        if (course.contains("(") && !course.contains(")")) course = course + ")";
        if (course.contains(")") && !course.contains("(")) course = course.replace(")", "");
        uni = uni.replaceAll("^[-–—,:\\s]+|[-–—,:\\s]+$", "").trim();

        // Normalize university name to official title if short name given
        if (!uni.isBlank()) {
            String uLower = uni.toLowerCase();
            for (Map.Entry<String, String> entry : STANDARD_UNI_FULL_NAMES.entrySet()) {
                if (uLower.contains(entry.getKey())) {
                    uni = entry.getValue();
                    break;
                }
            }
        }

        return new CourseUniParsed(extractedCode, course, uni);
    }

    /**
     * Native XLSX parser using JDK standard ZipInputStream and StAX XMLStreamReader.
     * Zero external dependencies, fast streaming memory profile.
     */
    private List<List<String>> parseXlsxRows(InputStream inputStream) throws Exception {
        List<String> sharedStrings = new ArrayList<>();
        byte[] sheetBytes = null;

        try (java.util.zip.ZipInputStream zis = new java.util.zip.ZipInputStream(inputStream)) {
            java.util.zip.ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                String name = entry.getName();
                if (name.equals("xl/sharedStrings.xml")) {
                    sharedStrings = parseSharedStrings(new java.io.ByteArrayInputStream(zis.readAllBytes()));
                } else if (name.equals("xl/worksheets/sheet1.xml") || (sheetBytes == null && name.startsWith("xl/worksheets/sheet") && name.endsWith(".xml"))) {
                    sheetBytes = zis.readAllBytes();
                }
                zis.closeEntry();
            }
        }

        if (sheetBytes == null) {
            throw new IllegalArgumentException("No valid worksheet found in the uploaded Excel XLSX file.");
        }

        return parseSheetXml(new java.io.ByteArrayInputStream(sheetBytes), sharedStrings);
    }

    private List<String> parseSharedStrings(InputStream xmlIs) throws Exception {
        List<String> list = new ArrayList<>();
        javax.xml.stream.XMLInputFactory factory = javax.xml.stream.XMLInputFactory.newInstance();
        factory.setProperty(javax.xml.stream.XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, Boolean.FALSE);
        factory.setProperty(javax.xml.stream.XMLInputFactory.SUPPORT_DTD, Boolean.FALSE);
        javax.xml.stream.XMLStreamReader reader = factory.createXMLStreamReader(xmlIs);

        StringBuilder currentSi = null;
        boolean inT = false;

        while (reader.hasNext()) {
            int event = reader.next();
            if (event == javax.xml.stream.XMLStreamConstants.START_ELEMENT) {
                String localName = reader.getLocalName();
                if ("si".equals(localName)) {
                    currentSi = new StringBuilder();
                } else if ("t".equals(localName)) {
                    inT = true;
                }
            } else if (event == javax.xml.stream.XMLStreamConstants.CHARACTERS) {
                if (inT && currentSi != null) {
                    currentSi.append(reader.getText());
                }
            } else if (event == javax.xml.stream.XMLStreamConstants.END_ELEMENT) {
                String localName = reader.getLocalName();
                if ("t".equals(localName)) {
                    inT = false;
                } else if ("si".equals(localName)) {
                    list.add(currentSi != null ? currentSi.toString().trim() : "");
                    currentSi = null;
                }
            }
        }
        reader.close();
        return list;
    }

    private List<List<String>> parseSheetXml(InputStream xmlIs, List<String> sharedStrings) throws Exception {
        List<List<String>> rows = new ArrayList<>();
        javax.xml.stream.XMLInputFactory factory = javax.xml.stream.XMLInputFactory.newInstance();
        factory.setProperty(javax.xml.stream.XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, Boolean.FALSE);
        factory.setProperty(javax.xml.stream.XMLInputFactory.SUPPORT_DTD, Boolean.FALSE);
        javax.xml.stream.XMLStreamReader reader = factory.createXMLStreamReader(xmlIs);

        List<String> currentRow = null;
        StringBuilder currentVal = null;
        String cellType = null;
        String cellRef = null;
        boolean inValueOrText = false;

        while (reader.hasNext()) {
            int event = reader.next();
            if (event == javax.xml.stream.XMLStreamConstants.START_ELEMENT) {
                String localName = reader.getLocalName();
                if ("row".equals(localName)) {
                    currentRow = new ArrayList<>();
                } else if ("c".equals(localName)) {
                    cellType = reader.getAttributeValue(null, "t");
                    cellRef = reader.getAttributeValue(null, "r");
                    currentVal = new StringBuilder();
                    inValueOrText = false;
                } else if ("v".equals(localName) || "t".equals(localName)) {
                    inValueOrText = true;
                } else if ("f".equals(localName)) {
                    inValueOrText = false;
                }
            } else if (event == javax.xml.stream.XMLStreamConstants.CHARACTERS) {
                if (inValueOrText && currentVal != null) {
                    currentVal.append(reader.getText());
                }
            } else if (event == javax.xml.stream.XMLStreamConstants.END_ELEMENT) {
                String localName = reader.getLocalName();
                if ("v".equals(localName) || "t".equals(localName)) {
                    inValueOrText = false;
                } else if ("c".equals(localName)) {
                    if (currentRow != null) {
                        int targetCol = cellRefToColIndex(cellRef);
                        while (targetCol >= 0 && currentRow.size() < targetCol) {
                            currentRow.add("");
                        }
                        String raw = currentVal != null ? currentVal.toString().trim() : "";
                        String resolved = raw;
                        if ("s".equals(cellType)) {
                            try {
                                int sIdx = Integer.parseInt(raw);
                                if (sIdx >= 0 && sIdx < sharedStrings.size()) {
                                    resolved = sharedStrings.get(sIdx);
                                }
                            } catch (Exception ignored) {}
                        }
                        currentRow.add(resolved);
                    }
                    cellType = null;
                    cellRef = null;
                    currentVal = null;
                } else if ("row".equals(localName)) {
                    if (currentRow != null && !currentRow.isEmpty()) {
                        rows.add(currentRow);
                    }
                    currentRow = null;
                }
            }
        }
        reader.close();
        return rows;
    }

    private int cellRefToColIndex(String ref) {
        if (ref == null || ref.isBlank()) return -1;
        int col = 0;
        for (int i = 0; i < ref.length(); i++) {
            char ch = ref.charAt(i);
            if (Character.isLetter(ch)) {
                col = col * 26 + (Character.toUpperCase(ch) - 'A' + 1);
            } else {
                break;
            }
        }
        return Math.max(0, col - 1);
    }

    /**
     * Generates a downloadable CSV template with standard headers and example data.
     */
    public String generateCutoffTemplateCsv() {
        StringBuilder sb = new StringBuilder();
        sb.append("Course Code,Course of Study,University,Academic Year,");
        sb.append(String.join(",", DISTRICT_LABELS));
        sb.append(",NVQ Districts\n");

        // Example Row 1: Medicine
        sb.append("001A,Medicine,University of Colombo,2024/2025,2.3517,2.4035,2.3684,2.7472,2.5573,2.4495,2.3763,2.3541,2.3528,2.3600,2.4083,NQC,NQC,2.4240,2.3765,2.3823,2.4008,2.4331,2.3664,2.3916,2.3838,2.3702,2.3627,2.4686,2.3684,\n");
        // Example Row 2: Engineering
        sb.append("008A,Engineering,University of Moratuwa,2024/2025,1.8993,1.9054,1.8993,1.9062,1.9062,1.8993,1.8993,1.8993,1.8993,1.9123,1.9054,1.8993,1.8993,1.9054,1.8993,1.8993,1.8993,1.9054,1.8993,1.8993,1.8993,1.9054,1.8993,1.9054,1.8993,NVQ\n");

        return sb.toString();
    }

    /**
     * Generates a downloadable Microsoft Excel (.xlsx) template with standard headers, frozen top pane,
     * styled header row, and example data.
     */
    public byte[] generateCutoffTemplateXlsx() throws java.io.IOException {
        try (org.apache.poi.xssf.usermodel.XSSFWorkbook workbook = new org.apache.poi.xssf.usermodel.XSSFWorkbook();
             java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream()) {

            org.apache.poi.ss.usermodel.Sheet sheet = workbook.createSheet("UGC Cutoffs Template");

            // Header Style: Royal Blue fill, bold white text
            org.apache.poi.ss.usermodel.CellStyle headerStyle = workbook.createCellStyle();
            org.apache.poi.ss.usermodel.Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(org.apache.poi.ss.usermodel.IndexedColors.WHITE.getIndex());
            headerFont.setFontHeightInPoints((short) 10);
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(org.apache.poi.ss.usermodel.IndexedColors.ROYAL_BLUE.getIndex());
            headerStyle.setFillPattern(org.apache.poi.ss.usermodel.FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(org.apache.poi.ss.usermodel.HorizontalAlignment.CENTER);
            headerStyle.setVerticalAlignment(org.apache.poi.ss.usermodel.VerticalAlignment.CENTER);

            List<String> headers = new ArrayList<>();
            headers.add("Course Code");
            headers.add("Course of Study");
            headers.add("University");
            headers.add("Academic Year");
            headers.addAll(DISTRICT_LABELS);
            headers.add("NVQ Districts");

            org.apache.poi.ss.usermodel.Row headerRow = sheet.createRow(0);
            headerRow.setHeightInPoints(24);
            for (int i = 0; i < headers.size(); i++) {
                org.apache.poi.ss.usermodel.Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers.get(i));
                cell.setCellStyle(headerStyle);
            }

            org.apache.poi.ss.usermodel.CellStyle centerStyle = workbook.createCellStyle();
            centerStyle.setAlignment(org.apache.poi.ss.usermodel.HorizontalAlignment.CENTER);

            // Example Row 1: Medicine
            org.apache.poi.ss.usermodel.Row row1 = sheet.createRow(1);
            row1.createCell(0).setCellValue("001A");
            row1.createCell(1).setCellValue("Medicine");
            row1.createCell(2).setCellValue("University of Colombo");
            row1.createCell(3).setCellValue("2024/2025");
            String[] sampleScores1 = {
                "2.3517", "2.4035", "2.3684", "2.7472", "2.5573", "2.4495", "2.3763", "2.3541", "2.3528", "2.3600",
                "2.4083", "NQC", "NQC", "2.4240", "2.3765", "2.3823", "2.4008", "2.4331", "2.3664", "2.3916",
                "2.3838", "2.3702", "2.3627", "2.4686", "2.3684"
            };
            for (int i = 0; i < sampleScores1.length; i++) {
                org.apache.poi.ss.usermodel.Cell cell = row1.createCell(4 + i);
                cell.setCellValue(sampleScores1[i]);
                cell.setCellStyle(centerStyle);
            }
            row1.createCell(4 + sampleScores1.length).setCellValue("");

            // Example Row 2: Engineering
            org.apache.poi.ss.usermodel.Row row2 = sheet.createRow(2);
            row2.createCell(0).setCellValue("008A");
            row2.createCell(1).setCellValue("Engineering");
            row2.createCell(2).setCellValue("University of Moratuwa");
            row2.createCell(3).setCellValue("2024/2025");
            for (int i = 0; i < 25; i++) {
                org.apache.poi.ss.usermodel.Cell cell = row2.createCell(4 + i);
                cell.setCellValue("1.8993");
                cell.setCellStyle(centerStyle);
            }
            row2.createCell(29).setCellValue("NVQ");

            sheet.createFreezePane(0, 1);
            sheet.setColumnWidth(0, 14 * 256);
            sheet.setColumnWidth(1, 26 * 256);
            sheet.setColumnWidth(2, 28 * 256);
            sheet.setColumnWidth(3, 16 * 256);
            for (int i = 4; i <= 29; i++) {
                sheet.setColumnWidth(i, 13 * 256);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }

    /**
     * Exports existing database cutoffs into standard Microsoft Excel (.xlsx) format.
     */
    public byte[] exportCutoffsToXlsx(String academicYear) throws java.io.IOException {
        List<Cutoff> list = getAllCutoffs(academicYear);
        try (org.apache.poi.xssf.usermodel.XSSFWorkbook workbook = new org.apache.poi.xssf.usermodel.XSSFWorkbook();
             java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream()) {

            org.apache.poi.ss.usermodel.Sheet sheet = workbook.createSheet("UGC Cutoffs");

            org.apache.poi.ss.usermodel.CellStyle headerStyle = workbook.createCellStyle();
            org.apache.poi.ss.usermodel.Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(org.apache.poi.ss.usermodel.IndexedColors.WHITE.getIndex());
            headerFont.setFontHeightInPoints((short) 10);
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(org.apache.poi.ss.usermodel.IndexedColors.ROYAL_BLUE.getIndex());
            headerStyle.setFillPattern(org.apache.poi.ss.usermodel.FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(org.apache.poi.ss.usermodel.HorizontalAlignment.CENTER);
            headerStyle.setVerticalAlignment(org.apache.poi.ss.usermodel.VerticalAlignment.CENTER);

            List<String> headers = new ArrayList<>();
            headers.add("Course Code");
            headers.add("Course of Study");
            headers.add("University");
            headers.add("Academic Year");
            headers.addAll(DISTRICT_LABELS);
            headers.add("NVQ Districts");

            org.apache.poi.ss.usermodel.Row headerRow = sheet.createRow(0);
            headerRow.setHeightInPoints(24);
            for (int i = 0; i < headers.size(); i++) {
                org.apache.poi.ss.usermodel.Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers.get(i));
                cell.setCellStyle(headerStyle);
            }

            org.apache.poi.ss.usermodel.CellStyle centerStyle = workbook.createCellStyle();
            centerStyle.setAlignment(org.apache.poi.ss.usermodel.HorizontalAlignment.CENTER);

            int rowNum = 1;
            for (Cutoff c : list) {
                org.apache.poi.ss.usermodel.Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(c.getUniCode() != null ? c.getUniCode() : "");
                row.createCell(1).setCellValue(c.getCourseName() != null ? c.getCourseName() : "");
                row.createCell(2).setCellValue(c.getUniversityName() != null ? c.getUniversityName() : "");
                row.createCell(3).setCellValue(c.getAcademicYear() != null ? c.getAcademicYear() : "");

                int col = 4;
                row.createCell(col++).setCellValue(formatDistrictCell(c.getColombo(), "colombo", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getGampaha(), "gampaha", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getKalutara(), "kalutara", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getKandy(), "kandy", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getMatale(), "matale", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getNuwaraEliya(), "nuwaraeliya", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getGalle(), "galle", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getMatara(), "matara", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getHambantota(), "hambantota", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getJaffna(), "jaffna", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getKilinochchi(), "kilinochchi", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getMannar(), "mannar", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getVavuniya(), "vavuniya", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getMullaitivu(), "mullaitivu", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getBatticaloa(), "batticaloa", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getAmpara(), "ampara", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getTrincomalee(), "trincomalee", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getKurunegala(), "kurunegala", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getPuttalam(), "puttalam", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getAnuradhapura(), "anuradhapura", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getPolonnaruwa(), "polonnaruwa", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getBadulla(), "badulla", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getMonaragala(), "monaragala", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getRatnapura(), "ratnapura", c.getNvqDistricts()));
                row.createCell(col++).setCellValue(formatDistrictCell(c.getKegalle(), "kegalle", c.getNvqDistricts()));

                row.createCell(col).setCellValue(c.getNvqDistricts() != null ? c.getNvqDistricts() : "");
            }

            sheet.createFreezePane(0, 1);
            sheet.setColumnWidth(0, 14 * 256);
            sheet.setColumnWidth(1, 26 * 256);
            sheet.setColumnWidth(2, 28 * 256);
            sheet.setColumnWidth(3, 16 * 256);
            for (int i = 4; i <= 29; i++) {
                sheet.setColumnWidth(i, 13 * 256);
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }

    /**
     * Exports existing database cutoffs into standard CSV format.
     */
    public String exportCutoffsToCsv(String academicYear) {
        List<Cutoff> list = getAllCutoffs(academicYear);
        StringBuilder sb = new StringBuilder();
        sb.append("Course Code,Course of Study,University,Academic Year,");
        sb.append(String.join(",", DISTRICT_LABELS));
        sb.append(",NVQ Districts\n");

        for (Cutoff c : list) {
            sb.append(escapeCsv(c.getUniCode())).append(",");
            sb.append(escapeCsv(c.getCourseName())).append(",");
            sb.append(escapeCsv(c.getUniversityName())).append(",");
            sb.append(escapeCsv(c.getAcademicYear())).append(",");

            // All 25 districts
            sb.append(formatDistrictCell(c.getColombo(), "colombo", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getGampaha(), "gampaha", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getKalutara(), "kalutara", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getKandy(), "kandy", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getMatale(), "matale", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getNuwaraEliya(), "nuwaraeliya", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getGalle(), "galle", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getMatara(), "matara", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getHambantota(), "hambantota", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getJaffna(), "jaffna", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getKilinochchi(), "kilinochchi", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getMannar(), "mannar", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getVavuniya(), "vavuniya", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getMullaitivu(), "mullaitivu", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getBatticaloa(), "batticaloa", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getAmpara(), "ampara", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getTrincomalee(), "trincomalee", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getKurunegala(), "kurunegala", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getPuttalam(), "puttalam", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getAnuradhapura(), "anuradhapura", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getPolonnaruwa(), "polonnaruwa", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getBadulla(), "badulla", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getMonaragala(), "monaragala", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getRatnapura(), "ratnapura", c.getNvqDistricts())).append(",");
            sb.append(formatDistrictCell(c.getKegalle(), "kegalle", c.getNvqDistricts())).append(",");

            sb.append(escapeCsv(c.getNvqDistricts())).append("\n");
        }

        return sb.toString();
    }

    private String formatDistrictCell(java.math.BigDecimal val, String districtKey, String nvqDistricts) {
        if (nvqDistricts != null && Arrays.stream(nvqDistricts.split(","))
                .anyMatch(s -> s.trim().equalsIgnoreCase(districtKey))) {
            return "NVQ";
        }
        if (val != null) {
            return val.stripTrailingZeros().toPlainString();
        }
        return "NQC";
    }

    private String escapeCsv(String val) {
        if (val == null) return "";
        if (val.contains(",") || val.contains("\"") || val.contains("\n")) {
            return "\"" + val.replace("\"", "\"\"") + "\"";
        }
        return val;
    }

    private void setFieldIfPresent(Map<String, Object> target, String fieldName, List<String> cells, Map<String, Integer> colIndex, String... candidateHeaders) {
        for (String candidate : candidateHeaders) {
            if (colIndex.containsKey(candidate)) {
                int idx = colIndex.get(candidate);
                if (idx < cells.size()) {
                    target.put(fieldName, cells.get(idx));
                    return;
                }
            }
        }
    }

    private String getFieldIfPresent(List<String> cells, Map<String, Integer> colIndex, String... candidateHeaders) {
        for (String candidate : candidateHeaders) {
            if (colIndex.containsKey(candidate)) {
                int idx = colIndex.get(candidate);
                if (idx < cells.size()) {
                    String val = cells.get(idx);
                    if (val != null && !val.trim().isBlank()) {
                        return val.trim();
                    }
                }
            }
        }
        return "";
    }

    private String getStringField(Map<String, Object> map, String... keys) {
        for (String k : keys) {
            if (map.containsKey(k) && map.get(k) != null) {
                return map.get(k).toString().trim();
            }
        }
        return "";
    }

    public static List<String> parseCsvLine(String line) {
        List<String> result = new ArrayList<>();
        if (line == null) return result;
        StringBuilder cur = new StringBuilder();
        boolean inQuotes = false;
        char delimiter = line.contains("\t") ? '\t' : (line.contains(";") && !line.contains(",") ? ';' : ',');
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == '\"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '\"') {
                    cur.append('\"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch == delimiter && !inQuotes) {
                result.add(cur.toString().trim());
                cur.setLength(0);
            } else {
                cur.append(ch);
            }
        }
        result.add(cur.toString().trim());
        return result;
    }
}

