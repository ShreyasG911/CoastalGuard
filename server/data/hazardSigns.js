/**
 * CoastalGuard hazard-sign keyword dataset.
 *
 * These phrases are observable indicators for preliminary text matching only.
 * A keyword match is not confirmation of a hazard. Reports still require
 * appropriate review and, where available, corroboration from trusted sources.
 *
 * Keep each category value as an array of strings so the existing textMatch
 * boolean and calculatePriority formula remain compatible.
 */
const HAZARD_SIGNS = {
  Tsunami: [
    'water rapidly receding from shore',
    'sea suddenly rising unusually high',
    'loud roaring sound from the ocean',
    'strong earthquake felt near the coast',
    'rapid unusual sea level change',
    'waves reaching far inland',
    'sudden exposure of the seabed',
    'multiple unusual surges reaching shore',
    'strong unusual current pulling offshore',
    'official tsunami warning'
  ],

  'Storm Surge': [
    'sea level rising above the normal tide',
    'seawater flooding coastal roads',
    'unusual coastal inundation during a storm',
    'water advancing beyond the usual shoreline',
    'seawater entering low lying coastal areas',
    'coastal flooding during strong onshore winds',
    'unusually high water levels during a storm',
    'waves overtopping coastal defenses',
    'seawater flooding coastal buildings',
    'rapid inundation of a coastal settlement'
  ],

  'Oil Spill': [
    'rainbow colored film on seawater',
    'dark oily slick on the ocean surface',
    'persistent petroleum smell near the water',
    'oil coating rocks along the shore',
    'oil covered seabirds near the coast',
    'oily residue washed onto the beach',
    'floating patches of suspected petroleum',
    'oil leaking from a vessel',
    'visible fuel sheen around a boat',
    'suspected chemical discharge into coastal water'
  ],

  Cyclone: [
    'rapidly intensifying coastal winds',
    'sudden drop in atmospheric pressure',
    'sustained violent winds near the coast',
    'spiral storm bands approaching the coast',
    'large waves during a severe storm',
    'heavy rain with strong coastal winds',
    'damaging wind gusts near the shoreline',
    'storm conditions worsening rapidly',
    'official cyclone warning',
    'severe tropical storm approaching land'
  ],

  Flooding: [
    'coastal road submerged by seawater',
    'rapidly rising water in a coastal settlement',
    'seawater entering homes near the shore',
    'drainage channels overflowing near the coast',
    'water inundating a coastal market',
    'floodwater moving through a fishing village',
    'coastal infrastructure surrounded by floodwater',
    'unusual tidal flooding in streets',
    'flooding after intense coastal rainfall',
    'rapid inundation of low lying coastal land'
  ],

  'Rip Currents and Dangerous Waves': [
    'narrow channel of water moving out to sea',
    'foam moving steadily away from the shoreline',
    'choppy water channel between breaking waves',
    'strong current pulling swimmers offshore',
    'waves suddenly much larger than surrounding waves',
    'powerful waves breaking over a seawall',
    'unexpected strong backwash pulling toward the sea',
    'large waves surging onto a beach',
    'water rushing seaward through a gap in breaking waves',
    'people struggling against a strong current'
  ],

  'Harmful Algal Bloom': [
    'water turning unusual green near the coast',
    'red or brown discoloration of seawater',
    'thick algae scum on the water surface',
    'paint like streaks floating on coastal water',
    'large unexplained fish deaths near shore',
    'dead fish alongside discolored water',
    'unusual foam with green or brown water',
    'warning signs posted for suspected toxic algae',
    'strong unusual odor from discolored coastal water',
    'pets or wildlife becoming ill after contact with bloom water'
  ],

  'Maritime Accident': [
    'vessel visibly sinking near the coast',
    'boat capsized with people in the water',
    'distressed vessel sending a mayday call',
    'collision between vessels near shore',
    'people stranded on a damaged boat',
    'smoke or fire coming from a vessel',
    'container cargo floating after a ship incident',
    'person overboard reported from a vessel',
    'damaged vessel drifting toward rocks',
    'visible debris from a recent marine collision'
  ],

  'Coastal Erosion': [
    'new collapse along a coastal cliff',
    'shoreline retreat exposing building foundations',
    'large section of beach washed away',
    'undercut ground beside a coastal road',
    'fresh cracks in a cliff above the sea',
    'coastal retaining wall collapsing',
    'homes threatened by an eroding shoreline',
    'newly exposed roots along the beach edge',
    'sand dunes breached by waves',
    'ground subsiding at the edge of the coast'
  ],

  'Lightning and Marine Weather': [
    'lightning striking near the coastline',
    'thunderstorm approaching boats at sea',
    'sudden severe squall over coastal water',
    'waterspout observed over the sea',
    'hail falling during a coastal storm',
    'visibility suddenly reduced by dense sea fog',
    'extremely poor visibility for vessels near shore',
    'rapid wind shift during a thunderstorm',
    'official severe marine weather warning',
    'lightning and strong gusts over an exposed beach'
  ],

  'Unusual Marine Conditions': [
    'large numbers of dead marine animals washing ashore',
    'unusual mass stranding of marine mammals',
    'unexpected fish gathering at the water surface',
    'sudden unusual change in seawater color',
    'unusual persistent bubbling from coastal water',
    'unexpected warm water patch near the shoreline',
    'large unexplained amounts of marine debris',
    'unusual strong current reported in a harbor',
    'unexpected coastal water discoloration with dead wildlife',
    'unusual ocean noise reported by multiple observers'
  ]
};

module.exports = HAZARD_SIGNS;
