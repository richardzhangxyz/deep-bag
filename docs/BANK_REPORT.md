# Deep Bag question bank report

Data version **2026.1**, generated 2026-12-22T19:26:14+00:00. Coverage: **1993–94 through 2025–26**.

Sources:
- [hoopR-nba-data (SportsDataverse)](https://github.com/sportsdataverse/hoopR-nba-data) (CC BY 4.0): box scores, player bio, draft, college, height
- [English Wikipedia](https://en.wikipedia.org/wiki/List_of_NBA_All-Stars) (CC BY-SA 4.0 (facts extracted)): All-Star, All-Defensive, All-Rookie selections
- [nba_api static player list](https://github.com/swar/nba_api) (MIT): historical name directory for ambiguity and coverage messages

Playable prompts (2-player room): 103. Families: 9.
- Room of 2: 103 playable prompts (needs pool ≥ 18, recognizable ≥ 4)
- Room of 3: 98 playable prompts (needs pool ≥ 18, recognizable ≥ 6)
- Room of 4: 93 playable prompts (needs pool ≥ 18, recognizable ≥ 8)
- Room of 5: 87 playable prompts (needs pool ≥ 20, recognizable ≥ 10)
- Room of 6: 80 playable prompts (needs pool ≥ 24, recognizable ≥ 12)
- Room of 7: 78 playable prompts (needs pool ≥ 28, recognizable ≥ 14)
- Room of 8: 74 playable prompts (needs pool ≥ 32, recognizable ≥ 16)

Recognizable = All-Star, or 15,000+ covered regular-season minutes, or top-15% prominence (documented proxy; see docs/DATA.md).

## Spot checks

All spot checks passed.

## Prompts

| id | family | prompt | pool | recognizable | room sizes | exclusion |
|---|---|---|---|---|---|---|
| pts40 | Big nights | Name someone who scored 40+ points in a regular-season game. | 319 | 250 | 2–8 |  |
| reb20 | Big nights | Name someone who grabbed 20+ rebounds in a regular-season game. | 236 | 146 | 2–8 |  |
| threes8 | Big nights | Name someone who made 8+ threes in a regular-season game. | 274 | 158 | 2–8 |  |
| ast15 | Big nights | Name someone who dished 15+ assists in a regular-season game. | 193 | 130 | 2–8 |  |
| blk7 | Big nights | Name someone who blocked 7+ shots in a regular-season game. | 155 | 89 | 2–8 |  |
| pts50 | Big nights | Name someone who scored 50+ points in a regular-season game. | 111 | 102 | 2–8 |  |
| stl6 | Big nights | Name someone who had 6+ steals in a regular-season game. | 432 | 252 | 2–8 |  |
| bench30 | Big nights | Name someone who scored 30+ off the bench in a regular-season game. | 346 | 164 | 2–8 |  |
| twenty20 | Big nights | Name someone who had a 20-point, 20-rebound game. | 157 | 117 | 2–8 |  |
| tripdub | Big nights | Name someone who recorded a triple-double in a regular-season game. | 304 | 222 | 2–8 |  |
| ppg20 | Season milestones | Name someone who averaged 20+ points in a season. | 208 | 191 | 2–8 |  |
| rpg10 | Season milestones | Name someone who averaged 10+ rebounds in a season. | 106 | 92 | 2–8 |  |
| apg8 | Season milestones | Name someone who averaged 8+ assists in a season. | 53 | 49 | 2–8 |  |
| threes150 | Season milestones | Name someone who made 150+ threes in a season. | 268 | 176 | 2–8 |  |
| ppg25 | Season milestones | Name someone who averaged 25+ points in a season. | 65 | 65 | 2–8 |  |
| apg10 | Season milestones | Name someone who averaged 10+ assists in a season. | 17 | 16 | none | too few names for larger rooms |
| spg2 | Season milestones | Name someone who averaged 2+ steals in a season. | 61 | 54 | 2–8 |  |
| bpg2 | Season milestones | Name someone who averaged 2.5+ blocks in a season. | 32 | 27 | 2–8 |  |
| pts2000 | Season milestones | Name someone who scored 2,000+ points in a season. | 45 | 45 | 2–8 |  |
| gs82 | Season milestones | Name someone who started all 82 games in a season. | 181 | 155 | 2–8 |  |
| tm_lebron | Teammates | Name a regular-season teammate of LeBron James. | 247 | 83 | 2–8 |  |
| tm_curry | Teammates | Name a regular-season teammate of Steph Curry. | 147 | 38 | 2–8 |  |
| tm_durant | Teammates | Name a regular-season teammate of Kevin Durant. | 189 | 68 | 2–8 |  |
| tm_shaq | Teammates | Name a regular-season teammate of Shaquille O'Neal. | 164 | 61 | 2–8 |  |
| tm_kobe | Teammates | Name a regular-season teammate of Kobe Bryant. | 131 | 51 | 2–8 |  |
| tm_duncan | Teammates | Name a regular-season teammate of Tim Duncan. | 137 | 43 | 2–8 |  |
| tm_dirk | Teammates | Name a regular-season teammate of Dirk Nowitzki. | 198 | 73 | 2–8 |  |
| tm_harden | Teammates | Name a regular-season teammate of James Harden. | 221 | 59 | 2–8 |  |
| tm_cp3 | Teammates | Name a regular-season teammate of Chris Paul. | 247 | 76 | 2–8 |  |
| tm_antetokounmpo | Teammates | Name a regular-season teammate of Giannis Antetokounmpo. | 142 | 38 | 2–8 |  |
| tm_jokic | Teammates | Name a regular-season teammate of Nikola Jokic. | 100 | 31 | 2–8 |  |
| tm_leonard | Teammates | Name a regular-season teammate of Kawhi Leonard. | 140 | 53 | 2–8 |  |
| tm_westbrook | Teammates | Name a regular-season teammate of Russell Westbrook. | 207 | 66 | 2–8 |  |
| tm_garnett | Teammates | Name a regular-season teammate of Kevin Garnett. | 185 | 55 | 2–8 |  |
| tm_wade | Teammates | Name a regular-season teammate of Dwyane Wade. | 150 | 65 | 2–8 |  |
| tm_anthony | Teammates | Name a regular-season teammate of Carmelo Anthony. | 197 | 71 | 2–8 |  |
| tm_lillard | Teammates | Name a regular-season teammate of Damian Lillard. | 122 | 31 | 2–8 |  |
| tm_iverson | Teammates | Name a regular-season teammate of Allen Iverson. | 154 | 58 | 2–8 |  |
| tm_pierce | Teammates | Name a regular-season teammate of Paul Pierce. | 179 | 63 | 2–8 |  |
| tm_nash | Teammates | Name a regular-season teammate of Steve Nash. | 175 | 60 | 2–8 |  |
| tm_doncic | Teammates | Name a regular-season teammate of Luka Doncic. | 98 | 22 | 2–8 |  |
| tm_davis | Teammates | Name a regular-season teammate of Anthony Davis. | 179 | 47 | 2–8 |  |
| tm_carter | Teammates | Name a regular-season teammate of Vince Carter. | 261 | 81 | 2–8 |  |
| draft_r2 | Draft stories | Name a second-round pick who played in the NBA. | 867 | 81 | 2–8 |  |
| draft_undrafted_start | Draft stories | Name an undrafted player who started an NBA game. | 474 | 19 | 2–8 |  |
| draft_late_allstar | Draft stories | Name a player drafted outside the lottery who became an All-Star. | 83 | 83 | 2–8 |  |
| draft_top5_3fr | Draft stories | Name a top-five pick who played for three or more franchises. | 145 | 98 | 2–8 |  |
| draft_no1 | Draft stories | Name a No. 1 overall draft pick. | 45 | 37 | 2–8 |  |
| po_30 | Playoffs | Name someone who scored 30+ in a playoff game. | 246 | 202 | 2–8 |  |
| po_game7 | Playoffs | Name someone who played in a playoff Game 7. | 873 | 397 | 2–8 |  |
| po_title | Playoffs | Name someone who won an NBA title. | 301 | 151 | 2–8 |  |
| po_finals_2fr | Playoffs | Name someone who played in the NBA Finals for two different franchises. | 65 | 44 | 2–8 |  |
| po_finals | Playoffs | Name someone who played in the NBA Finals. | 484 | 234 | 2–8 |  |
| hon_allstar | Honors | Name an NBA All-Star. | 257 | 257 | 2–8 |  |
| hon_allstar_once | Honors | Name someone who made exactly one All-Star team. | 85 | 85 | 2–8 |  |
| hon_alldef | Honors | Name someone who made an All-Defensive team. | 123 | 100 | 2–8 |  |
| hon_allrookie | Honors | Name someone who made an All-Rookie team. | 406 | 232 | 2–8 |  |
| jr_5fr | Journeys | Name someone who played for five or more franchises. | 638 | 252 | 2–8 |  |
| jr_knicks_mavs | Journeys | Name someone who played for both the Knicks and the Mavericks. | 45 | 21 | 2–8 |  |
| jr_lakers_celtics | Journeys | Name someone who played for both the Lakers and the Celtics. | 25 | 13 | 2–6 | too few names for larger rooms |
| jr_heat_cavs | Journeys | Name someone who played for both the Heat and the Cavaliers. | 41 | 20 | 2–8 |  |
| jr_bulls_warriors | Journeys | Name someone who played for both the Bulls and the Warriors. | 32 | 11 | 2–5 | too few recognizable names for larger rooms |
| jr_spurs_rockets | Journeys | Name someone who played for both the Spurs and the Rockets. | 32 | 10 | 2–5 | too few recognizable names for larger rooms |
| jr_suns_lakers | Journeys | Name someone who played for both the Suns and the Lakers. | 41 | 14 | 2–7 | too few recognizable names for larger rooms |
| jr_nets_knicks | Journeys | Name someone who played for both the Nets and the Knicks. | 39 | 14 | 2–7 | too few recognizable names for larger rooms |
| jr_clippers_lakers | Journeys | Name someone who played for both the Clippers and the Lakers. | 43 | 21 | 2–8 |  |
| jr_pistons_bulls | Journeys | Name someone who played for both the Pistons and the Bulls. | 27 | 11 | 2–5 | too few names for larger rooms |
| jr_thunder_rockets | Journeys | Name someone who played for both the Thunder (or SuperSonics) and the Rockets. | 33 | 16 | 2–8 |  |
| jr_raptors_nuggets | Journeys | Name someone who played for both the Raptors and the Nuggets. | 32 | 11 | 2–5 | too few recognizable names for larger rooms |
| jr_return | Journeys | Name someone who left a team and later returned to it. | 374 | 155 | 2–8 |  |
| col_kentucky | Basketball roots | Name an NBA player who played college ball at Kentucky. | 89 | 21 | 2–8 |  |
| col_duke | Basketball roots | Name an NBA player who played college ball at Duke. | 83 | 20 | 2–8 |  |
| col_northcarolin | Basketball roots | Name an NBA player who played college ball at North Carolina. | 61 | 17 | 2–8 |  |
| col_kansas | Basketball roots | Name an NBA player who played college ball at Kansas. | 55 | 11 | 2–5 | too few recognizable names for larger rooms |
| col_ucla | Basketball roots | Name an NBA player who played college ball at UCLA. | 59 | 14 | 2–7 | too few recognizable names for larger rooms |
| col_arizona | Basketball roots | Name an NBA player who played college ball at Arizona. | 59 | 12 | 2–6 | too few recognizable names for larger rooms |
| col_michiganstat | Basketball roots | Name an NBA player who played college ball at Michigan State. | 36 | 11 | 2–5 | too few recognizable names for larger rooms |
| col_villanova | Basketball roots | Name an NBA player who played college ball at Villanova. | 29 | 7 | 2–3 | too few names for larger rooms |
| col_gonzaga | Basketball roots | Name an NBA player who played college ball at Gonzaga. | 32 | 4 | 2–2 | too few recognizable names for larger rooms |
| col_texas | Basketball roots | Name an NBA player who played college ball at Texas. | 32 | 9 | 2–4 | too few recognizable names for larger rooms |
| col_michigan | Basketball roots | Name an NBA player who played college ball at Michigan. | 44 | 7 | 2–3 | too few recognizable names for larger rooms |
| col_georgetown | Basketball roots | Name an NBA player who played college ball at Georgetown. | 29 | 8 | 2–4 | too few names for larger rooms |
| col_uconn | Basketball roots | Name an NBA player who played college ball at UConn. | 41 | 10 | 2–5 | too few recognizable names for larger rooms |
| col_syracuse | Basketball roots | Name an NBA player who played college ball at Syracuse. | 38 | 3 | none | too few recognizable names for larger rooms |
| col_wakeforest | Basketball roots | Name an NBA player who played college ball at Wake Forest. | 22 | 9 | 2–4 | too few names for larger rooms |
| col_florida | Basketball roots | Name an NBA player who played college ball at Florida. | 35 | 9 | 2–4 | too few recognizable names for larger rooms |
| col_indiana | Basketball roots | Name an NBA player who played college ball at Indiana. | 27 | 5 | 2–2 | too few names for larger rooms |
| col_ohiostate | Basketball roots | Name an NBA player who played college ball at Ohio State. | 24 | 5 | 2–2 | too few names for larger rooms |
| col_lsu | Basketball roots | Name an NBA player who played college ball at LSU. | 35 | 4 | 2–2 | too few recognizable names for larger rooms |
| col_memphis | Basketball roots | Name an NBA player who played college ball at Memphis. | 32 | 6 | 2–3 | too few recognizable names for larger rooms |
| col_usc | Basketball roots | Name an NBA player who played college ball at USC. | 24 | 6 | 2–3 | too few names for larger rooms |
| col_stanford | Basketball roots | Name an NBA player who played college ball at Stanford. | 22 | 3 | none | too few names for larger rooms |
| col_louisville | Basketball roots | Name an NBA player who played college ball at Louisville. | 34 | 2 | none | too few recognizable names for larger rooms |
| born_outside_us | Basketball roots | Name an NBA player born outside the United States. | 499 | 88 | 2–8 |  |
| born_canada | Basketball roots | Name an NBA player born in Canada. | 48 | 9 | 2–4 | too few recognizable names for larger rooms |
| born_france | Basketball roots | Name an NBA player born in France. | 48 | 6 | 2–3 | too few recognizable names for larger rooms |
| born_australia | Basketball roots | Name an NBA player born in Australia. | 35 | 5 | 2–2 | too few recognizable names for larger rooms |
| draft_1996 | Draft stories | Name a player from the 1996 NBA draft. | 47 | 17 | 2–8 |  |
| draft_2003 | Draft stories | Name a player from the 2003 NBA draft. | 47 | 17 | 2–8 |  |
| draft_2009 | Draft stories | Name a player from the 2009 NBA draft. | 49 | 17 | 2–8 |  |
| draft_2018 | Draft stories | Name a player from the 2018 NBA draft. | 57 | 8 | 2–4 | too few recognizable names for larger rooms |
| po_tripdub | Playoffs | Name someone who had a triple-double in a playoff game. | 47 | 47 | 2–8 |  |
| po_threes6 | Playoffs | Name someone who made 6+ threes in a playoff game. | 187 | 129 | 2–8 |  |
| x_allstar_title | Intersections | Name an All-Star who also won an NBA title. | 84 | 84 | 2–8 |  |
| x_ring_alldef | Intersections | Name someone with a ring and an All-Defensive selection. | 49 | 46 | 2–8 |  |
| x_r2_title | Intersections | Name a second-round pick who won a title. | 75 | 24 | 2–8 |  |
| x_7ft_100threes | Intersections | Name a seven-footer who made 100+ career threes. | 31 | 14 | 2–7 | too few names for larger rooms |

## Samples and near misses (for human review)

**pts40**: Name someone who scored 40+ points in a regular-season game.
- ✅ LeBron James (10 pts): 61 pts for MIA vs CHA, Mar 3, 2014 (79 such games)
- ✅ Dejounte Murray (55 pts): 44 pts for ATL vs BOS, Mar 28, 2024 (6 such games)
- ✅ Kenneth Lofton Jr. (100 pts): 42 pts for MEM vs OKC, Apr 9, 2023
- Most prominent non-qualifiers (check these really don't count): Isiah Thomas, Magic Johnson, Moses Malone

**reb20**: Name someone who grabbed 20+ rebounds in a regular-season game.
- ✅ LeBron James (10 pts): 20 reb for LAL vs GS, Jan 27, 2024
- ✅ Mason Plumlee (55 pts): 21 reb for DET vs IND, Apr 24, 2021 (2 such games)
- ✅ Adama Sanogo (100 pts): 20 reb for CHI vs WSH, Apr 12, 2024
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kobe Bryant, Michael Jordan

**threes8**: Name someone who made 8+ threes in a regular-season game.
- ✅ LeBron James (10 pts): 9 threes for LAL vs LAC, Jan 24, 2023 (6 such games)
- ✅ Alec Burks (55 pts): 8 threes for DET vs WSH, Jan 15, 2024
- ✅ Alec Peters (100 pts): 8 threes for PHX vs DAL, Apr 10, 2018
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Shaquille O'Neal, Tim Duncan

**ast15**: Name someone who dished 15+ assists in a regular-season game.
- ✅ LeBron James (10 pts): 19 ast for CLE vs ATL, Feb 9, 2018 (26 such games)
- ✅ Brent Barry (55 pts): 16 ast for SEA vs MIL, Feb 21, 2003
- ✅ Keaton Wallace (100 pts): 15 ast for ATL vs ORL, Apr 13, 2025
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Dirk Nowitzki, Shaquille O'Neal

**blk7**: Name someone who blocked 7+ shots in a regular-season game.
- ✅ Kevin Durant (10 pts): 7 blk for GS vs NO, Oct 20, 2017 (2 such games)
- ✅ Clint Capela (55 pts): 10 blk for ATL vs MIN, Jan 22, 2021
- ✅ Joan Beringer (100 pts): 7 blk for MIN vs NO, Apr 12, 2026
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kobe Bryant, Karl Malone

**pts50**: Name someone who scored 50+ points in a regular-season game.
- ✅ LeBron James (10 pts): 61 pts for MIA vs CHA, Mar 3, 2014 (14 such games)
- ✅ Julius Randle (55 pts): 57 pts for NY vs MIN, Mar 20, 2023
- ✅ Willie Burton (100 pts): 53 pts for PHI vs MIA, Dec 13, 1994
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Chris Paul, Jason Kidd

**stl6**: Name someone who had 6+ steals in a regular-season game.
- ✅ LeBron James (10 pts): 7 stl for CLE vs MEM, Dec 13, 2004 (10 such games)
- ✅ Tony Allen (55 pts): 8 stl for MEM vs CLE, Apr 23, 2012 (9 such games)
- ✅ Kadary Richmond (100 pts): 6 stl for WSH vs IND, Feb 20, 2026
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Shaquille O'Neal, Isiah Thomas

**bench30**: Name someone who scored 30+ off the bench in a regular-season game.
- ✅ LeBron James (10 pts): 47 pts off the bench for CLE vs MIA, Mar 12, 2006 (3 such games)
- ✅ Malik Beasley (55 pts): 31 pts off the bench for MIN vs IND, Feb 17, 2021
- ✅ Alec Peters (100 pts): 36 pts off the bench for PHX vs DAL, Apr 10, 2018
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Tim Duncan, Karl Malone

**twenty20**: Name someone who had a 20-point, 20-rebound game.
- ✅ LeBron James (10 pts): 36 pts, 20 reb for LAL vs GS, Jan 27, 2024
- ✅ Lamar Odom (55 pts): 23 pts, 21 reb for LAL vs GS, Mar 24, 2008 (2 total)
- ✅ Adama Sanogo (100 pts): 22 pts, 20 reb for CHI vs WSH, Apr 12, 2024
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kobe Bryant, Michael Jordan

**tripdub**: Name someone who recorded a triple-double in a regular-season game.
- ✅ LeBron James (10 pts): 27/11/10 for CLE vs POR, Jan 19, 2005 (125 total)
- ✅ Damon Stoudamire (55 pts): 20/12/11 for TOR vs SEA, Nov 21, 1995 (6 total)
- ✅ Lachlan Olbrich (100 pts): 10/15/10 for CHI vs DAL, Apr 12, 2026
- Most prominent non-qualifiers (check these really don't count): Isiah Thomas, Moses Malone, John Stockton

**ppg20**: Name someone who averaged 20+ points in a season.
- ✅ LeBron James (10 pts): 31.4 ppg in 2005–06 (CLE), 19 seasons
- ✅ John Wall (55 pts): 23.1 ppg in 2016–17 (WSH)
- ✅ Brandon Miller (100 pts): 20.2 ppg in 2025–26 (CHA)
- Most prominent non-qualifiers (check these really don't count): Jason Kidd, Isiah Thomas, Magic Johnson

**rpg10**: Name someone who averaged 10+ rebounds in a season.
- ✅ Kevin Garnett (10 pts): 13.9 rpg in 2003–04 (MIN), 9 seasons
- ✅ Anthony Mason (55 pts): 11.4 rpg in 1996–97 (CHA), 2 seasons
- ✅ Donovan Clingan (100 pts): 11.6 rpg in 2025–26 (POR)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kobe Bryant

**apg8**: Name someone who averaged 8+ assists in a season.
- ✅ LeBron James (10 pts): 9.1 apg in 2017–18 (CLE), 6 seasons
- ✅ John Wall (55 pts): 8.8 apg in 2013–14 (WSH), 6 seasons
- ✅ Greivis Vasquez (100 pts): 8.9 apg in 2012–13 (NO)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**threes150**: Name someone who made 150+ threes in a season.
- ✅ LeBron James (10 pts): 161 threes in 2021–22 (LAL)
- ✅ Jae Crowder (55 pts): 173 threes in 2018–19 (UTAH), 2 seasons
- ✅ Juan Carlos Navarro (100 pts): 156 threes in 2007–08 (MEM)
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Shaquille O'Neal, Tim Duncan

**ppg25**: Name someone who averaged 25+ points in a season.
- ✅ LeBron James (10 pts): 31.4 ppg in 2005–06 (CLE), 16 seasons
- ✅ Luka Doncic (54 pts): 33.9 ppg in 2023–24 (DAL), 6 seasons
- ✅ Monta Ellis (100 pts): 25.5 ppg in 2009–10 (GS)
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Chris Paul, Jason Kidd

**apg10**: Name someone who averaged 10+ assists in a season.
- ✅ LeBron James (10 pts): 10.2 apg in 2019–20 (LAL)
- ✅ Trae Young (55 pts): 11.6 apg in 2024–25 (ATL), 2 seasons
- ✅ Tyrone Bogues (100 pts): 10.1 apg in 1993–94 (CHA)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**spg2**: Name someone who averaged 2+ steals in a season.
- ✅ LeBron James (10 pts): 2.2 spg in 2004–05 (CLE)
- ✅ Anfernee Hardaway (55 pts): 2.3 spg in 1993–94 (ORL), 3 seasons
- ✅ Ausar Thompson (100 pts): 2.0 spg in 2025–26 (DET)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Dirk Nowitzki

**bpg2**: Name someone who averaged 2.5+ blocks in a season.
- ✅ Shaquille O'Neal (10 pts): 3.1 bpg in 1999–00 (LAL), 3 seasons
- ✅ Theo Ratliff (56 pts): 3.6 bpg in 2003–04 (POR/ATL), 5 seasons
- ✅ Larry Sanders (100 pts): 2.9 bpg in 2012–13 (MIL)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**pts2000**: Name someone who scored 2,000+ points in a season.
- ✅ LeBron James (10 pts): 2478 points in 2005–06 (CLE), 10 seasons
- ✅ Nikola Jokic (55 pts): 2085 points in 2023–24 (DEN), 3 seasons
- ✅ Isaiah Thomas (100 pts): 2199 points in 2016–17 (BOS)
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Chris Paul, Jason Kidd

**gs82**: Name someone who started all 82 games in a season.
- ✅ LeBron James (10 pts): 82 starts in 2017–18 (CLE)
- ✅ Shane Battier (55 pts): 82 starts in 2006–07 (HOU)
- ✅ Kevin Edwards (100 pts): 82 starts in 1993–94 (NJ)
- Most prominent non-qualifiers (check these really don't count): Shaquille O'Neal, Hakeem Olajuwon, Isiah Thomas

**tm_lebron**: Name a regular-season teammate of LeBron James.
- ✅ Shaquille O'Neal (10 pts): 53 games together (CLE, 2009–10)
- ✅ Roger Mason Jr. (55 pts): 25 games together (MIA, 2013–14)
- ✅ Quincy Olivari (100 pts): 1 games together (LAL, 2024–25)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_curry**: Name a regular-season teammate of Steph Curry.
- ✅ Kevin Durant (10 pts): 168 games together (GS, 2016–17 to 2018–19)
- ✅ Jordan Crawford (55 pts): 41 games together (GS, 2013–14)
- ✅ Yuri Collins (100 pts): 2 games together (GS, 2024–25)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Garnett, Kobe Bryant

**tm_durant**: Name a regular-season teammate of Kevin Durant.
- ✅ Chris Paul (10 pts): 8 games together (PHX, 2022–23)
- ✅ Josh Okogie (55 pts): 150 games together (HOU/PHX, 2022–23 to 2025–26)
- ✅ Antonio Anderson (100 pts): 1 games together (OKC, 2009–10)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_shaq**: Name a regular-season teammate of Shaquille O'Neal.
- ✅ LeBron James (10 pts): 53 games together (CLE, 2009–10)
- ✅ Stromile Swift (55 pts): 13 games together (PHX, 2008–09)
- ✅ Matt Walsh (100 pts): 1 games together (MIA, 2005–06)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Dirk Nowitzki, Shaquille O'Neal

**tm_kobe**: Name a regular-season teammate of Kobe Bryant.
- ✅ Shaquille O'Neal (10 pts): 459 games together (LAL, 1996–97 to 2003–04)
- ✅ Sean Rooks (55 pts): 140 games together (LAL, 1996–97 to 1998–99)
- ✅ Shea Seals (100 pts): 4 games together (LAL, 1997–98)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_duncan**: Name a regular-season teammate of Tim Duncan.
- ✅ David Robinson (10 pts): 415 games together (SA, 1997–98 to 2002–03)
- ✅ Aron Baynes (55 pts): 117 games together (SA, 2012–13 to 2014–15)
- ✅ Keith Langford (100 pts): 2 games together (SA, 2007–08)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_dirk**: Name a regular-season teammate of Dirk Nowitzki.
- ✅ Jason Kidd (10 pts): 298 games together (DAL, 2007–08 to 2011–12)
- ✅ John Hotrod Williams (55 pts): 23 games together (DAL, 1998–99)
- ✅ Chris Wright (100 pts): 3 games together (DAL, 2012–13)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_harden**: Name a regular-season teammate of James Harden.
- ✅ Kevin Durant (10 pts): 259 games together (BKN/OKC, 2009–10 to 2021–22)
- ✅ Dean Wade (55 pts): 15 games together (CLE, 2025–26)
- ✅ Darius Brown II (100 pts): 1 games together (CLE, 2025–26)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Garnett, Kobe Bryant

**tm_cp3**: Name a regular-season teammate of Chris Paul.
- ✅ Kevin Durant (10 pts): 8 games together (PHX, 2022–23)
- ✅ Cameron Payne (55 pts): 138 games together (PHX, 2020–21 to 2022–23)
- ✅ Paris Bass (100 pts): 2 games together (PHX, 2021–22)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Garnett, Kobe Bryant

**tm_antetokounmpo**: Name a regular-season teammate of Giannis Antetokounmpo.
- ✅ Pau Gasol (10 pts): 3 games together (MIL, 2018–19)
- ✅ Mirza Teletovic (55 pts): 78 games together (MIL, 2016–17 to 2017–18)
- ✅ Javin DeLaurier (100 pts): 1 games together (MIL, 2021–22)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_jokic**: Name a regular-season teammate of Nikola Jokic.
- ✅ Russell Westbrook (10 pts): 63 games together (DEN, 2024–25)
- ✅ Christian Braun (55 pts): 252 games together (DEN, 2022–23 to 2025–26)
- ✅ Greg Whittington (100 pts): 4 games together (DEN, 2020–21)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_leonard**: Name a regular-season teammate of Kawhi Leonard.
- ✅ Tim Duncan (10 pts): 283 games together (SA, 2011–12 to 2015–16)
- ✅ Kevin Porter Jr. (55 pts): 11 games together (LAC, 2024–25)
- ✅ Norchad Omier (100 pts): 6 games together (LAC, 2025–26)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_westbrook**: Name a regular-season teammate of Russell Westbrook.
- ✅ LeBron James (10 pts): 97 games together (LAL, 2021–22 to 2022–23)
- ✅ Lance Thomas (55 pts): 8 games together (OKC, 2014–15)
- ✅ Tyler Davis (100 pts): 1 games together (OKC, 2018–19)
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Kobe Bryant, Dirk Nowitzki

**tm_garnett**: Name a regular-season teammate of Kevin Garnett.
- ✅ Shaquille O'Neal (10 pts): 28 games together (BOS, 2010–11)
- ✅ Darko Milicic (55 pts): 1 games together (BOS, 2012–13)
- ✅ Trevor Winter (100 pts): 1 games together (MIN, 1998–99)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_wade**: Name a regular-season teammate of Dwyane Wade.
- ✅ LeBron James (10 pts): 284 games together (CLE/MIA, 2010–11 to 2017–18)
- ✅ Eddie House (55 pts): 51 games together (MIA, 2010–11)
- ✅ Matt Walsh (100 pts): 2 games together (MIA, 2005–06)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**tm_anthony**: Name a regular-season teammate of Carmelo Anthony.
- ✅ LeBron James (10 pts): 46 games together (LAL, 2021–22)
- ✅ Sasha Vujacic (55 pts): 88 games together (NY, 2015–16 to 2016–17)
- ✅ Andy Rautins (100 pts): 1 games together (NY, 2010–11)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**tm_lillard**: Name a regular-season teammate of Damian Lillard.
- ✅ Carmelo Anthony (10 pts): 114 games together (POR, 2019–20 to 2020–21)
- ✅ Ronnie Price (55 pts): 38 games together (POR, 2012–13)
- ✅ Jarron Cumberland (100 pts): 3 games together (POR, 2021–22)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_iverson**: Name a regular-season teammate of Allen Iverson.
- ✅ Carmelo Anthony (10 pts): 113 games together (DEN, 2006–07 to 2008–09)
- ✅ Kevin Ollie (55 pts): 169 games together (PHI, 1999–00 to 2006–07)
- ✅ Trey Gilder (100 pts): 1 games together (MEM, 2009–10)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_pierce**: Name a regular-season teammate of Paul Pierce.
- ✅ Kevin Garnett (10 pts): 433 games together (BOS/BKN, 2007–08 to 2013–14)
- ✅ Tony Delk (55 pts): 86 games together (BOS, 2001–02 to 2002–03)
- ✅ Diamond Stone (100 pts): 1 games together (LAC, 2016–17)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kobe Bryant

**tm_nash**: Name a regular-season teammate of Steve Nash.
- ✅ Kobe Bryant (10 pts): 47 games together (LAL, 2012–13)
- ✅ Josh Childress (55 pts): 78 games together (PHX, 2010–11 to 2011–12)
- ✅ Gani Lawal (100 pts): 1 games together (PHX, 2010–11)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**tm_doncic**: Name a regular-season teammate of Luka Doncic.
- ✅ LeBron James (10 pts): 72 games together (LAL, 2024–25 to 2025–26)
- ✅ Jaxson Hayes (55 pts): 80 games together (LAL, 2024–25 to 2025–26)
- ✅ JaQuori McLaughlin (100 pts): 2 games together (DAL, 2021–22)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**tm_davis**: Name a regular-season teammate of Anthony Davis.
- ✅ LeBron James (10 pts): 250 games together (LAL, 2019–20 to 2024–25)
- ✅ Troy Brown Jr. (55 pts): 53 games together (LAL, 2022–23)
- ✅ Quincy Olivari (100 pts): 2 games together (LAL, 2024–25)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**tm_carter**: Name a regular-season teammate of Vince Carter.
- ✅ Dirk Nowitzki (10 pts): 190 games together (DAL, 2011–12 to 2013–14)
- ✅ Eric Montross (55 pts): 43 games together (TOR, 2000–01 to 2001–02)
- ✅ Gani Lawal (100 pts): 1 games together (PHX, 2010–11)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_r2**: Name a second-round pick who played in the NBA.
- ✅ Nikola Jokic (10 pts): 2014 draft, round 2, pick 41
- ✅ Greg Sutton (55 pts): 1991 draft, round 2, pick 49
- ✅ Chuck Nevitt (100 pts): 1982 draft, round 3, pick 63
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_undrafted_start**: Name an undrafted player who started an NBA game.
- ✅ Ben Wallace (10 pts): Undrafted; 999 career starts
- ✅ Duane Washington Jr. (55 pts): Undrafted; 10 career starts
- ✅ Patrick Christopher (100 pts): Undrafted; 1 career starts
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_late_allstar**: Name a player drafted outside the lottery who became an All-Star.
- ✅ Karl Malone (10 pts): 1985 draft, round 1, pick 13; 14x All-Star
- ✅ Dennis Rodman (56 pts): 1986 draft, round 2, pick 27; 2x All-Star
- ✅ Jalen Johnson (100 pts): 2021 draft, round 1, pick 20; 1x All-Star
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_top5_3fr**: Name a top-five pick who played for three or more franchises.
- ✅ LeBron James (10 pts): 2003 draft, round 1, pick 1; 3 franchises (LAL/MIA/CLE)
- ✅ Marcus Camby (55 pts): 1996 draft, round 1, pick 2; 6 franchises (TOR/DEN/POR/NY/LAC/HOU)
- ✅ Lasalle Thompson (100 pts): 1982 draft, round 1, pick 5; 3 franchises (IND/PHI/DEN)
- Most prominent non-qualifiers (check these really don't count): Kobe Bryant, Dirk Nowitzki, Tim Duncan

**draft_no1**: Name a No. 1 overall draft pick.
- ✅ LeBron James (10 pts): 2003 draft, round 1, pick 1
- ✅ Zion Williamson (55 pts): 2019 draft, round 1, pick 1
- ✅ Anthony Bennett (100 pts): 2013 draft, round 1, pick 1
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**po_30**: Name someone who scored 30+ in a playoff game.
- ✅ LeBron James (10 pts): 51 pts for CLE vs GS, May 31, 2018 (123 such games)
- ✅ Glen Rice (55 pts): 39 pts for CHA vs NY, Apr 26, 1997 (4 such games)
- ✅ Scotty Pippen Jr. (100 pts): 30 pts for MEM vs OKC, Apr 26, 2025
- Most prominent non-qualifiers (check these really don't count): Isiah Thomas, Magic Johnson, Moses Malone

**po_game7**: Name someone who played in a playoff Game 7.
- ✅ LeBron James (10 pts): Game 7, CLE vs BOS, 2017–18 (8 Game 7s)
- ✅ Malik Monk (55 pts): Game 7, SAC vs GS, 2022–23
- ✅ Luca Vildoza (100 pts): Game 7, MIL vs BOS, 2021–22
- Most prominent non-qualifiers (check these really don't count): Isiah Thomas, Magic Johnson, Moses Malone

**po_title**: Name someone who won an NBA title.
- ✅ LeBron James (10 pts): 4 titles: MIA 2011–12, MIA 2012–13, CLE 2015–16, LAL 2019–20
- ✅ Ish Smith (55 pts): 1 title: DEN 2022–23
- ✅ Elijah Bryant (100 pts): 1 title: MIL 2020–21
- Most prominent non-qualifiers (check these really don't count): Karl Malone, Chris Paul, Isiah Thomas

**po_finals_2fr**: Name someone who played in the NBA Finals for two different franchises.
- ✅ LeBron James (10 pts): Finals: CLE 2006–07, CLE 2014–15, CLE 2015–16, CLE 2016–17, CLE 2017–18, LAL 2019–20, MIA 2010–11, MIA 2011–12, MIA 2012–13, MIA 2013–14
- ✅ Eric Snow (55 pts): Finals: CLE 2006–07, PHI 2000–01, SEA 1995–96
- ✅ Didier Ilunga-Mbenga (100 pts): Finals: DAL 2005–06, LAL 2008–09, LAL 2009–10
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Kobe Bryant, Dirk Nowitzki

**po_finals**: Name someone who played in the NBA Finals.
- ✅ LeBron James (10 pts): Finals: CLE 2006–07, CLE 2014–15, CLE 2015–16, CLE 2016–17…
- ✅ Charlie Ward (55 pts): Finals: NY 1998–99
- ✅ Ty-Shon Alexander (100 pts): Finals: PHX 2020–21
- Most prominent non-qualifiers (check these really don't count): Isiah Thomas, Magic Johnson, Moses Malone

**hon_allstar**: Name an NBA All-Star.
- ✅ LeBron James (10 pts): 22x All-Star (2005–2026)
- ✅ Caron Butler (55 pts): 2x All-Star (2007–2008)
- ✅ Chet Holmgren (100 pts): 1x All-Star (2026)
- Most prominent non-qualifiers (check these really don't count): Cooper Flagg, Jason Terry, Andre Miller

**hon_allstar_once**: Name someone who made exactly one All-Star team.
- ✅ Andre Iguodala (10 pts): 1x All-Star (2012)
- ✅ Bill Cartwright (52 pts): 1x All-Star (1980)
- ✅ Chet Holmgren (100 pts): 1x All-Star (2026)
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**hon_alldef**: Name someone who made an All-Defensive team.
- ✅ LeBron James (10 pts): All-Defensive: 2008–09 (1st), 2009–10 (1st), 2010–11 (1st), 2011–12 (1st)…
- ✅ A.C. Green (55 pts): All-Defensive: 1988–89 (2nd)
- ✅ Manute Bol (100 pts): All-Defensive: 1985–86 (2nd)
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Dirk Nowitzki, Isiah Thomas

**hon_allrookie**: Name someone who made an All-Rookie team.
- ✅ LeBron James (10 pts): All-Rookie: 2003–04 (1st)
- ✅ Randy Foye (55 pts): All-Rookie: 2006–07 (1st)
- ✅ Richard Dumas (100 pts): All-Rookie: 1992–93 (2nd)
- Most prominent non-qualifiers (check these really don't count): Dirk Nowitzki, Hakeem Olajuwon, Isiah Thomas

**jr_5fr**: Name someone who played for five or more franchises.
- ✅ Kevin Durant (10 pts): 5 franchises: BKN/PHX/HOU/SEA/GS/OKC
- ✅ Aaron Williams (55 pts): 10 franchises: MIL/DEN/SEA/NO/WSH/TOR/LAC/UTAH/VAN/NJ
- ✅ Etdrick Bohannon (100 pts): 5 franchises: IND/LAC/NY/WSH/CLE
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Garnett, Kobe Bryant

**jr_knicks_mavs**: Name someone who played for both the Knicks and the Mavericks.
- ✅ Jason Kidd (10 pts): Knicks from 2012–13, Mavericks from 1994–95
- ✅ Doug McDermott (55 pts): Knicks from 2017–18, Mavericks from 2017–18
- ✅ Ricky Ledo (100 pts): Knicks from 2014–15, Mavericks from 2013–14
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_lakers_celtics**: Name someone who played for both the Lakers and the Celtics.
- ✅ Shaquille O'Neal (10 pts): Lakers from 1996–97, Celtics from 2010–11
- ✅ Brandon Bass (55 pts): Lakers from 2015–16, Celtics from 2011–12
- ✅ Vander Blue (100 pts): Lakers from 2014–15, Celtics from 2013–14
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_heat_cavs**: Name someone who played for both the Heat and the Cavaliers.
- ✅ LeBron James (10 pts): Heat from 2010–11, Cavaliers from 2003–04
- ✅ Bimbo Coles (55 pts): Heat from 1993–94, Cavaliers from 2000–01
- ✅ Gary Alexander (100 pts): Heat from 1993–94, Cavaliers from 1993–94
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**jr_bulls_warriors**: Name someone who played for both the Bulls and the Warriors.
- ✅ Jimmy Butler III (10 pts): Bulls from 2011–12, Warriors from 2024–25
- ✅ Jason Caffey (56 pts): Bulls from 1995–96, Warriors from 1997–98
- ✅ Malcolm Thomas (100 pts): Bulls from 2012–13, Warriors from 2012–13
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_spurs_rockets**: Name someone who played for both the Spurs and the Rockets.
- ✅ Chris Paul (10 pts): Spurs from 2024–25, Rockets from 2017–18
- ✅ Mark Bryant (56 pts): Spurs from 2001–02, Rockets from 1995–96
- ✅ Devin Gray (100 pts): Spurs from 1996–97, Rockets from 1999–00
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_suns_lakers**: Name someone who played for both the Suns and the Lakers.
- ✅ Shaquille O'Neal (10 pts): Suns from 2007–08, Lakers from 1996–97
- ✅ Alex Len (55 pts): Suns from 2013–14, Lakers from 2024–25
- ✅ Joe Crispin (100 pts): Suns from 2001–02, Lakers from 2001–02
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_nets_knicks**: Name someone who played for both the Nets and the Knicks.
- ✅ Jason Kidd (10 pts): Nets from 2001–02, Knicks from 2012–13
- ✅ Nerlens Noel (55 pts): Nets from 2022–23, Knicks from 2020–21
- ✅ Norvel Pelle (100 pts): Nets from 2020–21, Knicks from 2020–21
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_clippers_lakers**: Name someone who played for both the Clippers and the Lakers.
- ✅ Russell Westbrook (10 pts): Clippers from 2022–23, Lakers from 2021–22
- ✅ Ivica Zubac (55 pts): Clippers from 2018–19, Lakers from 2016–17
- ✅ Mario Bennett (100 pts): Clippers from 1999–00, Lakers from 1997–98
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_pistons_bulls**: Name someone who played for both the Pistons and the Bulls.
- ✅ Ben Wallace (10 pts): Pistons from 2000–01, Bulls from 2006–07
- ✅ Jerome Williams (55 pts): Pistons from 1996–97, Bulls from 2003–04
- ✅ Kay Felder (100 pts): Pistons from 2017–18, Bulls from 2017–18
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_thunder_rockets**: Name someone who played for both the Thunder (or SuperSonics) and the Rockets.
- ✅ Kevin Durant (10 pts): Thunder (or SuperSonics) from 2007–08, Rockets from 2025–26
- ✅ Patrick Patterson (55 pts): Thunder (or SuperSonics) from 2017–18, Rockets from 2010–11
- ✅ Justin Patton (100 pts): Thunder (or SuperSonics) from 2019–20, Rockets from 2020–21
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Garnett, Kobe Bryant

**jr_raptors_nuggets**: Name someone who played for both the Raptors and the Nuggets.
- ✅ Chauncey Billups (10 pts): Raptors from 1997–98, Nuggets from 1998–99
- ✅ Tracy Murray (56 pts): Raptors from 1995–96, Nuggets from 2000–01
- ✅ Garth Joseph (100 pts): Raptors from 2000–01, Nuggets from 2000–01
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**jr_return**: Name someone who left a team and later returned to it.
- ✅ LeBron James (10 pts): Cleveland Cavaliers: first stint 2003–04, back by 2014–15
- ✅ Jacque Vaughn (55 pts): Atlanta Hawks: first stint 2001–02, back by 2003–04
- ✅ Marcus Williams (100 pts): San Antonio Spurs: first stint 2007–08, back by 2008–09
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kobe Bryant, Dirk Nowitzki

**col_kentucky**: Name an NBA player who played college ball at Kentucky.
- ✅ Anthony Davis (10 pts): College: Kentucky
- ✅ Nick Richards (55 pts): College: Kentucky
- ✅ Joe Crawford (100 pts): College: Kentucky
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_duke**: Name an NBA player who played college ball at Duke.
- ✅ Grant Hill (10 pts): College: Duke
- ✅ Jahlil Okafor (55 pts): College: Duke
- ✅ Javin DeLaurier (100 pts): College: Duke
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_northcarolin**: Name an NBA player who played college ball at North Carolina.
- ✅ Michael Jordan (10 pts): College: North Carolina
- ✅ Brandan Wright (55 pts): College: North Carolina
- ✅ Derrick Phelps (100 pts): College: North Carolina
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_kansas**: Name an NBA player who played college ball at Kansas.
- ✅ Paul Pierce (10 pts): College: Kansas
- ✅ Tarik Black (55 pts): College: Kansas
- ✅ Keith Langford (100 pts): College: Kansas
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_ucla**: Name an NBA player who played college ball at UCLA.
- ✅ Russell Westbrook (10 pts): College: UCLA
- ✅ Shabazz Muhammad (55 pts): College: UCLA
- ✅ Ike Anigbogu (100 pts): College: UCLA
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_arizona**: Name an NBA player who played college ball at Arizona.
- ✅ Andre Iguodala (10 pts): College: Arizona
- ✅ Zeke Nnaji (55 pts): College: Arizona
- ✅ Ed Stokes (100 pts): College: Arizona
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_michiganstat**: Name an NBA player who played college ball at Michigan State.
- ✅ Magic Johnson (10 pts): College: Michigan State
- ✅ Xavier Tillman (56 pts): College: Michigan State
- ✅ Kalin Lucas (100 pts): College: Michigan State
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_villanova**: Name an NBA player who played college ball at Villanova.
- ✅ Kyle Lowry (10 pts): College: Villanova
- ✅ Ryan Arcidiacono (55 pts): College: Villanova
- ✅ Jermaine Samuels Jr. (100 pts): College: Villanova
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_gonzaga**: Name an NBA player who played college ball at Gonzaga.
- ✅ John Stockton (10 pts): College: Gonzaga
- ✅ Richie Frahm (56 pts): College: Gonzaga
- ✅ Filip Petrusev (100 pts): College: Gonzaga
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_texas**: Name an NBA player who played college ball at Texas.
- ✅ Kevin Durant (10 pts): College: Texas
- ✅ Jericho Sims (56 pts): College: Texas
- ✅ Chris Owens (100 pts): College: Texas
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Garnett, Kobe Bryant

**col_michigan**: Name an NBA player who played college ball at Michigan.
- ✅ Chris Webber (10 pts): College: Michigan
- ✅ Bernard Robinson (56 pts): College: Michigan
- ✅ Jon Teske (100 pts): College: Michigan
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_georgetown**: Name an NBA player who played college ball at Georgetown.
- ✅ Patrick Ewing (10 pts): College: Georgetown
- ✅ Reggie Williams (55 pts): College: Georgetown
- ✅ Chris Wright (100 pts): College: Georgetown
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_uconn**: Name an NBA player who played college ball at UConn.
- ✅ Ray Allen (10 pts): College: UConn
- ✅ Donovan Clingan (55 pts): College: UConn
- ✅ Tate George (100 pts): College: UConn
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_syracuse**: Name an NBA player who played college ball at Syracuse.
- ✅ Carmelo Anthony (10 pts): College: Syracuse
- ✅ Lawrence Moten (56 pts): College: Syracuse
- ✅ Andy Rautins (100 pts): College: Syracuse
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_wakeforest**: Name an NBA player who played college ball at Wake Forest.
- ✅ Tim Duncan (10 pts): College: Wake Forest
- ✅ Jake LaRavia (57 pts): College: Wake Forest
- ✅ Hunter Sallis (100 pts): College: Wake Forest
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_florida**: Name an NBA player who played college ball at Florida.
- ✅ Al Horford (10 pts): College: Florida
- ✅ Walter Clayton Jr. (55 pts): College: Florida
- ✅ Matt Walsh (100 pts): College: Florida
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_indiana**: Name an NBA player who played college ball at Indiana.
- ✅ Isiah Thomas (10 pts): College: Indiana
- ✅ Kel'el Ware (55 pts): College: Indiana
- ✅ Eric Anderson (100 pts): College: Indiana
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_ohiostate**: Name an NBA player who played college ball at Ohio State.
- ✅ Mike Conley (10 pts): College: Ohio State
- ✅ Brice Sensabaugh (57 pts): College: Ohio State
- ✅ Mark Baker (100 pts): College: Ohio State
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_lsu**: Name an NBA player who played college ball at LSU.
- ✅ Shaquille O'Neal (10 pts): College: LSU
- ✅ Duop Reath (55 pts): College: LSU
- ✅ Darius Days (100 pts): College: LSU
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_memphis**: Name an NBA player who played college ball at Memphis.
- ✅ Anfernee Hardaway (10 pts): College: Memphis
- ✅ Joey Dorsey (56 pts): College: Memphis
- ✅ Antonio Anderson (100 pts): College: Memphis
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_usc**: Name an NBA player who played college ball at USC.
- ✅ DeMar DeRozan (10 pts): College: USC
- ✅ Chimezie Metu (57 pts): College: USC
- ✅ Alex Stepheson (100 pts): College: USC
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_stanford**: Name an NBA player who played college ball at Stanford.
- ✅ Brook Lopez (10 pts): College: Stanford
- ✅ Casey Jacobsen (57 pts): College: Stanford
- ✅ Tyrell Terry (100 pts): College: Stanford
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**col_louisville**: Name an NBA player who played college ball at Louisville.
- ✅ Donovan Mitchell (10 pts): College: Louisville
- ✅ Reece Gaines (56 pts): College: Louisville
- ✅ David Johnson (99 pts): College: Louisville
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**born_outside_us**: Name an NBA player born outside the United States.
- ✅ Dirk Nowitzki (10 pts): Born in West Germany
- ✅ Joel Freeland (55 pts): Born in England
- ✅ Dmytro Skapintsev (100 pts): Born in Ukraine
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**born_canada**: Name an NBA player born in Canada.
- ✅ Shai Gilgeous-Alexander (10 pts): Born in Canada
- ✅ Todd MacCulloch (56 pts): Born in Winnipeg, Canada
- ✅ Kyle Alexander (100 pts): Born in Canada
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**born_france**: Name an NBA player born in France.
- ✅ Dominique Wilkins (10 pts): Born in France
- ✅ Maxime Raynaud (56 pts): Born in France
- ✅ Noa Essengue (100 pts): Born in France
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**born_australia**: Name an NBA player born in Australia.
- ✅ Kyrie Irving (10 pts): Born in Australia
- ✅ Ryan Broekhoff (55 pts): Born in Australia
- ✅ Will Magnay (100 pts): Born in Australia
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_1996**: Name a player from the 1996 NBA draft.
- ✅ Kobe Bryant (10 pts): 1996 draft, round 1, pick 13
- ✅ Moochie Norris (55 pts): 1996 draft, round 2, pick 33
- ✅ Jeff Nordgaard (100 pts): 1996 draft, round 2, pick 53
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_2003**: Name a player from the 2003 NBA draft.
- ✅ LeBron James (10 pts): 2003 draft, round 1, pick 1
- ✅ Carlos Delfino (55 pts): 2003 draft, round 1, pick 25
- ✅ Slavko Vranes (100 pts): 2003 draft, round 2, pick 39
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Kevin Garnett, Kobe Bryant

**draft_2009**: Name a player from the 2009 NBA draft.
- ✅ Stephen Curry (10 pts): 2009 draft, round 1, pick 7
- ✅ Jordan Hill (55 pts): 2009 draft, round 1, pick 8
- ✅ Taylor Griffin (100 pts): 2009 draft, round 2, pick 48
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**draft_2018**: Name a player from the 2018 NBA draft.
- ✅ Luka Doncic (10 pts): 2018 draft, round 1, pick 3
- ✅ Shake Milton (55 pts): 2018 draft, round 2, pick 54
- ✅ Arnoldas Kulboka (100 pts): 2018 draft, round 2, pick 55
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**po_tripdub**: Name someone who had a triple-double in a playoff game.
- ✅ LeBron James (10 pts): 32/11/11 for CLE vs WSH, Apr 22, 2006 (28 total)
- ✅ Devin Booker (55 pts): 40/13/11 for PHX vs LAC, Jun 20, 2021
- ✅ Josh Hart (100 pts): 10/11/11 for NY vs BOS, May 16, 2025
- Most prominent non-qualifiers (check these really don't count): Kobe Bryant, Dirk Nowitzki, Shaquille O'Neal

**po_threes6**: Name someone who made 6+ threes in a playoff game.
- ✅ LeBron James (10 pts): 7 threes for CLE vs WSH, Apr 30, 2006 (5 such games)
- ✅ Kirk Hinrich (55 pts): 6 threes for CHI vs WSH, May 4, 2005
- ✅ Scotty Pippen Jr. (100 pts): 6 threes for MEM vs OKC, Apr 24, 2025
- Most prominent non-qualifiers (check these really don't count): Kevin Garnett, Dirk Nowitzki, Shaquille O'Neal

**x_allstar_title**: Name an All-Star who also won an NBA title.
- ✅ LeBron James (10 pts): 22x All-Star (2005–2026); 4 titles: MIA 2011–12, MIA 2012–13, CLE 2015–16, LAL 2019–20
- ✅ Draymond Green (57 pts): 4x All-Star (2016–2022); 4 titles: GS 2014–15, GS 2016–17, GS 2017–18, GS 2021–22
- ✅ Chet Holmgren (100 pts): 1x All-Star (2026); 1 title: OKC 2024–25
- Most prominent non-qualifiers (check these really don't count): Karl Malone, Chris Paul, Isiah Thomas

**x_ring_alldef**: Name someone with a ring and an All-Defensive selection.
- ✅ LeBron James (10 pts): All-Defensive: 2008–09 (1st), 2009–10 (1st), 2010–11 (1st), 2011–12 (1st)…; 4 titles: MIA 2011–12, MIA 2012–13, CLE 2015–16, LAL 2019–20
- ✅ Marc Gasol (55 pts): All-Defensive: 2012–13 (2nd); 1 title: TOR 2018–19
- ✅ Cason Wallace (100 pts): All-Defensive: 2025–26 (2nd); 1 title: OKC 2024–25
- Most prominent non-qualifiers (check these really don't count): Kevin Durant, Dirk Nowitzki, Karl Malone

**x_r2_title**: Name a second-round pick who won a title.
- ✅ Nikola Jokic (10 pts): 2014 draft, round 2, pick 41; 1 title: DEN 2022–23
- ✅ Randy Brown (55 pts): 1991 draft, round 2, pick 31; 3 titles: CHI 1995–96, CHI 1996–97, CHI 1997–98
- ✅ Dexter Pittman (100 pts): 2010 draft, round 2, pick 32; 1 title: MIA 2011–12
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

**x_7ft_100threes**: Name a seven-footer who made 100+ career threes.
- ✅ Dirk Nowitzki (10 pts): Listed 7'0"; 1979 threes
- ✅ Arvydas Sabonis (55 pts): Listed 7'3"; 136 threes
- ✅ Quinten Post (100 pts): Listed 7'0"; 166 threes
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

## Example decks

- Room of 2: Name someone who won an NBA title. _(Playoffs, 301)_ → Name a second-round pick who played in the NBA. _(Draft stories, 867)_ → Name someone who scored 2,000+ points in a season. _(Season milestones, 45)_ → Name a seven-footer who made 100+ career threes. _(Intersections, 31)_ → Name someone who scored 40+ points in a regular-season game. _(Big nights, 319)_
- Room of 4: Name an All-Star who also won an NBA title. _(Intersections, 84)_ → Name someone who played for both the Clippers and the Lakers. _(Journeys, 43)_ → Name someone who made 150+ threes in a season. _(Season milestones, 268)_ → Name an NBA player who played college ball at Florida. _(Basketball roots, 35)_ → Name someone who recorded a triple-double in a regular-season game. _(Big nights, 304)_
- Room of 8: Name a second-round pick who won a title. _(Intersections, 75)_ → Name a second-round pick who played in the NBA. _(Draft stories, 867)_ → Name a regular-season teammate of Shaquille O'Neal. _(Teammates, 164)_ → Name someone who averaged 10+ rebounds in a season. _(Season milestones, 106)_ → Name someone who scored 30+ off the bench in a regular-season game. _(Big nights, 346)_
