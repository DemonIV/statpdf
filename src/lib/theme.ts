// Shared by the server layout (inline script) and the client theme toggle.

export const THEME_KEY = "statpdf-theme";
export const THEME_EVENT = "statpdf:theme";

/** Runs before first paint so the stored or system theme applies without a flash. */
export const themeBootstrapScript =
  `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});` +
  `var d=t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches;` +
  `if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;
