'use client';

import { useState, useEffect, type FC, type MouseEvent } from 'react';

import { NavLink, useLocation, useNavigate } from '@/lib/routerCompat';

import { Settings, LogOut, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react';

import type { NavItem, NavSection } from '@/types/navigation';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from 'react-i18next';
import { getStreamTranslation } from '@/utils/translationHelpers';



export interface AppSidebarProps {

  brandTitle?: string;

  brandLogo?: string;

  portalBadge?: string;

  badgeBgColor?: string;

  themeColor?: 'blue' | 'teal' | 'admin';

  sections?: NavSection[];

  navItems?: NavItem[];

  bottomNavItems?: NavItem[];

  showUserProfile?: boolean;

  userStream?: string;

  userYear?: string;

  isMobileOpen?: boolean;

  onCloseMobile?: () => void;

}



const defaultBottomNav: NavItem[] = [

  { name: 'Settings', path: '/settings', icon: Settings },

  { name: 'Logout', path: '/login', icon: LogOut },

];



export const AppSidebar: FC<AppSidebarProps> = ({

  brandTitle = 'PathWise',

  brandLogo,

  portalBadge = 'Portal',

  badgeBgColor = 'text-slate-400',

  themeColor = 'blue',

  sections,

  navItems,

  bottomNavItems = defaultBottomNav,

  showUserProfile = false,

  userStream = 'Physical Science',

  userYear = '2026',

  isMobileOpen,

  onCloseMobile,

}) => {

  const { user, logout } = useAuth();

  const location = useLocation();

  const navigate = useNavigate();
  const { t } = useTranslation();

  const getNavLabel = (name?: string) => {
    if (!name) return '';
    const map: Record<string, string> = {
      'Overview': 'nav.overview',
      'OVERVIEW': 'nav.overview',
      'Dashboard': 'nav.dashboard',
      'My A/L Journey': 'nav.myAlJourney',
      'MY A/L JOURNEY': 'nav.myAlJourney',
      'My A/L Results': 'nav.myResults',
      'Check Eligibility': 'nav.checkEligibility',
      'University Courses': 'nav.universityCourses',
      'Compare Courses': 'nav.compareCourses',
      'Z-Score Info': 'nav.zscoreInfo',
      'Saved Courses': 'nav.savedCourses',
      'Assistant': 'nav.assistant',
      'ASSISTANT': 'nav.assistant',
      'PathWise AI': 'nav.pathwiseAi',
      'Settings': 'nav.settings',
      'Logout': 'nav.logout',
      'AFTER A/L PORTAL': 'nav.afterAlPortal',
      'BEFORE A/L PORTAL': 'nav.afterOlPortal',
      'After A/L Portal': 'nav.afterAlPortal',
      'Before A/L Portal': 'nav.afterOlPortal',
      'Sign In': 'nav.login',
      'Sign Up': 'nav.register',
      'Explore Pathway': 'nav.explorePathway',
      'EXPLORE PATHWAY': 'nav.explorePathway',
      'Career': 'nav.career',
      'Streams & Subjects': 'nav.streamsAndSubjects',
      'Courses & Degrees': 'nav.coursesAndDegrees',
      'Universities': 'nav.universities',
      'Subject Interests': 'nav.interests',
      'Possible Pathways': 'nav.pathways',
    };
    const key = map[name] || map[name.toUpperCase()];
    return key ? t(key, { defaultValue: name }) : name;
  };



  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>({});



  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('pathwise_sidebar_collapsed');
      if (stored !== null) {
        setIsCollapsed(stored === 'true');
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('pathwise_sidebar_collapsed', String(isCollapsed));
    }
  }, [isCollapsed]);



  const toggleCollapse = () => {

    setIsCollapsed((prev) => !prev);

  };



  // Normalize sections

  const effectiveSections: NavSection[] =

    sections && sections.length > 0 ? sections : [{ items: navItems || [] }];



  // Keep submenu open if current route matches any child

  useEffect(() => {

    effectiveSections.forEach((sec) => {

      sec.items.forEach((item) => {

        if (item.subItems && item.subItems.length > 0) {

          const hasActiveChild = item.subItems.some((child) =>

            location.pathname === child.path || location.pathname.startsWith(`${child.path}/`)

          );

          if (hasActiveChild) {

            setOpenSubmenus((prev) => (prev[item.name] ? prev : { ...prev, [item.name]: true }));

          }

        }

      });

    });

  }, [location.pathname, effectiveSections]);



  const handleToggleSubmenu = (itemName: string, e: MouseEvent) => {

    e.preventDefault();

    e.stopPropagation();

    setOpenSubmenus((prev) => ({

      ...prev,

      [itemName]: !prev[itemName],

    }));

  };



  const handleItemClick = (e: MouseEvent, item: NavItem) => {

    if (item.name === 'Logout' || item.path === '/login') {

      e.preventDefault();

      e.stopPropagation();

      if (isMobileOpen && onCloseMobile) {

        onCloseMobile();

      }

      void logout().then(() => {

        navigate('/login');

      });

      return;

    }



    if (item.subItems && item.subItems.length > 0) {

      handleToggleSubmenu(item.name, e);

      return;

    }



    if (item.path && item.path !== '#') {

      e.preventDefault();

      if (location.pathname !== item.path) {

        navigate(item.path);

      }

    }



    // Only dismiss mobile drawer on mobile viewports

    if (isMobileOpen && onCloseMobile) {

      onCloseMobile();

    }

  };



  const userDisplayName = user?.fullName || 'Student';

  const userInitials =

    userDisplayName

      .split(' ')

      .map((n) => n[0])

      .join('')

      .substring(0, 2)

      .toUpperCase() || 'PW';



  const renderContent = (collapsed: boolean) => (

    <div

      className={`flex flex-col h-full bg-white text-slate-700 select-none border-r border-slate-200 transition-all duration-300 ease-in-out ${

        collapsed ? 'w-20' : 'w-64 max-w-full'

      }`}

    >

      {/* Brand Header */}

      <div

        className={`flex items-center h-[74px] border-b border-slate-200/80 flex-shrink-0 transition-all ${

          collapsed ? 'justify-center px-2' : 'justify-between px-4'

        }`}

      >

        <div className="flex items-center gap-2.5 min-w-0">

          {brandLogo ? (

            <img

              src={brandLogo}

              alt={brandTitle}

              className="w-9 h-9 object-contain flex-shrink-0 select-none"

            />

          ) : themeColor === 'teal' ? (

            <img

              src="/images/after-ol-logo.png"

              alt={brandTitle}

              className="w-9 h-9 object-contain flex-shrink-0 select-none"

            />

          ) : themeColor === 'admin' ? (

            <img

              src="/images/admin-logo.png"

              alt={brandTitle}

              className="w-9 h-9 object-contain flex-shrink-0 select-none"

            />

          ) : (

            <img

              src="/images/after-al-logo.png"

              alt={brandTitle}

              className="w-9 h-9 object-contain flex-shrink-0 select-none"

            />

          )}

          {!collapsed && (

            <div className="min-w-0">

              <div className="text-slate-900 font-bold text-base tracking-tight flex items-center gap-1.5 font-heading truncate">

                {brandTitle}

              </div>

              <div className={`text-[9.5px] font-bold tracking-wider uppercase truncate ${badgeBgColor}`}>

                {getNavLabel(portalBadge)}

              </div>

            </div>

          )}

        </div>



        {/* Collapse Toggle Arrow Button (Desktop only) */}

        {!isMobileOpen && !collapsed && (

          <button

            type="button"

            onClick={toggleCollapse}

            title="Collapse Sidebar"

            className={`p-1.5 rounded-xl border border-slate-200/90 text-slate-500 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs ${

              themeColor === 'teal'

                ? 'hover:text-[#0D645B] hover:border-teal-200 hover:bg-teal-50/70'

                : themeColor === 'admin'

                ? 'hover:text-[#2563eb] hover:border-blue-200 hover:bg-blue-50/70'

                : 'hover:text-[#1b497d] hover:border-[#1b497d]/30 hover:bg-[#1b497d]/5'

            }`}

          >

            <ChevronLeft className="w-4 h-4" />

          </button>

        )}

      </div>



      {/* Mini Toggle Bar if collapsed */}

      {collapsed && !isMobileOpen && (

        <div className="flex justify-center pt-2.5 pb-2 border-b border-slate-100">

          <button

            type="button"

            onClick={toggleCollapse}

            title="Expand Sidebar"

            className={`p-1.5 rounded-xl border border-slate-200/90 text-slate-500 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs ${

              themeColor === 'teal'

                ? 'hover:text-[#0D645B] hover:border-teal-200 hover:bg-teal-50/70'

                : themeColor === 'admin'

                ? 'hover:text-[#2563eb] hover:border-blue-200 hover:bg-blue-50/70'

                : 'hover:text-[#1b497d] hover:border-[#1b497d]/30 hover:bg-[#1b497d]/5'

            }`}

          >

            <ChevronRight className="w-4 h-4" />

          </button>

        </div>

      )}



      {/* Main Navigation */}

      <nav className="flex-1 px-2.5 py-3 space-y-3 overflow-y-auto overflow-x-hidden">

        {effectiveSections.map((sec, secIdx) => (

          <div key={sec.title || secIdx} className="space-y-1">

            {sec.title && (

              collapsed ? (

                <div className="h-px bg-slate-100 my-2 mx-1" />

              ) : (

                <div className="px-2.5 mb-1.5 text-[10px] font-bold tracking-wider text-slate-400 uppercase truncate">
                  {getNavLabel(sec.title)}
                </div>

              )

            )}

            {sec.items.map((item) => {

              const Icon = item.icon;

              const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);

              const isSubmenuOpen = Boolean(openSubmenus[item.name]);

              const isChildActive = Boolean(

                item.subItems?.some(

                  (child) => location.pathname === child.path || location.pathname.startsWith(`${child.path}/`)

                )

              );



              return (

                <div key={item.name} className="space-y-1">

                  <NavLink

                    to={item.path}

                    onClick={(e) => handleItemClick(e, item)}

                    title={collapsed ? item.name : undefined}

                    className={({ isActive }) =>

                      `group relative flex items-center rounded-xl text-[13.5px] font-medium transition-all duration-150 cursor-pointer ${

                        collapsed

                          ? 'justify-center p-2.5'

                          : 'justify-between px-3 py-2'

                      } ${

                        isActive || isChildActive

                          ? themeColor === 'teal'

                            ? 'bg-[#E6F5F2] text-[#0D645B] font-semibold border border-[#B3E5DC]/80 shadow-xs'

                            : themeColor === 'admin'

                            ? 'bg-blue-50 text-[#2563eb] font-semibold border border-blue-200 shadow-xs'

                            : 'bg-[#e8edf4] text-[#1b497d] font-semibold border border-[#1b497d]/20 shadow-xs'

                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'

                      }`

                    }

                  >

                    <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5'} min-w-0`}>

                      <Icon className="w-4.5 h-4.5 flex-shrink-0" />
                      {!collapsed && <span className="min-w-0 break-words leading-snug">{getNavLabel(item.name)}</span>}

                    </div>



                    <div className="flex items-center gap-1.5 flex-shrink-0">

                      {item.badge !== undefined && (

                        collapsed ? (

                          <span

                            className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${

                              themeColor === 'teal'

                                ? 'bg-[#0D645B]'

                                : themeColor === 'admin'

                                ? 'bg-[#2563eb]'

                                : 'bg-[#1b497d]'

                            }`}

                          />

                        ) : (

                          <span

                            className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${

                              themeColor === 'teal'

                                ? 'bg-[#D6F0EB] text-[#0D645B]'

                                : themeColor === 'admin'

                                ? 'bg-blue-100 text-[#2563eb]'

                                : 'bg-[#1b497d]/15 text-[#1b497d]'

                            }`}

                          >

                            {item.badge}

                          </span>

                        )

                      )}



                      {!collapsed && hasSubItems && (

                        <span

                          role="button"

                          tabIndex={0}

                          onClick={(e) => handleToggleSubmenu(item.name, e)}

                          onKeyDown={(e) => {

                            if (e.key === 'Enter' || e.key === ' ') {

                              handleToggleSubmenu(item.name, e as unknown as MouseEvent);

                            }

                          }}

                          title={isSubmenuOpen ? 'Collapse submenu' : 'Expand submenu'}

                          aria-expanded={isSubmenuOpen}

                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"

                        >

                          <ChevronDown

                            className={`w-3.5 h-3.5 transition-transform duration-200 ${

                              isSubmenuOpen ? 'rotate-180' : ''

                            }`}

                          />

                        </span>

                      )}

                    </div>



                    {/* Hover Tooltip for Collapsed Mode */}
                    {collapsed && (
                      <span className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                        {getNavLabel(item.name)}
                      </span>
                    )}

                  </NavLink>



                  {/* Render Submenu items when expanded */}

                  {!collapsed && hasSubItems && isSubmenuOpen && (

                    <div className="pl-6 pr-1 py-1 space-y-1">

                      {item.subItems!.map((subItem) => {

                        const SubIcon = subItem.icon;

                        return (

                          <NavLink

                            key={subItem.name}

                            to={subItem.path}

                            onClick={(e) => handleItemClick(e, subItem)}

                            className={({ isActive }) =>

                              `group flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${

                                isActive

                                  ? themeColor === 'teal'

                                    ? 'bg-[#E6F5F2] text-[#0D645B] font-semibold border border-[#B3E5DC]/80'

                                    : themeColor === 'admin'

                                    ? 'bg-blue-50 text-[#2563eb] font-semibold border border-blue-200'

                                    : 'bg-[#e8edf4] text-[#1b497d] font-semibold border border-[#1b497d]/20'

                                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100/60'

                              }`

                            }

                          >

                            {SubIcon && <SubIcon className="w-3.5 h-3.5 flex-shrink-0" />}
                            <span className="min-w-0 break-words leading-snug">{getNavLabel(subItem.name)}</span>

                          </NavLink>

                        );

                      })}

                    </div>

                  )}

                </div>

              );

            })}

          </div>

        ))}

      </nav>



      {/* Bottom Section: User Profile Pill or Bottom Nav */}

      {showUserProfile ? (

        <div className={`border-t border-slate-100 bg-slate-50/50 ${collapsed ? 'p-2.5 flex justify-center' : 'p-3'}`}>

          <div

            className={`flex items-center ${collapsed ? 'justify-center group relative' : 'gap-2.5 min-w-0'}`}

            title={collapsed ? `${userDisplayName} (${userYear ? `${userYear} · ` : ''}${userStream || 'Before A/L'})` : undefined}

          >

            <div

              className={`w-9 h-9 rounded-full text-white font-semibold text-xs flex items-center justify-center flex-shrink-0 ${

                themeColor === 'teal'

                  ? 'bg-[#0D645B] shadow-md shadow-teal-700/20'

                  : themeColor === 'admin'

                  ? 'bg-[#2563eb] shadow-md shadow-blue-600/20'

                  : 'bg-[#1b497d] shadow-md shadow-[#1b497d]/20'

              }`}

            >

              {userInitials}

            </div>

            {!collapsed && (

              <div className="min-w-0 w-0 flex-1">

                <div className="text-sm font-bold text-slate-900 truncate">

                  {userDisplayName}

                </div>

                <div className="text-[11px] text-slate-500 truncate font-medium">

                  {userYear ? `${userYear} · ` : ''}{getStreamTranslation(userStream, t) || 'Before A/L Explorer'}

                </div>

              </div>

            )}



            {/* Hover Tooltip for Profile in collapsed mode */}

            {collapsed && (

              <span className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">

                <p className="font-bold">{userDisplayName}</p>

                <p className="text-[10px] text-slate-300">{userYear ? `${userYear} · ` : ''}{getStreamTranslation(userStream, t) || 'Before A/L'}</p>

              </span>

            )}

          </div>

        </div>

      ) : (

        bottomNavItems &&

        bottomNavItems.length > 0 && (

          <div className={`border-t border-slate-100 space-y-1 ${collapsed ? 'p-2' : 'p-3'}`}>

            {bottomNavItems.map((item) => {

              const Icon = item.icon;

              return (

                <NavLink

                  key={item.name}

                  to={item.path}

                  onClick={(e) => handleItemClick(e, item)}

                  title={collapsed ? getNavLabel(item.name) : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                      collapsed
                        ? 'justify-center p-3'
                        : 'gap-3.5 px-4 py-2.5'
                    } ${
                      isActive
                        ? themeColor === 'teal'
                          ? 'bg-[#0D645B] text-white shadow-sm'
                          : themeColor === 'admin'
                          ? 'bg-[#2563eb] text-white shadow-md shadow-blue-600/20'
                          : 'bg-[#1b497d] text-white shadow-md'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                    }`
                  }
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsed && <span>{getNavLabel(item.name)}</span>}

                  {collapsed && (
                    <span className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 shadow-lg">
                      {getNavLabel(item.name)}
                    </span>
                  )}

                </NavLink>

              );

            })}

          </div>

        )

      )}

    </div>

  );



  return (

    <>

      {/* Desktop Sidebar */}

      <aside className="group hidden lg:flex lg:flex-shrink-0">

        {renderContent(isCollapsed)}

      </aside>



      {/* Mobile Drawer (Always fully expanded for clear mobile touch UX) */}

      {isMobileOpen && (

        <div className="fixed inset-0 z-50 lg:hidden flex">

          <div

            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"

            onClick={onCloseMobile}

          />

          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white z-10 animate-in slide-in-from-left duration-200">

            {renderContent(false)}

          </div>

        </div>

      )}

    </>

  );

};

