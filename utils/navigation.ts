const NAVIGATION_EVENT = 'facestyle:navigate';

interface NavigationEventDetail {
  path: string;
}

export const NAVIGATION_EVENT_NAME = NAVIGATION_EVENT;

export const requestNavigation = (path: string) => {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(
    new CustomEvent<NavigationEventDetail>(NAVIGATION_EVENT, {
      detail: { path },
    }),
  );
};

