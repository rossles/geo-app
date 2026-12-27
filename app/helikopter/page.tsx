"use client";

import dynamic from "next/dynamic";

const HelicopterGame = dynamic(() => import("@/components/HelicopterGame"), {
  ssr: false,
  loading: () => <p className="subtitle">De helikopter wordt opgeladen…</p>,
});

export default function HelikopterPage() {
  return <HelicopterGame />;
}
