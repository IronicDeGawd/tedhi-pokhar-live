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
// The fixed big days (big: true): they happen on their day and hour whatever the chance, and everyone comes.
import wedding from './wedding.json' with { type: 'json' };
import mla_visit from './mla_visit.json' with { type: 'json' };
import verdict from './verdict.json' with { type: 'json' };
// What a choice of chapters 3 to 6 brings back a day or two later: also on a fixed day and hour, but only after that choice, and only its `who` come.
// The same names, days, hours and people as in the game: AFTER in src/story.js and EVENTS in src/events.js.
import campaign from './campaign.json' with { type: 'json' };
import no_seat from './no_seat.json' with { type: 'json' };
import register from './register.json' with { type: 'json' };
import two_thanks from './two_thanks.json' with { type: 'json' };
import no_credit from './no_credit.json' with { type: 'json' };
import lenders from './lenders.json' with { type: 'json' };
import truth_out from './truth_out.json' with { type: 'json' };
import committee from './committee.json' with { type: 'json' };
import queue from './queue.json' with { type: 'json' };
import coin_found from './coin_found.json' with { type: 'json' };
import sore_loser from './sore_loser.json' with { type: 'json' };
import two_orders from './two_orders.json' with { type: 'json' };
// The calendar's ordinary days (calendar: true): CALENDAR, LATER and chairs_twice in src/events.js. Which ones come depends on
// what was done with the chairs; `days` lists every day an event comes back, each with that day's own facts. None in the rain.
import camps from './camps.json' with { type: 'json' };
import bill from './bill.json' with { type: 'json' };
import defend from './defend.json' with { type: 'json' };
import poles from './poles.json' with { type: 'json' };
import pen from './pen.json' with { type: 'json' };
import no from './no.json' with { type: 'json' };
import chairs_twice from './chairs_twice.json' with { type: 'json' };
import pakora from './pakora.json' with { type: 'json' };
import ghost from './ghost.json' with { type: 'json' };

// Fixed events of one hour are found in this order: what a choice brings back comes before the ordinary day, as in the game.
export const EVENTS = Object.fromEntries([
  crash, rain_chairs, rain_no_seats, pump_dry, mallika_missing, powercut, gupta_bill, shivnath_stops, goats_office, dog_adopts,
  wedding, mla_visit, verdict,
  campaign, no_seat, register, two_thanks, no_credit, lenders, truth_out, committee, queue, coin_found, sore_loser, two_orders,
  camps, bill, defend, poles, pen, no, chairs_twice, pakora, ghost,
].map(e => [e.id, e]));
export const FIXED = Object.values(EVENTS).filter(e => e.day || e.days);
export const BIG_DAYS = FIXED.filter(e => e.big);
