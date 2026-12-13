export const THEME_KEY = 'im-theme';

/** Inlined in <head> so data-theme is set before first paint: remembered choice, else the OS setting. */
export const themeScript = `var t;try{t=localStorage.getItem('${THEME_KEY}')}catch(e){}
if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.documentElement.dataset.theme=t;`;
