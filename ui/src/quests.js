/** Job log copy. Flags are set by dialogue and spots. */
export const JOBS = [
  { start: "shaker_quest", done: "shaker_done", text: "Find Pix's runaway shaker in the alley." },
  { start: "chicken_quest", done: "chicken_done", text: "Rescue Crouton, Hex's cyber-chicken (check the back room)." },
  { start: "novella_quest", done: "novella_done", text: "Collect Bowl & Rinse chapters around the district." },
  { start: "stick_quest", done: "stick_done", text: "Recover Reed's Sacred Stick — start with VEND-3." },
  { start: "verse_quest", done: "verses_done", text: "Find three verses for Bosker (napkin, neon, scooter, graffiti)." },
  { start: "coupon_quest", done: "coupon_done", text: "Fetch VEND-3's soul coupon from the alley." },
  { rumoured: true, done: "found_duck", text: "There's a rumour of a hidden duck. People like rumours. Ducks like curtains." },
  { rumoured: true, done: "treasure_done", text: "City-wide key hunt: three riddles, one Master Circuit Key." },
  { start: "pages_quest", done: "pages_done", text: "Ellis Harlow's Pages That Happen: find four torn pages. They have the bad manners to come true." },
  { start: "page94", done: "lamp_hiccup", text: "The page said the lamp will hiccup twice. Check Leftwick." },
  { start: "page95", done: "machine_confessed", text: "The page said a machine will confess. VEND-3 looks guilty even at rest." },
  { start: "page96", done: "sign_misspell", text: "The page said a diner sign will misspell itself. Watch Mags' flickering neon." },
  { start: "page97", done: "tv_walkout", text: "The last page said someone will walk out of a television. Keep the floodlight handy." },
  { start: "sandwich_quest", done: "sandwich_done", text: "Make or fetch a Getaway Sandwich for Patch." },
  { start: "badge_quest", done: "visitor_badge", text: "Help Toby Fold at VELVET-9 and get a visitor badge." },
  { start: "fernand_quest", done: "fernand_done", text: "Escort Fernand, a plant with LED eyes, to the Holo-Bar." },
  { start: "umbrella_quest", done: "umbrella_done", text: "Find Umbral's Diploma of Umbrellas (alley puddle)." },
  { start: "sock_quest", done: "sock_done", text: "Return three unmatched socks to the sighing dryer in the back room." },
  { start: "haiku_quest", done: "haiku_done", text: "A haiku for a machine — try The Afterimage napkins, then VEND-3." },
  { start: "cat_quest", done: "cat_done", text: "Find a visor-cat treat (Holo-Bar stool) and bribe the cat on the sign." },
  { start: "scooter_quest", done: "scooter_done", text: "A lemon that thinks it's a battery, for a scooter that won't start." },
  { start: "lamp_quest", done: "lamp_done", text: "Get Leftwick and Rightwick to stop gossiping and share the same rumour." },
  { start: "puddle_named", done: "puddle_named", text: "A puddle in the alley would like a name." },
  { start: "grate_paid", done: "grate_paid", text: "The street grate would like a modest tip in play-HF." },
  { start: "clip_quest", done: "clip_done", text: "Find Brick's lucky cigar clip under The Afterimage coat-check hatch." },
  { start: "pose_quest", done: "pose_done", text: "Cover Lumen's break: strike four poses on The Afterimage stage." },
  { start: "prism_quest", done: "prism_done", text: "Play The Afterimage's house track on the club jukebox for Prism." },
  { start: "mic_quest", done: "mic_done", text: "Bosker's open mic needs one more terrible, sincere poem." },
  { start: "score_quest", done: "score_done", text: "Post a Hex Hunt score of 80+ for Reed." },
  { start: "entered_vale", done: "always_been", text: "Ivo Pell at Hotel Vale speaks as if you have always been in the gilt ballroom." },
  { start: "ivo_hint", done: "door_tried", text: "The unlisted suite prefers to be approached after you've remembered why you came." },
  { start: "found_vale_reel", done: "entered_vale", text: "The Unlisted Reel is warm at the edges. Play it on a boombox, or use it — the snow is already listening." },
  { start: "entered_vale", done: "vale_cleared", text: "Hotel Vale: walk the corridor, the typewriter, the gilt ballroom, the unlisted suite, and the snow garden — then find the tear home." },
  { start: "typewriter_read", done: "typewriter_read", text: "The typewriter in the made-up room had already finished a page about a guest who had not arrived." },
  { start: "pike_quest", done: "pike_done", text: "Solen Pike's reusable espresso cup made a water landing in Steam Alley. Fetch it before the roadmap gets another late-night edit." },
  { start: "entered_shore", done: "entered_lattice", text: "Digital Ocean is the shoreline the map listed as below sea level. Walk the pier; the Ion Causeway lights a grid past the last buoy." },
  { start: "entered_lattice", done: "entered_lattice", text: "The Ion Causeway is a light-grid with no studio's name on it. The pulses keep their own appointments." },
  { start: "elevator_noticed", done: "entered_storey13", text: "VELVET-9's lift panel reads 12, then 14. Someone scratched a 13 in the gap." },
  { start: "entered_storey13", done: "sim_noticed", text: "Storey 13 is not on the fire plan. Nia, Rook and Dex are beginning to notice the rain." },
  { start: "nia_hint", done: "sim_noticed", text: "Nia Prent had your visitor sticker before you arrived." },
  { start: "rook_hint", done: "sim_noticed", text: "Rook Ellison is timing a four-second rain loop in the windows of Storey 13." },
  { start: "dex_hint", done: "sim_noticed", text: "Dex Halpern maintains a floor the tower will not admit to. The sprinklers, inconveniently, work." },
  { start: "entered_cafe37", done: "left_cafe37", text: "Myrtle's Lunch is running a very long Tuesday in 1937. The door will not admit the street. The switch will." },
];

export function mainHint(flags) {
  if (flags.main_done) return "Main story complete: Wren Coil walks free, wearing no one's crown but her own joke.";
  if (flags.wren_free) return "Walk Wren out of the VELVET-9 story and claim the Crown of Unlicensed Rebellion.";
  if (flags.cu7_down) return "Compliance Unit 7 is a pile of polite wreckage. Talk to Wren Coil — she'll help with the exit.";
  if (flags.static_tower) return "The core door is clear. Compliance Unit 7 is waiting like a disappointed stapler.";
  if (flags.entered_tower) return "Inside VELVET-9. The core door is welded with static — you'll want a floodlight.";
  if (flags.visitor_badge) return "You have a visitor badge. The VELVET-9 lobby is on the east of Rain Circuit.";
  if (flags.sandwich_done) return "Patch is fuelled. Talk to Toby Fold near the east tower about a visitor badge.";
  if (flags.main_rumour) return "VELVET-9 is holding Wren Coil, a rebel hacker the street still calls 'princess' as a joke. Patch (street) and Toby (east) can help.";
  return "Rumour: a megacorp tower on the east side is holding someone who didn't ask to be a princess. Ask Bosker, Mags, or Brick.";
}
