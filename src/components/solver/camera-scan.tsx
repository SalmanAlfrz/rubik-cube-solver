"use client";

import {
  useEffect,
  useEffectEvent,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  FlipHorizontal2,
  Grid3x3,
  RotateCcw,
  SwitchCamera,
} from "lucide-react";
import { MiniCube } from "@/components/cube";
import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";
import { fill } from "@/i18n/text";
import { saveDraft } from "@/lib/browser-store";
import { EMPTY, FILL_ORDER, type Face } from "@/lib/cube";
import { readCamera, readColor } from "@/lib/scan";
import {
  NEW_SCAN,
  guidance,
  learnedColors,
  missingSides,
  readCube,
  scanReducer,
  sideAsHeld,
  sideColors,
  turnPose,
  type Shot,
  type Turn,
} from "@/lib/scan-cube";
import { gridSize } from "./face-grid";
import { TurnGuide } from "./turn-guide";

/** Height of the aiming square as a part of the picture; also in cube.css. */
const AIM = 0.7;
/** Time between two looks at the camera picture, in ms. */
const PACE = 100;
type Stage = "guide" | "blocked" | "scan";

/** Swaps left and right in a list of nine, for a mirrored picture. */
const flipped = <T,>(cells: T[]) =>
  cells.map((_, i) => cells[i + 2 - 2 * (i % 3)]);
