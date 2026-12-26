// The league as it stands today: thirty-two clubs and fourteen birds each, two of the clubs brand new. Plain data.
// One bird a line: name, place on the floor (0 point guard to 4 center), overall, kind of bird (hoopsBuilds.js), age, height in inches, weight in pounds, and what it does better or worse than others of its kind.
//   The letters: r close to the hoop, m middle range, t threes, f free throws, h dribbling, a passing, b rebounds, g guarding the ball, p guarding the hoop, s speed, w strength, e stamina.
const ROSTERS = {
  herons: `Jalen Jaybirdson,3,87,forward,25,80,219,r+5 b+5 s+4
Nickeil Alexwader,1,83,wing,28,77,205,t+3
CJ McCormorant,0,83,creator,35,74,190,t+4
Dyson Danbills,0,81,xglove,23,79,199,a+4
Onyeka Okongwing,4,81,anchor,26,82,240,t+18 f+8
Luguentz Dart,1,77,stopper,27,76,220,w+6
Kingston Flamings,0,77,creator,19,75,190,s+5
Aaron Wigglewing,1,77,wing,27,77,190,
Dorian Finchy-Smith,3,74,wing,33,79,220,
Corey Crispbeak,2,74,deep,27,78,224,
Jock Landgull,4,74,xstretch,31,83,255,
Asa Newbill,3,74,runner,21,81,220,
Mouhamed Gullye,4,73,runner,24,83,210,
Henri Veesoar,4,72,xstretch,22,83,225,`,
  croakers: `Jayson Tattail,2,93,scorer,28,80,229,t+8 b+4
Derrick Whitewing,1,83,wing,32,76,200,a+4 p+14
Paul Gorge,2,82,wing,36,80,230,m+5 h+4
Payton Perchard,0,82,creator,28,73,212,t+6
Neemias Quetzal,4,79,runner,27,84,270,p+6
Mitchell Robinsong,4,79,glass,28,84,245,f-20 p+6
Sam Howzer,2,77,xsniper,29,79,217,
Hugo Gonzagull,1,75,stopper,20,78,200,
Baylor Scoterman,1,75,deep,26,78,213,a+4
Jordan Warblesh,2,75,wing,22,78,210,
Chris Seagullac,3,74,runner,19,83,240,
Luka Gannetza,4,74,poster,27,82,252,t+16
Mike Coney,0,73,general,39,72,182,t+5 s-8
Ron Harpy Jr.,2,72,wing,26,77,231,`,
  pigeons: `Trey Murrephy III,2,85,xsniper,26,81,220,r+10 s+5
Julius Randuck,3,83,bruiser,32,81,256,m+6 h+6 a+7
Mikel Browntail Jr.,0,78,creator,20,76,190,t+4
Egor Demoiselle,0,78,general,20,81,212,t+8
Jordan Pool,1,78,creator,27,76,200,t+3 g-5
Day'Ron Sharpbeak,4,78,glass,25,82,265,a+5
Noah Clownbill,3,77,stretch,22,82,240,
Keon Elliswing,1,76,stopper,26,76,180,t+6
Nolan Traorail,0,76,slasher,20,76,190,a+6
Josh Minnowt,3,74,runner,24,81,215,
Drake Pondwell,2,74,wing,21,78,212,
Danny Woolf,3,74,forward,22,83,256,
Joshua Jeffeather,3,73,forward,23,80,250,
Ben Seraph,0,73,general,20,77,212,`,
  maulers: `Brandon Millerbird,2,85,scorer,24,79,200,t+9 h+4
Kon Knuthatch,2,84,xsniper,21,78,215,m+6 a+4
Naz Reed,4,82,xstretch,27,81,264,h+10
Coby Whitecap,1,80,creator,26,77,210,t+5
Grayson Alleyn,1,78,xsniper,31,76,198,
Ryan Kalkbeaker,4,78,anchor,24,85,256,
Moussa Diabeak,4,77,runner,24,82,210,b+8
Dennis Shrewder,0,77,general,33,73,175,s+6
Hannes Steinbeak,3,77,glass,20,82,248,
Christian Andergoose,0,76,creator,20,73,165,t+5
Sion Jamesbill,1,75,stopper,24,77,220,
Royce O'Kneel,3,75,wing,33,78,226,t+5
Liam McNestley,2,74,deep,21,80,224,
Tidjane Salloon,3,72,stretch,21,82,207,`,
  crabbers: `Josh Giddybeak,0,84,general,24,80,214,b+22 g-4
Norman Prowell,1,84,creator,33,76,215,t+7
Matas Buzzardlis,3,81,scorer,22,81,196,r+6 p+10 s+4
Nic Clackston,4,81,anchor,27,83,215,a+6 s+6
Caleb Wilsoar,3,81,runner,20,82,215,m+5
Tre Jonesbill,0,76,general,26,73,190,s+4
Zach Collinsbill,4,75,poster,29,81,240,t+10
Noa Egretsengue,3,75,runner,20,81,194,
Isaac Okorow,2,75,wing,25,78,225,
Jalen Swiftsmith,4,75,xstretch,26,81,244,
Buddy Shield,1,74,xsniper,34,77,220,
Patrick Willowing,3,74,wing,25,79,235,t+5
Dailyn Swan,2,73,slasher,21,78,220,
Leonard Millerfeather,3,72,runner,23,82,220,`,
  drifters: `Donovan Mitchellark,1,93,creator,30,74,228,r+8 t+4 s+6
James Hardenbeak,0,87,general,37,76,220,t+7 f+8 g-6
Evan Moebill,3,87,anchor,25,83,230,m+8 h+6 a+5
Jarrett Aloft,4,85,runner,28,81,250,b+5 p+6
Peyton Wattson,2,79,wing,24,79,215,r+6 p+14
Jaylon Tysong,2,78,wing,24,78,224,b+6
Sam Merlin,1,77,xsniper,30,76,195,
Mario Heronja,2,75,scorer,31,80,255,
Craig Porterhouse Jr.,0,74,general,26,73,194,p+8
Tyrese Proctern,0,74,deep,22,76,185,
Meleek Tomturkey,1,74,creator,20,75,190,
Nae'Qwan Tomfin,3,74,runner,26,80,210,
Thomas Bryantbill,4,73,xstretch,29,81,260,
Khalifa Dipper,4,71,glass,24,82,231,`,
  boilers: `Cade Cunningcrane,0,94,general,25,78,220,m+8 t+2 b+14
Jalen Durwing,4,85,runner,23,82,250,b+6 w+6
Ausar Thermalson,2,85,xglove,23,79,205,r+18 b+14 s+6
John Collinswing,3,80,runner,29,81,226,t+12
Duncan Robinswing,2,78,xsniper,32,79,215,
Ron Hollandaise II,2,77,slasher,21,80,206,g+8
Daniss Jenkinsong,0,77,creator,25,76,165,
Isaiah Jay,1,77,xsniper,27,76,165,
Paul Reedwarbler,4,77,anchor,27,81,210,s+4
Kevin Hooter,1,75,deep,28,78,190,
Ebuka Okorioriole,0,74,slasher,19,74,185,
Taurean Prints,3,74,wing,32,78,218,
Javonte Greenwing,2,73,wing,33,77,205,
Chaz Lanner,1,72,deep,25,76,206,`,
  paddlers: `Tyrese Hallowbird,0,90,general,26,77,185,t+9 s+3
Pascal Seacam,3,87,scorer,32,81,245,r+6 a+4 s+4
Ivica Zoobeak,4,84,poster,29,84,240,b+7 p+4
Andrew Nembird,1,80,general,26,76,191,g+6
Aaron Nestsmith,2,78,wing,27,77,215,t+3
Kelly Ostrich Jr.,2,78,slasher,31,79,210,t+4
Obi Topple,3,78,runner,28,81,220,t+10
T. J. McCondor,0,77,general,34,73,190,g+6
Jay Huffin,4,76,anchor,29,85,240,t+18
Jarace Waddler,3,76,forward,23,79,235,t+5
Larry Nuthance Jr.,4,74,xstretch,33,80,245,
Ben Shepherd,1,74,wing,25,78,190,
Quenton Jackdaw,1,73,slasher,28,76,173,
Jalen Swanson,3,70,forward,27,79,215,`,
  plumes: `Giannis Antetoucanmpo,3,96,runner,32,83,250,t-8 h+12 a+9 p+7 w+6
Bam Adabeako,4,87,anchor,29,81,260,m+14 h+8 a+9
Andrew Widgeons,2,79,wing,31,79,210,r+4
Davion Mitchwing,0,78,xglove,28,72,200,a+6
Pelle Larkson,1,77,wing,25,77,215,
Bobby Porthole,3,77,stretch,31,81,250,b+8
Klay Thrushson,2,77,xsniper,36,78,220,
Tim Hardwing Jr.,1,76,xsniper,34,78,205,
Nikola Jovialbill,3,76,forward,23,82,245,t+6
Nick Richwing,4,75,glass,29,83,255,
Simone Fontefinchio,2,74,deep,31,79,220,
Dru Smew,0,74,stopper,28,74,200,
Myron Gardenia,3,72,bruiser,25,77,225,
Ryan Cornwell,1,72,deep,22,74,215,`,
  terns: `Tyler Heron,1,85,creator,26,77,195,t+7 f+6
Ryan Rollingwing,0,80,creator,24,75,180,g+8
Myles Turnstone,4,80,xstretch,30,83,250,p+18
Kel'el Warebill,4,80,xstretch,22,84,230,b+9 p+8
Jaime Jacana Jr.,2,78,scorer,25,79,225,r+4
Nate Amerant,3,77,scorer,20,82,207,t+4
A. J. Greenshank,1,77,xsniper,27,76,190,
Brayden Burrowowl,1,76,wing,21,76,205,
Kasparas Jackdawnis,0,76,general,20,77,200,t+5
Kyle Kookaburra,3,76,scorer,31,80,221,
Caris LeVerdin,1,75,creator,32,79,205,
Ousmane Diwing,3,74,forward,23,81,185,
Gary Trentail Jr.,1,74,xsniper,27,76,204,
Jericho Simmerbill,4,73,glass,28,82,250,`,
  nightjars: `Anthony Eiderwards,1,95,creator,25,76,225,r+9 t+5 g+8 s+5
LaMelo Bald-Eagle,0,86,general,25,79,180,t+10 g-5
Jaden McDrakels,3,85,wing,26,81,185,m+6 p+10
Rudy Gobird,4,84,anchor,34,85,258,b+9 w+4
Ayo Dosunbird,0,81,slasher,26,76,201,t+7 g+4
Donte DiVinchenzo,1,79,xsniper,29,76,203,g+8
Jonathan Kumingo,3,79,slasher,24,79,225,p+4
Terrence Shanks Jr.,2,76,slasher,26,78,215,t+5
Joan Bearinger,4,75,anchor,20,84,230,
Jaylen Clarkbill,1,75,xglove,25,77,205,
Bones Highland,0,74,creator,26,74,169,t+4
Trey Lylebird,3,74,stretch,31,81,234,
Cody Willet,2,74,wing,22,79,190,
Isaiah Evenswan,2,73,deep,21,78,175,`,
  stilts: `Jalen Brantson,0,96,creator,30,74,190,m+5 f+4 a+4
Karl-Anthony Towhees,4,93,xstretch,31,84,248,r+7 b+14
OG Anhingaby,2,88,wing,29,79,240,r+5 w+4
Mikal Bridgewing,2,84,wing,30,78,209,m+7
Josh Heart,1,82,stopper,31,77,215,r+6 b+26
Miles McBird,0,79,stopper,26,74,195,t+12
Landry Shearwater,1,76,xsniper,29,77,190,
Jose Albatrosso,0,75,stopper,28,72,179,a+6
Jordan Larkson,1,75,creator,34,77,194,
Andre Drumstick,4,75,glass,33,82,279,w+5
Tyler Kolekite,0,74,general,25,74,195,
Mohamed Diverara,3,73,wing,21,81,225,
Pacôme Dabchick,2,72,deep,21,81,210,
James Wisebird,4,72,runner,25,84,240,`,
  divers: `Paolo Banshero,3,87,forward,24,82,250,m+6 w+5
Franz Wagtail,2,85,slasher,25,82,230,m+5 h+4 a+4
Desmond Bankswallow,1,84,creator,28,78,215,t+8 w+8
Anthony Blackbird,0,80,stopper,22,79,212,r+6 s+4
Jalen Snuggs,0,80,xglove,25,77,207,t+7 h+6
Wendell Cartwing Jr.,4,79,xstretch,27,82,262,b+8
Kevin Porterbill Jr.,0,79,creator,22,77,203,a+6
Nikola Vulturevic,4,78,xstretch,36,83,265,b+8
Goga Bittern,4,76,anchor,23,83,235,
Tristan da Silverbill,3,76,wing,25,80,217,
Jonathan Iceack,3,74,anchor,29,82,240,
Noah Pendulum,2,74,wing,21,79,242,
Jase Richardswift,0,74,creator,21,74,185,t+4
Jevon Carterwing,0,72,stopper,31,73,190,t+6`,
  preeners: `Tyrese Macawxey,0,92,creator,26,74,200,t+6 s+8
Jaylen Brownbill,2,91,scorer,30,78,223,r+6 g+10 s+3
Joel Embird,4,91,poster,32,84,270,m+6 t+20 f+20 p+8
LeBron Janes,2,91,forward,41,81,250,r+8 b+4 w+5
V. J. Ledgecombe,1,83,slasher,21,77,190,t+7 g+5 s+4
Anfernee Simonswift,1,79,xsniper,27,76,200,h+6
Dominick Barnowl,3,75,runner,23,81,224,
Adem Bonebill,4,75,runner,23,82,235,p+5
Labaron Pheelon Jr.,0,75,creator,21,75,177,
Dean Waders,3,75,stretch,30,81,228,g+8
Kentavious Cold-Pope,1,74,wing,33,77,204,
Justin Edgewards,2,74,wing,23,79,217,
Jabari Walkaway,3,73,bruiser,24,79,237,
Ariel Hookporti,4,72,glass,24,84,246,`,
  petrels: `Kawhi Leonest,2,93,scorer,35,79,225,m+3 t+7 g+16
Scottie Barnswallow,3,88,forward,25,80,237,b+3 g+10 p+9
RJ Barrelbeak,2,82,slasher,26,78,214,w+4
Immanuel Quickly,0,82,creator,27,75,190,t+8
Collin Murre-Boyles,3,80,bruiser,21,79,245,a+5 g+8
Jakob Poultl,4,79,poster,31,84,253,b+5 p+7
Jamal Shedbird,0,76,stopper,24,73,200,a+7
Ja'Kobe Waterfowl,1,76,wing,22,77,180,t+4
Trayce Jackdaw-Davis,4,75,runner,26,81,245,
Kyle Andersong,3,74,forward,33,80,230,s-10
Jamison Rattle,2,74,xsniper,25,79,220,
Allen Greaves,3,74,wing,20,80,225,
Jaden Bradling,0,73,general,23,75,200,
Alijah Martlet,1,73,wing,25,74,210,`,
  bills: `Anthony Dovis,3,90,anchor,33,82,253,r+7 m+8 b+5
Trae Yonder,0,87,general,28,73,164,t+9 h+6 g-14
Alex Czar,4,83,anchor,21,84,205,t+12 s+4
AJ Dabchantsa,2,82,scorer,19,81,210,r+6 h+4
Deandre Eyrieton,4,79,poster,28,84,252,
Kyshawn Gorgeous,2,79,wing,23,80,200,h+5
Tre Jaunson,1,78,xsniper,20,77,190,m+6
Bilal Coolibird,2,77,xglove,22,79,195,r+8
Bub Carrionton,0,76,general,21,76,190,t+6
Justin Champagney,2,76,wing,25,78,206,b+8
Khris Middlebill,2,75,scorer,35,79,222,t+4
Will Wryly,2,75,scorer,20,81,180,
Tre Manakin,0,74,creator,25,76,178,
Tristan Vulkevic,4,74,xstretch,23,84,220,`,
  skaters: `Cooper Flaggo,3,87,forward,20,82,205,r+4 g+5 p+12
Kyrie Earwing,1,87,creator,34,74,195,m+5 t+5 f+6 h+9
P. J. Washingtern,3,80,wing,28,78,230,p+9 w+4
Daniel Gaffbird,4,79,runner,28,82,265,p+6
Dereck Livelier II,4,79,runner,22,85,230,p+7
Santi Aldabird,3,78,stretch,25,84,215,h+4
Naji Marshbird,2,78,slasher,28,78,220,g+4
Zaccharie Risotto,2,77,wing,21,80,200,t+3
Max Christieswift,1,76,wing,23,77,190,
Morez Johnswan Jr.,3,75,bruiser,20,82,250,
Marcus Sassybill,0,75,creator,26,74,195,t+4
Tarik Beaverovic,2,74,deep,25,79,218,
Caleb Marten,2,73,wing,31,77,205,
Moussa Cissebill,4,71,anchor,24,83,220,`,
  walkers: `Nikola Joking,4,97,xpoint,31,83,284,r+7 b+16 s-10 w+6
Jamal Murrewing,0,89,creator,29,76,215,m+3 t+7
DeMar DeRavenan,2,83,scorer,37,78,220,m+13 t-8 f+7
Christian Brawn,1,79,slasher,25,78,220,g+6
Cameron Johnsonquill,2,79,xsniper,30,80,210,
Rui Hatchimura,3,78,stretch,28,80,230,m+6
Kris Done,0,76,xglove,32,75,205,
Derrick Jonesy Jr.,2,76,wing,29,78,210,r+8
Marvin Beagle III,4,75,runner,27,82,235,
Julian Strawfeather,1,75,deep,24,78,205,
Alpha Diatrillo,2,74,wing,29,79,210,
DaRon Homing II,3,74,stretch,24,81,225,
Spencer Jonquil,3,74,wing,25,79,225,
Tyus Jonesing,0,74,general,30,73,196,t+4`,
  mirages: `Stephen Currylew,0,93,xsniper,38,74,205,f+6 h+12 a+9
Jimmy Butlerbird,2,85,scorer,37,78,230,t-8 f+8 g+13
Kristaps Porzingull,4,82,xstretch,31,86,240,p+18
Brandin Podiumski,1,79,general,23,76,208,b+12
Draymond Greenheron,3,78,forward,36,78,240,m-8 g+14 p+17
Moses Mooncoot,1,78,wing,24,77,217,t+4
Yaxel Lendabill,3,77,forward,24,81,247,b+6
De'Anthony Meltdown,1,77,stopper,28,74,199,t+7
Al Hornfowl,4,75,xstretch,40,80,260,a+8
Gui Sandtoes,3,75,forward,24,79,225,
Georges Nighjar,3,74,stretch,33,79,245,
Gary Peckton II,1,74,xglove,34,74,192,r+12
Will Ricochet,1,74,wing,24,75,207,
Charles Bassoon,4,74,glass,26,81,244,`,
  cinders: `Kevin Durantula,2,93,scorer,38,83,234,m+7 t+9 f+6
Alperen Shenguin,4,87,poster,24,83,271,h+12 a+18
Amen Thunderson,0,86,slasher,23,79,227,t-10 b+16 g+14 s+6
Tari Easy,3,80,wing,25,80,229,b+8
Reed Shepbird,0,80,xsniper,22,74,189,a+7 g+13
Jabari Smithereen Jr.,3,80,stretch,23,83,231,p+10
Fred VanFleet,0,79,general,32,72,213,t+8 g+5
Steven Addlebill,4,77,glass,33,83,279,w+12
Marcus Smartwing,0,76,stopper,32,75,220,
Clint Capercaillie,4,75,glass,32,82,256,
Bogdan Bogdanotic,1,74,deep,34,77,231,
Bruce Thornbill,0,73,creator,23,72,229,
Jae'Sean Tater,3,72,bruiser,31,76,239,
Isaiah Crowford,2,71,wing,25,78,225,`,
  snipes: `Darius Garlander,0,84,creator,26,73,192,t+6 a+8
Brandon Inkgram,2,84,scorer,29,80,190,m+7 h+6 a+6
Aaron Gorgeon,3,83,runner,31,80,235,t+13 w+6
Bradley Beakal,1,77,creator,33,76,207,
Keaton Wiggler,0,77,creator,19,78,175,t+6
Max Struts,2,76,xsniper,30,77,215,
Gradey Duck,2,75,deep,23,79,200,
Isaiah Jackpot,4,75,runner,24,80,205,p+6
Brook Loopez,4,75,xstretch,38,85,282,p+20 s-12
Jordan Millbill,2,75,slasher,26,77,194,
Kobe Sanderling,1,75,wing,24,80,207,
Yanic Nestlhauser,4,74,runner,23,83,242,
Cam Cristata,1,72,deep,21,77,190,
Zeke Nnightjar,3,70,stretch,25,82,240,`,
  vultures: `Luka Donquick,0,96,general,27,80,230,m+8 t+9 b+9 g-4
Austin Reeves,1,88,creator,28,77,197,t+4 f+8 a+5
Walker Kestrel,4,81,anchor,25,85,245,b+7
Quentin Grimeswing,1,79,wing,26,76,210,t+5
Collin Sextant,0,79,slasher,27,73,190,t+7
Sandro Mamukelashbird,4,77,xstretch,27,82,240,
Jake LaRavenia,3,76,wing,25,80,235,
Jarred Vanderbill,3,75,bruiser,27,80,214,g+12
Ziaire Willowbill,2,75,wing,25,81,185,
Cameron Caracara,1,74,deep,22,77,184,
Jaden Harddy,1,73,creator,24,76,198,
Adou Therobin,2,73,slasher,22,79,220,
Kevon Loony,4,72,glass,30,81,222,
Bronny Janes,0,69,stopper,22,74,210,`,
  rocs: `Cameron Bluezer,3,82,bruiser,19,80,250,m+7 t+8 a+8
Zach Eddy,4,81,poster,24,88,305,b+9 s-6 w+8
Cedric Cowbird,2,79,wing,23,78,206,r+4 b+4
Ty Jeromegull,1,79,creator,29,77,195,a+6
Jerami Grouse,3,78,scorer,32,79,213,t+4
Isaiah Stewbird,4,77,anchor,25,80,250,w+8
GG Jacksnipe,2,76,scorer,22,81,210,t+4
Scotty Pipit Jr.,0,76,general,26,73,170,g+6
Cam Spencerbird,1,76,xsniper,26,75,205,
Jaylen Wellies,2,76,wing,23,79,205,t+4
Quinten Postbill,4,75,xstretch,26,84,238,
Taylor Henbills,3,74,stretch,23,81,215,
Karim Lopinga,2,74,scorer,19,80,210,
Olivier-Max Prosperch,2,73,wing,24,79,230,`,
  condors: `Michael Portergull Jr.,3,85,xsniper,28,82,232,m+5 b+13
Zion Willowson,3,85,bruiser,26,78,277,r+11 h+12 a+6
Jalen Greenfinch,1,80,creator,24,76,186,r+7 s+6
Saddiq Bay,2,79,deep,27,80,240,b+6
Derik Queenbird,4,79,xpoint,22,83,225,r+4 b+9
Herbert Jonesfisher,2,78,xglove,28,79,210,
Bennedict Mathurwren,2,78,slasher,24,77,222,f+7
Jeremiah Fearless,0,77,slasher,20,75,188,h+6
Yves Mississippi,4,76,runner,22,83,236,b+5
Karlo Matchkovic,4,75,xstretch,25,83,255,
Terance Manbill,1,74,wing,30,77,220,
Trendon Waterford,3,74,forward,26,81,244,
Bryce McGoshawk,1,73,deep,24,78,202,
DeAndre Jordansparrow,4,68,glass,38,83,280,`,
  quills: `Shai Gullgeous,0,97,creator,28,78,195,r+10 m+7 f+6 g+9
Chet Homegull,3,86,anchor,24,85,208,m+6 t+13
Jalen Willwings,2,85,scorer,25,77,211,h+6 g+10
Isaiah Hartenstork,4,82,glass,28,84,250,a+15 p+4
Ajay Mitchellow,0,82,creator,24,76,190,g+6
Alex Carousel,1,81,xglove,32,77,186,t+7
Cason Wallcreeper,0,81,xglove,23,75,195,t+8
Jared McCrane,0,78,xsniper,22,74,195,h+6
Aday Marabou,4,76,xpoint,21,87,255,p+16 w+4
Jaylin Willowbird,3,76,stretch,24,81,240,
Nique Cliffswallow,1,75,wing,24,77,210,
Thomas Sorbird,4,75,bruiser,21,81,250,
Bennett Stints,0,74,creator,23,75,180,a+5
Nikola Tropic,0,74,general,21,78,200,`,
  runners: `Devin Hookbiller,1,91,creator,30,77,206,m+7 f+5 a+6
Dillon Brookbird,2,82,wing,30,79,225,m+6
Dejounte Marlin,0,82,creator,30,76,188,g+12
Miles Britches,3,80,scorer,28,79,225,r+4 b+4
Mark Willowisp,4,79,runner,25,85,240,b+5 p+4
Collin Gullespie,0,77,general,27,73,195,t+9
Jordan Goodwing,1,76,stopper,28,75,215,b+10
Ryan Dunlin,2,75,xglove,23,79,216,
Oso Eagledaro,4,75,xpoint,24,83,235,
Luke Kennestrel,1,75,xsniper,30,77,206,
Khaman Malachite,4,75,anchor,20,85,250,
Koa Peatbog,3,75,bruiser,19,80,235,
Rasheer Flamingham,3,74,stretch,22,81,240,
Pat Spender,0,72,general,30,74,205,`,
  swifts: `Deni Avidjay,2,88,forward,25,80,227,r+8 f+5 b+5
Damian Mallard,0,86,creator,36,74,200,t+10 f+7
Ja Cormorant,0,84,slasher,27,74,174,h+8 a+8 s+5
Donovan Clingwing,4,82,anchor,22,86,285,b+8
Jrue Hollyday,0,82,stopper,36,76,220,t+9 a+8
Shaedon Sharpwing,1,81,xhops,23,77,210,t+10 h+6
Toumani Camarabou,3,79,wing,26,79,230,
Scoot Henderson-Hen,0,79,slasher,22,75,205,h+4 a+4
Robert Willets III,4,77,anchor,29,81,250,
Vít Creche,1,75,deep,26,80,215,
Hansen Yangbird,4,75,xpoint,21,85,267,
Sidy Sandpiper,2,73,wing,22,78,220,
Micah Plover,3,72,stretch,28,81,250,
Branden Carlsong,4,70,xstretch,27,84,220,`,
  dodos: `Domantas Sabirdnis,4,85,xpoint,30,82,240,r+6 b+22 w+12
Zach LaWing,1,82,creator,31,77,200,r+7 t+8
Darius Aloof Jr.,0,79,creator,20,74,190,t+4
Keegan Mudhen,3,79,wing,26,80,225,t+3
De'Andre Hunterhawk,2,78,wing,29,79,221,m+4
Malik Monkbird,1,77,creator,28,75,200,s+3
Maxime Renault,4,77,xstretch,23,85,268,b+6
Precious Achuwing,3,76,runner,27,80,243,
Dylan Cardinal,4,75,anchor,25,82,255,
Alex Caravan,3,74,stretch,24,79,220,
Emanuel Sharptail,1,73,xsniper,22,75,212,
Gabe Winsong,0,73,stopper,30,74,200,
Daeqwon Plovden,2,72,wing,28,76,216,
Ben Swimmons,3,72,forward,30,81,245,t-20 g+8`,
  honkers: `Victor Wingbanyama,4,97,anchor,22,88,235,m+15 t+22 f+14 h+20
Stephon Cassowary,1,87,slasher,22,78,215,a+9 g+13
Dylan Harpyeagle,0,85,slasher,20,77,215,h+6 a+5
De'Aaron Foxsparrow,0,84,slasher,29,75,185,m+8 h+6 s+7
Tobias Harrier,3,81,scorer,34,80,226,b+5
Devin Vessel,1,81,wing,26,77,200,m+5 t+5
Julian Champagneduck,2,79,xsniper,25,79,217,b+7
Keldon Junco,2,78,slasher,27,77,220,t+4
Luke Cornet,4,77,anchor,31,85,250,a+4
Harrison Barnbill,3,76,wing,34,79,225,t+4
Jayden Quaintbeak,3,76,anchor,19,81,255,
Carter Bryantwren,2,75,wing,21,78,220,
Tarris Reedling Jr.,4,73,bruiser,23,82,265,
Jordan McLaughgull,0,72,general,30,71,185,`,
  grebes: `Jaren Jacksnap Jr.,3,86,anchor,27,82,242,m+5 t+17 b-14
Lauri Markwingen,3,86,stretch,29,85,240,r+9 b+6
Keyonte Gorget,0,84,creator,23,77,185,t+4 a+4
Darryn Petrelson,1,83,creator,19,78,205,r+5 t+4
Ace Baileybird,2,80,scorer,20,81,200,t+4
Kyle Filipowhip,3,78,stretch,23,83,250,a+6 b+6
Brice Sensabeak,2,77,scorer,23,78,225,t+6
Isaiah Calliope,0,76,general,22,76,210,s+4
Jusuf Nurkestrel,4,76,glass,32,84,290,a+8
Josh Greenling,1,74,wing,26,78,200,
Jaxson Hazelhen,4,74,runner,26,84,220,
Svi Mickeyluke,2,74,xsniper,29,78,205,
Mo Bambird,4,73,xstretch,28,84,231,p+14
Josh Okogeese,1,73,xglove,28,76,213,`,
  stompers: `Rainier Skyhawk,0,84,creator,24,81,216,t+6 a+4
Cascade Kempfisher,3,83,runner,26,83,219,r+8 b+5
Cam Tomtern,1,79,creator,25,75,210,t+3 g-8
Moritz Wagonbird,4,77,poster,29,83,255,t+12
Walter Claybird Jr.,0,76,creator,23,75,195,t+5
Grant Willowgrouse,3,75,wing,28,79,236,t+4 w+5
Matisse Thybill,2,75,xglove,29,77,202,
Cam Whitmoor,2,75,slasher,22,78,230,
Dalton Kneckt,2,75,xsniper,25,78,215,
Johni Broombill,4,75,poster,24,81,244,b+6
Ryan Nembill,0,74,general,23,71,180,
Kris Murrelet,3,74,wing,26,80,218,
Tolu Smithwing,4,73,glass,25,83,245,
Sergio de Larkea,1,73,deep,21,78,175,`,
  strutters: `Ace Jackpotts,1,85,creator,27,77,210,t+7 h+6
Royal Flushwing,4,82,anchor,25,84,221,r+5 b+6
Brandon Wildfowl,0,78,creator,27,73,185,s+4
Jordan Hawkling,1,76,xsniper,24,76,190,
Braden Smithbeak,0,76,general,23,71,170,t+4
Kenrich Willowhen,3,75,wing,32,79,210,a+4 b+5
Bogoljub Martinovic,3,75,stretch,21,82,210,
Johnny Fulmar,2,74,wing,22,80,200,
Kobe Puffkin,1,74,creator,23,76,195,
Oscar Sheebird,4,74,glass,27,80,270,
Jett Howlet,2,74,deep,23,80,215,
Blake Weaverbird,0,73,stopper,23,76,190,
Zyon Puffin,0,73,general,25,76,206,
Isaac Jonesling,3,73,bruiser,26,80,245,`,
};
const LETTERS = 'rmtfhabgpswe';
/** What a few birds are known for, where their skills alone would not say it. See hoopsTend.js. */
const KNOWN = {
  'Stephen Currylew': { three: 97, pull: 95, shot: 92, cut: 85 }, 'Nikola Joking': { pass: 97, post: 84, shot: 80, drive: 45 }, 'Giannis Antetoucanmpo': { drive: 96, dunk: 97, three: 12, run: 95, shot: 92 }, 'Luka Donquick': { iso: 94, pick: 95, pull: 95, three: 86, shot: 96, hustle: 30 },
  'Shai Gullgeous': { mid: 93, drive: 92, iso: 92, shot: 95, three: 45 }, 'Victor Wingbanyama': { block: 98, three: 66, dunk: 85, help: 95, shot: 88 }, 'Jalen Brantson': { mid: 85, iso: 90, pick: 90, shot: 93 }, 'Anthony Eiderwards': { three: 80, dunk: 88, iso: 86, shot: 93 },
  'Kevin Durantula': { mid: 95, pull: 90, iso: 82, shot: 88 }, 'Kawhi Leonest': { mid: 90, iso: 80, steal: 82 }, 'James Hardenbeak': { iso: 92, pull: 92, three: 82, pass: 85, hustle: 25 }, 'LeBron Janes': { pass: 85, run: 85, dunk: 78, post: 55, hustle: 45 }, 'Joel Embird': { post: 95, mid: 84, shot: 92, hustle: 35 },
  'DeMar DeRavenan': { mid: 97, three: 12, iso: 80 }, 'Zion Willowson': { drive: 97, dunk: 92, three: 4 }, 'Trae Yonder': { three: 82, pick: 95, pass: 92, floater: 95, help: 20 }, 'Rudy Gobird': { three: 1, mid: 3, block: 88, dunk: 85, shot: 20 }, 'Draymond Greenheron': { pass: 90, shot: 18, help: 97, foul: 82 },
  'Klay Thrushson': { three: 95, drive: 15 }, 'Domantas Sabirdnis': { post: 82, pass: 88, three: 15, crash: 88 }, 'Alperen Shenguin': { post: 92, pass: 82 }, 'Ja Cormorant': { drive: 95, floater: 88, dunk: 85, run: 95 }, 'Damian Mallard': { three: 92, pull: 93, pick: 88 }, 'Josh Heart': { crash: 95, run: 90, hustle: 98 },
  'Ben Swimmons': { three: 0, mid: 3, pass: 85, shot: 8 }, 'Jimmy Butlerbird': { mid: 72, drive: 80, three: 25, steal: 75 }, 'Tyrese Hallowbird': { pass: 92, three: 80, run: 85 }, 'Amen Thunderson': { dunk: 88, drive: 88, three: 8, run: 95, hustle: 92 }, 'Ausar Thermalson': { three: 6, dunk: 85, steal: 88, hustle: 95 },
  'Alex Carousel': { steal: 92, shot: 25, hustle: 95 }, 'Dyson Danbills': { steal: 97, three: 30 }, 'Ace Jackpotts': { iso: 85, pull: 88, shot: 90 }, 'Cascade Kempfisher': { dunk: 97, run: 92 },
};
const row = (t) => { const [name, pos, ovr, b, age, tall, heavy, more] = t.split(','), bump = Object.fromEntries((more ? more.split(' ') : []).map((q) => [LETTERS.indexOf(q[0]), +q.slice(1)])); return { name, pos: +pos, ovr: +ovr, b, age: +age, tall: +tall, heavy: +heavy, bump, tend: KNOWN[name] ?? null }; };
/** Everybody at a club, best first: { name, pos, ovr, b, age, tall, heavy, bump: { skill's number: points }, tend }. */
export const LEAGUE = Object.fromEntries(Object.entries(ROSTERS).map(([c, t]) => [c, t.split('\n').map(row)]));
/** What is on the back of the shirt: the last name, without Jr. and the like. */
export const shirt = (name) => { const L = name.split(' ').slice(1).filter((t) => !/^(Jr\.|Sr\.|I{2,3}|IV|[A-Z]\.)$/.test(t)); return L.join(' ') || name; };
