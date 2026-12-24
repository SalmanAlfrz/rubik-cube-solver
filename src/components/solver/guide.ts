import type { Face } from "@/lib/cube";

/** Which side lies above, right, below, and left of each side as you hold it. */
export const NEIGHBORS: Record<Face, [Face, Face, Face, Face]> = {
  F: ["U", "R", "D", "L"],
  R: ["U", "B", "D", "F"],
  B: ["U", "L", "D", "R"],
  L: ["U", "F", "D", "B"],
  U: ["B", "R", "F", "L"],
  D: ["F", "R", "B", "L"],
};

/** Camera angle [yaw, pitch] that brings a side to the front. */
export const SIDE_LOOKS: Record<Face, [number, number]> = {
  F: [-0.5, 0.42],
  R: [-2.07, 0.42],
  B: [-3.64, 0.42],
  L: [1.07, 0.42],
  U: [-0.4, 1.05],
  D: [-0.4, -1.05],
};

/** How to turn the real cube to see each side, in filling order. */
export const HOLD: Record<Face, string> = {
  F: "Pegang kubus dengan pusat hijau menghadapmu dan pusat putih di atas.",
  R: "Putar seluruh kubus sekali ke kiri sampai pusat merah menghadapmu. Putih tetap di atas.",
  B: "Putar sekali lagi ke kiri sampai pusat biru menghadapmu. Putih tetap di atas.",
  L: "Putar sekali lagi ke kiri sampai pusat oranye menghadapmu. Putih tetap di atas.",
  U: "Kembali ke sisi hijau, lalu miringkan kubus ke arahmu. Pusat putih menghadapmu, hijau di bawah.",
  D: "Kembali ke sisi hijau, lalu miringkan kubus menjauh. Pusat kuning menghadapmu, hijau di atas.",
};
export const HOLD_EVEN: Record<Face, string> = {
  F: "Kubus berukuran genap tidak punya stiker tengah tetap. Pilih satu posisi pegang dan jangan diganti sampai keenam sisi terisi.",
  R: "Putar seluruh kubus sekali ke kiri. Sisi atas tetap di atas.",
  B: "Putar sekali lagi ke kiri. Sisi atas tetap di atas.",
  L: "Putar sekali lagi ke kiri. Sisi atas tetap di atas.",
  U: "Kembali ke sisi depan, lalu miringkan kubus ke arahmu.",
  D: "Kembali ke sisi depan, lalu miringkan kubus menjauh.",
};
