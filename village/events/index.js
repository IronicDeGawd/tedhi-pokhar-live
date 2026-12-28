// Every event file. Add a new one here too.
import crash from './crash.json' with { type: 'json' };
import rain_chairs from './rain_chairs.json' with { type: 'json' };
import rain_no_seats from './rain_no_seats.json' with { type: 'json' };
import pump_dry from './pump_dry.json' with { type: 'json' };
import mallika_missing from './mallika_missing.json' with { type: 'json' };
import powercut from './powercut.json' with { type: 'json' };
import gupta_bill from './gupta_bill.json' with { type: 'json' };
import shivnath_stops from './shivnath_stops.json' with { type: 'json' };
import goats_office from './goats_office.json' with { type: 'json' };
import dog_adopts from './dog_adopts.json' with { type: 'json' };

export const EVENTS = Object.fromEntries([crash, rain_chairs, rain_no_seats, pump_dry, mallika_missing, powercut, gupta_bill, shivnath_stops, goats_office, dog_adopts].map(e => [e.id, e]));
