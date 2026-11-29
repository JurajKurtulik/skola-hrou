export type WordSearch = {
  size: number;
  theme: string;
  letters: string[];
  words: { text: string; cells: number[] }[];
};

const themes = [
  ["Zvířata", "LIŠKA VYDRA SRNA ZAJÍC JEŽEK MLOK VEVERKA JESETER KACHNA KRÁLÍK PAVOUK KOBYLKA SÝKORA TULEŇ MEDVĚD"],
  ["V kuchyni", "HRNEK TALÍŘ VIDLIČKA LŽÍCE PÁNEV VAŘEČKA MÍSA KONVICE CEDNÍK UTĚRKA STROUHADLO ZÁSTĚRA PLECH NABĚRAČKA POKLICE"],
  ["V přírodě", "POTOK LOUKA SKÁLA JESKYNĚ PRAMEN RYBNÍK PASEKA KÁMEN PAŘEZ VRBA KOPŘIVA KAPRADÍ MECH JAVOR HŘIB"],
  ["Ve škole", "TUŽKA SEŠIT GUMA PRAVÍTKO BARVY PENÁL TABULE KŘÍDA NŮŽKY PAPÍR KRUŽÍTKO PASTELKA UČEBNICE BATŮŽEK LEPIDLO"],
  ["Jídlo", "JABLKO HRUŠKA ROHLÍK KOLÁČ SÝR MÁSLO MRKEV HOUSKA MED OKURKA SALÁT POLÉVKA MELOUN ŠVESTKA HOŘČICE"],
  ["Doprava", "VLAK AUTOBUS TRAMVAJ KOLOBĚŽKA LETADLO LOĎ TRAJEKT TROLEJBUS METRO TAXÍK SANITKA VAGÓN TRAKTOR PLACHETNICE HELIKOPTÉRA"],
  ["Oblečení", "ČEPICE KABÁT SUKNĚ KALHOTY KOŠILE RUKAVICE SVETR BOTY PONOŽKA PUNČOCHY PLAVKY TRIČKO KŠILTOVKA ŠÁTEK MIKINA"],
  ["Hudba", "FLÉTNA KLAVÍR BUBEN HOUSLE KYTARA TRUBKA ČINEL HARFA FAGOT HOBOJ PÍŠŤALA TRIANGL LADIČKA METRONOM ZPĚV"],
  ["Na zahradě", "HRÁBĚ LOPATA RÝČ SEMÍNKO ZÁHON KONVIČKA KOMPOST SKLENÍK KVĚTINÁČ KOŠÍK MOTYKA HADICE SLUNEČNICE TULIPÁN DÝNĚ"],
] as const;

const size = 10;
const directions = [[0, 1], [1, 0], [1, 1], [1, -1]] as const;
const alphabet = "AÁBCČDĎEÉĚFGHÍIJKLMNŇOÓPQRŘSŠTŤUÚŮVXYZŽ";

export function straightCells(from: number, to: number, width: number): number[] {
  const dy = Math.floor(to / width) - Math.floor(from / width);
  const dx = to % width - from % width;
  if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return [];
  return Array.from({ length: Math.max(Math.abs(dx), Math.abs(dy)) + 1 },
    (_, step) => from + step * (Math.sign(dy) * width + Math.sign(dx)));
}

export function makeWordSearch(shuffle: <T>(items: readonly T[]) => T[]): WordSearch {
  const [theme, source] = shuffle(themes)[0];
  const vocabulary = source.split(" ").filter((word) => word.length <= size);
  for (;;) {
    const targets = shuffle(vocabulary).slice(0, 6).sort((a, b) => b.length - a.length);
    const letters = Array<string>(size * size).fill("");
    const words: WordSearch["words"] = [];
    for (const text of targets) {
      const directionOrder = shuffle(directions).sort((a, b) => {
        const used = (direction: readonly [number, number]) =>
          words.filter(({ cells }) => cells[1] - cells[0] === direction[0] * size + direction[1]).length;
        return used(a) - used(b);
      });
      const positions = directionOrder.flatMap(([dy, dx]) => shuffle(letters.flatMap((_, from) => {
        const row = Math.floor(from / size) + (text.length - 1) * dy;
        const col = from % size + (text.length - 1) * dx;
        if (row >= size || col < 0 || col >= size) return [];
        const cells = straightCells(from, row * size + col, size);
        return cells.every((cell, i) => !letters[cell] || letters[cell] === text[i]) ? [cells] : [];
      })));
      const cells = positions[0];
      if (!cells) break;
      cells.forEach((cell, i) => { letters[cell] = text[i]; });
      words.push({ text, cells });
    }
    if (words.length !== targets.length ||
        new Set(words.map(({ cells }) => cells[1] - cells[0])).size !== directions.length) continue;
    const filled = letters.map((letter) => letter || alphabet[Math.floor(Math.random() * alphabet.length)]);
    const unique = words.every(({ text }) => {
      let matches = 0;
      for (let start = 0; start < filled.length; start++) {
        for (const [dy, dx] of directions) {
          const row = Math.floor(start / size) + dy * (text.length - 1);
          const col = start % size + dx * (text.length - 1);
          if (row >= size || col < 0 || col >= size) continue;
          const cells = straightCells(start, row * size + col, size);
          const read = cells.map((cell) => filled[cell]).join("");
          if (read === text || [...read].reverse().join("") === text) matches++;
        }
      }
      return matches === 1;
    });
    if (unique) return { size, theme, letters: filled, words };
  }
}
