// The league: thirty-two clubs and fourteen birds each, two of the clubs brand new. Plain data. Every one of them is made up, name, body and habits: the game is public, so nobody here may stand for a real player.
// Whoever wants another league brings a file of their own (rosterFile.js).
// One bird a line: name, place on the floor (0 point guard to 4 center), overall, kind of bird (hoopsBuilds.js), age, height in inches, weight in pounds, and what it does better or worse than others of its kind.
//   The letters: r close to the hoop, m middle range, t threes, f free throws, h dribbling, a passing, b rebounds, g guarding the ball, p guarding the hoop, s speed, w strength, e stamina.
const ROSTERS = {
  herons: `Kip Perchovic,4,97,anchor,31,84,258,m+16 t+22 f+17 h+22
Cleo Stiltfoot,0,90,creator,27,73,190,m+2 t+7
Rico Swoopescu,0,86,xglove,28,74,189,r+6
Jiro Squawkford,1,85,slasher,26,76,205,g+5
Linus Cloverkins,0,84,creator,21,75,194,
Jermaine Krillgate,2,83,wing,24,80,231,r+7 p+12
Marco Flapshaw,3,80,xsniper,27,81,234,
Odell Brineton,1,80,creator,24,77,210,g+9
Bruno Feathergate,3,80,bruiser,23,81,249,
Lars Mossby,3,79,wing,23,82,244,
Winslow Beachsmith,4,75,glass,26,82,247,
Anders Quillmore,4,75,runner,30,84,250,b+5
Zoltan Webquist,2,73,wing,31,80,233,t+5
Ike Coralovic,2,73,wing,30,80,229,b+9`,
  croakers: `Marius Squawkby,0,84,slasher,27,75,189,h+10 a+6 s+4
Mateo Squawkmore,3,83,forward,27,82,235,
Anders Fernley,1,83,creator,28,77,205,t+4
Flip Puddlemere,4,81,glass,34,83,256,w+10
Cleo Swoopbury,2,79,xsniper,33,81,232,
Teo Puddlefoot,3,78,stretch,19,81,232,
Jules Coralette,4,78,xstretch,27,84,249,
Jonah Tidano,3,75,forward,29,82,236,t+6
Mack Feathersen,2,75,wing,19,78,212,r+9
Jonah Driftbeak,2,75,deep,33,80,229,
Ellis Fernland,4,74,anchor,22,85,267,t+14 s+4
Flint Flaphurst,2,74,xglove,25,78,215,t+7
Marius Reedovic,1,74,xsniper,25,78,217,m+4 b+16
Odell Driftson,3,72,stretch,31,83,247,`,
  pigeons: `Dario Sandsen,3,87,forward,27,83,251,r+6 b+3 w+6
Fergus Wingson,4,85,xstretch,24,84,255,p+18
Zeke Plumeberry,3,83,forward,23,82,243,b+2 g+9 p+8
Yaro Plumemere,4,78,xstretch,24,85,261,a+9
Umberto Krillberry,2,77,slasher,33,78,208,
Floyd Flapberg,1,76,wing,23,77,209,m+7 p+12
Mateo Weboro,2,76,slasher,30,80,221,t+3
Davor Fernmere,2,76,wing,25,79,221,
Mateo Krillberg,1,76,creator,21,77,203,
Davor Preenden,4,76,glass,19,83,251,w+5
Joaquin Downington,3,75,stretch,28,83,234,r+8 b+7
Emeka Puddlecroft,0,73,general,20,74,185,
Sly Reedington,4,73,anchor,21,85,269,t+19
Tadeo Splashette,1,73,stopper,26,76,208,`,
  maulers: `Flint Wingwell,2,93,scorer,40,80,225,r+5 p+10 s+4
Harlan Beachworth,4,93,poster,30,83,257,m+5 t+22 f+17 p+9
Filip Flapmere,0,92,general,27,73,187,t+12 g-4
Arlo Foammore,2,91,scorer,34,80,226,t+7 b+3
Waldo Kelpez,3,80,stretch,30,83,235,p+8
Otto Pebblescu,2,78,slasher,32,78,213,a+7 g+16
Flint Pinionfoot,1,76,stopper,27,76,204,t+7
Baxter Saltsmith,1,75,general,24,77,210,s+5
Lenny Mangoson,3,75,bruiser,27,80,241,
Ellis Feathertail,4,75,anchor,28,86,271,
Jasper Webgate,4,75,anchor,19,83,248,
Magnus Fernini,0,74,slasher,20,74,188,a+6
Murray Squawkano,3,74,scorer,35,80,226,m+12 t-6 f+8
Bruno Krilltail,1,72,deep,22,76,196,`,
  crabbers: `Caspian Mudwell,0,89,general,31,74,187,b+26 g-4
Flip Mossford,4,82,anchor,24,85,266,a+7 s+6
Quincy Flapshank,2,79,slasher,22,78,210,
Zeke Beakbury,3,79,stretch,25,82,235,b+8
Waldo Sandescu,1,78,wing,24,76,204,b+7
Grover Brinehurst,3,78,forward,27,81,237,
Fabio Beachini,3,76,stretch,29,82,229,a+7 b+6
Felix Fernden,1,75,xglove,28,77,211,t+8
Sven Cloverworth,1,75,wing,20,77,207,
Nestor Pebbleneck,1,75,wing,28,75,195,
Horace Fernwick,1,75,creator,31,77,205,g+10
Horace Shellberry,4,74,xpoint,25,84,261,p+16 w+4
Bertil Flapson,3,74,forward,24,82,236,
Yusuf Driftski,4,72,anchor,25,85,272,b+9 w+4`,
  drifters: `Nestor Featherini,3,87,runner,30,80,220,m+4
Chico Mossfoot,2,82,wing,25,79,217,
Bruno Plumekins,0,82,general,26,74,181,b+11
Flip Plumebury,1,78,creator,21,78,214,
Salim Flapworth,1,78,xsniper,30,78,213,h+5
Paco Siltby,1,77,stopper,24,77,204,r+5 b+20
Yaro Honkneck,2,77,scorer,26,78,214,
Ivo Reedini,2,77,slasher,28,81,231,w+3
Gil Kelpkins,3,77,runner,33,82,232,b+4 p+3
Remy Preentail,4,75,glass,29,85,266,
Tobias Splashfoot,4,75,runner,28,84,248,
Eamon Coralford,0,74,stopper,27,75,198,
Alby Legovic,2,74,scorer,27,79,221,t+10 h+5
Mateo Rippleton,4,73,anchor,22,83,250,b+6`,
  boilers: `Desi Preenby,4,87,poster,25,83,259,b+7
Dabney Wingkins,3,85,anchor,29,81,241,b+6
Bram Legsen,0,84,slasher,25,76,191,h+3 a+4
Enzo Driftgate,4,82,poster,19,84,261,t+13
Ivo Kelpshaw,2,82,wing,22,80,229,
Oskar Siltshank,0,78,creator,30,73,177,m+5 t+4 f+6 h+10
Cosmo Webano,2,77,scorer,26,79,230,t+4
Fabio Honkford,1,77,stopper,24,76,210,r+5 s+4
Emeka Beachfield,2,76,slasher,22,79,226,f+7
Anders Reedton,2,76,xsniper,22,80,222,m+5
Tobias Webescu,2,75,wing,22,80,220,
Chico Squawkcroft,4,75,runner,34,84,239,r+9 b+4
Sven Wingini,0,74,stopper,35,74,191,
Sandro Pinionwick,2,72,wing,25,79,223,`,
  paddlers: `Yaro Beakland,0,86,slasher,26,74,183,h+5 a+5
Nestor Pebbleworth,3,86,runner,19,81,225,
Monty Sandington,1,85,slasher,19,79,219,
Imre Quillwick,0,84,xsniper,26,73,182,
Archie Quillington,1,83,deep,32,76,194,
Magnus Flapberry,4,79,poster,25,84,256,b+6 p+3
Benji Dunekins,4,79,poster,24,84,259,b+8 s-6 w+7
Eamon Kelpquist,3,78,runner,32,81,225,
Lazlo Webton,4,77,anchor,20,84,256,
Archie Coralcroft,3,76,stretch,22,81,228,
Sol Mangington,3,75,slasher,21,80,229,h+7
Santiago Beachshaw,2,75,xglove,28,78,219,
Vito Preencroft,3,74,wing,30,82,244,t+6
Boone Beakini,2,73,slasher,33,80,223,g+7`,
  plumes: `Anders Wingsmith,0,94,general,28,72,170,t+10 s+3
Bram Brineson,3,87,anchor,19,81,234,
Leif Mudkins,2,84,deep,29,79,218,
Hobie Pondano,2,82,scorer,30,79,221,t+4
Kenji Webford,4,81,anchor,32,83,255,a+3
Oskar Marshette,1,80,wing,32,78,208,m+7
Ivo Foamford,0,78,stopper,20,75,198,a+6
Iggy Preenford,2,76,slasher,30,79,215,
Hamza Lagoonwell,0,76,general,24,75,195,
Ugo Plumeman,4,75,runner,29,83,244,b+6 w+6
Rico Shrimpman,1,75,deep,29,77,207,
Remy Flockez,2,74,wing,35,79,227,
Toma Swooporo,3,74,wing,23,81,241,
Bram Dunefield,1,74,xglove,23,75,196,t+6 h+5`,
  terns: `Keanu Saltwell,1,91,creator,28,76,210,a+6
Ozzie Willowbury,1,87,creator,28,75,195,s+4
Raoul Ferntail,0,86,stopper,23,73,188,b+12
Vance Flapette,0,81,slasher,25,75,199,
Odell Foamdale,1,78,xsniper,24,77,198,g+8
Flip Pinionberry,4,77,xstretch,25,83,240,h+10
Waldo Willowhurst,3,76,glass,26,82,251,a+15 p+4
Corky Beachton,3,75,wing,22,82,238,a+5 b+5
Kofi Beachley,2,75,slasher,26,79,226,m+7 h+6 s+6
Horace Splashson,2,75,slasher,25,79,219,t+4
Zeke Foamhurst,2,75,scorer,35,78,214,t+6
Goro Kelptail,4,74,glass,23,83,254,
Dino Rippledale,3,73,stretch,22,82,239,
Gaspar Wingfoot,0,73,creator,21,74,190,s+4`,
  nightjars: `Nando Saltstein,3,82,scorer,30,81,232,m+3 t+7 g+13
Luca Preenoro,0,80,creator,29,75,198,t+5 a+7
Toma Pinionsmith,2,78,xsniper,24,80,230,
Dewey Lagoonini,2,78,xsniper,19,79,212,r+8 s+4
Pierre Shellstein,0,78,stopper,33,75,191,
Linus Lagoonlund,4,77,runner,22,83,238,
Bertil Stiltlund,0,77,creator,30,75,191,t+4 g-7
Lazlo Foamgate,2,75,deep,30,80,226,
Aziz Mangocroft,4,75,xstretch,33,84,250,p+13
Sly Sandworth,3,75,stretch,21,81,231,
Obi Ripploro,1,74,xsniper,28,77,207,
Vito Cloverton,4,73,xstretch,23,83,233,
Hamza Flockhurst,1,73,deep,31,76,199,
Zoltan Pinionmere,3,72,stretch,19,81,228,h+4`,
  stilts: `Lonnie Beakmere,1,87,creator,26,76,206,
Ellis Cattailden,0,85,general,25,74,187,g+7
Cab Marshquist,4,85,runner,33,83,233,t+11 w+6
Duke Pondette,3,85,bruiser,28,81,259,
Jonah Legton,1,81,creator,28,79,233,t+6
Wendell Downez,4,77,glass,28,84,264,
Tadeo Pinionsen,0,77,stopper,29,76,204,
Dante Marshovic,4,75,glass,21,82,246,
Rico Downmere,1,75,slasher,27,77,202,g+9
Ezra Fernsmith,2,75,xsniper,26,81,230,b+9
Jasper Cattailfoot,3,74,scorer,30,82,249,b+5
Hugo Driftbury,2,74,xglove,30,80,229,r+16 b+13 s+5
Harlan Lagoonmere,1,74,slasher,27,77,211,t+4
Remy Reedlund,0,73,general,25,75,197,t+4`,
  divers: `Tariq Saltini,2,85,slasher,26,80,223,t+7 g+4
Iggy Honkstein,4,82,glass,24,85,270,
Gil Kelpneck,1,79,creator,33,77,213,t+4
Boone Lagoontail,4,79,anchor,26,85,264,
Baxter Kelpovic,3,79,anchor,26,82,249,
Tobias Stiltkins,4,75,poster,24,83,260,t+8
Alby Preenland,1,75,xsniper,25,76,197,
Tibor Krillette,2,74,xsniper,25,80,227,
Percy Puddlegate,3,74,wing,22,83,241,
Finley Pinkley,1,74,stopper,24,77,210,
Cato Quillden,3,74,wing,27,82,238,t+3
Oskar Mangoneck,0,73,general,24,74,184,m+6 t+7 b+7 g-4
Corky Clovertail,2,73,scorer,27,79,219,
Keanu Brineberry,0,72,stopper,28,74,194,t+6`,
  preeners: `Grover Kelpman,3,90,scorer,20,82,243,m+8 t+11 f+7
Monty Beakoro,2,85,scorer,19,79,218,h+5 g+12
Vito Shellez,1,82,creator,32,76,207,
Ivo Flapwick,4,82,poster,20,83,261,t+12
Dante Downwick,0,81,creator,35,75,191,t+3 g-6
Cyrus Swoopwell,0,79,creator,27,74,193,
Harlan Brineland,0,79,creator,20,75,200,t+6
Gulliver Shelltail,3,78,forward,24,82,234,m-8 g+12 p+20
Diego Honkdale,4,77,poster,23,84,264,b+4 p+8
Finley Splashby,3,76,wing,24,82,240,
Remy Ferndale,0,75,creator,22,74,191,s+3
Marco Piniongate,2,74,wing,21,79,229,
Cosmo Webby,0,74,general,27,75,194,
Cedro Webcroft,4,72,runner,30,84,242,`,
  petrels: `Silas Flockoro,0,87,general,31,73,182,m+9 t+2 b+15
Nico Stiltbury,3,86,runner,36,81,229,p+6
Gaspar Pebbledale,1,83,creator,24,75,202,t+5 s+8
Desi Brineshaw,4,79,xstretch,27,84,253,
Niles Flapfield,0,79,creator,21,73,187,t+5
Duke Shellmere,3,78,wing,24,82,244,r+4 b+3
Desi Mossovic,0,76,stopper,22,76,208,t+7 a+6
Floyd Foamini,4,76,glass,23,84,263,f-20 p+6
Zeb Waddlano,4,75,anchor,24,84,256,
Sly Legson,1,74,deep,25,77,205,
Toma Saltfield,2,74,wing,33,79,225,
Jiro Squawkquist,3,74,runner,25,82,231,
Hobie Lagoonstein,1,73,creator,19,78,222,
Chico Webtail,4,73,runner,25,85,255,`,
  bills: `Dewey Sandshank,1,82,creator,23,76,205,r+4 t+3
Jiro Sandano,0,82,creator,29,76,196,m+7 f+4 a+6
Jules Legworth,1,81,creator,19,76,199,
Boone Perchwell,2,79,wing,26,79,218,
Horace Foamkins,4,78,anchor,23,84,260,m+15 h+7 a+7
Gaspar Cattailwick,0,78,general,31,76,198,t+5 s-7
Tariq Foamby,3,77,bruiser,29,80,246,
Magnus Rippleneck,4,76,runner,19,85,249,
Percy Flockski,0,76,creator,34,75,197,t+5
Emeka Kelpworth,2,75,scorer,33,78,217,
Cleo Kelpby,1,75,wing,27,77,209,
Kip Siltsen,0,74,general,40,75,201,t+9 h+6 g-15
Marius Dunedale,3,72,wing,22,82,237,m+4
Leif Mangobury,3,70,forward,22,82,239,`,
  skaters: `Jermaine Flapbury,3,87,wing,21,82,245,r+3
Vito Ripplegate,3,81,runner,26,83,245,p+7
Lars Waddlebeak,4,79,glass,32,84,262,
Sly Legfield,1,77,wing,23,77,204,r+5 w+3
Jules Pinktail,2,77,wing,32,80,224,
Hamza Flockworth,4,77,glass,30,84,265,
Sandro Flaporo,1,76,wing,28,79,212,m+4 t+4
Lenny Siltski,4,75,xstretch,22,83,240,b+8
Otto Swoopworth,2,75,wing,30,79,221,
Kenji Marshington,2,75,wing,22,81,232,
Ned Cloverquist,3,74,wing,22,81,239,
Vance Clovercroft,2,74,wing,28,81,238,
Reggie Mosswell,2,73,deep,24,79,220,
Waldo Dunefoot,0,73,general,26,73,177,p+8`,
  walkers: `Hamza Pondberg,0,97,creator,28,73,173,r+6 t+5 s+6
Chico Sandsmith,1,93,creator,30,76,198,r+11 m+8 f+5 g+10
Eero Leggate,3,86,anchor,25,82,245,t+14 f+8
Obi Squawkneck,2,85,wing,25,78,222,
Ilya Legtail,2,80,deep,27,81,231,
Finley Lagoonden,1,79,creator,19,76,195,g+7
Magnus Pinkby,0,77,xglove,27,74,195,a+5
Rupert Legette,4,77,xstretch,27,84,241,
Omar Waddlesen,0,76,deep,21,74,186,
Gaspar Tideberry,3,76,forward,29,83,246,t-22 g+7
Dino Siltmore,1,75,wing,25,77,212,
Linus Downland,2,74,wing,26,80,237,
Gideon Shrimpini,4,74,poster,27,83,257,h+9 a+16
Santiago Pinkmore,4,71,xpoint,19,83,247,`,
  mirages: `Enzo Fernbeak,1,88,creator,20,76,196,m+5 f+3 a+5
Dario Foamsmith,4,79,xpoint,25,84,247,r+4 b+11
Lonnie Perchsen,1,79,stopper,25,78,217,
Leif Coralberry,0,78,creator,21,75,188,t+7
Fabio Cattailmere,2,78,wing,29,79,216,h+4
Corky Sandette,3,76,anchor,25,82,251,r+6 m+7 b+5
Jiro Ripplesen,4,75,xstretch,25,83,237,
Yaro Fernette,3,75,wing,24,81,239,
Ellis Shellwell,1,75,xsniper,26,78,206,
Monty Kelpstein,1,74,xsniper,26,76,197,
Floyd Lagoonkins,1,74,xsniper,19,75,190,
Rafa Waddlez,3,72,wing,34,81,237,
Yusuf Pebblebury,4,72,glass,24,83,264,a+9
Harlan Webhurst,0,69,slasher,23,75,189,t+7`,
  cinders: `Linus Saltovic,3,87,forward,27,81,226,r+5 b+5 s+4
Flint Dunelund,3,81,forward,19,83,248,b+5
Marius Kelpton,4,80,xstretch,29,84,246,b+10
Lenny Willowmere,1,79,wing,22,78,217,t+4
Boone Stilthurst,2,79,wing,25,80,231,
Hector Dunemere,3,78,scorer,32,82,248,r+4 b+3
Keanu Brinette,4,77,runner,35,84,248,
Jermaine Flapez,0,74,creator,35,73,182,r+6 s+6
Cleo Puddleden,2,74,wing,21,80,221,t+5
Teo Driftwick,0,74,general,33,74,186,
Reggie Flockcroft,1,74,deep,24,76,194,
Percy Swoopland,4,73,xstretch,28,82,234,b+10 p+9
Bertil Driftmore,1,73,xsniper,21,75,188,
Stellan Pebblovic,2,72,wing,21,80,226,t+3`,
  snipes: `Malik Beakwick,2,93,forward,33,80,227,m+6 w+6
Alby Brinetail,0,87,slasher,19,75,189,t-8 b+13 g+16 s+5
Odell Featherton,4,84,xstretch,26,84,247,
Tobias Cloverman,0,83,stopper,37,75,202,t+15
Imre Mangomere,4,82,anchor,21,84,263,r+5 b+7
Rupert Pondoro,0,80,creator,21,74,182,t+7 h+7
Filip Marshden,0,79,xglove,29,75,188,a+5
Nico Reedford,1,77,wing,21,78,216,
Olaf Shrimpdale,1,76,stopper,29,77,212,w+5
Orson Reedkins,4,75,xstretch,22,86,263,p+18
Vance Waddletail,3,74,stretch,28,83,240,
Zoltan Krillcroft,2,74,wing,33,81,234,
Cab Pinklund,3,72,bruiser,24,80,245,m+6 h+7 a+7
Ignacio Dunesmith,4,70,glass,24,83,263,`,
  vultures: `Reggie Perchini,3,88,scorer,23,81,231,m+5 h+5 a+7
Bram Splashneck,2,85,wing,27,80,225,
Omar Stiltescu,3,83,bruiser,25,81,254,m+9 t+9 a+7
Zoltan Ripplano,0,82,creator,28,74,192,
Sandro Perchmore,0,79,creator,23,75,197,
Hugo Kelpsmith,2,78,deep,32,78,213,
Umberto Sandbeak,3,76,wing,25,81,244,t+4 w+6
Raoul Flockwell,0,76,general,32,73,185,s+4
Sandro Shrimpfield,1,75,creator,21,75,189,a+6
Pierre Legden,3,75,bruiser,21,81,246,a+4 g+10
Benji Squawkhurst,4,74,bruiser,25,83,266,
Archie Saltwick,1,73,deep,23,77,202,
Eero Beachfoot,0,73,general,22,74,193,
Cyrus Siltwick,3,73,stretch,26,82,235,`,
  rocs: `Corky Mossescu,2,88,scorer,26,79,213,r+7 g+12 s+3
Kwame Pebbleby,0,84,slasher,34,75,191,m+6 h+4 a+3
Sven Downberry,3,81,bruiser,37,81,247,
Duke Flockovic,1,79,xsniper,23,78,209,h+5
Marco Sandtail,3,77,wing,21,84,259,b+7
Paco Leghurst,2,76,wing,32,79,220,
Leif Featherson,0,76,creator,32,74,185,t+4
Rafa Tidewick,3,74,forward,25,81,232,s-8
Niles Sandwick,4,74,runner,29,83,242,
Hector Flaptail,3,74,wing,25,83,252,m+8
Duke Driftden,0,74,stopper,22,75,190,a+7
Rufus Dunez,4,73,runner,28,84,249,
Jermaine Shellski,2,73,wing,22,79,219,t+3
Jonah Foamcroft,1,72,deep,27,77,206,`,
  condors: `Nestor Webfoot,3,80,bruiser,23,80,240,
Tariq Tidescu,4,79,anchor,27,84,265,
Elio Puddleshank,2,79,scorer,35,80,227,t+5
Kofi Legbeak,2,78,wing,22,78,217,p+9 w+5
Mack Perchmere,3,77,forward,23,81,234,t+7
Omar Lagoonez,0,75,creator,19,73,176,t+6
Lonnie Legkins,4,75,runner,27,84,250,
Dino Shellkins,1,74,wing,31,77,206,m+4 h+4
Cab Pondman,1,74,creator,23,77,205,t+4
Malik Squawkshank,4,74,anchor,27,85,267,m+5 t+11
Eddo Willoworo,0,74,creator,31,74,187,t+11 f+9
Percy Flockman,3,74,runner,19,82,237,t+9
Ugo Cattailez,3,73,forward,27,83,247,
Sol Willowini,1,72,wing,27,76,202,t+5`,
  quills: `Felix Krillbeak,2,88,forward,23,79,221,r+4 g+6 p+13
Eddo Tidette,1,84,wing,26,78,217,
Salim Mudley,2,84,xglove,24,79,219,
Pablo Pondini,2,79,xsniper,27,78,213,a+6 g+14
Leopold Coraltail,2,79,wing,22,79,224,
Marco Perchfoot,2,78,xsniper,26,78,211,m+7 a+4
Eddo Siltsmith,0,77,slasher,33,74,181,t+6 g+4 s+4
Nando Squawkworth,4,77,anchor,27,83,257,m+9 h+7 a+5
Hector Downoro,1,76,deep,33,78,215,
Rufus Squawkwell,1,76,xsniper,19,78,209,
Orson Reedstein,4,75,xstretch,25,83,233,p+17 s-13
Nando Quillberg,3,75,runner,21,82,235,t+11
Kwame Krillsen,0,74,general,19,73,172,t+4
Jasper Lagoongate,4,68,xpoint,24,85,264,`,
  runners: `Milo Quillini,0,96,creator,28,73,183,t+4 f+9 a+5
Jules Preenwick,4,91,xstretch,27,82,243,r+6 b+17
Iggy Plumeley,2,85,wing,21,81,229,
Roman Preenquist,1,83,xglove,30,76,203,
Floyd Lagoonneck,0,79,creator,22,76,208,t+3
Ozzie Wingcroft,2,78,slasher,27,80,232,
Lenny Siltford,2,78,scorer,24,79,222,t+3
Zeb Cloverberry,1,77,xsniper,25,78,212,
Malik Webski,0,76,slasher,31,75,190,p+5
Ambrose Kelpford,0,76,xglove,28,74,182,
Mack Mossgate,4,74,xstretch,28,83,235,
Ugo Mosslund,1,73,xhops,19,76,198,t+8 h+5
Alby Legcroft,3,72,forward,22,81,241,
Eddo Wingington,4,71,runner,24,84,245,p+5`,
  swifts: `Roman Perchano,1,95,creator,23,75,201,t+6 w+7
Pierre Cattailano,1,84,creator,32,77,210,t+7 f+6
Ramon Waddlefoot,2,82,scorer,24,79,220,r+5 h+4
Filip Beachano,4,79,glass,22,83,255,
Phineas Downman,0,77,general,40,74,186,t+6
Grover Stiltson,1,77,wing,25,78,221,
Eero Ripplez,0,76,general,24,74,185,t+6
Paco Ripplington,4,76,glass,23,83,261,a+4
Ugo Reedoro,3,76,stretch,25,81,236,
Kwame Pondtail,3,75,wing,23,82,235,a+4 p+14
Jasper Pebblelund,3,74,bruiser,30,81,254,
Sol Willowstein,2,73,deep,31,80,226,
Kip Mossano,0,73,creator,27,75,188,t+4
Ramon Flapescu,4,72,xstretch,26,83,243,`,
  dodos: `Monty Shellfield,4,85,anchor,32,84,259,
Hugo Willowcroft,2,85,deep,22,78,216,
Nando Ponddale,0,84,general,32,74,193,t+8 f+6 g-6
Ned Mangodale,3,80,stretch,25,80,225,g+8
Paco Reedland,4,80,xstretch,30,84,245,
Dabney Driftworth,1,77,deep,40,76,197,a+4
Wendell Dunski,1,77,xsniper,22,75,189,
Otto Coralescu,3,77,runner,25,81,229,
Raoul Saltescu,0,76,general,33,75,198,t+9
Roman Shrimpbury,4,76,xstretch,27,85,263,
Obi Dunewell,1,76,deep,25,77,208,
Quincy Puddlebury,2,74,deep,20,78,207,b+7
Cab Wingski,3,74,stretch,30,81,228,
Enzo Cattailson,3,74,stretch,24,82,234,m+7`,
  honkers: `Zeb Mossberg,0,93,creator,36,75,198,r+8 t+5 g+9 s+5
Silas Pinkini,3,85,anchor,26,81,249,s+4
Zeke Mudington,4,81,anchor,30,85,266,w+8
Kip Siltson,0,81,creator,27,75,193,t+5 a+4
Milo Rippleworth,4,81,bruiser,22,83,258,r+13 h+11 a+7
Tibor Pinionquist,0,80,xglove,22,74,191,r+13
Baxter Honkmore,1,79,creator,23,77,208,r+6 t+10
Sol Sandfoot,1,77,wing,21,76,200,
Vance Rippleberg,4,75,xstretch,21,84,249,b+7
Reggie Pebbleland,0,74,creator,25,75,193,t+8
Dario Pinionette,2,72,xsniper,27,78,213,
Kaito Honkshaw,0,72,creator,22,74,188,a+5
Omar Mangokins,0,72,general,27,75,196,t+8 g+5
Ilya Cattailland,3,70,runner,27,82,229,p+5`,
  grebes: `Goro Driftberg,2,93,scorer,32,80,235,r+7 a+4 s+4
Desi Mossdale,4,87,xpoint,39,84,254,r+7 b+19 w+11
Filip Featherland,0,82,general,38,75,192,t+8
Finley Siltfield,0,82,creator,27,73,181,t+5 a+4
Ozzie Wingshaw,0,80,general,21,72,175,
Dabney Perchington,4,79,poster,29,85,271,
Ambrose Stiltland,1,79,xglove,21,77,212,
Tadeo Pinkdale,0,76,general,28,74,184,
Fabio Shrimpley,4,75,runner,25,82,227,
Murray Krillescu,0,75,stopper,22,75,191,t+6
Pablo Legoro,3,74,stretch,29,83,244,
Phineas Honkington,3,74,scorer,27,80,226,r+3
Leopold Sandstein,3,74,stretch,36,82,228,
Imre Quillfoot,2,71,wing,26,79,225,t+3`,
  stompers: `Winslow Kelpbeak,4,97,xpoint,26,85,260,r+6 b+19 s-11 w+6
Kofi Marshescu,0,96,xsniper,24,75,190,f+7 h+9 a+7
Benji Pondsen,2,91,xglove,40,79,225,
Davor Beachbury,1,81,wing,22,79,224,t+3
Ned Webshaw,3,80,forward,31,81,239,r+8 f+4 b+5
Emeka Shellhurst,2,77,scorer,19,78,217,t+4
Pierre Puddlestein,0,77,xsniper,32,74,181,
Goro Wingneck,1,76,xsniper,19,76,201,
Cosmo Marshmere,4,75,glass,22,85,268,
Tadeo Driftington,3,74,wing,28,82,239,
Olaf Krillford,2,74,xsniper,27,79,221,
Arlo Fernbury,2,74,scorer,21,78,212,t-9 f+8 g+11
Wendell Lagoonberg,0,74,general,27,76,200,g+5
Keanu Ferngate,3,73,runner,23,82,234,p+5`,
  strutters: `Malik Willowneck,3,96,runner,22,83,242,t-9 h+10 a+8 p+7 w+6
Hugo Reedski,4,84,anchor,33,84,255,m+5 t+17 b-17
Toma Squawkson,2,84,scorer,24,78,210,
Dario Cattailman,4,83,runner,29,85,256,b+5 p+7
Fergus Siltfoot,1,80,wing,25,75,197,
Enzo Splashcroft,2,78,xsniper,33,78,217,
Davor Feathershaw,0,77,general,22,74,188,s+4
Ned Cloveroro,0,76,general,28,75,192,
Winslow Brineley,3,76,runner,23,80,219,b+7
Teo Dunington,3,75,bruiser,20,80,241,g+11
Orson Foamneck,2,75,wing,34,78,221,t+5
Rupert Pinkfoot,1,74,xsniper,24,78,214,
Aziz Shellescu,3,74,stretch,30,82,235,
Cyrus Driftman,1,73,general,27,77,200,g+7`,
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
