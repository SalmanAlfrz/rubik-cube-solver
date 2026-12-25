"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Grid3x3, SwitchCamera } from "lucide-react";
import { MiniCube } from "@/components/cube";
import { Button } from "@/components/ui/button";
import { saveDraft } from "@/lib/browser-store";
import {
  COLORS,
  EMPTY,
  FACES,
  FACE_NAMES,
  FILL_ORDER,
  PALETTE,
  type Face,
} from "@/lib/cube";
import {
  readColor,
  sampleGrid,
  toLab,
  type References,
  type Rgb,
} from "@/lib/scan";
import { colorLabel, gridSize } from "./face-grid";

const AIM = 0.7;
const SHOW: Record<Face, string> = {
  F: "Hadapkan pusat hijau ke kamera, dengan pusat putih di atas.",
  R: "Hadapkan pusat merah ke kamera. Putih tetap di atas.",
  B: "Hadapkan pusat biru ke kamera. Putih tetap di atas.",
  L: "Hadapkan pusat oranye ke kamera. Putih tetap di atas.",
  U: "Hadapkan pusat putih ke kamera, dengan pusat hijau di bawah.",
  D: "Hadapkan pusat kuning ke kamera, dengan pusat hijau di atas.",
};

type Stage = "guide" | "blocked" | "scan";
type Cell = { color: Face; sure: boolean; rgb: Rgb };

function cameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Browser belum mengizinkan situs ini memakai kamera. Buka pengaturan izin di sebelah alamat situs, izinkan kamera, lalu coba lagi.";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "Tidak ada kamera yang ditemukan di perangkat ini. Sambungkan kamera, lalu coba lagi.";
  if (name === "NotReadableError")
    return "Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, lalu coba lagi.";
  return "Browser ini tidak bisa membuka kamera. Kamera hanya bekerja di alamat https atau localhost.";
}

