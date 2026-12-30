# PathWise eligibility review, 2025/26

## What the student sees

PathWise estimates matches for programmes in the loaded catalogue. A row marked **Eligible** meets the checked requirements and the stored district cutoff. A cutoff is a reference for comparison. It does not predict an offer. **Needs Review** identifies missing evidence or a condition that requires confirmation. **Not Eligible** can mean a failed grade or that the score falls below the reference cutoff. Students can read the reason and compare the numeric difference separately.

Incompatible subjects can exclude a course from the list entirely. The All count covers returned university options, not every course in the handbook. For example, replacing Chemistry with ICT may remove Engineering even if the Z-score increases. Check the programme link before deciding whether to apply.

[UGC admissions handbook, English PDF](https://www.ugc.ac.lk/downloads/admissions/Handbook_2025_26/student_handbook_english.pdf) · [UGC 2025/26 admission notice](https://www.ugc.ac.lk/downloads/admissions/paperAdvertisement/year2026/EnglishAd-2.pdf)

The [page index](../frontend/utils/handbook.ts) links 121 course codes in section 2.2 to PDF pages. Some courses span several pages or have different conditions at different institutions. The links point to the start of the relevant discussion. The [eligibility service](../backend/src/main/java/com/pathwise/backend/service/EligibilityEngineServiceImpl.java) uses course codes. A keyword in a title cannot establish or rule out a match.

## Changes to course checks

| PDF pages | Codes | Main conditions checked |
|---|---|---|
| 47, 53 | 112, 022 | Social Work uses the Arts baskets. Management Studies (TV) accepts three passes across streams. Its selection quotas are separate. |
| 71–72 | 129, 130 | Biological Science passes |
| 90–92 | 027, 011, 030 | MIT, Quantity Surveying and Planning use different mathematics, science and English requirements. |
| 93, 95–96 | 023, 097, 024 | Programme-specific subject groups, O/L conditions, an alternative A/L Maths route and test requirements |
| 97–98 | 025, 056 | Law checks two credits and one pass plus language grades. Facilities Management checks science and accounting routes separately. |
| 101, 103, 106 | 066, 090, 092 | Commerce and science routes plus the specific Arts alternative for 092 |
| 110–113 | 107, 109, 111, 131 | Food Business, Business Science, Geographical Information Science and Financial Economics have distinct stream, subject and grade rules. |
| 115–116 | 137, 142 | Primary Education requires confirmation of Sinhala. Geographical Information Systems accepts Arts and science pathways. |

Other examples include the Agriculture alternative with Mathematics on page 59, the Physical Science options on page 77 and the separate ET, BST and ICT routes on pages 84–88. Subject suggestions are ordering aids. They do not establish exam registration rules. An unusual combination can be saved for review. Existing Arts basket exclusions remain in force.

## Verification

- [District matrix](../backend/src/test/java/com/pathwise/backend/service/HandbookMatrixTest.java) uses 7 subject profiles × 25 districts × 3 score positions × 2 pass/fail conditions × 6 CGT inputs, giving 6,300 evaluations. Each district has a distinct synthetic cutoff. Scores include equality and differences of 0.0001. CGT inputs are blank, 0, 29, 30, 65 and 100.
- [Programme examples](../backend/src/test/java/com/pathwise/backend/service/CourseAlGradeRequirementTest.java) exercise subject, credit, language and aptitude rules. [Review tests](../backend/src/test/java/com/pathwise/backend/service/ReviewStatusTest.java) cover missing cutoffs, missing O/L evidence, precision and duplicate subjects.
- [Browser checks](../frontend/e2e/results-guide.spec.ts) use test responses and exercise results editing at desktop and phone widths. [Fallback checks](../frontend/e2e/optional-cgt.spec.ts) ensure a cutoff without a backend decision cannot create an eligible match.
- In the review environment, 32 targeted JUnit tests ran with Java 21 and isolated dependencies. The frontend production build, 7 Node tests and 80 Playwright tests passed. The pagination state update received a separate build and focused rerun.

## Limits before release

CGT stays optional for exploration. UGC registration still requires the applicable Common General Paper pass. Check the official notice for earlier attempts. Nursing conditions, practical tests, Primary Education language evidence, unresolved O/L data and unknown programme codes require review. The results form does not establish the number of attempts or verify a student's certificates.

The tests do not certify the production cutoff table, institutional quotas, every special provision, every subject permutation or an admission outcome. The public explorer is a subject-only filter. Check Eligibility additionally evaluates grades. Recheck the deployed frontend and backend together after release.
