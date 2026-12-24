(function () {
  const NEAR_MARGIN = 0.15;

  const form = document.getElementById("finder-form");
  const zInput = document.getElementById("zscore");
  const streamSelect = document.getElementById("stream");
  const searchInput = document.getElementById("search");
  const summary = document.getElementById("summary");
  const results = document.getElementById("results");

  streamSelect.innerHTML =
    '<option value="" disabled selected>Select your stream</option>' +
    STREAMS.map((s) => `<option>${s}</option>`).join("");

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function courseCard(course, z, kind) {
    const diff = z - course.cutoff;
    const label = diff >= 0 ? `+${diff.toFixed(3)} above` : `${Math.abs(diff).toFixed(3)} short`;
    return `
      <article class="card course ${kind}">
        <div>
          <h4>${escapeHtml(course.name)}</h4>
          <p class="uni">${escapeHtml(course.uni)}</p>
        </div>
        <div class="score">
          <div class="cutoff">${course.cutoff.toFixed(4)}</div>
          <div class="margin">${label}</div>
        </div>
      </article>`;
  }

  function render() {
    const z = parseFloat(zInput.value);
    const stream = streamSelect.value;
    if (Number.isNaN(z) || !stream) return;

    const query = searchInput.value.trim().toLowerCase();
    const pool = COURSES.filter(
      (c) =>
        c.streams.includes(stream) &&
        (!query || c.name.toLowerCase().includes(query) || c.uni.toLowerCase().includes(query))
    ).sort((a, b) => b.cutoff - a.cutoff);

    const eligible = pool.filter((c) => z >= c.cutoff);
    const near = pool.filter((c) => z < c.cutoff && c.cutoff - z <= NEAR_MARGIN);

    summary.hidden = false;
    summary.innerHTML = `
      <span class="pill">Z-score ${z.toFixed(4)} · ${escapeHtml(stream)}</span>
      <span class="pill ok">${eligible.length} within reach</span>
      <span class="pill near">${near.length} close</span>`;

    if (!eligible.length && !near.length) {
      results.innerHTML = `<div class="empty"><p>No courses match yet. Try a different stream or clear the filter.</p></div>`;
      return;
    }

    let html = "";
    if (eligible.length) {
      html += `<h3 class="group-title">Within reach</h3><div class="course-list">${eligible
        .map((c) => courseCard(c, z, "ok"))
        .join("")}</div>`;
    }
    if (near.length) {
      html += `<h3 class="group-title">Close — within ${NEAR_MARGIN} of the cut-off</h3><div class="course-list">${near
        .map((c) => courseCard(c, z, "near"))
        .join("")}</div>`;
    }
    results.innerHTML = html;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    render();
  });
  searchInput.addEventListener("input", render);
  streamSelect.addEventListener("change", render);

  // Z-score calculator
  const calcForm = document.getElementById("calc-form");
  const calcRows = calcForm.querySelector(".calc-rows");
  const calcResult = document.getElementById("calc-result");

  calcRows.innerHTML = [1, 2, 3]
    .map(
      (n) => `
      <div class="calc-grid">
        <span class="calc-label">Subject ${n}</span>
        <input type="number" step="any" min="0" max="100" data-field="mark" aria-label="Subject ${n} mark" required>
        <input type="number" step="any" data-field="mean" aria-label="Subject ${n} mean" required>
        <input type="number" step="any" min="0.01" data-field="sd" aria-label="Subject ${n} standard deviation" required>
      </div>`
    )
    .join("");

  calcForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const rows = [...calcRows.querySelectorAll(".calc-grid")];
    const zs = rows.map((row) => {
      const get = (f) => parseFloat(row.querySelector(`[data-field="${f}"]`).value);
      return (get("mark") - get("mean")) / get("sd");
    });
    const avg = zs.reduce((a, b) => a + b, 0) / zs.length;
    calcResult.innerHTML = `Estimated Z-score <strong>${avg.toFixed(4)}</strong> <button type="button" class="btn-link" id="use-z">Use in finder</button>`;
    document.getElementById("use-z").addEventListener("click", () => {
      zInput.value = avg.toFixed(4);
      document.getElementById("finder").scrollIntoView();
      render();
    });
  });
})();
