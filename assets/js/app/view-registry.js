// view-registry.js — every drawing made on a canvas tells this list how it can
// be turned, brought closer and read. view-tools.js puts the buttons on it.
export const views = new Map();
export function registerView(host, view) { views.set(host, view); dispatchEvent(new CustomEvent('wb:view', { detail: host })); return () => { if (views.get(host) === view) { views.delete(host); dispatchEvent(new CustomEvent('wb:view', { detail: host })); } }; }
