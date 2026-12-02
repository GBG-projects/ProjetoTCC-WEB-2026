"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

function Conteudo() {
  const token = useSearchParams().get("token") ?? "";
  const deepLink = `focusflow://RedefinePassword?token=${encodeURIComponent(token)}`;

  useEffect(() => {
  if (!token) return;

  const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);

  if (isMobile) {
    window.location.href = deepLink;
  } else {
    window.location.replace(`/redefinir-senha?token=${encodeURIComponent(token)}`);
  }
}, [token, deepLink]);
  return (
    <main style={{ textAlign: "center", padding: "48px 16px" }}>
      <h2>Focus Flow</h2>
      <p>Abrindo o aplicativo...</p>
      <a href={deepLink}>Abrir no aplicativo</a>
    </main>
  );
}

export default function AbrirApp() {
  return (
    <Suspense fallback={null}>
      <Conteudo />
    </Suspense>
  );
}