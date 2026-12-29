// Every place where something can be used, by you or by a villager. ONLY here: when the village is rearranged, change these numbers and nothing else.
// Metres in the game's space: x east, z south, y up. yaw 0 looks south (+z), Math.PI north, Math.PI / 2 east, -Math.PI / 2 west.
// at and up are ground that feet can reach, [x, z]. Everything a hand touches is [x, y, z].
const PI = Math.PI, seat = (at, yaw, top, up, more = {}) => ({ at, yaw, top, up, ...more }); // at: where the hips go. top: height of the seat above y = 0. up: where you stand before sitting down and after getting up. via: a corner to go round on the way

export const SPOTS = {
  // ---- seats. say: what the button says. two: the seat beside it, for Pintu. who: a villager who sits here at some hour (see `sits`)
  seats: {
    stall_bench: { say: 'बैठिए', ...seat([3.67, -3.32], -0.39, 0.5425, [4.5, -3.0]), two: seat([2.86, -3.46], 0.05, 0.5425, [4.35, -2.35]) }, // the blue bench, facing the low table. The story's talk at the tea stall uses the same two seats
    stall_front: { say: 'बैठिए', ...seat([5.13, -1.84], -0.34, 0.5425, [4.92, -1.18]), two: seat([5.89, -1.58], -0.34, 0.5425, [5.68, -0.92]), shared: 'stall_gupta' }, // the bench nearest the lane
    peepal: { say: 'चबूतरे पर बैठिए', ...seat([0.79, -7.65], -0.05, 0.76, [0.76, -7.02]), two: seat([-0.06, -7.86], -0.44, 0.76, [-0.33, -7.12]) }, // the edge of the platform, feet hanging
    chair_lane: { say: 'कुर्सी पर बैठिए', ...seat([-0.89, -6.63], 2.7, 0.52, [-0.62, -7.12]) },
    chair_tent: { say: 'कुर्सी पर बैठिए', ...seat([4.32, 3.98], 2.2, 0.52, [4.78, 3.55]) },
    charpai_house: { say: 'चारपाई पर बैठिए', ...seat([-5.46, 3.13], 3.42, 0.70, [-5.63, 2.50]), two: seat([-6.19, 3.33], 3.42, 0.70, [-6.36, 2.60]) }, // on the porch of Shivnath and Savitri Devi
    bench_lane: { say: 'बैठिए', ...seat([4.02, -8.34], 1.9, 0.56, [4.61, -8.54]), two: seat([3.78, -9.06], 1.9, 0.56, [4.40, -9.28]) },
    desk: { say: 'अपनी कुर्सी पर बैठिए', ...seat([-7.99, -5.53], 0.26, 0.95, [-7.0, -4.75]), via: [-6.98, -5.52], two: seat([-6.44, -5.32], -1.74, 0.95, [-6.25, -4.75]), wall: 0.45 }, // wall: metres from his back to the wall, for a seat that stands right in front of one. the secretary's chair behind the table on the panchayat verandah
  },
  // ---- seats of the villagers: a place name of folk.js and whose it is. spot: [x, z, look at x, look at z]
  sits: {
    peepal_shivnath: { spot: [2.0, -7.0, 0.9, -9.9], ...seat([1.82, -7.85], 0.42, 0.76) },
    stall_gupta: { spot: [5.68, -0.86, 5.4, 1.2], ...seat([5.89, -1.58], -0.34, 0.5425) },
  },
  // ---- the vegetable cart. seller and buyer: [x, z, look at x, look at z]. The seller stands at the south end, clear of the chairs outside the tent house and of cars in the lane (x above 2.4). baskets: tomatoes, potatoes, aubergines, okra, carrots, radishes
  cart: { at: [1.5, 4.0], yaw: 1.9, seller: [2.5, 4.9, 2.35, 3.6], buyer: [1.5, 4.0, 2.4, 4.0], baskets: [[2.63, 1.05, 4.05], [2.83, 1.05, 3.45], [3.03, 1.05, 2.84], [2.16, 1.05, 3.90], [2.36, 1.05, 3.29], [2.56, 1.05, 2.68]] },
  tea: { who: 'girdhari', reach: 2.2, places: ['stall', 'stall_dry'] }, // wherever he stands and pours
  drum: { at: [8.08, -3.90], yaw: -1.62, mouth: [7.42, 1.02, -3.96] }, // the blue water drum of the tea stall
  pump: { at: [-3.15, -3.8], yaw: -1.307, pot: [-2.94, -2.40] }, // at the end of the handle. pot: under the spout
  chulha: { fire: [-8.55, 2.35], turn: 0, cook: [-8.55, 3.02, -8.55, 2.35], at: [-8.55, 3.02], yaw: PI, guest: [-7.80, 2.55], guestYaw: -1.85, pot: [-9.2, 2.75] }, // in the courtyard. The cook squats between the fire and the wall; a guest sits beside it
  bell: { at: [9.18, -1.0], in: [9.50, -1.0], yaw: PI / 2 }, // in: one step closer, onto the temple's stair, only while ringing
  pond: { at: [-13.0, -7.5], yaw: -1.72, water: -0.34, skips: [[-15.4, -7.9], [-17.0, -8.15], [-18.1, -8.3], [-18.8, -8.4]] },
  board: { at: [-5.42, -5.20], yaw: 3.30 },
  hens: { at: [2.7, 9.8], reach: 2.3 },
  sweeps: {
    stall: { at: [6.35, 0.35], yaw: 2.6, r: 1.0, leaves: 16, who: [6.35, 0.35, 5.9, -0.8] }, // Girdhari's own, every morning
    yard: { at: [-7.7, -1.75], yaw: -2.6, r: 1.1, leaves: 20 }, // the panchayat yard. r: how far the leaves lie around, yaw: towards the heap they are swept into
  },
  homes: { phool: [3.4, 12.6, 3.0, 8] },
};

// The same spots as places of folk.js: [x, z, look at x, look at z]
export const PLACES_MORE = {
  cart: [SPOTS.cart.seller, SPOTS.cart.buyer], cart_phool: [SPOTS.cart.seller], cart_savitri: [SPOTS.cart.buyer], chulha: [SPOTS.chulha.cook], sweep_stall: [SPOTS.sweeps.stall.who], home_phool: [SPOTS.homes.phool],
  ...Object.fromEntries(Object.entries(SPOTS.sits).map(([k, s]) => [k, [s.spot]])),
};
// Solid things that came with these spots
export const spotBlocks = [{ x: SPOTS.chulha.fire[0], z: SPOTS.chulha.fire[1], r: 0.27 }, { x: SPOTS.chulha.pot[0], z: SPOTS.chulha.pot[1], r: 0.17 }];
