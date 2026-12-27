'use client';

import { BrandMark } from '@/components/BrandMark';

// A failure in the outer layout also removes its providers, router and styles.
// Do not expose the error, query, account, or any automatic retry of a write.
export default function GlobalError() {
  return (
    <html lang="es-VE">
      <head>
        <title>Vuelve a tu panel · MAYAMI</title>
        <meta name="robots" content="noindex,nofollow" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style>{`
          :root { color-scheme:light; --bg:#f8f7fc; --fg:#1b1826; --soft:#514d61; --action:#6226de; --on:white; }
          @media(prefers-color-scheme:dark) {
            :root { color-scheme:dark; --bg:#16141e; --fg:#fff; --soft:#d9d6e3; --action:#b69aff; --on:#211638; }
          }
          * { box-sizing:border-box; }
          body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.5 system-ui,sans-serif; }
          main { width:min(100%,440px); margin:auto; padding:32px 22px; text-align:center; min-height:100svh;
            display:flex; flex-direction:column; justify-content:center; align-items:center; }
          picture, img { width:136px; height:auto; display:block; margin:0 auto; }
          h1 { margin:30px 0 12px; font-size:clamp(24px,6vw,32px); line-height:1.18; letter-spacing:-.03em; }
          p { margin:0 0 22px; color:var(--soft); }
          button { min-height:48px; display:flex; align-items:center; justify-content:center; width:100%;
            text-decoration:none; font:inherit; font-weight:650; border:0; border-radius:14px; padding:10px; cursor:pointer; }
          button { background:var(--action); color:var(--on); }
          form { margin-top:8px; width:100%; }
          form button { color:var(--action); background:transparent; }
          :focus-visible { outline:3px solid var(--action); outline-offset:3px; }
        `}</style>
      </head>
      <body>
        <main>
          <BrandMark access />
          <h1>No pudimos cargar el panel</h1>
          <p>Revisa tu conexión y vuelve a abrir la página.</p>
          <button type="button" onClick={() => {
            window.location.reload();
          }}>Volver a cargar</button>
          <form action="/" method="get"><button type="submit">Ir al inicio del panel</button></form>
        </main>
      </body>
    </html>
  );
}
