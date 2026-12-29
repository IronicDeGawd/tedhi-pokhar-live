// What hangs on the notice board of the panchayat: two notices that are always there, and the newest ones about what has really happened in this game.
import { happened } from './converse.js';

const ALWAYS = ['कार्यालय दस बजे खुलता है। ताला ग्यारह बजे मिलता है।', 'हैंडपंप पर नहाना मना है। यह मल्लिका पर भी लागू है।'];
export const NOTICES = {
  start: 'नए सचिव जी का स्वागत है। पुराने वाले अपना छाता ले जाएँ।', slept: 'सचिव जी का कमरा अभी कुर्सियों का है। काम हो तो बाहर से आवाज़ दें।',
  shivnath_insulted: 'दो सौ कुर्सियाँ हटा दी गई हैं। जिन्हें एतराज़ है, वे खड़े रहें।', mallika_rough: 'मल्लिका के रास्ते में साइकिल चलाना मना है।', crash: 'दूध की एक टंकी मिली है। ढक्कन की तलाश जारी है।', stall_broken: 'चाय की दुकान को बारह गिलास चाहिए। साबुत।',
  gupta_bill: 'गुप्ता टेंट हाउस का बिल विचाराधीन है, और रहेगा।', wedding_held: 'शादी में एक जूता मिला है। दूसरा अपने पैर के साथ आए।', mla_visited: 'विधायक जी के दौरे की धूल बैठ चुकी है।', power_cut: 'बिजली आने की सूचना बिजली आने पर दी जाएगी।',
  pump_dry: 'हैंडपंप बंद है। शिकायत का रजिस्टर भी सूखा है।', rain: 'बारिश के कारण यह सूचना गीली है।',
};
export function notices(now) { // newest first, at most three of them
  const all = happened(now).filter(f => NOTICES[f]), own = now.layout === 'slept' ? ['slept'] : now.layout === 'blocked' ? ['start'] : []; return [...[...own, ...all].reverse().slice(0, 3).map(f => NOTICES[f]), ...ALWAYS];
}
