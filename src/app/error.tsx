"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap">
      <div className="empty mt-8">
        <h1>Halaman ini gagal dimuat</h1>
        <p>
          Coba muat lagi. Kalau tetap gagal, periksa apakah server dan
          databasenya sedang berjalan.
        </p>
        <Button onClick={reset}>Muat lagi</Button>
      </div>
    </div>
  );
}
