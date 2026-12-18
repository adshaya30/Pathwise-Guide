import {



  LayoutDashboard,



  FileText,



  Layers,



  BookOpen,



  Landmark,



  GraduationCap,



  Users,



  CheckCircle2,



  Bookmark,



  Settings,



  LogOut,



  Sparkles,



  BarChart2,



  TrendingUp,



  Target,



  ClipboardList,



  MapPin,



  ScrollText,



  Upload,



  FileSearch,



} from 'lucide-react';



import type { NavItem, NavSection } from '@/types/navigation';







// ==========================================



// 1. ADMIN PORTAL NAVIGATION



// ==========================================



export const adminNavSections: NavSection[] = [



  {



    title: 'Academic Management',



    items: [



      { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },



      { name: 'Universities', path: '/admin/universities', icon: Landmark },



      { name: 'Courses', path: '/admin/courses', icon: GraduationCap },

      { name: 'University Courses', path: '/admin/university-courses', icon: BookOpen },





      { name: 'Cutoff Marks', path: '/admin/cutoffs', icon: TrendingUp },



      { name: 'Arts Subject Baskets', path: '/admin/arts-baskets', icon: Layers },



      { name: 'Districts', path: '/admin/districts', icon: MapPin },



    ],



  },



  {



    title: 'Document Management',



    items: [



      { name: 'Upload Documents', path: '/admin/upload', icon: Upload },



      { name: 'Document Preview', path: '/admin/document-preview', icon: FileSearch },



      { name: 'Document Details', path: '/admin/documents', icon: FileText },



    ],



  },



  {



    title: 'System Management',



    items: [



      { name: 'Data Quality', path: '/admin/data-quality', icon: ClipboardList },



      { name: 'User Management', path: '/admin/users', icon: Users },



      { name: 'Audit Logs', path: '/admin/audit-logs', icon: ScrollText },



      { name: 'Settings', path: '/admin/settings', icon: Settings },



    ],



  },



];







export const adminNavItems: NavItem[] = adminNavSections.flatMap((section) => section.items);







export const adminUtilityNavItems: NavItem[] = [



  { name: 'Handbook Documents', path: '/admin/documents', icon: FileText },





  { name: 'Data Quality', path: '/admin/data-quality', icon: ClipboardList },



];







export const adminBottomNavItems: NavItem[] = [



  { name: 'Logout', path: '/login', icon: LogOut },



];







// ==========================================



// 2. AFTER A/L STUDENT PORTAL NAVIGATION



// ==========================================



export const afterAlNavSections: NavSection[] = [



  {



    title: 'Overview',



    items: [



      { name: 'Dashboard', path: '/after-al/dashboard', icon: LayoutDashboard },



    ],



  },



  {



    title: 'My A/L Journey',



    items: [



      { name: 'My A/L Results', path: '/after-al/results', icon: GraduationCap },



      { name: 'Check Eligibility', path: '/after-al/eligibility', icon: CheckCircle2 },



      { name: 'University Courses', path: '/after-al/courses', icon: Landmark },



      { name: 'Compare Courses', path: '/after-al/compare', icon: BarChart2 },



      { name: 'Z-Score Info', path: '/after-al/zscore', icon: TrendingUp },



      { name: 'Saved Courses', path: '/after-al/saved', icon: Bookmark },



    ],



  },



  {



    title: 'Assistant',



    items: [



      { name: 'PathWise AI', path: '/after-al/ai', icon: Sparkles },



    ],



  },



];







// Flat fallback



export const afterAlNavItems: NavItem[] = afterAlNavSections.flatMap((s) => s.items);







export const afterAlBottomNavItems: NavItem[] = [



  { name: 'Settings', path: '/settings', icon: Settings },



  { name: 'Logout', path: '/login', icon: LogOut },



];







// ==========================================



// 3. AFTER O/L STUDENT PORTAL NAVIGATION



// ==========================================



export type OlStartingPoint = 'goal' | 'interests' | 'discover';







export const getAfterOlNavSections = (startingPoint: OlStartingPoint = 'goal'): NavSection[] => {



  const pathwayItems: NavItem[] =



    startingPoint === 'interests'



      ? [{ name: 'Interest', path: '/before-al/interest', icon: BookOpen }]



      : startingPoint === 'discover'



        ? []



        : [{ name: 'Career', path: '/before-al/career', icon: Target }];







  return [



    {



      title: 'Overview',



      items: [



        { name: 'Dashboard', path: '/before-al/dashboard', icon: LayoutDashboard },



      ],



    },



    {



      title: 'Explore Pathway',



      items: [



        ...pathwayItems,



        ...(startingPoint === 'interests'
          ? []
          : [{ name: 'Streams & Subjects', path: '/before-al/streams-and-subjects', icon: Layers }]),

        ...(startingPoint === 'goal'
          ? []
          : [{ name: 'Course', path: '/before-al/course', icon: GraduationCap }]),

        { name: 'Universities', path: '/before-al/universities', icon: Landmark },



        { name: 'Saved Courses', path: '/before-al/saved-courses', icon: Bookmark },



      ],



    },



    {



      title: 'Assistant',



      items: [



        { name: 'PathWise AI', path: '/before-al/pathwise-ai', icon: Sparkles },



      ],



    },



  ];



};







export const afterOlNavSections: NavSection[] = getAfterOlNavSections('goal');







export const afterOlNavItems: NavItem[] = afterOlNavSections.flatMap((s) => s.items);







export const afterOlBottomNavItems: NavItem[] = [



  { name: 'Settings', path: '/settings', icon: Settings },



  { name: 'Logout', path: '/login', icon: LogOut },



];



