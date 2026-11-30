package com.pathwise.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "course_translations", uniqueConstraints = {
    @UniqueConstraint(name = "uk_course_translation", columnNames = {"course_id", "language_code"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CourseTranslation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "course_id", nullable = false)
    private UUID courseId;

    @Column(name = "language_code", nullable = false, length = 5)
    private String languageCode;

    @Column(name = "course_name", nullable = false, columnDefinition = "TEXT")
    private String courseName;

    @Column(name = "degree_title", columnDefinition = "TEXT")
    private String degreeTitle;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "minimum_eligibility", columnDefinition = "TEXT")
    private String minimumEligibility;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "APPROVED"; // DRAFT, APPROVED

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private OffsetDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private OffsetDateTime updatedAt;
}
