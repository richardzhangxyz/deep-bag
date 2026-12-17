# Deep Bag question bank report

Data version **2026.1**, generated 2026-12-17T05:24:41+00:00. Coverage: **1993–94 through 2025–26**.

Sources:
- [hoopR-nba-data (SportsDataverse)](https://github.com/sportsdataverse/hoopR-nba-data) (CC BY 4.0): box scores, player bio, draft, college, height
- [English Wikipedia](https://en.wikipedia.org/wiki/List_of_NBA_All-Stars) (CC BY-SA 4.0 (facts extracted)): All-Star, All-Defensive, All-Rookie selections
- [nba_api static player list](https://github.com/swar/nba_api) (MIT): historical name directory for ambiguity and coverage messages

Playable prompts (2-player room): 50. Families: 9.
- Room of 2: 50 playable prompts (needs pool ≥ 18, recognizable ≥ 4)
- Room of 3: 50 playable prompts (needs pool ≥ 18, recognizable ≥ 6)
- Room of 4: 50 playable prompts (needs pool ≥ 18, recognizable ≥ 8)
- Room of 5: 50 playable prompts (needs pool ≥ 20, recognizable ≥ 10)
- Room of 6: 48 playable prompts (needs pool ≥ 24, recognizable ≥ 12)
- Room of 7: 47 playable prompts (needs pool ≥ 28, recognizable ≥ 14)
- Room of 8: 45 playable prompts (needs pool ≥ 32, recognizable ≥ 16)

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
| tripdub | Big nights | Name someone who recorded a triple-double in a regular-season game. | 304 | 222 | 2–8 |  |
| ppg20 | Season milestones | Name someone who averaged 20+ points in a season. | 208 | 191 | 2–8 |  |
| rpg10 | Season milestones | Name someone who averaged 10+ rebounds in a season. | 106 | 92 | 2–8 |  |
| apg8 | Season milestones | Name someone who averaged 8+ assists in a season. | 53 | 49 | 2–8 |  |
| threes150 | Season milestones | Name someone who made 150+ threes in a season. | 268 | 176 | 2–8 |  |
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
| jr_return | Journeys | Name someone who left a team and later returned to it. | 374 | 155 | 2–8 |  |
| col_kentucky | Basketball roots | Name an NBA player who played college ball at Kentucky. | 89 | 21 | 2–8 |  |
| col_duke | Basketball roots | Name an NBA player who played college ball at Duke. | 83 | 20 | 2–8 |  |
| col_northcarolin | Basketball roots | Name an NBA player who played college ball at North Carolina. | 61 | 17 | 2–8 |  |
| col_kansas | Basketball roots | Name an NBA player who played college ball at Kansas. | 55 | 11 | 2–5 | too few recognizable names for larger rooms |
| col_ucla | Basketball roots | Name an NBA player who played college ball at UCLA. | 59 | 14 | 2–7 | too few recognizable names for larger rooms |
| born_outside_us | Basketball roots | Name an NBA player born outside the United States. | 495 | 86 | 2–8 |  |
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
- ✅ Josh Okogie (55 pts): 150 games together (PHX/HOU, 2022–23 to 2025–26)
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
- ✅ LeBron James (10 pts): 2003 draft, round 1, pick 1; 3 franchises (CLE/MIA/LAL)
- ✅ Marcus Camby (55 pts): 1996 draft, round 1, pick 2; 6 franchises (LAC/NY/POR/DEN/TOR/HOU)
- ✅ Lasalle Thompson (100 pts): 1982 draft, round 1, pick 5; 3 franchises (DEN/IND/PHI)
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
- ✅ Kevin Durant (10 pts): 5 franchises: SEA/GS/HOU/BKN/PHX/OKC
- ✅ Aaron Williams (55 pts): 10 franchises: UTAH/VAN/LAC/TOR/MIL/DEN/SEA/WSH/NO/NJ
- ✅ Etdrick Bohannon (100 pts): 5 franchises: WSH/CLE/IND/LAC/NY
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

**born_outside_us**: Name an NBA player born outside the United States.
- ✅ Dirk Nowitzki (10 pts): Born in West Germany
- ✅ Stojko Vrankovic (55 pts): Born in Yugoslavia
- ✅ Dmytro Skapintsev (100 pts): Born in Ukraine
- Most prominent non-qualifiers (check these really don't count): LeBron James, Kevin Durant, Kevin Garnett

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

- Room of 2: Name someone who played for both the Lakers and the Celtics. _(Journeys, 25)_ → Name someone who started all 82 games in a season. _(Season milestones, 181)_ → Name a regular-season teammate of Dirk Nowitzki. _(Teammates, 198)_ → Name a second-round pick who played in the NBA. _(Draft stories, 867)_ → Name someone who scored 40+ points in a regular-season game. _(Big nights, 319)_
- Room of 4: Name someone who dished 15+ assists in a regular-season game. _(Big nights, 193)_ → Name someone who played in the NBA Finals for two different franchises. _(Playoffs, 65)_ → Name someone who made 150+ threes in a season. _(Season milestones, 268)_ → Name a regular-season teammate of Kevin Durant. _(Teammates, 189)_ → Name an NBA All-Star. _(Honors, 257)_
- Room of 8: Name an All-Star who also won an NBA title. _(Intersections, 84)_ → Name a regular-season teammate of Shaquille O'Neal. _(Teammates, 164)_ → Name someone who made 150+ threes in a season. _(Season milestones, 268)_ → Name a second-round pick who played in the NBA. _(Draft stories, 867)_ → Name someone who recorded a triple-double in a regular-season game. _(Big nights, 304)_
