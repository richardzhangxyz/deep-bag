/**
 * Learn mode content. Plain-language basketball lessons in three paths. Facts that change over time
 * (titles, records) are written "through the 2026 Finals" and should be refreshed each season.
 */

export interface Card {
  title: string;
  body: string;
  /** Optional animated diagram id from diagrams.ts. */
  diagram?: string;
}

export interface Question {
  id: string;
  q: string;
  choices: string[];
  /** Index of the right answer. */
  answer: number;
  why: string;
}

export interface Term {
  term: string;
  def: string;
}

export interface Lesson {
  id: string;
  title: string;
  blurb: string;
  icon: string;
  cards: Card[];
  quiz: Question[];
  terms: Term[];
}

export interface Track {
  id: "basics" | "story" | "schemes";
  title: string;
  level: string;
  blurb: string;
  color: string;
  lessons: Lesson[];
}

export const TRACKS: Track[] = [
  {
    id: "basics",
    title: "Watch your first game",
    level: "Beginner",
    blurb: "Never watched basketball? Start here. Rules, scoring, positions and what to look at on TV.",
    color: "#4ade80",
    lessons: [
      {
        id: "b1",
        title: "The goal of the game",
        icon: "🏀",
        blurb: "Two teams, one ball, one hoop each.",
        cards: [
          { title: "Five on five", body: "Two teams each have 5 players on the court at a time. You score by shooting the ball through the other team's hoop, which hangs 10 feet off the floor. The team with more points when time runs out wins." },
          { title: "Offense and defense", body: "The team with the ball is on offense. The other team is on defense, trying to stop them and take the ball back. Every trip down the court with the ball is called a possession." },
          { title: "The clocks", body: "An NBA game is four 12-minute quarters. The game clock stops a lot (fouls, timeouts, the ball going out), so a game takes about 2 to 2.5 hours. If it's tied, they play 5-minute overtimes until someone wins." },
          { title: "The shot clock", body: "The offense has 24 seconds to shoot. If the ball doesn't hit the rim before the shot clock runs out, the other team gets the ball. This keeps the game fast. You'll see the shot clock above each hoop." },
        ],
        quiz: [
          { id: "b1q1", q: "How many players does each team have on the court at once?", choices: ["4", "5", "6", "11"], answer: 1, why: "It's always 5 on 5. Teams have bigger rosters and swap players in and out." },
          { id: "b1q2", q: "How long is an NBA quarter?", choices: ["10 minutes", "12 minutes", "15 minutes", "20 minutes"], answer: 1, why: "NBA quarters are 12 minutes. College games use two 20-minute halves instead." },
          { id: "b1q3", q: "What happens if the offense doesn't shoot within 24 seconds?", choices: ["Nothing", "They lose a point", "The other team gets the ball", "A player fouls out"], answer: 2, why: "That's a shot-clock violation: the ball goes to the other team." },
        ],
        terms: [
          { term: "Possession", def: "One turn with the ball, from getting it until you score, miss and lose the rebound, or turn it over." },
          { term: "Shot clock", def: "The 24-second timer the offense has to get a shot to hit the rim." },
          { term: "Overtime", def: "Extra 5-minute periods played when the game is tied after four quarters." },
        ],
      },
      {
        id: "b2",
        title: "How scoring works",
        icon: "🎯",
        blurb: "Twos, threes, free throws and the and-one.",
        cards: [
          { title: "The court", body: "Learn four places: the rim, the paint (the painted rectangle under the hoop), the free-throw line, and the big arc called the three-point line.", diagram: "areas" },
          { title: "1, 2 or 3 points", body: "A basket from inside the arc is worth 2. A shot from behind the arc is worth 3. A free throw, an uncontested shot from the free-throw line after certain fouls, is worth 1." },
          { title: "Why the corner three matters", body: "The three-point line is 23 feet 9 inches away at the top but only 22 feet in the corners. Shorter shot, same 3 points, so teams love corner threes." },
          { title: "And-one", body: "If a player is fouled while making a shot, the basket counts and they also get one free throw. Announcers yell \"and one!\" It's a chance at a 3-point play (or 4 on a three)." },
        ],
        quiz: [
          { id: "b2q1", q: "How many points is a free throw worth?", choices: ["1", "2", "3", "It depends on distance"], answer: 0, why: "Every free throw is worth 1 point." },
          { id: "b2q2", q: "Where is the three-point shot shortest?", choices: ["Straight on at the top", "In the corners", "It's the same everywhere", "At the free-throw line"], answer: 1, why: "The corner three is 22 feet, about 1 foot 9 inches shorter than at the top." },
          { id: "b2q3", q: "A player makes a layup while being fouled. What happens?", choices: ["The basket doesn't count", "2 points plus one free throw", "Two free throws only", "Jump ball"], answer: 1, why: "Basket counts, plus one bonus free throw: the and-one." },
          { id: "b2q4", q: "What is 'the paint'?", choices: ["The center circle", "The painted lane under the basket", "The team's logo at half court", "The sideline"], answer: 1, why: "The lane under the hoop is painted a different color, so everyone calls it the paint." },
        ],
        terms: [
          { term: "Paint", def: "The painted lane under the basket. Also called the key or the lane." },
          { term: "Three-pointer", def: "A shot made from behind the three-point arc, worth 3 points." },
          { term: "And-one", def: "A made basket while being fouled: the points count and the shooter gets one free throw." },
          { term: "Free throw", def: "An unguarded shot from the free-throw line, 15 feet from the hoop, worth 1 point." },
        ],
      },
      {
        id: "b3",
        title: "The five positions",
        icon: "🧩",
        blurb: "Guards, wings and bigs.",
        cards: [
          { title: "Numbered 1 to 5", body: "Coaches number the positions. The 1 is the point guard, the 2 is the shooting guard, the 3 is the small forward, the 4 is the power forward and the 5 is the center.", diagram: "positions" },
          { title: "Guards (1 and 2)", body: "Usually the smallest and quickest players. The point guard is like a quarterback: brings the ball up, calls plays, passes. The shooting guard is often a scorer." },
          { title: "Wings and bigs", body: "The 3 is a 'wing': athletic, can shoot and defend. The 4 and 5 are 'bigs': tall players who rebound, set screens and protect the rim on defense." },
          { title: "Positionless basketball", body: "Today the lines are blurry. Lots of bigs shoot threes and lots of forwards run the offense. Commentators often just say guards, wings and bigs." },
        ],
        quiz: [
          { id: "b3q1", q: "Which position usually brings the ball up and runs the offense?", choices: ["Center", "Point guard", "Power forward", "Small forward"], answer: 1, why: "The point guard (the 1) is the on-court organizer." },
          { id: "b3q2", q: "What is a 'big'?", choices: ["A tall player like a power forward or center", "Any player over 30", "The team captain", "A three-point specialist"], answer: 0, why: "Bigs are the 4s and 5s: tall players near the basket." },
          { id: "b3q3", q: "Which number is the center?", choices: ["1", "3", "4", "5"], answer: 3, why: "Center is the 5." },
        ],
        terms: [
          { term: "Point guard", def: "The 1. Brings the ball up, runs plays, sets up teammates." },
          { term: "Wing", def: "A perimeter player, usually the 2 or 3, who plays on the sides of the court." },
          { term: "Big", def: "A tall player (the 4 or 5) who rebounds, screens and protects the rim." },
        ],
      },
      {
        id: "b4",
        title: "Fouls and whistles",
        icon: "🟨",
        blurb: "Why the refs keep stopping the game.",
        cards: [
          { title: "Personal fouls", body: "Illegal contact, like hitting a shooter's arm or pushing, is a foul. Each player can commit 6. On the sixth they 'foul out' and can't play the rest of the game." },
          { title: "When fouls mean free throws", body: "A foul on a shooter gives free throws: 2 on a missed two, 3 on a missed three. After a team commits 5 fouls in a quarter, the other team is 'in the bonus' and shoots free throws on every foul." },
          { title: "Violations (no contact)", body: "Traveling: taking too many steps without dribbling. Double dribble: dribbling, stopping, then dribbling again. Backcourt: going back over half court once you've crossed it. All give the ball to the other team." },
          { title: "Time rules", body: "8 seconds to get past half court. Offensive players can't stand in the paint more than 3 seconds. And of course, 24 seconds to shoot." },
        ],
        quiz: [
          { id: "b4q1", q: "How many personal fouls before an NBA player fouls out?", choices: ["4", "5", "6", "There is no limit"], answer: 2, why: "Six fouls and you're done for the night." },
          { id: "b4q2", q: "A shooter is fouled on a missed three-point shot. How many free throws?", choices: ["1", "2", "3", "None"], answer: 2, why: "Free throws match what the shot was worth: 3." },
          { id: "b4q3", q: "What is traveling?", choices: ["Leaving the court", "Moving your feet too much without dribbling", "Passing to the other team", "Shooting from too far away"], answer: 1, why: "Taking extra steps while holding the ball is a travel." },
          { id: "b4q4", q: "What does 'in the bonus' mean?", choices: ["A team gets free throws on every foul after the other team's 5th foul of the quarter", "A player scored 50", "Overtime", "A team has extra timeouts"], answer: 0, why: "Once a team commits 5 fouls in a quarter, every further foul sends the other team to the line." },
        ],
        terms: [
          { term: "Foul out", def: "Leave the game for good after a sixth personal foul." },
          { term: "Bonus", def: "After 5 team fouls in a quarter, every foul gives the other team free throws." },
          { term: "Traveling", def: "Moving with the ball without dribbling. Turnover." },
          { term: "Turnover", def: "Losing the ball to the other team without a shot: a bad pass, a steal, a violation." },
        ],
      },
      {
        id: "b5",
        title: "How a season works",
        icon: "📅",
        blurb: "From October tip-off to the June Finals.",
        cards: [
          { title: "30 teams, 2 conferences", body: "The NBA has 30 teams split into the Eastern and Western Conferences, 15 each. The regular season runs from October to April and every team plays 82 games." },
          { title: "Play-in and playoffs", body: "The top 6 in each conference go straight to the playoffs. Teams 7 through 10 play a short play-in tournament for the last two spots. Then 16 teams play best-of-seven series: win 4 games to advance." },
          { title: "The Finals", body: "The East champion plays the West champion in the NBA Finals in June. The winner gets the Larry O'Brien Trophy. There's also an in-season tournament, the NBA Cup, played in November and December." },
          { title: "Draft and trades", body: "Every June, teams pick college and international players in a 2-round draft. The worst teams get the best odds at the top picks through a lottery. Teams also trade players and sign free agents in the summer." },
        ],
        quiz: [
          { id: "b5q1", q: "How many regular-season games does each NBA team play?", choices: ["62", "72", "82", "100"], answer: 2, why: "82 games: 41 at home, 41 away." },
          { id: "b5q2", q: "How do you win a playoff series?", choices: ["Win 2 games", "Win 3 games", "Win 4 games", "Score the most total points"], answer: 2, why: "Series are best-of-seven, so first to 4 wins." },
          { id: "b5q3", q: "Which seeds play in the play-in tournament?", choices: ["1–4", "5–8", "7–10", "11–15"], answer: 2, why: "Seeds 7, 8, 9 and 10 in each conference fight for the last two playoff spots." },
        ],
        terms: [
          { term: "Conference", def: "Half of the league: East or West, 15 teams each." },
          { term: "Seed", def: "A team's playoff ranking within its conference, based on record." },
          { term: "Play-in", def: "Mini-tournament for seeds 7–10 to decide the last two playoff spots." },
          { term: "Draft lottery", def: "A drawing that decides which non-playoff teams pick first in the draft." },
        ],
      },
      {
        id: "b6",
        title: "Reading a box score",
        icon: "📊",
        blurb: "PTS, REB, AST and the triple-double.",
        cards: [
          { title: "The main stats", body: "PTS = points. REB = rebounds (grabbing a missed shot). AST = assists (a pass that leads right to a basket). STL = steals. BLK = blocked shots. TO = turnovers." },
          { title: "Percentages", body: "FG% is the share of shots made. 3P% is three-point percentage: around 36% is average in the NBA, 40% is great. FT% is free throws: most good shooters make 80% or more." },
          { title: "Doubles", body: "A double-double is 10 or more in two categories, like 20 points and 12 rebounds. A triple-double is 10+ in three, usually points, rebounds and assists. It's a big deal." },
          { title: "Plus-minus", body: "+/- is how much the team outscored the opponent while that player was on the court. A bench player with +15 had a great stretch even with few points." },
        ],
        quiz: [
          { id: "b6q1", q: "What is an assist?", choices: ["A pass that leads directly to a basket", "Any pass", "A rebound off your own miss", "A blocked shot"], answer: 0, why: "Only the pass that sets up a made basket counts." },
          { id: "b6q2", q: "25 points, 11 rebounds, 10 assists is a…", choices: ["Double-double", "Triple-double", "Hat trick", "Clean sheet"], answer: 1, why: "Double digits in three categories: triple-double." },
          { id: "b6q3", q: "A rebound is…", choices: ["Grabbing the ball after a missed shot", "Getting fouled twice", "Passing backward", "A second overtime"], answer: 0, why: "Any time a shot misses and you grab it, that's a rebound." },
        ],
        terms: [
          { term: "Rebound", def: "Grabbing the ball after a missed shot. Offensive rebounds give your team another try." },
          { term: "Assist", def: "A pass that leads directly to a teammate's basket." },
          { term: "Triple-double", def: "10 or more in three stat categories in one game." },
          { term: "Plus-minus", def: "Point difference for the team while a player was on the court." },
        ],
      },
      {
        id: "b7",
        title: "What to watch on TV",
        icon: "📺",
        blurb: "Simple things to follow so the game makes sense.",
        cards: [
          { title: "Follow the screen, not just the ball", body: "Most plays start when a teammate stands still to block a defender. That's a screen. When you see a big walk up to the ball handler, something is about to happen." },
          { title: "Runs and timeouts", body: "Basketball moves in runs. When one team scores 8 or 10 straight, the other coach usually calls a timeout to stop the momentum and fix things." },
          { title: "Crunch time", body: "The last few minutes are slower: more fouls, timeouts and free throws. Teams that are behind foul on purpose to stop the clock and get the ball back." },
          { title: "Who's hot", body: "Commentators talk about who is 'cooking' or 'in a rhythm'. Watch the shooter who has made three in a row: teammates will keep feeding them." },
        ],
        quiz: [
          { id: "b7q1", q: "Why do losing teams foul on purpose late in games?", choices: ["To stop the clock and get the ball back", "To get a free timeout", "It's required by the rules", "To end the game sooner"], answer: 0, why: "Fouling stops the clock. The other team shoots free throws, and if they miss, you get the ball back with time left." },
          { id: "b7q2", q: "A team just gave up a 10-0 run. What does their coach usually do?", choices: ["Call a timeout", "Forfeit", "Change jerseys", "Challenge the scoreboard"], answer: 0, why: "Timeouts stop momentum and let the coach adjust." },
          { id: "b7q3", q: "A teammate stands still to block a defender's path. What is that?", choices: ["A screen", "A travel", "A foul shot", "A jump ball"], answer: 0, why: "A screen (or pick) is legal as long as the screener is set and still." },
        ],
        terms: [
          { term: "Screen", def: "A teammate standing still to block a defender's path. Also called a pick." },
          { term: "Run", def: "A stretch where one team scores many points in a row." },
          { term: "Crunch time", def: "The final minutes of a close game." },
        ],
      },
    ],
  },
  {
    id: "story",
    title: "The NBA story",
    level: "Teams & history",
    blurb: "Where the game came from, the dynasties, famous franchises, coaches and legends.",
    color: "#ffd166",
    lessons: [
      {
        id: "h1",
        title: "How basketball started",
        icon: "🧺",
        blurb: "Peach baskets to the modern NBA.",
        cards: [
          { title: "Peach baskets", body: "In 1891, a teacher named James Naismith invented basketball at a YMCA school in Springfield, Massachusetts, to keep students active in winter. The first hoops were peach baskets, and someone had to climb up to get the ball out." },
          { title: "The league forms", body: "The Basketball Association of America started in 1946. In 1949 it merged with the older National Basketball League and became the NBA." },
          { title: "Two rules that changed everything", body: "In 1954 the NBA added the 24-second shot clock, because teams were stalling with leads. In 1979 the NBA added the three-point line, borrowed from the rival ABA." },
          { title: "The ABA merger", body: "The ABA was a flashy rival league with a red, white and blue ball. In 1976 four of its teams joined the NBA: the Nuggets, Pacers, Nets and Spurs." },
        ],
        quiz: [
          { id: "h1q1", q: "What were the first basketball hoops?", choices: ["Metal rings", "Peach baskets", "Buckets of sand", "Fishing nets"], answer: 1, why: "Naismith nailed peach baskets to a balcony in 1891." },
          { id: "h1q2", q: "When did the NBA add the three-point line?", choices: ["1946", "1954", "1979", "1999"], answer: 2, why: "The 1979–80 season. The ABA had it first." },
          { id: "h1q3", q: "Which team came to the NBA from the ABA?", choices: ["Boston Celtics", "San Antonio Spurs", "Los Angeles Lakers", "New York Knicks"], answer: 1, why: "The Spurs, Nuggets, Pacers and Nets joined in the 1976 merger." },
        ],
        terms: [
          { term: "James Naismith", def: "Invented basketball in 1891 in Springfield, Massachusetts." },
          { term: "ABA", def: "American Basketball Association, a rival league (1967–76) known for the three-pointer and the dunk contest." },
        ],
      },
      {
        id: "h2",
        title: "The great dynasties",
        icon: "👑",
        blurb: "Teams that won again and again.",
        cards: [
          { title: "Russell's Celtics", body: "Led by center Bill Russell and coach Red Auerbach, the Boston Celtics won 11 titles in 13 seasons from 1957 to 1969. No dynasty has come close since." },
          { title: "Magic vs. Bird", body: "In the 1980s, Magic Johnson's fast-breaking 'Showtime' Lakers and Larry Bird's Celtics met in three Finals. Their rivalry made the NBA a TV hit." },
          { title: "Jordan's Bulls", body: "Michael Jordan's Chicago Bulls won 6 titles in 8 years: three in a row from 1991 to 1993 and three more from 1996 to 1998, winning the Finals every time they got there." },
          { title: "Spurs and Warriors", body: "Tim Duncan's San Antonio Spurs won 5 titles from 1999 to 2014. Stephen Curry's Golden State Warriors won 4 between 2015 and 2022 and made the three-pointer the center of the game." },
        ],
        quiz: [
          { id: "h2q1", q: "How many titles did Bill Russell's Celtics win from 1957 to 1969?", choices: ["5", "8", "11", "13"], answer: 2, why: "11 championships in 13 seasons." },
          { id: "h2q2", q: "Which team won 6 titles with Michael Jordan?", choices: ["Chicago Bulls", "Washington Wizards", "Detroit Pistons", "Los Angeles Lakers"], answer: 0, why: "The Bulls won in 1991–93 and 1996–98." },
          { id: "h2q3", q: "'Showtime' was the nickname for which team's style?", choices: ["The 1980s Lakers", "The 1990s Knicks", "The 2010s Spurs", "The 1960s Celtics"], answer: 0, why: "Magic Johnson's fast-break Lakers were 'Showtime'." },
        ],
        terms: [
          { term: "Dynasty", def: "A team that wins several championships over a short span." },
          { term: "Three-peat", def: "Winning three championships in a row." },
          { term: "Showtime", def: "The 1980s Lakers' flashy fast-break style led by Magic Johnson." },
        ],
      },
      {
        id: "h3",
        title: "Famous franchises",
        icon: "🏟️",
        blurb: "Banners, moves and odd names.",
        cards: [
          { title: "The title leaders", body: "Through the 2026 Finals, the Boston Celtics have the most championships (18), then the Los Angeles Lakers (17). The Golden State Warriors have 7 and the Chicago Bulls 6. The Celtics-Lakers rivalry is the league's oldest." },
          { title: "Why the names are weird", body: "Teams move and keep their names. The Lakers started in Minneapolis (Minnesota is 'the land of 10,000 lakes'). The Jazz started in New Orleans, the home of jazz, before moving to Utah." },
          { title: "Teams that moved", body: "The Oklahoma City Thunder used to be the Seattle SuperSonics (until 2008). The Memphis Grizzlies started in Vancouver. The Sacramento Kings started out as the Rochester Royals." },
          { title: "Recent champions", body: "The Thunder won their first title in Oklahoma City in 2025. In 2026 the New York Knicks beat the Spurs for their first championship since 1973." },
        ],
        quiz: [
          { id: "h3q1", q: "Which franchise has the most NBA titles through 2026?", choices: ["Lakers", "Celtics", "Bulls", "Warriors"], answer: 1, why: "Boston has 18, one more than the Lakers' 17." },
          { id: "h3q2", q: "Why are the Lakers called the Lakers?", choices: ["They started in Minneapolis, Minnesota", "LA has many lakes", "Their first owner sold boats", "It was a fan vote"], answer: 0, why: "Minnesota is the land of 10,000 lakes. The name moved to LA in 1960." },
          { id: "h3q3", q: "The Oklahoma City Thunder used to be…", choices: ["The Seattle SuperSonics", "The Vancouver Grizzlies", "The New Jersey Nets", "The Charlotte Bobcats"], answer: 0, why: "The SuperSonics moved to Oklahoma City in 2008." },
          { id: "h3q4", q: "Who won the 2026 NBA title?", choices: ["New York Knicks", "Boston Celtics", "Denver Nuggets", "Oklahoma City Thunder"], answer: 0, why: "The Knicks beat the Spurs, their first title since 1973." },
        ],
        terms: [
          { term: "Franchise", def: "A team as a business. It can move cities and change names." },
          { term: "Banner", def: "A championship flag hung in the arena rafters." },
        ],
      },
      {
        id: "h4",
        title: "Legendary coaches",
        icon: "📋",
        blurb: "The people with the clipboards.",
        cards: [
          { title: "What a coach does", body: "The head coach picks who plays, designs the offense and defense, calls timeouts and makes adjustments during the game and between playoff games. Assistant coaches scout opponents and develop players." },
          { title: "Red Auerbach and Phil Jackson", body: "Red Auerbach coached the Celtics to 9 titles and lit a 'victory cigar' when a win was sealed. Phil Jackson won 11 as a coach, 6 with the Bulls and 5 with the Lakers, using the 'triangle offense'." },
          { title: "Gregg Popovich", body: "Pop coached the Spurs for 29 seasons, won 5 titles and has the most regular-season wins of any NBA coach. He was known for resting stars and for very short in-game interviews." },
          { title: "Modern masterminds", body: "Steve Kerr won 4 titles with the Warriors using constant movement and passing. Erik Spoelstra won 2 with the Heat. Pat Riley coached Showtime and later built the Heat's front office." },
        ],
        quiz: [
          { id: "h4q1", q: "Which coach won 11 NBA titles?", choices: ["Red Auerbach", "Phil Jackson", "Gregg Popovich", "Pat Riley"], answer: 1, why: "Phil Jackson: 6 with Chicago and 5 with LA." },
          { id: "h4q2", q: "Who lit a 'victory cigar'?", choices: ["Red Auerbach", "Steve Kerr", "Erik Spoelstra", "Doc Rivers"], answer: 0, why: "Auerbach's cigar meant the game was over." },
          { id: "h4q3", q: "Which coach has the most regular-season wins in NBA history?", choices: ["Phil Jackson", "Gregg Popovich", "Pat Riley", "Red Auerbach"], answer: 1, why: "Popovich passed Don Nelson for the record in 2022." },
        ],
        terms: [
          { term: "Triangle offense", def: "Phil Jackson's spacing-and-reads system run by the 1990s Bulls and 2000s Lakers." },
          { term: "Adjustment", def: "A change a coach makes to counter what the opponent is doing." },
        ],
      },
      {
        id: "h5",
        title: "Legends and records",
        icon: "🏆",
        blurb: "Names every fan knows.",
        cards: [
          { title: "Scoring legends", body: "Wilt Chamberlain scored 100 points in one game in 1962, still the record. Kareem Abdul-Jabbar held the all-time scoring record for almost 39 years with his 'skyhook', until LeBron James passed him in 2023." },
          { title: "Winners", body: "Bill Russell won 11 championships as a player, the most ever. Michael Jordan won 6 and was Finals MVP every time. Many people call Jordan or LeBron the GOAT: greatest of all time." },
          { title: "The shooting revolution", body: "Stephen Curry passed Ray Allen in 2021 to become the all-time leader in made three-pointers, and he changed how every team plays." },
          { title: "The big awards", body: "MVP (Most Valuable Player), Rookie of the Year, Defensive Player of the Year, Sixth Man of the Year (best bench player) and Finals MVP, which is named after Bill Russell." },
        ],
        quiz: [
          { id: "h5q1", q: "Who scored 100 points in a single NBA game?", choices: ["Michael Jordan", "Kobe Bryant", "Wilt Chamberlain", "Shaquille O'Neal"], answer: 2, why: "Wilt Chamberlain, March 2, 1962." },
          { id: "h5q2", q: "Who passed Kareem Abdul-Jabbar for the all-time scoring record in 2023?", choices: ["LeBron James", "Kevin Durant", "Stephen Curry", "Kobe Bryant"], answer: 0, why: "LeBron passed him on February 7, 2023." },
          { id: "h5q3", q: "The Sixth Man of the Year award goes to…", choices: ["The best bench player", "The sixth pick in the draft", "The best defender", "The best coach"], answer: 0, why: "The 'sixth man' is the first player off the bench." },
        ],
        terms: [
          { term: "GOAT", def: "Greatest of all time." },
          { term: "Sixth man", def: "The first player off the bench, often a key scorer." },
          { term: "Skyhook", def: "Kareem Abdul-Jabbar's almost unblockable one-handed hook shot." },
        ],
      },
      {
        id: "h6",
        title: "How the game changed",
        icon: "📈",
        blurb: "From back-to-the-basket bigs to threes everywhere.",
        cards: [
          { title: "Inside out", body: "For decades, offense ran through a big man posting up near the basket. The 1990s were slow and physical, and defenders could keep a hand on the ball handler." },
          { title: "Freedom of movement", body: "In 2004 the NBA cracked down on hand-checking (keeping a hand on a dribbler). Quick guards could get to the basket more easily, and offense opened up." },
          { title: "The math of three", body: "Teams realized a 36% three-pointer is worth more on average than a 50% long two. Analytics pushed teams to shoot threes and layups and skip the mid-range." },
          { title: "Pace and space", body: "Modern offenses spread 4 or 5 shooters around the arc, which opens driving lanes. Bigs who can shoot and guards who can pass make 'positionless' lineups possible." },
        ],
        quiz: [
          { id: "h6q1", q: "Why did teams start shooting so many threes?", choices: ["The math: threes score more per shot on average", "The hoop got bigger", "Dunks were banned", "The ball got lighter"], answer: 0, why: "A decent three-point percentage produces more points per shot than long twos." },
          { id: "h6q2", q: "What is hand-checking?", choices: ["Keeping a hand on the ball handler while defending", "Checking your shooting form", "A referee signal", "A type of handshake"], answer: 0, why: "The 2004 crackdown on hand-checking helped quick guards." },
          { id: "h6q3", q: "'Pace and space' means…", choices: ["Play fast and spread shooters around the arc", "Slow down and post up", "Always play zone", "Use two centers"], answer: 0, why: "Spacing with shooters opens lanes; pace creates easy baskets." },
        ],
        terms: [
          { term: "Post up", def: "A player near the basket with his back to his defender, asking for the ball." },
          { term: "Mid-range", def: "Jump shots inside the arc but outside the paint." },
          { term: "Spacing", def: "Keeping players spread out so defenders can't help each other easily." },
        ],
      },
    ],
  },
  {
    id: "schemes",
    title: "Plays and schemes",
    level: "Advanced",
    blurb: "Screens, cuts, coverages and sets, with animated diagrams you can step through.",
    color: "#ff7a7a",
    lessons: [
      {
        id: "a1",
        title: "The pick-and-roll",
        icon: "🔁",
        blurb: "The most common play in basketball.",
        cards: [
          { title: "Why it works", body: "Two offensive players attack two defenders at once. The screen forces the defense to make a choice, and any hesitation leaves someone open." },
          { title: "Watch it", body: "Step through the diagram. Orange circles are the offense, X's are defenders.", diagram: "pnr" },
          { title: "The ball handler's reads", body: "If the big's defender sags back, pull up for a jumper. If both defenders chase the ball, pass to the rolling big. If help comes from the corner, kick it to the open shooter there." },
          { title: "Setting a legal screen", body: "The screener has to be still when contact happens. A screener who leans or sticks a leg out gets called for a moving screen, an offensive foul." },
        ],
        quiz: [
          { id: "a1q1", q: "In a pick-and-roll, who 'rolls'?", choices: ["The screener, toward the rim", "The ball handler, backward", "The defender", "The corner shooter"], answer: 0, why: "After screening, the big dives (rolls) to the basket." },
          { id: "a1q2", q: "The big's defender sags far back. What's the ball handler's best read?", choices: ["Pull-up jumper", "Pass back to half court", "Call timeout", "Post up"], answer: 0, why: "A sagging defender gives up the pull-up shot." },
          { id: "a1q3", q: "What's a moving screen?", choices: ["An illegal screen where the screener isn't set", "A screen set on the run on purpose", "A defensive switch", "A replay review"], answer: 0, why: "Screeners must be stationary at contact. Otherwise it's an offensive foul." },
        ],
        terms: [
          { term: "Pick-and-roll", def: "A screen for the ball handler followed by the screener rolling to the rim." },
          { term: "Roll", def: "The screener's dive to the basket after setting a pick." },
          { term: "Moving screen", def: "An illegal screen where the screener moves into the defender. Offensive foul." },
        ],
      },
      {
        id: "a2",
        title: "Pops and handoffs",
        icon: "🤝",
        blurb: "Variations that punish the defense.",
        cards: [
          { title: "Pick-and-pop", body: "Same screen, but the screener steps out to the three-point line instead of rolling. Great when the big can shoot.", diagram: "pop" },
          { title: "Dribble handoff (DHO)", body: "The big dribbles at a guard and hands him the ball, screening his defender in the same motion.", diagram: "dho" },
          { title: "Short roll", body: "Sometimes the roller catches the ball just past the free-throw line in the middle of a scrambling defense, then passes to an open shooter. Smart passing bigs make this deadly." },
        ],
        quiz: [
          { id: "a2q1", q: "In a pick-and-pop, the screener…", choices: ["Steps out for a jump shot", "Rolls to the rim", "Sets a second screen", "Leaves the court"], answer: 0, why: "'Pop' means drifting out to shoot." },
          { id: "a2q2", q: "A dribble handoff is basically…", choices: ["A pick-and-roll that starts with a handoff", "A jump ball", "A zone defense", "A free throw drill"], answer: 0, why: "The handoff turns the big into a screener for the guard." },
          { id: "a2q3", q: "Why do teams want bigs who can shoot?", choices: ["Their defenders must follow them out, opening the paint", "Shooting bigs get extra points", "It's required in the playoffs", "They don't need to rebound"], answer: 0, why: "A shooting big drags his defender away from the rim, which opens driving lanes." },
        ],
        terms: [
          { term: "Pick-and-pop", def: "A screen where the screener steps out to shoot instead of rolling." },
          { term: "DHO", def: "Dribble handoff: handing the ball to a teammate while screening his defender." },
          { term: "Short roll", def: "The roller catches the ball around the free-throw line and makes a play." },
        ],
      },
      {
        id: "a3",
        title: "Cutting",
        icon: "✂️",
        blurb: "Moving without the ball.",
        cards: [
          { title: "Give-and-go", body: "Pass, then sprint to the basket for the return pass. The oldest play in the book.", diagram: "giveAndGo" },
          { title: "Backdoor cut", body: "When a defender overplays the pass, cut behind them to the rim.", diagram: "backdoor" },
          { title: "Why cutting matters", body: "Defenders love to watch the ball. Every time they turn their heads, a smart cutter gets an easy layup. Teams like the 2014 Spurs and the Warriors were famous for it." },
        ],
        quiz: [
          { id: "a3q1", q: "A defender is denying the pass by standing in the passing lane. Best counter?", choices: ["Backdoor cut", "Stand still", "Call for a post-up", "Take a step back"], answer: 0, why: "If they're between you and the ball, cut behind them." },
          { id: "a3q2", q: "In a give-and-go, after passing you…", choices: ["Cut to the basket for a return pass", "Stand and watch", "Set a screen for the passer", "Run back on defense"], answer: 0, why: "Give the ball, go to the rim, get it back." },
          { id: "a3q3", q: "Why do cuts work so often?", choices: ["Defenders turn their heads to watch the ball", "Refs don't call them", "Cutters are always taller", "They're worth extra points"], answer: 0, why: "Ball-watching defenders lose track of their man." },
        ],
        terms: [
          { term: "Give-and-go", def: "Pass, cut to the basket, get the ball right back." },
          { term: "Backdoor", def: "A cut behind an overplaying defender toward the rim." },
          { term: "Deny", def: "Defending by standing in the passing lane to keep your man from catching." },
        ],
      },
      {
        id: "a4",
        title: "Off-ball screens",
        icon: "🧱",
        blurb: "Freeing up shooters.",
        cards: [
          { title: "Down screen", body: "A screener runs toward the baseline and sets a pick for a teammate near the basket, who comes up to catch. Read how the defender chases.", diagram: "curl" },
          { title: "The shooter's reads", body: "Defender trailing behind: curl tight toward the rim. Defender cutting under the screen: pop out for a jumper. Defender jumping over the top: cut backdoor." },
          { title: "Other screens", body: "A flare screen pushes a shooter away from the ball toward the sideline. A pin-down is a down screen near the baseline. 'Floppy' sets give a shooter screens on both sides to choose from." },
        ],
        quiz: [
          { id: "a4q1", q: "The shooter's defender trails right behind him around a down screen. The shooter should…", choices: ["Curl tight toward the basket", "Stop and wait", "Pop out to the corner", "Ask for a timeout"], answer: 0, why: "A trailing defender can't stop a tight curl." },
          { id: "a4q2", q: "The defender goes under the screen. The shooter should…", choices: ["Pop out for an open jumper", "Curl to the rim", "Post up", "Set a screen"], answer: 0, why: "Going under leaves space behind the screen: shoot." },
          { id: "a4q3", q: "A flare screen moves the shooter…", choices: ["Away from the ball toward the sideline", "Toward the ball", "Into the paint", "Back on defense"], answer: 0, why: "Flares open space away from the ball." },
        ],
        terms: [
          { term: "Down screen", def: "A screen set toward the baseline to free a player coming up." },
          { term: "Curl", def: "Running tight around a screen toward the middle or rim." },
          { term: "Flare screen", def: "A screen that frees a shooter moving away from the ball." },
        ],
      },
      {
        id: "a5",
        title: "Defending the pick-and-roll",
        icon: "🛡️",
        blurb: "Drop, switch, hedge, blitz.",
        cards: [
          { title: "The coverages", body: "Step through the three common choices.", diagram: "coverage" },
          { title: "Trade-offs", body: "Drop protects the rim but gives up pull-up jumpers. Switching keeps everyone covered but creates mismatches. A blitz forces the ball out but leaves a 4-on-3 behind it." },
          { title: "Hedge and ice", body: "A hedge (or 'show') is a short jump by the big to slow the ball handler before recovering. 'Ice' means forcing the ball handler away from the screen toward the sideline." },
          { title: "Tagging the roller", body: "When the big's defender is busy with the ball, a defender from the weak side steps in to 'tag' the roller so he can't catch a lob. That leaves a shooter open, and the chain of help begins." },
        ],
        quiz: [
          { id: "a5q1", q: "In a 'drop' coverage, the big's defender…", choices: ["Sinks back toward the rim", "Traps the ball handler", "Switches onto the guard", "Leaves the court"], answer: 0, why: "Drop means staying back to protect the paint." },
          { id: "a5q2", q: "What's the main risk of switching every screen?", choices: ["Mismatches, like a big guarding a quick guard", "It's illegal in the NBA", "Nobody guards the ball", "It uses a timeout"], answer: 0, why: "Switching is safe on paper, but it creates size and speed mismatches." },
          { id: "a5q3", q: "A blitz (trap) on the ball handler leaves…", choices: ["The offense playing 4-on-3 behind it", "Nothing open", "A free throw", "The shot clock reset"], answer: 0, why: "Two defenders on the ball means the other three are guarding four." },
        ],
        terms: [
          { term: "Drop coverage", def: "The screener's defender stays back near the rim." },
          { term: "Switch", def: "Defenders swap the players they're guarding." },
          { term: "Blitz", def: "Two defenders trap the ball handler. Also called a trap." },
          { term: "Mismatch", def: "A matchup where one side has a big size or speed edge." },
        ],
      },
      {
        id: "a6",
        title: "Zone and help defense",
        icon: "🧠",
        blurb: "Guarding areas, not people.",
        cards: [
          { title: "Man vs. zone", body: "In man-to-man, each defender follows one player. In a zone, each defender guards an area. NBA zones are limited by the defensive 3-second rule, which stops a defender from camping in the paint." },
          { title: "The 2-3 zone", body: "Two defenders up top, three across the back.", diagram: "zone23" },
          { title: "Help and closeouts", body: "When a teammate gets beat, a 'help' defender steps over to stop the drive. Then everyone rotates. The defender running back out to a shooter has to 'close out' with short, choppy steps." },
          { title: "Beating a zone", body: "Pass quickly, get the ball to the middle of the zone (the high post), and shoot over it. Zones hate ball movement." },
        ],
        quiz: [
          { id: "a6q1", q: "In a zone defense, each defender guards…", choices: ["An area of the court", "The best scorer", "Whoever is closest to the ball", "Their own position number"], answer: 0, why: "Zones assign areas, not players." },
          { id: "a6q2", q: "A good way to attack a 2-3 zone is…", choices: ["Get the ball to the high post in the middle", "Dribble the shot clock down", "Only shoot free throws", "Stand in the corners"], answer: 0, why: "A catch in the middle of the zone forces two defenders to react." },
          { id: "a6q3", q: "What is a closeout?", choices: ["Running back out to contest a shooter", "The end of a game", "A team leaving the arena", "Closing the lane with two defenders"], answer: 0, why: "Closeouts are sprints back out to shooters, under control." },
        ],
        terms: [
          { term: "Zone defense", def: "Each defender guards an area instead of a person." },
          { term: "Help defense", def: "Leaving your man to stop a teammate's man from scoring." },
          { term: "Closeout", def: "Running back out to contest a shooter after helping." },
          { term: "High post", def: "The area around the free-throw line." },
        ],
      },
      {
        id: "a7",
        title: "Sets and transition",
        icon: "🏃",
        blurb: "Horns, fast breaks and early offense.",
        cards: [
          { title: "Horns", body: "One of the most popular half-court sets in the world.", diagram: "horns" },
          { title: "Fast break", body: "The best offense is often before the defense is ready.", diagram: "fastbreak" },
          { title: "Spain pick-and-roll", body: "A pick-and-roll where a third player sets a back screen on the roller's defender. It's named after the Spanish national team, which made it famous." },
          { title: "ATO", body: "An 'after timeout' play is a set designed during a timeout. Coaches are often judged by their ATOs in close games." },
        ],
        quiz: [
          { id: "a7q1", q: "In a Horns set, where do the two bigs start?", choices: ["At the elbows", "In the corners", "Under the basket", "At half court"], answer: 0, why: "The bigs stand at the elbows like horns." },
          { id: "a7q2", q: "In a 3-on-1 fast break, the ball handler should…", choices: ["Make the defender commit, then pass to the open runner", "Always shoot", "Stop and wait for teammates", "Dribble to the corner"], answer: 0, why: "Force the lone defender to choose, then hit the open man." },
          { id: "a7q3", q: "What's added in a 'Spain' pick-and-roll?", choices: ["A back screen on the roller's defender", "A second ball", "A zone defense", "A timeout"], answer: 0, why: "A third player screens the screener's defender, freeing the roll." },
        ],
        terms: [
          { term: "Horns", def: "A set with two bigs at the elbows and shooters in the corners." },
          { term: "Transition", def: "Attacking before the defense gets set, like a fast break." },
          { term: "ATO", def: "After-timeout play, drawn up during a timeout." },
          { term: "Elbow", def: "Where the free-throw line meets the side of the lane." },
        ],
      },
    ],
  },
];

export const ALL_LESSONS = TRACKS.flatMap((t) => t.lessons.map((l) => ({ ...l, track: t })));

export function lessonById(id: string) {
  return ALL_LESSONS.find((l) => l.id === id);
}

export const ALL_QUESTIONS = ALL_LESSONS.flatMap((l) => l.quiz.map((q) => ({ ...q, lesson: l.id })));
