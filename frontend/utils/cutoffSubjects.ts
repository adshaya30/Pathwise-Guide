import { artsIssue, artsMatches } from './arts';
// Public explorer knows subject names only. Grades, O/L and tests belong to the full check.
// UGC 2025/26 English handbook, PDF pp. 50, 54–55, 57–88, 90–116.
const ict = 'Information & Communication Technology (ICT)';
const combined = 'Combined Mathematics';
const higher = 'Higher Mathematics';
const agricultural = 'Agricultural Science';
const et = 'Engineering Technology';
const bst = 'Bio-systems Technology';
const sft = 'Science for Technology';
const science = ['Biology', 'Chemistry', 'Physics'];
const computing = [combined, higher, 'Physics', 'Chemistry', ict];
const clinical = new Set([
  'Medicine', 'Dental Surgery', 'Veterinary Science', 'Food Science & Technology',
  'Ayurveda Medicine and Surgery', 'Unani Medicine and Surgery', 'Siddha Medicine and Surgery',
  'Nursing', 'Pharmacy', 'Medical Laboratory Sciences', 'Radiography', 'Biochemistry & Molecular Biology',
  'Fisheries & Marine Sciences', 'Occupational Therapy', 'Optometry', 'Medical Imaging Technology',
  'Speech and Hearing Sciences',
]);