export function CameraScan() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<Stage>("guide");
  const [problem, setProblem] = useState("");
  const [opening, setOpening] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameras, setCameras] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const [step, setStep] = useState(0);
  const [sides, setSides] = useState<Partial<Record<Face, Cell[]>>>({});
  const [cells, setCells] = useState<Cell[] | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [otherSide, setOtherSide] = useState<Face | null>(null);
  const face = FILL_ORDER[step];

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  async function open(deviceId?: string) {
    setOpening(true);
    setReady(false);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
      const next = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          ...(deviceId
            ? { deviceId: { exact: deviceId } }
            : { facingMode: { ideal: "environment" } }),
        },
      });
      const devices = await navigator.mediaDevices.enumerateDevices();
      setCameras(
        devices.filter((d) => d.kind === "videoinput").map((d) => d.deviceId),
      );
      setStream(next);
      setStage("scan");
    } catch (error) {
      setStream(null);
      setProblem(cameraProblem(error));
      setStage("blocked");
    } finally {
      setOpening(false);
    }
  }

  function switchCamera() {
    const now = stream?.getVideoTracks()[0]?.getSettings().deviceId ?? "";
    open(cameras[(cameras.indexOf(now) + 1) % cameras.length]);
  }

  /** Colors seen so far under this light: the centers, plus corrections. */
  function learned(extra?: Rgb): References {
    const list: References = {};
    for (const side of FACES)
      for (const cell of sides[side] ?? [])
        if (cell.sure) list[cell.color] ??= toLab(cell.rgb);
    for (const side of FACES) {
      const center = sides[side]?.[4];
      if (center) list[side] = toLab(center.rgb);
    }
    if (extra) list[face] = toLab(extra);
    return list;
  }

  function capture() {
    const el = video.current;
    if (!el?.videoWidth) return;
    const samples = sampleGrid(el, el.getBoundingClientRect(), AIM);
    if (samples.length !== 9) return;
    const references = learned(samples[4]);
    const next = samples.map((rgb, i): Cell => ({
      rgb,
      // The center tells us which side this is, so it is known for sure.
      ...(i === 4 ? { color: face, sure: true } : readColor(rgb, references)),
    }));
    const center = readColor(samples[4], learned());
    setOtherSide(center.sure && center.color !== face ? center.color : null);
    setCells(next);
    const doubt = next.findIndex((cell) => !cell.sure);
    setActive(doubt < 0 ? null : doubt);
  }

  function correct(color: Face) {
    if (active === null || !cells) return;
    const next = cells.map((cell, i) =>
      i === active ? { ...cell, color, sure: true } : cell,
    );
    setCells(next);
    const doubt = next.findIndex((cell) => !cell.sure);
    setActive(doubt < 0 ? null : doubt);
  }

  function accept() {
    if (!cells) return;
    const next = { ...sides, [face]: cells };
    setSides(next);
    setCells(null);
    setActive(null);
    setOtherSide(null);
    if (step < 5) return setStep(step + 1);
    setStream(null);
    saveDraft({
      size: 3,
      mode: "camera",
      state: FACES.map((side) =>
        next[side]!.map((cell) => cell.color).join(""),
      ).join(""),
    });
    router.push("/isi-warna");
  }

  const doubtful = cells?.some((cell) => !cell.sure) ?? false;
  return (
    <div className="wrap">
      <div className="page-title">
        <div>
          <h1>Scan dengan kamera</h1>
          <p>Untuk kubus 3x3. Ukuran lain bisa diisi manual.</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/isi-warna">
            <Grid3x3 className="icon" aria-hidden />
            Isi manual saja
          </Link>
        </Button>
      </div>

      {stage === "guide" && (
        <section className="two-up">
          <div className="stack gap-6">
            <h2>Siapkan kubusmu</h2>
            <ol className="numbered mt-0">
              <li>
                <div>
                  <h3>Cari cahaya yang rata</h3>
                  <p>
                    Dekat jendela atau di bawah lampu putih. Lampu kuning
                    membuat putih, kuning, dan oranye sulit dibedakan.
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <h3>Pegang di pinggirnya</h3>
                  <p>
                    Jari jangan menutup stiker, dan miringkan sedikit kalau ada
                    pantulan.
                  </p>
                </div>
              </li>
              <li>
                <div>
                  <h3>Mulai dari sisi hijau</h3>
                  <p>
                    Pusat hijau menghadap kamera, putih di atas. Kami memandu
                    urutan sisi berikutnya.
                  </p>
                </div>
              </li>
            </ol>
            <div className="line">
              <Button size="lg" disabled={opening} onClick={() => open()}>
                <Camera className="icon" aria-hidden />
                {opening ? "Membuka kamera…" : "Nyalakan kamera"}
              </Button>
            </div>
            <p className="fine dim">
              Gambar diproses di perangkatmu dan tidak disimpan.
            </p>
          </div>
          <div className="stage h-[420px] max-[800px]:h-[280px]">
            <MiniCube
              state="FUDDUFBRDFRBURBBULLBRBFFLDUBRRFDRRFFDLDLLUUDURLLDBBULF"
              className="h-full w-full"
            />
          </div>
        </section>
      )}

      {stage === "blocked" && (
        <div className="warning" role="alert">
          <div>
            <strong>Kamera tidak bisa dibuka</strong>
            <p>
              {problem} Mengisi warna secara manual selalu bisa tanpa kamera.
            </p>
            <div className="line">
              <Button asChild>
                <Link href="/isi-warna">Isi warna manual</Link>
              </Button>
              <Button
                variant="outline"
                disabled={opening}
                onClick={() => open()}
              >
                Coba lagi
              </Button>
            </div>
          </div>
        </div>
      )}

      {stage === "scan" && (
        <section>
          <div className="scan-sides" aria-hidden>
            {FILL_ORDER.map((f, i) => (
              <span
                key={f}
                data-color={f}
                className={i < step ? "is-done" : i === step ? "is-now" : ""}
              >
                {FACE_NAMES[f]}
              </span>
            ))}
          </div>
          <div className="workbench">
            <div className="stack">
              <div className="holding min-h-0" aria-live="polite">
                <h2>
                  Sisi {FACE_NAMES[face].toLowerCase()}, pusat{" "}
                  {COLORS[face].name.toLowerCase()}
                </h2>
                <p>{SHOW[face]}</p>
              </div>
              <div className="camera">
                <video
                  ref={video}
                  autoPlay
                  muted
                  playsInline
                  aria-label="Gambar dari kameramu"
                  onLoadedData={() => setReady(true)}
                />
                <div className="aim" aria-hidden>
                  {Array.from({ length: 9 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                {cells && <span key={step} className="flash" />}
              </div>
              <div className="line fills">
                <Button
                  size="lg"
                  className="max-[800px]:w-full"
                  disabled={!ready || cells !== null}
                  onClick={capture}
                >
                  <Camera className="icon" aria-hidden />
                  Ambil gambar sisi ini
                </Button>
                {cameras.length > 1 && (
                  <Button
                    variant="ghost"
                    disabled={opening}
                    onClick={switchCamera}
                  >
                    <SwitchCamera className="icon" aria-hidden />
                    Ganti kamera
                  </Button>
                )}
              </div>
            </div>
            <div className="stack">
              <div className="holding min-h-0">
                <h2>Warna yang terbaca</h2>
                <p aria-live="polite">
                  {!cells
                    ? "Paskan sisi kubus di dalam kotak, lalu ambil gambarnya."
                    : otherSide
                      ? `Pusat yang terlihat sepertinya ${COLORS[otherSide].name.toLowerCase()}, bukan ${COLORS[face].name.toLowerCase()}. Pastikan sisinya benar, atau ambil ulang.`
                      : doubtful
                        ? "Stiker bergaris kurang yakin. Pilih warna yang benar untuk stiker yang disorot."
                        : active !== null
                          ? "Pilih warna yang benar untuk stiker yang disorot."
                          : "Cocokkan dengan kubusmu. Tekan stiker mana pun yang salah untuk mengganti warnanya."}
                </p>
              </div>
              <div className="work mt-0">
                <div className="face scan-face" style={gridSize(3)}>
                  {Array.from({ length: 9 }, (_, i) => {
                    const cell = cells?.[i];
                    const name = cell ? colorLabel(cell.color) : "";
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`sticker${active === i ? " is-active" : ""}${cell && !cell.sure ? " is-wrong" : ""}`}
                        data-color={cell?.color ?? EMPTY}
                        disabled={!cell || i === 4}
                        aria-label={`Baris ${Math.floor(i / 3) + 1} kolom ${(i % 3) + 1}, ${name || "kosong"}${cell && !cell.sure ? ", kurang yakin" : ""}`}
                        onClick={() => setActive(i)}
                      >
                        <span>
                          {name}
                          {cell && !cell.sure && "?"}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div
                  className="frame palette"
                  role="group"
                  aria-label="Ganti warna stiker yang dipilih"
                >
                  {PALETTE.map((f) => (
                    <button
                      key={f}
                      type="button"
                      data-color={f}
                      disabled={active === null}
                      onClick={() => correct(f)}
                    >
                      <span>{COLORS[f].name}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="line fills">
                <Button
                  size="lg"
                  className="max-[800px]:w-full"
                  disabled={!cells || doubtful}
                  onClick={accept}
                >
                  {step < 5
                    ? "Warnanya benar, lanjut"
                    : "Warnanya benar, selesai"}
                </Button>
                {cells && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setCells(null);
                      setActive(null);
                      setOtherSide(null);
                    }}
                  >
                    Ambil ulang
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
