const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:8088/api';

const getHeaders = (): HeadersInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (typeof window !== 'undefined') {
    const token =
      localStorage.getItem('pathwise_token') ||
      localStorage.getItem('auth_token') ||
      sessionStorage.getItem('auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
};

// ==========================================
// Academic UGC Handbook Entities (Backend Live)
// ==========================================

export interface AcademicCourseDto {
  id: string;
  code: string;
  name: string;
  streamId?: string | null;
  streamName: string;
  totalIntake: number;
  minimumEligibility: string;
  durationYears: number;
  degreeTitle?: string;
  details?: string;
  minimumRequirements?: Record<string, unknown> | string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicUniCodeDto {
  id: string;
  code: string;
  courseId: string;
  courseName: string;
  universityName: string;
  intake: number;
  degreeProgram: string;
  duration: string;
  aptitudeTest: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicStreamDto {
  id: string;
  code: string;
  name: string;
  description: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicOlRequirementDto {
  id: string;
  uniCodes?: string;
  courseOfStudy: string;
  sinhalaLanguage?: string;
  english?: string;
  mathematics?: string;
  science?: string;
  tamilLanguage?: string;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AcademicSubjectDto {
  id: string;
  code: string;
  name: string;
  basketCategory: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SubjectRuleBreakdown {
  mandatorySubjects: string[];
  electiveSubjects: string[];
  notes: string[];
  rawEligibility: string;
}

// Legacy DTOs for backwards compatibility
export interface AfterOlCourseStructureDto {
  id?: number;
  courseName: string;
  courseCode: string;
  stream: string;
  ruleFormat: string;
  academicYear?: string;
  guidance?: string;
  rule?: unknown;
}

export interface AfterOlEvaluationDto {
  ruleId?: number;
  courseName: string;
  courseCode: string;
  stream: string;
  ruleFormat: string;
  status: 'ELIGIBLE' | 'NEEDS_REVIEW' | 'NOT_ELIGIBLE';
  reason?: string;
}

export interface AfterOlSubjectStreamDto {
  stream: string;
  academicYear?: string;
  listedForStream: boolean;
  courseCount: number;
  sourcePage?: number;
}

export interface AfterOlSubjectDto {
  subject: string;
  streams: AfterOlSubjectStreamDto[];
}

export interface AfterOlOfferingDto {
  uniCode: string;
  university: string;
  degreeProgram: string;
  mediumOfInstruction?: string;
  selectionMethod?: string;
  hasAptitudeTest?: boolean;
}

export interface AfterOlDegreeMatchDto {
  courseCode: string;
  courseName: string;
  stream: string;
  ruleFormat: string;
  status: 'ELIGIBLE' | 'NEEDS_REVIEW' | 'NOT_ELIGIBLE';
  reason?: string;
  academicYear?: string;
  sourcePage?: number;
  durationYears?: number;
  proposedIntake?: number;
  offerings: AfterOlOfferingDto[];
}

export interface AfterOlCareerDto {
  id: string;
  title: string;
  category: string;
  description: string;
  relevantStreams: string[];
  streamExplanations: Record<string, string>;
  relatedCourseCodes: string[];
}

export interface AfterOlUniversityOfferingDto {
  university: string;
  uniCode: string;
  courseCode: string;
  courseName?: string;
  degreeProgram?: string;
  stream?: string;
  mediumOfInstruction?: string;
  selectionMethod?: string;
  hasAptitudeTest?: boolean;
}

/**
 * Intelligent helper to extract mandatory and elective subjects from UGC minimumEligibility text.
 */
export function parseEligibilityForSubjects(
  eligibility: string = '',
  streamSubjects: string[] = []
): SubjectRuleBreakdown {
  const text = eligibility.replace(/[\u2018\u2019]/g, "'");
  const mandatory: string[] = [];
  const elective: string[] = [];
  const notes: string[] = [];

  // Common subjects dictionary with regex patterns
  const SUBJECT_PATTERNS: { name: string; pattern: RegExp }[] = [
    { name: 'Biology', pattern: /\bbiology\b/i },
    { name: 'Chemistry', pattern: /\bchemistry\b/i },
    { name: 'Physics', pattern: /\bphysics\b/i },
    { name: 'Combined Mathematics', pattern: /\bcombined mathematics\b/i },
    { name: 'Higher Mathematics', pattern: /\bhigher mathematics\b/i },
    { name: 'Agricultural Science', pattern: /\bagricultural science\b/i },
    { name: 'Information & Communication Technology', pattern: /\b(information & communication technology|ict|information and communication technology)\b/i },
    { name: 'Accounting', pattern: /\b(accounting|accountancy)\b/i },
    { name: 'Business Studies', pattern: /\bbusiness studies\b/i },
    { name: 'Economics', pattern: /\beconomics\b/i },
    { name: 'Business Statistics', pattern: /\bbusiness statistics\b/i },
    { name: 'Engineering Technology', pattern: /\b(engineering technology|et)\b/i },
    { name: 'Biosystems Technology', pattern: /\b(biosystems technology|bst)\b/i },
    { name: 'Science for Technology', pattern: /\b(science for technology|sft)\b/i },
    { name: 'Geography', pattern: /\bgeography\b/i },
    { name: 'History', pattern: /\bhistory\b/i },
    { name: 'Political Science', pattern: /\bpolitical science\b/i },
    { name: 'Logic & Scientific Method', pattern: /\blogic(&|\sand\s)scientific method\b/i },
    { name: 'English', pattern: /\benglish\b/i },
    { name: 'Sinhala', pattern: /\bsinhala\b/i },
    { name: 'Tamil', pattern: /\btamil\b/i },
    { name: 'Art', pattern: /\b(art|arts)\b/i },
    { name: 'Home Economics', pattern: /\bhome economics\b/i },
    { name: 'Communication and Media Studies', pattern: /\bcommunication and media studies\b/i },
  ];

  // Check for strict patterns like "in Biology, Chemistry and Physics"
  const strictPattern = /in\s+([A-Za-z\s,–&-]+?)\s+at the G\.C\.E/i;
  const match = text.match(strictPattern);

  if (match) {
    const clause = match[1];

    // Check if there is an "one of" or "any" or "or" in the clause
    if (/one of|either|or/i.test(clause)) {
      const parts = clause.split(/and one of|one of|either/i);
      const compulsoryPart = parts[0];
      const electivePart = parts[1] || '';

      // Compulsory subjects
      SUBJECT_PATTERNS.forEach(({ name, pattern }) => {
        if (pattern.test(compulsoryPart)) {
          if (!mandatory.includes(name)) mandatory.push(name);
        }
      });

      // Elective subjects
      SUBJECT_PATTERNS.forEach(({ name, pattern }) => {
        if (pattern.test(electivePart)) {
          if (!mandatory.includes(name) && !elective.includes(name)) {
            elective.push(name);
          }
        }
      });
    } else {
      // All mentioned subjects are strictly mandatory
      SUBJECT_PATTERNS.forEach(({ name, pattern }) => {
        if (pattern.test(clause)) {
          if (!mandatory.includes(name)) mandatory.push(name);
        }
      });
    }
  } else {
    // Check if whole stream subjects are allowed (e.g. Commerce Stream, Arts Stream, Any Stream)
    if (/three subjects of the Commerce Stream/i.test(text)) {
      notes.push('Pick any 3 approved subjects from the Commerce Stream.');
    } else if (/three subjects of the Arts Stream/i.test(text) || /basket rules/i.test(text)) {
      notes.push('Pick any 3 approved subjects from Arts Stream subject baskets.');
    } else if (/in any stream/i.test(text) || /any three subjects/i.test(text)) {
      notes.push('Open to students from any A/L stream.');
    }

    // Mentioned individual subjects
    SUBJECT_PATTERNS.forEach(({ name, pattern }) => {
      if (pattern.test(text)) {
        if (!mandatory.includes(name) && !elective.includes(name)) {
          elective.push(name);
        }
      }
    });
  }

  // Any stream subjects not in mandatory can be considered electives
  if (streamSubjects.length > 0) {
    streamSubjects.forEach((sub) => {
      const trimmed = sub.trim();
      const isAlreadyMandatory = mandatory.some(
        (m) => m.toLowerCase() === trimmed.toLowerCase() || trimmed.toLowerCase().includes(m.toLowerCase())
      );
      const isAlreadyElective = elective.some(
        (e) => e.toLowerCase() === trimmed.toLowerCase() || trimmed.toLowerCase().includes(e.toLowerCase())
      );
      if (!isAlreadyMandatory && !isAlreadyElective) {
        elective.push(trimmed);
      }
    });
  }

  return {
    mandatorySubjects: mandatory,
    electiveSubjects: elective,
    notes,
    rawEligibility: eligibility,
  };
}

export const afterOlApiService = {
  // ==========================================
  // Live UGC Academic Endpoints (Port 8088)
  // ==========================================

  /**
   * GET /api/academic/courses — all 121+ official UGC degree courses
   */
  async getAcademicCourses(): Promise<AcademicCourseDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/academic/courses`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        console.error('Failed to fetch academic courses:', res.status);
        return [];
      }
      return res.json();
    } catch (e) {
      console.error('Network error fetching academic courses:', e);
      return [];
    }
  },

  /**
   * GET /api/academic/uni-codes — all 259+ university campus degree offerings with intakes and aptitude tests
   */
  async getAcademicUniCodes(): Promise<AcademicUniCodeDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/academic/uni-codes`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        console.error('Failed to fetch uni codes:', res.status);
        return [];
      }
      return res.json();
    } catch (e) {
      console.error('Network error fetching uni codes:', e);
      return [];
    }
  },

  /**
   * GET /api/academic/streams — official A/L stream definitions and subject lists
   */
  async getAcademicStreams(): Promise<AcademicStreamDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/academic/streams`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        console.error('Failed to fetch academic streams:', res.status);
        return [];
      }
      return res.json();
    } catch (e) {
      console.error('Network error fetching academic streams:', e);
      return [];
    }
  },

  /**
   * GET /api/academic/ol-requirements — specific G.C.E. O/L minimum requirements (English, Maths, Science)
   */
  async getAcademicOlRequirements(): Promise<AcademicOlRequirementDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/academic/ol-requirements`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        console.error('Failed to fetch ol requirements:', res.status);
        return [];
      }
      return res.json();
    } catch (e) {
      console.error('Network error fetching ol requirements:', e);
      return [];
    }
  },

  /**
   * GET /api/admin/streams/subjects — all approved subjects with basket categories
   */
  async getAcademicSubjects(): Promise<AcademicSubjectDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/streams/subjects`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        console.error('Failed to fetch subjects:', res.status);
        return [];
      }
      return res.json();
    } catch (e) {
      console.error('Network error fetching subjects:', e);
      return [];
    }
  },

  // ==========================================
  // Legacy & Helper Endpoints
  // ==========================================

  /**
   * GET /api/after-ol/streams — streams with published A/L subject information.
   */
  async getStreams(): Promise<string[]> {
    try {
      const streams = await this.getAcademicStreams();
      if (streams && streams.length > 0) {
        return streams.map((s) => s.name);
      }
      const res = await fetch(`${API_BASE_URL}/after-ol/streams`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return ['Physical Science', 'Biological Science', 'Commerce', 'Arts', 'Technology'];
      }
      return res.json();
    } catch {
      return ['Physical Science', 'Biological Science', 'Commerce', 'Arts', 'Technology'];
    }
  },

  /**
   * GET /api/after-ol/stream/{stream}/structure — courses and their subject rules.
   */
  async getStreamStructure(stream: string): Promise<AfterOlCourseStructureDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/after-ol/stream/${encodeURIComponent(stream)}/structure`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return res.json();
    } catch {
      return [];
    }
  },

  /**
   * POST /api/after-ol/validate — validate candidate's chosen subjects against stream rules.
   */
  async validateSubjects(
    stream: string,
    subjects: Record<string, string>
  ): Promise<AfterOlEvaluationDto[]> {
    const res = await fetch(`${API_BASE_URL}/after-ol/validate`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ stream, subjects }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || `Validation failed (${res.status})`);
    }
    return res.json();
  },

  /**
   * GET /api/after-ol/subjects — every A/L subject with associated streams.
   */
  async getSubjects(): Promise<AfterOlSubjectDto[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/after-ol/subjects`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return res.json();
    } catch {
      return [];
    }
  },

  /**
   * GET /api/after-ol/degrees — degree programmes matching chosen subjects.
   */
  async getDegrees(stream: string, subjects?: string[]): Promise<AfterOlDegreeMatchDto[]> {
    try {
      const params = new URLSearchParams({ stream });
      if (subjects && subjects.length > 0) {
        subjects.forEach((s) => params.append('subjects', s));
      }
      const res = await fetch(`${API_BASE_URL}/after-ol/degrees?${params.toString()}`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return res.json();
    } catch {
      return [];
    }
  },

  /**
   * GET /api/after-ol/degrees/all — all degree programmes in a stream.
   */
  async getAllDegrees(stream: string): Promise<AfterOlDegreeMatchDto[]> {
    try {
      const params = new URLSearchParams({ stream });
      const res = await fetch(`${API_BASE_URL}/after-ol/degrees/all?${params.toString()}`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return res.json();
    } catch {
      return [];
    }
  },

  /**
   * GET /api/after-ol/careers — supported career pathways and their relevant streams.
   */
  async getCareers(stream?: string): Promise<AfterOlCareerDto[]> {
    try {
      const params = stream ? `?stream=${encodeURIComponent(stream)}` : '';
      const res = await fetch(`${API_BASE_URL}/after-ol/careers${params}`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return res.json();
    } catch {
      return [];
    }
  },

  /**
   * GET /api/after-ol/universities — university offerings for a stream / course.
   */
  async getUniversities(
    stream?: string,
    course?: string
  ): Promise<AfterOlUniversityOfferingDto[]> {
    try {
      const params = new URLSearchParams();
      if (stream) params.set('stream', stream);
      if (course) params.set('course', course);
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/after-ol/universities${queryString}`, {
        method: 'GET',
        headers: getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return res.json();
    } catch {
      return [];
    }
  },
};
