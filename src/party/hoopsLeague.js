// The league: thirty-two clubs and fourteen birds each, two of the clubs brand new. Plain data. Every one of them is made up, name, body and habits: the game is public, so nobody here may stand for a real player.
// Whoever wants another league brings a file of their own (rosterFile.js).
// One bird a line: name, place on the floor (0 point guard to 4 center), overall, kind of bird (hoopsBuilds.js), age, height in inches, weight in pounds, and what it does better or worse than others of its kind.
//   The letters: r close to the hoop, m middle range, t threes, f free throws, h dribbling, a passing, b rebounds, g guarding the ball, p guarding the hoop, s speed, w strength, e stamina.
const ROSTERS = {
  herons: `Kip Perchovic,4,97,anchor,31,88,238,m+16 t+22 f+17 h+22
Cleo Stiltfoot,0,90,creator,27,75,175,m+2 t+7
Rico Swoopescu,0,86,xglove,28,71,202,r+6
Jiro Squawkford,1,85,slasher,26,77,219,g+5
Linus Cloverkins,0,84,creator,21,76,218,
Jermaine Krillgate,2,83,wing,24,76,222,r+7 p+12
Marco Flapshaw,3,80,xsniper,27,82,239,
Odell Brineton,1,80,creator,24,77,210,g+9
Bruno Feathergate,3,80,bruiser,23,79,243,
Lars Mossby,3,79,wing,23,77,217,
Winslow Beachsmith,4,75,glass,26,83,251,
Anders Quillmore,4,75,runner,30,82,250,b+5
Zoltan Webquist,2,73,wing,31,79,218,t+5
Ike Coralovic,2,73,wing,30,79,218,b+9`,
  croakers: `Marius Squawkby,0,84,slasher,27,76,189,h+10 a+6 s+4
Mateo Squawkmore,3,83,forward,27,82,242,
Anders Fernley,1,83,creator,28,75,210,t+4
Flip Puddlemere,4,81,glass,34,82,238,w+10
Cleo Swoopbury,2,79,xsniper,33,79,217,
Teo Puddlefoot,3,78,stretch,19,83,222,
Jules Coralette,4,78,xstretch,27,85,218,
Jonah Tidano,3,75,forward,29,82,260,t+6
Mack Feathersen,2,75,wing,19,80,184,r+9
Jonah Driftbeak,2,75,deep,33,81,216,
Ellis Fernland,4,74,anchor,22,83,214,t+14 s+4
Flint Flaphurst,2,74,xglove,25,79,216,t+7
Marius Reedovic,1,74,xsniper,25,76,165,m+4 b+16
Odell Driftson,3,72,stretch,31,83,257,`,
  pigeons: `Dario Sandsen,3,87,forward,27,80,251,r+6 b+3 w+6
Fergus Wingson,4,85,xstretch,24,83,254,p+18
Zeke Plumeberry,3,83,forward,23,81,241,b+2 g+9 p+8
Yaro Plumemere,4,78,xstretch,24,86,264,a+9
Umberto Krillberry,2,77,slasher,33,77,222,
Floyd Flapberg,1,76,wing,23,79,181,m+7 p+12
Mateo Weboro,2,76,slasher,30,77,227,t+3
Davor Fernmere,2,76,wing,25,79,202,
Mateo Krillberg,1,76,creator,21,77,192,
Davor Preenden,4,76,glass,19,82,255,w+5
Joaquin Downington,3,75,stretch,28,82,249,r+8 b+7
Emeka Puddlecroft,0,73,general,20,74,170,
Sly Reedington,4,73,anchor,21,85,239,t+19
Tadeo Splashette,1,73,stopper,26,78,199,`,
  maulers: `Flint Wingwell,2,93,scorer,40,82,197,r+5 p+10 s+4
Harlan Beachworth,4,93,poster,30,84,257,m+5 t+22 f+17 p+9
Filip Flapmere,0,92,general,27,74,167,t+12 g-4
Arlo Foammore,2,91,scorer,34,79,217,t+7 b+3
Waldo Kelpez,3,80,stretch,30,81,233,p+8
Otto Pebblescu,2,78,slasher,32,80,215,a+7 g+16
Flint Pinionfoot,1,76,stopper,27,75,222,t+7
Baxter Saltsmith,1,75,general,24,76,184,s+5
Lenny Mangoson,3,75,bruiser,27,81,248,
Ellis Feathertail,4,75,anchor,28,84,252,
Jasper Webgate,4,75,anchor,19,84,253,
Magnus Fernini,0,74,slasher,20,74,194,a+6
Murray Squawkano,3,74,scorer,35,81,249,m+12 t-6 f+8
Bruno Krilltail,1,72,deep,22,77,209,`,
  crabbers: `Caspian Mudwell,0,89,general,31,79,212,b+26 g-4
Flip Mossford,4,82,anchor,24,84,216,a+7 s+6
Quincy Flapshank,2,79,slasher,22,76,189,
Zeke Beakbury,3,79,stretch,25,81,239,b+8
Waldo Sandescu,1,78,wing,24,76,211,b+7
Grover Brinehurst,3,78,forward,27,81,254,
Fabio Beachini,3,76,stretch,29,83,216,a+7 b+6
Felix Fernden,1,75,xglove,28,76,207,t+8
Sven Cloverworth,1,75,wing,20,78,207,
Nestor Pebbleneck,1,75,wing,28,76,184,
Horace Fernwick,1,75,creator,31,78,209,g+10
Horace Shellberry,4,74,xpoint,25,83,231,p+16 w+4
Bertil Flapson,3,74,forward,24,81,225,
Yusuf Driftski,4,72,anchor,25,86,248,b+9 w+4`,
  drifters: `Nestor Featherini,3,87,runner,30,80,214,m+4
Chico Mossfoot,2,82,wing,25,80,223,
Bruno Plumekins,0,82,general,26,75,211,b+11
Flip Plumebury,1,78,creator,21,75,219,
Salim Flapworth,1,78,xsniper,30,77,184,h+5
Paco Siltby,1,77,stopper,24,78,220,r+5 b+20
Yaro Honkneck,2,77,scorer,26,79,196,
Ivo Reedini,2,77,slasher,28,78,219,w+3
Gil Kelpkins,3,77,runner,33,82,247,b+4 p+3
Remy Preentail,4,75,glass,29,83,238,
Tobias Splashfoot,4,75,runner,28,82,208,
Eamon Coralford,0,74,stopper,27,76,188,
Alby Legovic,2,74,scorer,27,80,262,t+10 h+5
Mateo Rippleton,4,73,anchor,22,81,262,b+6`,
  boilers: `Desi Preenby,4,87,poster,25,88,300,b+7
Dabney Wingkins,3,85,anchor,29,81,238,b+6
Bram Legsen,0,84,slasher,25,77,198,h+3 a+4
Enzo Driftgate,4,82,poster,19,84,261,t+13
Ivo Kelpshaw,2,82,wing,22,77,208,
Oskar Siltshank,0,78,creator,30,75,173,m+5 t+4 f+6 h+10
Cosmo Webano,2,77,scorer,26,79,208,t+4
Fabio Honkford,1,77,stopper,24,74,219,r+5 s+4
Emeka Beachfield,2,76,slasher,22,83,226,f+7
Anders Reedton,2,76,xsniper,22,80,207,m+5
Tobias Webescu,2,75,wing,22,75,219,
Chico Squawkcroft,4,75,runner,34,83,211,r+9 b+4
Sven Wingini,0,74,stopper,35,72,191,
Sandro Pinionwick,2,72,wing,25,80,219,`,
  paddlers: `Yaro Beakland,0,86,slasher,26,79,234,h+5 a+5
Nestor Pebbleworth,3,86,runner,19,80,247,
Monty Sandington,1,85,slasher,19,76,185,
Imre Quillwick,0,84,xsniper,26,74,194,
Archie Quillington,1,83,deep,32,77,189,
Magnus Flapberry,4,79,poster,25,83,245,b+6 p+3
Benji Dunekins,4,79,poster,24,81,243,b+8 s-6 w+7
Eamon Kelpquist,3,78,runner,32,82,219,
Lazlo Webton,4,77,anchor,20,84,216,
Archie Coralcroft,3,76,stretch,22,84,211,
Sol Mangington,3,75,slasher,21,79,233,h+7
Santiago Beachshaw,2,75,xglove,28,79,219,
Vito Preencroft,3,74,wing,30,79,226,t+6
Boone Beakini,2,73,slasher,33,78,213,g+7`,
  plumes: `Anders Wingsmith,0,94,general,28,71,193,t+10 s+3
Bram Brineson,3,87,anchor,19,84,235,
Leif Mudkins,2,84,deep,29,80,224,
Hobie Pondano,2,82,scorer,30,77,225,t+4
Kenji Webford,4,81,anchor,32,81,261,a+3
Oskar Marshette,1,80,wing,32,75,211,m+7
Ivo Foamford,0,78,stopper,20,80,206,a+6
Iggy Preenford,2,76,slasher,30,81,206,
Hamza Lagoonwell,0,76,general,24,71,165,
Ugo Plumeman,4,75,runner,29,82,274,b+6 w+6
Rico Shrimpman,1,75,deep,29,78,232,
Remy Flockez,2,74,wing,35,79,237,
Toma Swooporo,3,74,wing,23,80,218,
Bram Dunefield,1,74,xglove,23,78,192,t+6 h+5`,
  terns: `Keanu Saltwell,1,91,creator,28,73,229,a+6
Ozzie Willowbury,1,87,creator,28,75,196,s+4
Raoul Ferntail,0,86,stopper,23,74,201,b+12
Vance Flapette,0,81,slasher,25,76,216,
Odell Foamdale,1,78,xsniper,24,78,225,g+8
Flip Pinionberry,4,77,xstretch,25,81,259,h+10
Waldo Willowhurst,3,76,glass,26,83,249,a+15 p+4
Corky Beachton,3,75,wing,22,80,239,a+5 b+5
Kofi Beachley,2,75,slasher,26,77,237,m+7 h+6 s+6
Horace Splashson,2,75,slasher,25,78,222,t+4
Zeke Foamhurst,2,75,scorer,35,81,189,t+6
Goro Kelptail,4,74,glass,23,81,221,
Dino Rippledale,3,73,stretch,22,80,230,
Gaspar Wingfoot,0,73,creator,21,73,165,s+4`,
  nightjars: `Nando Saltstein,3,82,scorer,30,83,216,m+3 t+7 g+13
Luca Preenoro,0,80,creator,29,76,196,t+5 a+7
Toma Pinionsmith,2,78,xsniper,24,78,199,
Dewey Lagoonini,2,78,xsniper,19,77,215,r+8 s+4
Pierre Shellstein,0,78,stopper,33,77,224,
Linus Lagoonlund,4,77,runner,22,83,251,
Bertil Stiltlund,0,77,creator,30,76,189,t+4 g-7
Lazlo Foamgate,2,75,deep,30,78,220,
Aziz Mangocroft,4,75,xstretch,33,82,258,p+13
Sly Sandworth,3,75,stretch,21,80,245,
Obi Ripploro,1,74,xsniper,28,76,182,
Vito Cloverton,4,73,xstretch,23,83,248,
Hamza Flockhurst,1,73,deep,31,74,212,
Zoltan Pinionmere,3,72,stretch,19,81,224,h+4`,
  stilts: `Lonnie Beakmere,1,87,creator,26,76,185,
Ellis Cattailden,0,85,general,25,79,212,g+7
Cab Marshquist,4,85,runner,33,83,268,t+11 w+6
Duke Pondette,3,85,bruiser,28,80,208,
Jonah Legton,1,81,creator,28,77,208,t+6
Wendell Downez,4,77,glass,28,82,250,
Tadeo Pinionsen,0,77,stopper,29,75,190,
Dante Marshovic,4,75,glass,21,82,255,
Rico Downmere,1,75,slasher,27,79,227,g+9
Ezra Fernsmith,2,75,xsniper,26,78,210,b+9
Jasper Cattailfoot,3,74,scorer,30,80,218,b+5
Hugo Driftbury,2,74,xglove,30,77,202,r+16 b+13 s+5
Harlan Lagoonmere,1,74,slasher,27,77,165,t+4
Remy Reedlund,0,73,general,25,73,201,t+4`,
  divers: `Tariq Saltini,2,85,slasher,26,78,207,t+7 g+4
Iggy Honkstein,4,82,glass,24,82,248,
Gil Kelpneck,1,79,creator,33,76,209,t+4
Boone Lagoontail,4,79,anchor,26,81,253,
Baxter Kelpovic,3,79,anchor,26,83,243,
Tobias Stiltkins,4,75,poster,24,84,249,t+8
Alby Preenland,1,75,xsniper,25,77,201,
Tibor Krillette,2,74,xsniper,25,81,219,
Percy Puddlegate,3,74,wing,22,79,235,
Finley Pinkley,1,74,stopper,24,75,197,
Cato Quillden,3,74,wing,27,79,230,t+3
Oskar Mangoneck,0,73,general,24,77,199,m+6 t+7 b+7 g-4
Corky Clovertail,2,73,scorer,27,79,226,
Keanu Brineberry,0,72,stopper,28,72,183,t+6`,
  preeners: `Grover Kelpman,3,90,scorer,20,80,203,m+8 t+11 f+7
Monty Beakoro,2,85,scorer,19,80,207,h+5 g+12
Vito Shellez,1,82,creator,32,76,200,
Ivo Flapwick,4,82,poster,20,83,252,t+12
Dante Downwick,0,81,creator,35,74,193,t+3 g-6
Cyrus Swoopwell,0,79,creator,27,76,189,
Harlan Brineland,0,79,creator,20,73,222,t+6
Gulliver Shelltail,3,78,forward,24,82,238,m-8 g+12 p+20
Diego Honkdale,4,77,poster,23,84,269,b+4 p+8
Finley Splashby,3,76,wing,24,81,217,
Remy Ferndale,0,75,creator,22,77,192,s+3
Marco Piniongate,2,74,wing,21,79,214,
Cosmo Webby,0,74,general,27,77,181,
Cedro Webcroft,4,72,runner,30,83,239,`,
  petrels: `Silas Flockoro,0,87,general,31,79,231,m+9 t+2 b+15
Nico Stiltbury,3,86,runner,36,82,213,p+6
Gaspar Pebbledale,1,83,creator,24,76,193,t+5 s+8
Desi Brineshaw,4,79,xstretch,27,84,246,
Niles Flapfield,0,79,creator,21,72,211,t+5
Duke Shellmere,3,78,wing,24,79,217,r+4 b+3
Desi Mossovic,0,76,stopper,22,73,219,t+7 a+6
Floyd Foamini,4,76,glass,23,83,285,f-20 p+6
Zeb Waddlano,4,75,anchor,24,86,233,
Sly Legson,1,74,deep,25,78,207,
Toma Saltfield,2,74,wing,33,79,203,
Jiro Squawkquist,3,74,runner,25,80,239,
Hobie Lagoonstein,1,73,creator,19,77,199,
Chico Webtail,4,73,runner,25,83,211,`,
  bills: `Dewey Sandshank,1,82,creator,23,75,190,r+4 t+3
Jiro Sandano,0,82,creator,29,74,188,m+7 f+4 a+6
Jules Legworth,1,81,creator,19,76,191,
Boone Perchwell,2,79,wing,26,78,230,
Horace Foamkins,4,78,anchor,23,84,231,m+15 h+7 a+7
Gaspar Cattailwick,0,78,general,31,78,199,t+5 s-7
Tariq Foamby,3,77,bruiser,29,75,237,
Magnus Rippleneck,4,76,runner,19,84,238,
Percy Flockski,0,76,creator,34,73,176,t+5
Emeka Kelpworth,2,75,scorer,33,79,223,
Cleo Kelpby,1,75,wing,27,76,206,
Kip Siltsen,0,74,general,40,72,191,t+9 h+6 g-15
Marius Dunedale,3,72,wing,22,79,237,m+4
Leif Mangobury,3,70,forward,22,79,241,`,
  skaters: `Jermaine Flapbury,3,87,wing,21,80,186,r+3
Vito Ripplegate,3,81,runner,26,80,218,p+7
Lars Waddlebeak,4,79,glass,32,83,244,
Sly Legfield,1,77,wing,23,76,225,r+5 w+3
Jules Pinktail,2,77,wing,32,77,216,
Hamza Flockworth,4,77,glass,30,82,276,
Sandro Flaporo,1,76,wing,28,78,224,m+4 t+4
Lenny Siltski,4,75,xstretch,22,85,289,b+8
Otto Swoopworth,2,75,wing,30,78,221,
Kenji Marshington,2,75,wing,22,79,228,
Ned Cloverquist,3,74,wing,22,78,213,
Vance Clovercroft,2,74,wing,28,78,197,
Reggie Mosswell,2,73,deep,24,79,181,
Waldo Dunefoot,0,73,general,26,81,206,p+8`,
  walkers: `Hamza Pondberg,0,97,creator,28,82,214,r+6 t+5 s+6
Chico Sandsmith,1,93,creator,30,76,192,r+11 m+8 f+5 g+10
Eero Leggate,3,86,anchor,25,81,250,t+14 f+8
Obi Squawkneck,2,85,wing,25,80,200,
Ilya Legtail,2,80,deep,27,81,210,
Finley Lagoonden,1,79,creator,19,79,198,g+7
Magnus Pinkby,0,77,xglove,27,77,202,a+5
Rupert Legette,4,77,xstretch,27,84,249,
Omar Waddlesen,0,76,deep,21,76,182,
Gaspar Tideberry,3,76,forward,29,81,242,t-22 g+7
Dino Siltmore,1,75,wing,25,76,194,
Linus Downland,2,74,wing,26,78,214,
Gideon Shrimpini,4,74,poster,27,84,244,h+9 a+16
Santiago Pinkmore,4,71,xpoint,19,88,249,`,
  mirages: `Enzo Fernbeak,1,88,creator,20,76,178,m+5 f+3 a+5
Dario Foamsmith,4,79,xpoint,25,86,269,r+4 b+11
Lonnie Perchsen,1,79,stopper,25,76,188,
Leif Coralberry,0,78,creator,21,72,184,t+7
Fabio Cattailmere,2,78,wing,29,77,219,h+4
Corky Sandette,3,76,anchor,25,84,216,r+6 m+7 b+5
Jiro Ripplesen,4,75,xstretch,25,85,214,
Yaro Fernette,3,75,wing,24,79,244,
Ellis Shellwell,1,75,xsniper,26,76,212,
Monty Kelpstein,1,74,xsniper,26,77,189,
Floyd Lagoonkins,1,74,xsniper,19,77,184,
Rafa Waddlez,3,72,wing,34,80,216,
Yusuf Pebblebury,4,72,glass,24,83,273,a+9
Harlan Webhurst,0,69,slasher,23,76,191,t+7`,
  cinders: `Linus Saltovic,3,87,forward,27,82,199,r+5 b+5 s+4
Flint Dunelund,3,81,forward,19,78,238,b+5
Marius Kelpton,4,80,xstretch,29,83,225,b+10
Lenny Willowmere,1,79,wing,22,76,211,t+4
Boone Stilthurst,2,79,wing,25,79,197,
Hector Dunemere,3,78,scorer,32,80,209,r+4 b+3
Keanu Brinette,4,77,runner,35,86,221,
Jermaine Flapez,0,74,creator,35,75,192,r+6 s+6
Cleo Puddleden,2,74,wing,21,79,209,t+5
Teo Driftwick,0,74,general,33,74,191,
Reggie Flockcroft,1,74,deep,24,79,209,
Percy Swoopland,4,73,xstretch,28,83,222,b+10 p+9
Bertil Driftmore,1,73,xsniper,21,76,207,
Stellan Pebblovic,2,72,wing,21,79,223,t+3`,
  snipes: `Malik Beakwick,2,93,forward,33,81,221,m+6 w+6
Alby Brinetail,0,87,slasher,19,75,202,t-8 b+13 g+16 s+5
Odell Featherton,4,84,xstretch,26,82,252,
Tobias Cloverman,0,83,stopper,37,74,192,t+15
Imre Mangomere,4,82,anchor,21,83,219,r+5 b+7
Rupert Pondoro,0,80,creator,21,75,195,t+7 h+7
Filip Marshden,0,79,xglove,29,76,211,a+5
Nico Reedford,1,77,wing,21,78,174,
Olaf Shrimpdale,1,76,stopper,29,76,217,w+5
Orson Reedkins,4,75,xstretch,22,80,251,p+18
Vance Waddletail,3,74,stretch,28,80,233,
Zoltan Krillcroft,2,74,wing,33,77,214,
Cab Pinklund,3,72,bruiser,24,80,243,m+6 h+7 a+7
Ignacio Dunesmith,4,70,glass,24,79,275,`,
  vultures: `Reggie Perchini,3,88,scorer,23,81,234,m+5 h+5 a+7
Bram Splashneck,2,85,wing,27,79,206,
Omar Stiltescu,3,83,bruiser,25,81,249,m+9 t+9 a+7
Zoltan Ripplano,0,82,creator,28,75,176,
Sandro Perchmore,0,79,creator,23,74,165,
Hugo Kelpsmith,2,78,deep,32,78,192,
Umberto Sandbeak,3,76,wing,25,81,230,t+4 w+6
Raoul Flockwell,0,76,general,32,73,189,s+4
Sandro Shrimpfield,1,75,creator,21,76,197,a+6
Pierre Legden,3,75,bruiser,21,81,251,a+4 g+10
Benji Squawkhurst,4,74,bruiser,25,82,242,
Archie Saltwick,1,73,deep,23,78,173,
Eero Beachfoot,0,73,general,22,72,167,
Cyrus Siltwick,3,73,stretch,26,81,212,`,
  rocs: `Corky Mossescu,2,88,scorer,26,84,230,r+7 g+12 s+3
Kwame Pebbleby,0,84,slasher,34,75,190,m+6 h+4 a+3
Sven Downberry,3,81,bruiser,37,78,276,
Duke Flockovic,1,79,xsniper,23,78,197,h+5
Marco Sandtail,3,77,wing,21,81,217,b+7
Paco Leghurst,2,76,wing,32,77,204,
Leif Featherson,0,76,creator,32,77,185,t+4
Rafa Tidewick,3,74,forward,25,80,237,s-8
Niles Sandwick,4,74,runner,29,80,245,
Hector Flaptail,3,74,wing,25,79,234,m+8
Duke Driftden,0,74,stopper,22,73,185,a+7
Rufus Dunez,4,73,runner,28,81,230,
Jermaine Shellski,2,73,wing,22,78,243,t+3
Jonah Foamcroft,1,72,deep,27,77,195,`,
  condors: `Nestor Webfoot,3,80,bruiser,23,80,236,
Tariq Tidescu,4,79,anchor,27,85,286,
Elio Puddleshank,2,79,scorer,35,80,229,t+5
Kofi Legbeak,2,78,wing,22,78,238,p+9 w+5
Mack Perchmere,3,77,forward,23,81,233,t+7
Omar Lagoonez,0,75,creator,19,75,185,t+6
Lonnie Legkins,4,75,runner,27,84,241,
Dino Shellkins,1,74,wing,31,76,197,m+4 h+4
Cab Pondman,1,74,creator,23,77,218,t+4
Malik Squawkshank,4,74,anchor,27,81,241,m+5 t+11
Eddo Willoworo,0,74,creator,31,78,184,t+11 f+9
Percy Flockman,3,74,runner,19,82,211,t+9
Ugo Cattailez,3,73,forward,27,82,185,
Sol Willowini,1,72,wing,27,76,209,t+5`,
  quills: `Felix Krillbeak,2,88,forward,23,81,253,r+4 g+6 p+13
Eddo Tidette,1,84,wing,26,75,208,
Salim Mudley,2,84,xglove,24,78,195,
Pablo Pondini,2,79,xsniper,27,79,219,a+6 g+14
Leopold Coraltail,2,79,wing,22,76,200,
Marco Perchfoot,2,78,xsniper,26,78,220,m+7 a+4
Eddo Siltsmith,0,77,slasher,33,75,189,t+6 g+4 s+4
Nando Squawkworth,4,77,anchor,27,85,251,m+9 h+7 a+5
Hector Downoro,1,76,deep,33,78,192,
Rufus Squawkwell,1,76,xsniper,19,77,205,
Orson Reedstein,4,75,xstretch,25,83,222,p+17 s-13
Nando Quillberg,3,75,runner,21,80,230,t+11
Kwame Krillsen,0,74,general,19,72,174,t+4
Jasper Lagoongate,4,68,xpoint,24,83,228,`,
  runners: `Milo Quillini,0,96,creator,28,73,195,t+4 f+9 a+5
Jules Preenwick,4,91,xstretch,27,85,241,r+6 b+17
Iggy Plumeley,2,85,wing,21,79,234,
Roman Preenquist,1,83,xglove,30,75,198,
Floyd Lagoonneck,0,79,creator,22,74,188,t+3
Ozzie Wingcroft,2,78,slasher,27,77,219,
Lenny Siltford,2,78,scorer,24,81,235,t+3
Zeb Cloverberry,1,77,xsniper,25,79,203,
Malik Webski,0,76,slasher,31,75,178,p+5
Ambrose Kelpford,0,76,xglove,28,74,198,
Mack Mossgate,4,74,xstretch,28,81,243,
Ugo Mosslund,1,73,xhops,19,76,203,t+8 h+5
Alby Legcroft,3,72,forward,22,79,224,
Eddo Wingington,4,71,runner,24,80,201,p+5`,
  swifts: `Roman Perchano,1,95,creator,23,78,207,t+6 w+7
Pierre Cattailano,1,84,creator,32,77,208,t+7 f+6
Ramon Waddlefoot,2,82,scorer,24,80,192,r+5 h+4
Filip Beachano,4,79,glass,22,83,254,
Phineas Downman,0,77,general,40,73,196,t+6
Grover Stiltson,1,77,wing,25,77,200,
Eero Ripplez,0,76,general,24,78,221,t+6
Paco Ripplington,4,76,glass,23,85,299,a+4
Ugo Reedoro,3,76,stretch,25,80,238,
Kwame Pondtail,3,75,wing,23,77,239,a+4 p+14
Jasper Pebblelund,3,74,bruiser,30,76,228,
Sol Willowstein,2,73,deep,31,77,223,
Kip Mossano,0,73,creator,27,76,165,t+4
Ramon Flapescu,4,72,xstretch,26,81,247,`,
  dodos: `Monty Shellfield,4,85,anchor,32,82,247,
Hugo Willowcroft,2,85,deep,22,80,213,
Nando Ponddale,0,84,general,32,77,218,t+8 f+6 g-6
Ned Mangodale,3,80,stretch,25,80,235,g+8
Paco Reedland,4,80,xstretch,30,80,266,
Dabney Driftworth,1,77,deep,40,76,213,a+4
Wendell Dunski,1,77,xsniper,22,75,200,
Otto Coralescu,3,77,runner,25,80,232,
Raoul Saltescu,0,76,general,33,80,172,t+9
Roman Shrimpbury,4,76,xstretch,27,84,254,
Obi Dunewell,1,76,deep,25,78,183,
Quincy Puddlebury,2,74,deep,20,81,246,b+7
Cab Wingski,3,74,stretch,30,84,238,
Enzo Cattailson,3,74,stretch,24,80,227,m+7`,
  honkers: `Zeb Mossberg,0,93,creator,36,79,201,r+8 t+5 g+9 s+5
Silas Pinkini,3,85,anchor,26,82,257,s+4
Zeke Mudington,4,81,anchor,30,81,204,w+8
Kip Siltson,0,81,creator,27,75,189,t+5 a+4
Milo Rippleworth,4,81,bruiser,22,81,266,r+13 h+11 a+7
Tibor Pinionquist,0,80,xglove,22,78,205,r+13
Baxter Honkmore,1,79,creator,23,75,187,r+6 t+10
Sol Sandfoot,1,77,wing,21,80,212,
Vance Rippleberg,4,75,xstretch,21,84,262,b+7
Reggie Pebbleland,0,74,creator,25,75,193,t+8
Dario Pinionette,2,72,xsniper,27,78,222,
Kaito Honkshaw,0,72,creator,22,77,201,a+5
Omar Mangokins,0,72,general,27,78,188,t+8 g+5
Ilya Cattailland,3,70,runner,27,80,206,p+5`,
  grebes: `Goro Driftberg,2,93,scorer,32,79,229,r+7 a+4 s+4
Desi Mossdale,4,87,xpoint,39,81,234,r+7 b+19 w+11
Filip Featherland,0,82,general,38,76,205,t+8
Finley Siltfield,0,82,creator,27,72,181,t+5 a+4
Ozzie Wingshaw,0,80,general,21,72,205,
Dabney Perchington,4,79,poster,29,82,247,
Ambrose Stiltland,1,79,xglove,21,76,207,
Tadeo Pinkdale,0,76,general,28,71,183,
Fabio Shrimpley,4,75,runner,25,84,240,
Murray Krillescu,0,75,stopper,22,75,220,t+6
Pablo Legoro,3,74,stretch,29,82,236,
Phineas Honkington,3,74,scorer,27,79,230,r+3
Leopold Sandstein,3,74,stretch,36,78,225,
Imre Quillfoot,2,71,wing,26,80,191,t+3`,
  stompers: `Winslow Kelpbeak,4,97,xpoint,26,84,279,r+6 b+19 s-11 w+6
Kofi Marshescu,0,96,xsniper,24,75,202,f+7 h+9 a+7
Benji Pondsen,2,91,xglove,40,78,198,
Davor Beachbury,1,81,wing,22,75,204,t+3
Ned Webshaw,3,80,forward,31,80,216,r+8 f+4 b+5
Emeka Shellhurst,2,77,scorer,19,80,219,t+4
Pierre Puddlestein,0,77,xsniper,32,75,186,
Goro Wingneck,1,76,xsniper,19,77,208,
Cosmo Marshmere,4,75,glass,22,82,278,
Tadeo Driftington,3,74,wing,28,81,234,
Olaf Krillford,2,74,xsniper,27,77,214,
Arlo Fernbury,2,74,scorer,21,76,211,t-9 f+8 g+11
Wendell Lagoonberg,0,74,general,27,73,198,g+5
Keanu Ferngate,3,73,runner,23,82,221,p+5`,
  strutters: `Malik Willowneck,3,96,runner,22,84,258,t-9 h+10 a+8 p+7 w+6
Hugo Reedski,4,84,anchor,33,85,258,m+5 t+17 b-17
Toma Squawkson,2,84,scorer,24,79,237,
Dario Cattailman,4,83,runner,29,81,250,b+5 p+7
Fergus Siltfoot,1,80,wing,25,74,201,
Enzo Splashcroft,2,78,xsniper,33,80,209,
Davor Feathershaw,0,77,general,22,76,212,s+4
Ned Cloveroro,0,76,general,28,72,196,
Winslow Brineley,3,76,runner,23,82,192,b+7
Teo Dunington,3,75,bruiser,20,81,251,g+11
Orson Foamneck,2,75,wing,34,79,211,t+5
Rupert Pinkfoot,1,74,xsniper,24,76,195,
Aziz Shellescu,3,74,stretch,30,81,215,
Cyrus Driftman,1,73,general,27,77,208,g+7`,
};
const LETTERS = 'rmtfhabgpswe';
/** What a few birds are known for, where their skills alone would not say it. See hoopsTend.js. */
const KNOWN = {
  'Kip Perchovic': { block: 94, three: 64, dunk: 84, help: 93, shot: 92 }, 'Cleo Swoopbury': { three: 91, drive: 11 }, 'Marius Squawkby': { drive: 98, floater: 87, dunk: 89, run: 93 },
  'Dario Sandsen': { pass: 88, run: 84, dunk: 78, post: 55, hustle: 42 }, 'Harlan Beachworth': { post: 92, mid: 86, shot: 90, hustle: 33 }, 'Murray Squawkano': { mid: 98, three: 9, iso: 83 },
  'Felix Fernden': { steal: 93, shot: 28, hustle: 94 }, 'Yusuf Driftski': { three: 0, mid: 4, block: 87, dunk: 89, shot: 17 }, 'Paco Siltby': { crash: 97, run: 92, hustle: 96 },
  'Chico Squawkcroft': { dunk: 98, run: 93 }, 'Anders Wingsmith': { pass: 94, three: 81, run: 81 }, 'Nando Saltstein': { mid: 93, iso: 78, steal: 78 },
  'Hugo Driftbury': { three: 2, dunk: 87, steal: 90, hustle: 95 }, 'Oskar Mangoneck': { iso: 90, pick: 97, pull: 94, three: 84, shot: 98, hustle: 27 }, 'Grover Kelpman': { mid: 91, pull: 90, iso: 80, shot: 92 },
  'Gulliver Shelltail': { pass: 88, shot: 19, help: 96, foul: 81 }, 'Kip Siltsen': { three: 78, pick: 95, pass: 94, floater: 93, help: 22 }, 'Chico Sandsmith': { mid: 95, drive: 90, iso: 94, shot: 91, three: 44 },
  'Gaspar Tideberry': { three: 0, mid: 2, pass: 81, shot: 9 }, 'Gideon Shrimpini': { post: 90, pass: 84 }, 'Enzo Fernbeak': { mid: 88, iso: 89, pick: 87, shot: 89 },
  'Alby Brinetail': { dunk: 92, drive: 85, three: 12, run: 98, hustle: 91 }, 'Filip Marshden': { steal: 97, three: 27 }, 'Rupert Pondoro': { iso: 82, pull: 92, shot: 86 },
  'Eddo Willoworo': { three: 91, pull: 93, pick: 85 }, 'Nando Ponddale': { iso: 93, pull: 94, three: 85, pass: 84, hustle: 27 }, 'Zeb Mossberg': { three: 76, dunk: 92, iso: 82, shot: 90 },
  'Milo Rippleworth': { drive: 98, dunk: 93, three: 3 }, 'Desi Mossdale': { post: 82, pass: 87, three: 18, crash: 89 }, 'Winslow Kelpbeak': { pass: 96, post: 86, shot: 82, drive: 47 },
  'Kofi Marshescu': { three: 98, pull: 98, shot: 88, cut: 82 }, 'Arlo Fernbury': { mid: 74, drive: 82, three: 26, steal: 79 }, 'Malik Willowneck': { drive: 98, dunk: 95, three: 13, run: 97, shot: 90 },
};
const row = (t) => { const [name, pos, ovr, b, age, tall, heavy, more] = t.split(','), bump = Object.fromEntries((more ? more.split(' ') : []).map((q) => [LETTERS.indexOf(q[0]), +q.slice(1)])); return { name, pos: +pos, ovr: +ovr, b, age: +age, tall: +tall, heavy: +heavy, bump, tend: KNOWN[name] ?? null }; };
/** Everybody at a club, best first: { name, pos, ovr, b, age, tall, heavy, bump: { skill's number: points }, tend }. */
export const LEAGUE = Object.fromEntries(Object.entries(ROSTERS).map(([c, t]) => [c, t.split('\n').map(row)]));
/** What is on the back of the shirt: the last name, without Jr. and the like. */
export const shirt = (name) => { const L = name.split(' ').slice(1).filter((t) => !/^(Jr\.|Sr\.|I{2,3}|IV|[A-Z]\.)$/.test(t)); return L.join(' ') || name; };