const FLIPPED_TURN: Record<Turn, Turn> = {
  left: "right",
  right: "left",
  up: "up",
  down: "down",
};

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
  const { m, sentences } = useText();
  const text = m.scan;
  const video = useRef<HTMLVideoElement>(null);
  const [stage, setStage] = useState<Stage>("guide");
  const [problem, setProblem] =
    useState<ReturnType<typeof cameraProblem>>("unsupported");
  const [opening, setOpening] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameras, setCameras] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  const [mirror, setMirror] = useState(true);

  const [scan, dispatch] = useReducer(scanReducer, NEW_SCAN);
  const pixels = useRef<CanvasRenderingContext2D | null>(null);
  const missing = missingSides(scan.sides);
  const complete = !missing.length;

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((track) => track.stop());
  }, [stream]);

  function look() {
    pixels.current ??= document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });
    const el = video.current;
    return el && pixels.current
      ? readCamera(el, el.getBoundingClientRect(), AIM, pixels.current)
      : null;
  }
  const watch = useEffectEvent(() =>
    dispatch({ type: "frame", view: look(), now: performance.now() }),
  );
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    // On a phone the picture and what to do next fit together once the title
    // is out of the way.
    if (stage === "scan" && matchMedia("(max-width: 800px)").matches)
      section.current?.scrollIntoView({ block: "start" });
  }, [stage]);

  const watching = stage === "scan" && ready && !complete;
  useEffect(() => {
    if (!watching) return;
    const timer = setInterval(watch, PACE);
    return () => clearInterval(timer);
  }, [watching]);

  const finish = useEffectEvent(() => {
    saveDraft({
      size: 3,
      mode: "camera",
      state: readCube(scan.sides as Record<Face, Shot>),
    });
    router.push("/isi-warna");
  });
  useEffect(() => {
    if (!complete) return;
    // Long enough to see that the last side was kept.
    const timer = setTimeout(finish, 900);
    return () => clearTimeout(timer);
  }, [complete]);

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
      // A camera that points at you works like a mirror. One on the back of a
      // phone shows things as they are.
      const { facingMode } = next.getVideoTracks()[0]?.getSettings() ?? {};
      setMirror(facingMode !== "environment");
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

  const { from, turn, to, lost } = guidance(scan);
  const { live } = scan;
  /** A side we do not have yet is in the aiming square. */
  const found = live && !scan.sides[live.face] ? live : null;
  /** Left and right as they are in the picture. */
  const inPicture = <T,>(cells: T[]) => (mirror ? flipped(cells) : cells);
  const colors = learnedColors(scan.sides);
  const dots =
    found &&
    inPicture(
      found.cells.map((rgb, i) =>
        i === 4 ? found.face : readColor(rgb, colors),
      ),
    );
  const pictureTurn = turn && (mirror ? FLIPPED_TURN[turn] : turn);
  const center = (face: Face) =>
    fill(m.fill.sideCenter, { side: m.side[face], color: m.color[face] });
  // One instruction per side. It stays until that side is kept, however much
  // the picture shakes; the dots show what the camera sees in the meantime.
  const [title, advice] = complete
    ? [text.complete, text.completeText]
    : pictureTurn
      ? [
          text.turn[pictureTurn],
          lost ? text.aim : fill(text.until, { color: m.color[to.front] }),
        ]
      : from
        ? [center(to.front), text.aim]
        : [text.begin, text.start];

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
        <section ref={section}>
          <div className="workbench">
            <div className="stack">
              <div className="holding" aria-live="polite">
                <h2>{title}</h2>
                <p>{advice}</p>
              </div>
              <div className="camera">
                <video
                  ref={video}
                  className={mirror ? "is-mirrored" : ""}
                  autoPlay
                  muted
                  playsInline
                  aria-label={text.video}
                  onLoadedData={() => setReady(true)}
                />
                <div
                  className="aim"
                  style={{ "--held": found?.held ?? 0 } as CSSProperties}
                  aria-hidden
                >
                  {Array.from({ length: 9 }, (_, i) => (
                    <i key={i} data-color={dots?.[i]} />
                  ))}
                </div>
                {ready && !complete && (turn || !from) && (
                  <TurnGuide
                    key={`${scan.kept} ${scan.idle} ${mirror}`}
                    away={!!found && found.held > 0.2}
                    turn={pictureTurn}
                    from={inPicture(sideAsHeld(scan.sides, from ?? to))}
                    to={
                      lost
                        ? Array(9).fill(EMPTY)
                        : inPicture(
                            sideAsHeld(
                              scan.sides,
                              turn ? to : turnPose(to, "down"),
                            ),
                          )
                    }
                  />
                )}
                {scan.kept > 0 && <span key={scan.kept} className="flash" />}
              </div>
              <div className="line fills">
                <Button
                  variant="outline"
                  disabled={!ready || complete}
                  onClick={() => dispatch({ type: "take", view: look() })}
                >
                  <Camera className="icon" aria-hidden />
                  {text.capture}
                </Button>
                <Button
                  variant={mirror ? "outline" : "ghost"}
                  aria-pressed={mirror}
                  onClick={() => setMirror(!mirror)}
                >
                  <FlipHorizontal2 className="icon" aria-hidden />
                  {text.mirror}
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
              <p className="fine dim">{text.help}</p>
            </div>
            <div className="stack">
              <div className="holding">
                <h2>{fill(m.fill.progress, { n: 6 - missing.length })}</h2>
                <p>{text.net}</p>
              </div>
              <div className="scan-net" role="group" aria-label={text.read}>
                {FILL_ORDER.map((face) => {
                  const known = sideColors(scan.sides, face);
                  const now = !complete && !lost && to.front === face;
                  return (
                    <button
                      key={face}
                      type="button"
                      data-side={face}
                      className={now ? "is-now" : ""}
                      disabled={!known || complete}
                      aria-label={
                        known ? `${center(face)}. ${text.again}` : center(face)
                      }
                      onClick={() => dispatch({ type: "redo", face })}
                    >
                      <span className="face" style={gridSize(3)}>
                        {Array.from({ length: 9 }, (_, i) => (
                          <i
                            key={i}
                            data-color={known?.[i] ?? (i === 4 ? face : ".")}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
              {scan.kept > 0 && !complete && (
                <div className="line">
                  <Button
                    variant="ghost"
                    onClick={() => dispatch({ type: "restart" })}
                  >
                    <RotateCcw className="icon" aria-hidden />
                    {text.restart}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
