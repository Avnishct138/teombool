/**
 * English version of the Uttarakhand Board Class 9 study-guide page.
 *
 * The Hindi page carries Hindi / Sanskrit / Kritika textbook exercises. Those
 * are textbook content, so instead of reproducing them in English this page
 * gives the English reader the same study map and points at the official
 * books (NCERT English PDFs and the official Uttarakhand board sites).
 */

export const UKB_STUDY_GUIDE_EN = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Uttarakhand Board Class 9 · Study guide (English) | Te'oM</title>
  <meta name="description" content="English study map for Uttarakhand Board Class 9 — Sanskrit, Kritika, Hindi and Mathematics, with links to the official textbooks.">
  <style>
    :root { color-scheme: dark; --bg:#07111c; --panel:#0f1c28; --ink:#eaf6f2; --muted:#a9c0b8; --line:#24463c; --green:#7fe3c8; }
    * { box-sizing:border-box; }
    body { margin:0; background:radial-gradient(ellipse at 78% -10%,#173a31 0,transparent 45%),var(--bg); color:var(--ink); font:16px/1.7 system-ui,-apple-system,"Noto Sans Devanagari","Mangal",sans-serif; }
    a { color:var(--green); text-underline-offset:4px; }
    a:focus-visible { outline:3px solid #ffd27a; outline-offset:3px; border-radius:4px; }
    .wrap { width:min(1080px,calc(100% - 36px)); margin-inline:auto; }
    header { border-bottom:1px solid #ffffff18; }
    .nav { min-height:64px; display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; }
    .brand { color:var(--ink); font-weight:750; text-decoration:none; }
    .navlinks { display:flex; flex-wrap:wrap; gap:16px; font-size:.92rem; }
    .navlinks a { color:var(--muted); text-decoration:none; }
    .navlinks a:hover { color:var(--green); }
    main { padding:44px 0 60px; }
    h1 { margin:0 0 10px; font-size:clamp(1.8rem,4.6vw,2.8rem); line-height:1.2; }
    h2 { margin:0 0 8px; font-size:1.25rem; }
    p { margin:.5rem 0; }
    .lead { max-width:760px; color:var(--muted); }
    .notice { margin:26px 0; padding:18px 20px; border:1px solid #ffd27a70; border-left:5px solid #ffd27a; border-radius:14px; background:#3a2f1844; color:#f2e6c9; }
    .notice strong { color:#ffe5ab; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:14px; margin-top:22px; }
    .card { padding:18px; border:1px solid var(--line); border-radius:16px; background:var(--panel); }
    .card h3 { margin:0 0 6px; font-size:1.05rem; }
    .card p { color:var(--muted); font-size:.94rem; }
    .count { display:inline-block; margin-bottom:8px; padding:3px 10px; border:1px solid #7fe3c866; border-radius:999px; color:var(--green); font-size:.76rem; font-weight:700; }
    .links { display:flex; flex-wrap:wrap; gap:12px; margin-top:26px; }
    .button { display:inline-block; padding:9px 15px; border:1px solid var(--green); border-radius:999px; background:#7fe3c812; color:var(--green); font-weight:700; text-decoration:none; }
    .button:hover { background:#7fe3c824; }
    ul.plain { margin:8px 0 0; padding-left:1.15rem; color:var(--muted); }
    ul.plain li { padding:3px 0; }
    footer { padding:24px 0 40px; border-top:1px solid #ffffff18; color:var(--muted); font-size:.92rem; }
  </style>
</head>
<body>
  <header>
    <div class="wrap nav">
      <a class="brand" href="/">Te'oM</a>
      <nav class="navlinks" aria-label="Page navigation">
        <a href="/">← Home</a>
        <a href="/hi/uttarakhand-board/class-9/study-guide">Hindi version</a>
        <a href="/hi/ncert">NCERT Study</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
    <h1>Uttarakhand Board · Class 9 — study guide (English)</h1>
    <p class="lead">
      An English map of the Class 9 Uttarakhand Board study helper: what is covered in each
      subject, and where the official textbooks live. The Hindi version of this page keeps the
      original Hindi, Sanskrit and Kritika exercise text.
    </p>

    <div class="notice">
      <p><strong>Why the exercises stay in Hindi / Sanskrit.</strong></p>
      <p>
        The exercise sets on the Hindi page are textbook content (Sanskrit, Kritika and Hindi
        literature papers, and the Mathematics chapter). Those books are published in Hindi and
        Sanskrit, so the English page points to the official sources instead of reprinting them.
        Use the language switcher to go back to the Hindi page whenever you want the full
        question-and-answer material.
      </p>
    </div>

    <div class="grid">
      <article class="card">
        <span class="count">20 questions</span>
        <h3>🕉️ Sanskrit</h3>
        <p>Lessons 1–7 (Sambodhini): Panchprayag, Vachanamritam, Maharshi Valmiki, the forest wealth of Uttarakhand, Chandrayaan and Sangathita Vayam — with the meaning of each shloka.</p>
        <p class="muted">Read the exercises in the Hindi version of this page.</p>
      </article>

      <article class="card">
        <span class="count">10 questions</span>
        <h3>📘 Kritika</h3>
        <p>The supplementary textbook lessons: prose, poetry and grammar — sentence formation, samasa, alankara, ras and muhavara.</p>
        <p class="muted">Read the exercises in the Hindi version of this page.</p>
      </article>

      <article class="card">
        <span class="count">50 questions</span>
        <h3>📚 Hindi</h3>
        <p>Prose, poetry and grammar: sentence formation, sandhi-vichched, samasa-vigrah, alankara, ras, muhavara and the prose/poetry lessons.</p>
        <p class="muted">Read the exercises in the Hindi version of this page.</p>
      </article>

      <article class="card">
        <span class="count">Mathematics</span>
        <h3>📐 Surface area and volume</h3>
        <p>Surface area and volume — cube, cuboid, cylinder, cone, sphere and hemisphere, with the checked solutions.</p>
        <p><a href="/hi/uttarakhand-board/class-9/mathematics/surface-area-volume">Hindi chapter page</a> · <a href="https://ncert.nic.in/textbook/pdf/iemex111.pdf" target="_blank" rel="noopener">Official NCERT English PDF</a></p>
      </article>
    </div>

    <h2 style="margin-top:34px">Official sources</h2>
    <ul class="plain">
      <li><a href="https://ncert.nic.in/textbook.php" target="_blank" rel="noopener">NCERT textbooks (official index)</a> — the English Class 9 books, including Mathematics chapter 1 (Coordinates) and the Science chapters.</li>
      <li><a href="https://ncert.nic.in/textbook/pdf/iemex101.pdf" target="_blank" rel="noopener">NCERT Class 9 Mathematics (English) — Coordinate Geometry</a></li>
      <li><a href="https://ncert.nic.in/textbook/pdf/iess103.pdf" target="_blank" rel="noopener">NCERT Class 9 Science (English) — chapter 3</a></li>
      <li><a href="https://ubse.uk.gov.in/" target="_blank" rel="noopener">Uttarakhand Board of School Education (official site)</a></li>
      <li><a href="https://scert.uk.gov.in/" target="_blank" rel="noopener">SCERT Uttarakhand (state textbooks)</a></li>
    </ul>

    <div class="links">
      <a class="button" href="/hi/uttarakhand-board/class-9/study-guide">← Full Hindi page</a>
      <a class="button" href="/">Te'oM home</a>
    </div>
  </main>
  <footer>
    <div class="wrap">
      <div>Te'oM · Uttarakhand Board Class 9 study guide (English) · unofficial study aid — always cross-check with your prescribed book and teacher.</div>
    </div>
  </footer>
</body>
</html>
`;
