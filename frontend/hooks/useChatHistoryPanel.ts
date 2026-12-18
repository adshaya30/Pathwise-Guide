import { useEffect, useState } from 'react';

// Match the md breakpoint used by the history panel in both portals.
const desktopQuery = '(min-width: 48rem)';

export function useChatHistoryPanel(storageKey: string) {
  const [desktop, setDesktop] = useState(false);
  const [pinned, setPinned] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const syncLayout = () => {
      setDesktop(media.matches);
      setDrawerOpen(false);
    };
    syncLayout();
    media.addEventListener('change', syncLayout);
    try {
      setPinned(localStorage.getItem(storageKey) !== 'false');
    } catch {
      // Keep the default when storage is unavailable.
    }
    return () => media.removeEventListener('change', syncLayout);
  }, [storageKey]);

  const toggleSidebar = () => {
    if (!desktop) {
      setDrawerOpen(open => !open);
      return;
    }
    setPinned(!pinned);
    try {
      localStorage.setItem(storageKey, String(!pinned));
    } catch {
      // The preference still applies for this visit.
    }
  };

  return {
    isSidebarOpen: desktop ? pinned : drawerOpen,
    toggleSidebar,
    closeDrawer: () => setDrawerOpen(false),
  };
}
