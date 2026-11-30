package com.pathwise.backend.controller.admin;

import com.pathwise.backend.entity.Cutoff;
import com.pathwise.backend.service.CutoffService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/cutoffs")
@RequiredArgsConstructor
@CrossOrigin
@Slf4j
public class AdminCutoffController {

    private final CutoffService cutoffService;

    @GetMapping
    public ResponseEntity<List<Cutoff>> listCutoffs(@RequestParam(required = false) String academicYear) {
        return ResponseEntity.ok(cutoffService.getAllCutoffs(academicYear));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Cutoff> getCutoff(@PathVariable UUID id) {
        return ResponseEntity.ok(cutoffService.getCutoffById(id));
    }

    @PostMapping
    public ResponseEntity<Cutoff> createCutoff(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(cutoffService.createCutoffFromMap(payload));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Cutoff> updateCutoff(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(cutoffService.updateCutoffFromMap(id, payload));
    }

    @DeleteMapping({"", "/all"})
    public ResponseEntity<Void> deleteAllCutoffs(@RequestParam(required = false) String academicYear) {
        cutoffService.deleteAllCutoffs(academicYear);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteCutoff(@PathVariable UUID id) {
        cutoffService.deleteCutoff(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/batch-import")
    public ResponseEntity<Map<String, Object>> batchImport(
            @RequestBody List<Map<String, Object>> rows,
            @RequestParam(required = false) String academicYear) {
        return ResponseEntity.ok(cutoffService.batchImportCutoffs(rows, academicYear));
    }

    @PostMapping(value = {"/import-file", "/import-csv"}, consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> importFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(required = false) String academicYear) {
        try {
            Map<String, Object> result = cutoffService.importCutoffsFromFile(file.getInputStream(), file.getOriginalFilename(), academicYear);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            log.error("Failed to import cutoffs file {}: {}", file.getOriginalFilename(), e.getMessage(), e);
            Map<String, Object> errResult = new LinkedHashMap<>();
            errResult.put("success", false);
            errResult.put("message", "File import error: " + (e.getMessage() != null ? e.getMessage() : "Failed to process file"));
            errResult.put("totalRows", 0);
            errResult.put("created", 0);
            errResult.put("updated", 0);
            errResult.put("errors", List.of(e.getMessage() != null ? e.getMessage() : "Unknown error"));
            return ResponseEntity.badRequest().body(errResult);
        }
    }

    @GetMapping("/template-xlsx")
    public ResponseEntity<byte[]> downloadTemplateXlsx() {
        try {
            byte[] bytes = cutoffService.generateCutoffTemplateXlsx();
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ugc_cutoff_template.xlsx\"")
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(bytes);
        } catch (Exception e) {
            log.error("Failed to generate XLSX template: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/export-xlsx")
    public ResponseEntity<byte[]> exportCutoffsXlsx(@RequestParam(required = false) String academicYear) {
        try {
            byte[] bytes = cutoffService.exportCutoffsToXlsx(academicYear);
            String filename = "ugc_cutoffs_" + (academicYear != null && !academicYear.isBlank() ? academicYear.replaceAll("[^0-9A-Za-z]", "_") : "all") + ".xlsx";
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .body(bytes);
        } catch (Exception e) {
            log.error("Failed to export cutoffs to XLSX: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    @GetMapping("/template-csv")
    public ResponseEntity<byte[]> downloadTemplateCsv() {
        String csv = cutoffService.generateCutoffTemplateCsv();
        byte[] bytes = csv.getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ugc_cutoff_template.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }

    @GetMapping("/export-csv")
    public ResponseEntity<byte[]> exportCutoffsCsv(@RequestParam(required = false) String academicYear) {
        String csv = cutoffService.exportCutoffsToCsv(academicYear);
        byte[] bytes = csv.getBytes(StandardCharsets.UTF_8);
        String filename = "ugc_cutoffs_" + (academicYear != null && !academicYear.isBlank() ? academicYear.replaceAll("[^0-9A-Za-z]", "_") : "all") + ".csv";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }
}

