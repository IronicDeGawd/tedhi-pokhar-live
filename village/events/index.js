// Every event file. Add a new one here too.
import crash from './crash.json' with { type: 'json' };

export const EVENTS = Object.fromEntries([crash].map(e => [e.id, e]));
