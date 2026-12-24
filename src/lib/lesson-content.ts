import {
  MASKS,
  applyMoves,
  invertMoves,
  isMask,
  maskedState,
  splitMoves,
  unknownMove,
  type MaskName,
} from "./cube/index.ts";

// Lessons are plain text so an admin can edit them in a text box:
//
//   ## Judul bagian
//   Paragraf dengan **kata tebal**.
//   - butir daftar
//
//   :::peraga
//   judul: Garis
//   pegang: z2              posisi pegang sebelum gerakan
//   sorot: palang-kuning    keping lain dibuat abu-abu
//   gerakan: F R U R' U' F'
//   ulang: 2
//   ubin: tidak             sembunyikan ubin gerakan
//   tombol: Peragakan dua kali
//   Penjelasan di bawah judul.
//   :::
//
//   :::notasi
//   :::

export type Demo = {
  title: string | null;
  hold: string[];
  mask: MaskName | null;
  /** One round of the formula. */
  moves: string[];
  repeat: number;
  showTiles: boolean;
  button: string | null;
  body: string[];
};
export type LessonBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "list"; items: string[] }
  | { type: "notation" }
  | { type: "demo"; demo: Demo };

type Problem = { line: number; message: string };

function readDemo(lines: string[], at: number, problems: Problem[]): Demo {
  const demo: Demo = {
    title: null,
    hold: [],
    mask: null,
    moves: [],
    repeat: 1,
    showTiles: true,
    button: null,
    body: [],
  };
  let settings = true;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const setting = settings ? /^([a-z]+):\s*(.*)$/.exec(line) : null;
    if (!setting) {
      settings = false;
      demo.body.push(line);
      return;
    }
    const [, key, value] = setting;
    const fail = (message: string) => problems.push({ line: at + i, message });
    const moves = () => {
      const list = splitMoves(value);
      const wrong = unknownMove(list, 3);
      if (wrong) {
        fail(`Notasi "${wrong}" tidak dikenal.`);
        return [];
      }
      return list;
    };
    if (key === "judul") demo.title = value;
    else if (key === "tombol") demo.button = value;
    else if (key === "pegang") demo.hold = moves();
    else if (key === "gerakan") demo.moves = moves();
    else if (key === "ubin") demo.showTiles = value !== "tidak";
    else if (key === "ulang") {
      const n = Number(value);
      if (Number.isInteger(n) && n >= 1 && n <= 12) demo.repeat = n;
      else fail("Isi ulang dengan angka 1 sampai 12.");
    } else if (key === "sorot") {
      if (isMask(value)) demo.mask = value;
      else
        fail(`Sorotan "${value}" tidak ada. Pilihannya: ${MASKS.join(", ")}.`);
    } else fail(`Pengaturan "${key}" tidak dikenal.`);
  });
  return demo;
}

export function parseLesson(content: string): {
  blocks: LessonBlock[];
  problems: Problem[];
} {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: LessonBlock[] = [];
  const problems: Problem[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
    } else if (line.startsWith(":::")) {
      const name = line.slice(3).trim();
      const start = i + 1;
      let end = start;
      while (end < lines.length && lines[end].trim() !== ":::") end++;
      if (end === lines.length)
        problems.push({
          line: i + 1,
          message: `Blok ":::${name}" belum ditutup dengan ":::".`,
        });
      if (name === "notasi") blocks.push({ type: "notation" });
      else if (name === "peraga")
        blocks.push({
          type: "demo",
          demo: readDemo(lines.slice(start, end), start + 1, problems),
        });
      else
        problems.push({
          line: i + 1,
          message: `Blok "${name}" tidak dikenal. Pakai "peraga" atau "notasi".`,
        });
      i = end + 1;
    } else if (line.startsWith("## ")) {
      blocks.push({ type: "heading", text: line.slice(3).trim() });
      i++;
    } else if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("- "))
        items.push(lines[i++].trim().slice(2));
      blocks.push({ type: "list", items });
    } else {
      const text: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^\s*(:::|## |- )/.test(lines[i])
      )
        text.push(lines[i++].trim());
      blocks.push({ type: "paragraph", text: text.join(" ") });
    }
  }
  return { blocks, problems };
}

/** Moves of all rounds, and the cube they start from so they end solved. */
export function demoSetup(demo: Demo): { start: string; moves: string[] } {
  const moves = Array.from({ length: demo.repeat }, () => demo.moves).flat();
  const held = applyMoves(maskedState(demo.mask), 3, demo.hold);
  return { start: applyMoves(held, 3, invertMoves(moves)), moves };
}

/** Splits "biasa **tebal** biasa" into parts; odd parts are bold. */
export const boldParts = (text: string) => text.split("**");
