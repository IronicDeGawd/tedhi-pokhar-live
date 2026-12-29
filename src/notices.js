// What hangs on the notice board of the panchayat: two notices that are always there, and the newest ones about what has really happened in this game.
import { happened } from './converse.js';

const ALWAYS = ['कार्यालय दस बजे खुलता है। ताला ग्यारह बजे मिलता है।', 'हैंडपंप पर नहाना मना है। यह मल्लिका पर भी लागू है।'];
export const NOTICES = {
  start: 'नए सचिव जी का स्वागत है। पुराने वाले अपना छाता ले जाएँ।', slept: 'सचिव जी का कमरा अभी कुर्सियों का है। काम हो तो बाहर से आवाज़ दें।',
  shivnath_insulted: 'दो सौ कुर्सियाँ हटा दी गई हैं। जिन्हें एतराज़ है, वे खड़े रहें।', mallika_rough: 'मल्लिका के रास्ते में साइकिल चलाना मना है।', crash: 'दूध की एक टंकी मिली है। ढक्कन की तलाश जारी है।', stall_broken: 'चाय की दुकान को बारह गिलास चाहिए। साबुत।',
  gupta_bill: 'गुप्ता टेंट हाउस का बिल विचाराधीन है, और रहेगा।', wedding_held: 'शादी में एक जूता मिला है। दूसरा अपने पैर के साथ आए।', mla_visited: 'विधायक जी के दौरे की धूल बैठ चुकी है।', power_cut: 'बिजली आने की सूचना बिजली आने पर दी जाएगी।',
  pump_dry: 'हैंडपंप बंद है। शिकायत का रजिस्टर भी सूखा है।', rain: 'बारिश के कारण यह सूचना गीली है।',
};
// What the panchayat has to say about each of your decisions. They hang above the others, the newest on top
export const DECIDED = {
  'ep2:pump': 'हैंडपंप में नया पाइप लगा है। अब उसे मारिए मत, चलाइए।', 'ep2:road': 'सड़क के गड्ढे भर दिए गए हैं। पुराने गड्ढों की कमी महसूस हो, तो राजू से मिलें।', 'ep2:split': 'आधा पाइप हैंडपंप के पास रखा है। बाक़ी आधे का इंतज़ार वह भी कर रहा है।',
  'ep3:girdhari': 'शिकायत दर्ज: रस्सी गुप्ता जी के पास मिली। भैंस नहीं मिली।', 'ep3:gupta': 'शिकायत दर्ज: एक किलो जलेबी। सबूत पच चुका है।', 'ep3:search': 'रजिस्टर का पन्ना तीन जिस बकरी के पास हो, वह दफ़्तर में जमा करे।',
  'ep4:pay': 'पंचायत अब हर चीज़ नक़द ख़रीदेगी। नक़द आने पर।', 'ep4:bill': 'पिंटू की तनख़्वाह विचाराधीन है। पिंटू भी विचार कर रहा है।', 'ep4:own': 'सचिव जी उधार नहीं देते। यह सूचना देर से लगी है।',
  'ep5:hide': 'आदर्श गाँव का इनाम मिला है। घड़ी देखकर समय न पूछें।', 'ep5:show': 'समिति ने निशान लगा दिया है। कृपया उसे न मिटाएँ।', 'ep5:savitri': 'प्रधान जी सुबह मिलती हैं। उनके पति भी लाइन से ही मिलते हैं।',
  'ep6:pond': 'तालाब में दो चप्पलें मिली हैं। दोनों बाएँ पैर की हैं।', 'ep6:revote': 'गिनती पूरी हुई। एक वोट से जीतना भी जीतना है।', 'ep6:share': 'आदेश: बकरी बाँधो। आदेश: बकरी खोलो। दोनों पर दस्तख़त हैं।',
  'ep7:leave': 'प्रधान जी का क़लम खोया है। जिसे मिले, वह जल्दी न करे।', 'ep7:tear': 'ज़िले की चिट्ठी किसी ने देखी हो, तो न बताए।', 'ep7:month': 'सचिव जी एक महीना और रुकेंगे। महीने का नाम बाद में बताया जाएगा।',
}, LATER = { 'ep5:show': 7, 'ep5:savitri': 7 }; // from this day of the story on: the committee, and her first morning, come a day later
export function notices(now) { // newest first, at most three of them
  const all = happened(now).filter(f => NOTICES[f]).map(f => NOTICES[f]), own = now.layout === 'slept' ? [NOTICES.slept] : now.layout === 'blocked' ? [NOTICES.start] : [], made = Object.keys(DECIDED).filter(k => { const [ep, id] = k.split(':'); return now.choices?.[ep] === id && now.day >= (LATER[k] || 0); }).map(k => DECIDED[k]); return [...[...own, ...all, ...made].reverse().slice(0, 3), ...ALWAYS];
}
