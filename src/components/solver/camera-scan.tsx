"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Camera, Grid3x3, SwitchCamera } from "lucide-react";
import { MiniCube } from "@/components/cube";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { saveDraft } from "@/lib/browser-store";
import { EMPTY, FACES, FILL_ORDER, PALETTE, type Face } from "@/lib/cube";
import {
  readColor,
  sampleGrid,
  toLab,
  type References,
  type Rgb,
} from "@/lib/scan";
import { gridSize } from "./face-grid";
import { StickerName } from "./sticker-name";

const AIM = 0.7;
type Stage = "guide" | "blocked" | "scan";
type Cell = { color: Face; sure: boolean; rgb: Rgb };

/** Why the camera did not open; the texts are in `scan`. */
function cameraProblem(error: unknown) {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "denied";
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return "missing";
  return name === "NotReadableError" ? "busy" : "unsupported";
}

export function CameraScan() {
  const router = useRouter();
  const { m, capitalize, sentences } = useText();
  const text = m.scan;
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<Stage>("guide");
  const [problem, setProblem] =
    useState<ReturnType<typeof cameraProblem>>("unsupported");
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
          <h1>{m.home.scan}</h1>
          <p>{text.intro}</p>
        </div>
        <Button asChild variant="outline">
          <Link href="/isi-warna">
            <Grid3x3 className="icon" aria-hidden />
            {text.manual}
          </Link>
        </Button>
      </div>

      {stage === "guide" && (
        <section className="two-up">
          <div className="stack gap-6">
            <h2>{text.prepare}</h2>
            <ol className="numbered mt-0">
              <li>
                <div>
                  <h3>{text.light}</h3>
                  <p>{text.lightText}</p>
                </div>
              </li>
              <li>
                <div>
                  <h3>{text.grip}</h3>
                  <p>{text.gripText}</p>
                </div>
              </li>
              <li>
                <div>
                  <h3>{text.begin}</h3>
                  <p>{text.beginText}</p>
                </div>
              </li>
            </ol>
            <div className="line">
              <Button size="lg" disabled={opening} onClick={() => open()}>
                <Camera className="icon" aria-hidden />
                {opening ? text.opening : text.open}
              </Button>
            </div>
            <p className="fine dim">{text.privacy}</p>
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
            <strong>{text.blocked}</strong>
            <p>{sentences(text[problem], text.withoutCamera)}</p>
            <div className="line">
              <Button asChild>
                <Link href="/isi-warna">{text.fillManually}</Link>
              </Button>
              <Button
                variant="outline"
                disabled={opening}
                onClick={() => open()}
              >
                {m.common.retry}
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
                {capitalize(m.side[f])}
              </span>
            ))}
          </div>
          <div className="workbench">
            <div className="stack">
              <div className="holding min-h-0" aria-live="polite">
                <h2>
                  {fill(m.fill.sideCenter, {
                    side: m.side[face],
                    color: m.color[face],
                  })}
                </h2>
                <p>{text.show[face]}</p>
              </div>
              <div className="camera">
                <video
                  ref={video}
                  autoPlay
                  muted
                  playsInline
                  aria-label={text.video}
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
                  {text.capture}
                </Button>
                {cameras.length > 1 && (
                  <Button
                    variant="ghost"
                    disabled={opening}
                    onClick={switchCamera}
                  >
                    <SwitchCamera className="icon" aria-hidden />
                    {text.switch}
                  </Button>
                )}
              </div>
            </div>
            <div className="stack">
              <div className="holding min-h-0">
                <h2>{text.read}</h2>
                <p aria-live="polite">
                  {!cells
                    ? text.aim
                    : otherSide
                      ? fill(text.otherSide, {
                          seen: m.color[otherSide],
                          wanted: m.color[face],
                        })
                      : doubtful
                        ? text.doubt
                        : active !== null
                          ? text.pick
                          : text.compare}
                </p>
              </div>
              <div className="work mt-0">
                <div className="face scan-face" style={gridSize(3)}>
                  {Array.from({ length: 9 }, (_, i) => {
                    const cell = cells?.[i];
                    const name = cell ? m.color[cell.color] : "";
                    return (
                      <button
                        key={i}
                        type="button"
                        className={`sticker${active === i ? " is-active" : ""}${cell && !cell.sure ? " is-wrong" : ""}`}
                        data-color={cell?.color ?? EMPTY}
                        disabled={!cell || i === 4}
                        aria-label={`${fill(m.fill.sticker, {
                          row: Math.floor(i / 3) + 1,
                          column: (i % 3) + 1,
                          color: name || m.fill.empty,
                        })}${cell && !cell.sure ? `, ${m.fill.unsure}` : ""}`}
                        onClick={() => setActive(i)}
                      >
                        {cell && (
                          <StickerName color={cell.color} unsure={!cell.sure} />
                        )}
                      </button>
                    );
                  })}
                </div>
                <div
                  className="frame palette"
                  role="group"
                  aria-label={text.palette}
                >
                  {PALETTE.map((f) => (
                    <button
                      key={f}
                      type="button"
                      data-color={f}
                      disabled={active === null}
                      onClick={() => correct(f)}
                    >
                      <span>{capitalize(m.color[f])}</span>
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
                  {step < 5 ? text.accept : text.finish}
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
                    {text.again}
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
