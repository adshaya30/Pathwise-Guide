package com.pathwise.backend.repository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
@RequiredArgsConstructor
@Slf4j
public class HandbookChunkRepository {

    private final JdbcTemplate jdbcTemplate;

    // Select a single completed edition so equally numbered pages cannot be mixed.
    // PDF anchors are only enabled for the known 210-page English edition.
    private static final String EDITION = """
        WITH edition AS (
          SELECT id AS source_id,
                 (lower(file_name) = 'student_handbook_english.pdf'
                  AND total_pages = 210 AND file_size = 14961593) AS linkable
          FROM documents
          WHERE status = 'COMPLETED'
            AND replace(replace(academic_year, ' ', ''), '-', '/') IN ('2025/26','2025/2026')
            AND (lower(file_name) LIKE '%handbook%' OR lower(title) LIKE '%handbook%')
          ORDER BY created_at DESC, id LIMIT 1
        )
        """;

    /**
     * Inserts a text chunk and its vector embedding into handbook_chunks.
     */
    public UUID insertChunk(UUID documentId, int pageNumber, String sectionTitle, String content, String embeddingVector) {
        UUID id = UUID.randomUUID();
        String sql = """
            INSERT INTO handbook_chunks (id, document_id, page_number, section_title, content, embedding, created_at)
            VALUES (?, ?, ?, ?, ?, cast(? as vector), CURRENT_TIMESTAMP)
            """;

        jdbcTemplate.update(sql, id, documentId, pageNumber, sectionTitle, content, embeddingVector);
        return id;
    }

    /**
     * Performs cosine distance similarity search using pgvector (<=> operator).
     * Returns list of top-K matching chunks with pageNumber, sectionTitle, content, and similarity score.
     */
    public List<Map<String, Object>> findSimilarChunks(String embeddingVector, int topK, double minSimilarity) {
        if (embeddingVector == null || embeddingVector.isBlank()) {
            return Collections.emptyList();
        }

        String sql = EDITION + """
            SELECT h.id, h.document_id AS documentId, h.page_number AS pageNumber,
                   h.section_title AS sectionTitle, h.content, e.linkable,
                   (1 - (h.embedding <=> cast(? as vector))) AS similarityScore
            FROM handbook_chunks h
            JOIN edition e ON e.source_id = h.document_id
            JOIN document_pages p ON p.document_id = h.document_id AND p.page_number = h.page_number
            WHERE p.status = 'PROCESSED' AND h.page_number > 0
              AND (1 - (h.embedding <=> cast(? as vector))) >= ?
            ORDER BY h.embedding <=> cast(? as vector)
            LIMIT ?
            """;

        try {
            return jdbcTemplate.query(sql, (rs, rowNum) -> {
                Map<String, Object> map = new HashMap<>();
                map.put("linkable", rs.getBoolean("linkable"));
                map.put("id", rs.getObject("id", UUID.class));
                map.put("documentId", rs.getObject("documentId", UUID.class));
                map.put("pageNumber", rs.getInt("pageNumber"));
                map.put("sectionTitle", rs.getString("sectionTitle"));
                map.put("content", rs.getString("content"));
                map.put("similarityScore", rs.getDouble("similarityScore"));
                return map;
            }, embeddingVector, embeddingVector, minSimilarity, embeddingVector, topK);
        } catch (Exception e) {
            log.error("Failed to execute vector similarity search: {}", e.getMessage());
            return Collections.emptyList();
        }
    }

    public int deleteByDocumentId(UUID documentId) {
        String sql = "DELETE FROM handbook_chunks WHERE document_id = ?";
        return jdbcTemplate.update(sql, documentId);
    }

    public long countByDocumentId(UUID documentId) {
        String sql = "SELECT COUNT(*) FROM handbook_chunks WHERE document_id = ?";
        Long count = jdbcTemplate.queryForObject(sql, Long.class, documentId);
        return count != null ? count : 0;
    }

    public long getTotalChunkCount() {
        try {
            String sql = "SELECT COUNT(*) FROM handbook_chunks";
            Long count = jdbcTemplate.queryForObject(sql, Long.class);
            return count != null ? count : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    /**
     * Text-based fallback search directly querying document_pages and handbook_chunks.
     * Ensures RAG continues to work even if vector embeddings are unavailable or not yet generated.
     */
    public List<Map<String, Object>> searchHandbookText(String query, int topK) {
        if (query == null || query.isBlank()) {
            return Collections.emptyList();
        }

        String[] terms = query.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{M}\\p{N} ]", " ").split("\\s+");
        List<String> validTerms = Arrays.stream(terms)
                .filter(t -> t.length() >= 3)
                .filter(t -> !List.of("the", "and", "for", "what", "are", "how", "can", "with", "from", "this", "that").contains(t))
                .distinct().limit(4)
                .toList();

        if (validTerms.isEmpty()) {
            return Collections.emptyList();
        }

        List<Object> params = new ArrayList<>();
        StringJoiner rank = new StringJoiner(" + ");
        for (String word : validTerms) {
            rank.add("CASE WHEN raw_text ILIKE ? THEN 1 ELSE 0 END");
            params.add("%" + word + "%");
        }
        params.add(topK);
        String sql = EDITION + " SELECT * FROM (SELECT page_number AS pageNumber, page_type AS sectionTitle," +
                " raw_text AS content, e.linkable, " + rank + " AS hits" +
                " FROM document_pages JOIN edition e ON document_id = e.source_id" +
                " WHERE status = 'PROCESSED' AND page_number > 0 AND raw_text IS NOT NULL) ranked" +
                " WHERE hits > 0 ORDER BY hits DESC, pageNumber ASC LIMIT ?";

        try {
            return jdbcTemplate.query(sql, (rs, rowNum) -> {
                Map<String, Object> map = new HashMap<>();
                int pageNum = rs.getInt("pageNumber");
                String pageType = rs.getString("sectionTitle");
                String rawContent = rs.getString("content");
                map.put("linkable", rs.getBoolean("linkable"));
                String lower = rawContent.toLowerCase(Locale.ROOT);
                int hit = validTerms.stream().mapToInt(lower::indexOf).filter(i -> i >= 0).min().orElse(0);
                int start = Math.max(0, Math.min(hit - 400, rawContent.length() - 1500));
                String trimmedContent = rawContent.substring(start, Math.min(start + 1500, rawContent.length()));

                map.put("pageNumber", pageNum);
                map.put("sectionTitle", "Handbook Page " + pageNum + " (" + (pageType != null ? pageType : "Guidance") + ")");
                map.put("content", trimmedContent);
                map.put("similarityScore", 0.0);
                return map;
            }, params.toArray());
        } catch (Exception e) {
            log.error("Failed to execute text fallback search on document_pages: {}", e.getMessage());
            return Collections.emptyList();
        }
    }
}