export function matchesSubjects(degree: string, stream: string, selected: string, subjects: string[]) {
  if (degree.trim() === 'Management Studies (TV)') return new Set(subjects).size === 3 && !subjects.includes('') && (selected !== 'Arts' || !artsIssue(subjects));
  if (selected === 'Arts' && (artsIssue(subjects) || !artsMatches(degree, subjects))) return false;
  const chosen = new Set(subjects);
  if (chosen.size !== 3 || chosen.has('')) return false;
  const has = (...required: string[]) => required.every(s => chosen.has(s));
  const any = (...options: string[]) => options.some(s => chosen.has(s));
  const only = (...options: string[]) => subjects.every(s => options.includes(s));
  const category = stream.trim().toLowerCase().replace(/\s+stream$/, '');
  const name = degree.trim();
  const count = (...options: string[]) => options.filter(s => chosen.has(s)).length;
  if (category === 'information communication technology' || name === 'Information Communication Technology')
    return selected === 'Technology' && has(ict, sft) && any(et, bst);
  if (category === 'indigenous medicine') return selected === 'Biological Science' && has(...science);
  if (['engineering technology', 'biosystems technology', 'bio systems technology'].includes(category))
    return selected === 'Technology' && has(category === 'engineering technology' ? et : bst, sft)
      && any(ict, 'Economics', 'Geography', 'Home Economics', 'English', 'Communication and Media Studies',
        'Art', 'Business Studies', agricultural, 'Accounting', 'Mathematics');

  // Cross-stream courses can also be discovered from the applicable named stream.
  const open = ['other', 'other streams', 'general'].includes(category);
  if (!open && category !== selected.toLowerCase()) return false;
  switch (name) {
    case 'Software Engineering': return has(combined, 'Physics') && any('Chemistry', higher, ict);
    case 'Surveying Science': return has(combined, 'Physics');
    case 'Translation Studies': return any('Sinhala', 'Tamil');
    case 'Information and Communication Technology (ICT)': case 'Industrial Information Technology':
    case 'Information Systems': return any(combined, 'Physics', ict);
    case 'Information Technology (IT)': return any(combined, higher, 'Mathematics', 'Physics');
    case 'Financial Mathematics and Industrial Statistics': return has(combined);
    case 'Mineral Resources and Technology': case 'Marine and Freshwater Sciences':
    case 'Polymer Science and Industrial Management': return has('Physics', 'Chemistry') && any('Biology', combined);
    case 'Plantation Management and Technology':
      return has('Chemistry') && ((has('Physics') && any('Biology', combined)) || has('Biology', agricultural));
    case 'Information Technology & Management':
      return count(higher, 'Chemistry', combined, 'Accounting', 'Mathematics', 'Business Statistics', 'Physics', ict) >= 2;
    case 'Project Management':
      return count('Accounting', 'Mathematics', combined, 'Business Studies', 'Biology', 'Business Statistics',
        agricultural, 'Economics', et, 'Geography', bst, ict) >= 2;
    case 'Financial Engineering':
      return has('Economics','Accounting') && any('Business Studies', combined, ict, 'History', 'Business Statistics',
        'Political Science', agricultural, 'Physics', 'Geography', 'Logic & Scientific Method');
    case 'Computer Science & Technology': case 'Science and Technology': {
      const scienceCourse = name === 'Science and Technology';
      return (has('Biology','Chemistry') && any('Physics', combined, higher, 'Mathematics', ...(scienceCourse ? [agricultural] : [])))
        || (any(combined, higher) && any('Physics','Chemistry')
          && only(combined, higher, 'Physics', 'Chemistry', 'Biology', scienceCourse ? agricultural : ict));
    }
  }
  if (open) return selected === 'Other Stream';
  if (selected === 'Commerce') {
    const core = count('Business Studies', 'Accounting', 'Economics');
    if (name === 'Accounting Information Systems')
      return has('Accounting') && core === 2 && any('Business Statistics', ict);
    if (name === 'Banking and Insurance') return has('Accounting', 'Economics') && !chosen.has('Physics');
    if (name.startsWith('Business Information Systems'))
      return core >= 2 && (core === 3 || any('Business Statistics', ict, combined, 'Physics', 'Logic & Scientific Method'));
    if (['Management', 'Management and Public Policy', 'Real Estate Management and Valuation', 'Commerce'].includes(name))
      return core >= 2 && !chosen.has('Physics');
  }
  if (clinical.has(name)) return has(...science);
  switch (name) {
    case 'Engineering': case 'Engineering (EM)': case 'Engineering (TM)':
    case 'Transport Management & Logistics Engineering (TMLE)':
    case 'Electronic and Intelligent Systems Engineering (New)':
      return has(combined, 'Physics', 'Chemistry');
    case 'Computer Science': case 'Artificial Intelligence':
      return any(combined, higher, 'Physics') && only(...computing, 'Mathematics');
    case 'Data Science': return any(combined, higher, 'Physics') && only(...computing);
    case 'Electronics and Computer Science': return has('Physics') && any(combined, higher) && only(...computing);
    case 'Industrial Statistics & Mathematical Finance': return has(combined) && only(...computing);
    case 'Statistics & Operations Research': return has(combined) && only(...computing,'Biology',agricultural,'Mathematics');
    case 'PHYSICAL SCIENCE -ICT': return has(combined, 'Physics', ict);
    case 'Physical Science': case 'Applied Sciences (Physical Science)':
      return any(combined, higher) && any('Physics', 'Chemistry') &&
        only(combined,higher,agricultural,'Biology','Physics','Chemistry',...(name === 'Physical Science' ? [] : [ict]));
    case 'Physiotherapy': case 'Applied Chemistry': return has('Chemistry', 'Physics') &&
      any(combined,higher,'Mathematics','Biology',...(name === 'Applied Chemistry' ? [agricultural] : []));
    case 'Agriculture': case 'Agricultural Resource Management and Technology':
    case 'Agricultural Technology & Management': case 'Food Science & Nutrition':
    case 'Food Production & Technology Management': return has('Chemistry') &&
      ((any('Physics','Mathematics') && any('Biology',agricultural)) || has('Biology', agricultural));
    case 'Biological Science': case 'Applied Sciences (Biological Science)': case 'Health Promotion':
    case 'Aquatic Resources Technology':
    case 'Animal Production and Food Technology':
    case 'Export Agriculture': return has('Biology','Chemistry') && any('Physics',agricultural,higher,combined,'Mathematics');
    case 'Environmental Conservation & Management': return has('Biology','Chemistry') && any('Physics',agricultural,combined,'Mathematics');
    case 'Animal Science & Fisheries': return has('Biology','Chemistry') && any('Physics',agricultural);
    case 'Agribusiness Management': case 'Green Technology': return has('Biology','Chemistry') && any('Physics',agricultural,'Food Technology','Bio-Resource Technology','Agro Technology');
    default: return true; // Keep unmodelled courses visible for manual review.
  }
}
