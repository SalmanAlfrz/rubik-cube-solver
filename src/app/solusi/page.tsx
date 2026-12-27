import { redirect } from "next/navigation";
import { SolutionLoader } from "@/components/solver/solution-view";
import { pageTitle } from "@/i18n/server";
import { checkCube, isFace, sizeOf } from "@/lib/cube";
import { getSession } from "@/lib/session";

export const generateMetadata = pageTitle((m) => m.solution.title);

export default async function SolutionPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { rubik, cara, rumus } = await searchParams;
  const cubeState = typeof rubik === "string" ? rubik : "";
  const size = sizeOf(cubeState);
  // An address without a solvable cube has nothing to show.
  if (!size || ![...cubeState].every(isFace) || checkCube(cubeState).length)
    redirect("/isi-warna");
  return (
    <SolutionLoader
      key={cubeState}
      size={size}
      cubeState={cubeState}
      mode={cara === "kamera" ? "camera" : "manual"}
      initialMethod={size === 3 && rumus === "m-slice" ? "m-slice" : "normal"}
      signedIn={Boolean(await getSession())}
    />
  );
}
