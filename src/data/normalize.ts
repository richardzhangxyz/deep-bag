/** Name normalization. Mirrors norm() in scripts/data/build_index.py. */
export function norm(input: string): string {
  let s = input
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/ł/g, "l")
    .replace(/ø/g, "o")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[.'’`\-]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Join runs of single-letter initials: "p j tucker" -> "pj tucker"
  s = s.replace(/\b([a-z]) (?=[a-z]\b)/g, "$1");
  return s;
}

const SUFFIX = /\s+(jr|sr|ii|iii|iv|v)$/;

export function stripSuffix(n: string): string {
  return n.replace(SUFFIX, "");
}

/** Common first-name nicknames. Each group is interchangeable for matching. */
const NICKNAME_GROUPS: string[][] = [
  ["stephen", "steph", "steve", "steven"],
  ["michael", "mike"],
  ["christopher", "chris"],
  ["matthew", "matt"],
  ["nicholas", "nick", "nic"],
  ["timothy", "tim"],
  ["robert", "rob", "bob", "bobby"],
  ["william", "will", "bill", "billy", "willie"],
  ["joseph", "joe", "joey"],
  ["daniel", "dan", "danny"],
  ["benjamin", "ben"],
  ["alexander", "alex"],
  ["nathan", "nate"],
  ["nathaniel", "nate"],
  ["zachary", "zach", "zack"],
  ["jonathan", "jon"],
  ["patrick", "pat"],
  ["ronald", "ron", "ronnie"],
  ["andrew", "andy", "drew"],
  ["gregory", "greg"],
  ["jeffrey", "jeff"],
  ["kenneth", "ken", "kenny"],
  ["lawrence", "larry"],
  ["anthony", "tony"],
  ["thomas", "tom", "tommy"],
  ["richard", "rich", "rick", "ricky"],
  ["edward", "ed", "eddie"],
  ["samuel", "sam"],
  ["jacob", "jake"],
  ["joshua", "josh"],
  ["frederick", "fred"],
  ["douglas", "doug"],
  ["donald", "don"],
  ["james", "jim", "jimmy"],
  ["jeremy", "jerry"],
  ["vincent", "vince"],
  ["terrence", "terry", "terence"],
  ["kristopher", "kris"],
  ["maurice", "mo"],
  ["dwyane", "dwayne"],
];

const NICK = new Map<string, Set<string>>();
for (const group of NICKNAME_GROUPS) {
  for (const n of group) {
    const set = NICK.get(n) ?? new Set<string>();
    group.forEach((g) => g !== n && set.add(g));
    NICK.set(n, set);
  }
}

/** Variants of a normalized full name with the first name swapped for known nicknames. */
export function nicknameVariants(n: string): string[] {
  const [first, ...rest] = n.split(" ");
  if (!rest.length) return [];
  const alts = NICK.get(first);
  if (!alts) return [];
  return [...alts].map((a) => [a, ...rest].join(" "));
}

/** Damerau-Levenshtein (optimal string alignment) distance with an early-exit cap. */
export function editDistance(a: string, b: string, cap = 3): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => {
    const row = new Array<number>(b.length + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > cap) return cap + 1;
  }
  return d[a.length][b.length];
}
