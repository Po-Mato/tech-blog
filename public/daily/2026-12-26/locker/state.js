// Share the warning with the main menu without loading the importer.
const active=new WeakSet();
export const sessionOnly=stations=>active.has(stations);
export const markSession=stations=>active.add(stations);
