(() => {
  const block = document.getElementById("route");
  const stations = [
    ["HQ52", "Птичья гавань", 153, 380],
    ["CTS8", "Соборная площадь", 476, 175],
    ["69Z2", "Филармония", 749, 391],
  ].map(([id, name, x, y]) => ({
    event: schedule.find((item) => item.id === "OMS-" + id),
    name,
    x,
    y,
  }));
  const track =
    "M-50 484C50 480 46 380 153 380C350 380 308 175 476 175C650 175 605 391 749 391C870 391 855 305 970 318";
  const wheels = [-32, -6, 21, 39]
    .map(
      (x, i) =>
        `<g transform="translate(${x} -6)"><circle r="${i < 2 ? 12 : 8}" fill="#542e37" stroke="#fff1d2" stroke-width="2.4"/><circle r="4" fill="#ffb132"/></g>`,
    )
    .join("");
  block.innerHTML = `
    <h2>По Омску на поезде</h2>
    <p class="rail-hint">Выберите остановку на карте Омска, и поезд отправится к событию.</p>
    <div class="rail-layout">
      <div class="rail-map" role="group" aria-label="Схема праздничного маршрута по Омску">
        <svg preserveAspectRatio="none" viewBox="0 0 900 550" aria-hidden="true">
          <defs>
            <path id="omsk-rail" d="${track}"/>
            <radialGradient id="omsk-beam"><stop stop-color="#fffab4"/><stop offset="1" stop-color="#ffc465" stop-opacity="0"/></radialGradient>
          </defs>
          <g fill="none">
            <use href="#omsk-rail" stroke="#092340" stroke-width="25"/>
            <use href="#omsk-rail" stroke="#88a8bb" stroke-width="22" stroke-dasharray="4 7"/>
            <use href="#omsk-rail" stroke="#ffdf96" stroke-width="15"/>
            <use href="#omsk-rail" stroke="#152945" stroke-width="10"/>
            <use href="#omsk-rail" stroke="#ffcf65" stroke-width="4" stroke-dasharray="5 6"/>
          </g>
          <g class="rail-engine">
            <g class="rail-steam" fill="#eaf7ff"><circle r="8" cx="26" cy="-61" opacity=".9"/><circle r="11" cx="13" cy="-75" opacity=".7"/><circle r="14" cx="-7" cy="-83" opacity=".5"/></g>
            <path fill="#d73732" stroke="#901e29" stroke-width="3" d="M-50-56h44v18h44v24l14 11H-50Z"/>
            <path fill="#222f4a" d="M-6-38h46v17H-6Z M21-38v-11l-5-7h23l-5 7v11Z M-53-57H-2v7h-51Z"/>
            <path fill="#fffdf3" d="M-55-56q8-11 20-6 14-7 32 0l3 6Z"/>
            <path fill="#ffe080" d="M-44-44h12v17h-12zM-26-44h12v17h-12Z M-50-19h90v5h-90Z"/>
            <circle cx="41" cy="-30" r="27" fill="url(#omsk-beam)"/>
            <circle cx="41" cy="-30" r="6" fill="#fffbd3"/>
            ${wheels}
            <path stroke="#e9a860" stroke-width="4" d="M-32-6h26"/>
          </g>
        </svg>
        ${stations.map(({ name, x, y }, i) => `<button type="button" class="rail-pin" style="left:${x / 9}%;top:${y / 5.5}%" aria-label="Остановка «${name}»" data-rail="${i}"><span>${name}</span></button>`).join("")}
        <small>Схема маршрута</small>
      </div>
      <div class="rail-ticket">
        <div class="rail-tabs" role="group" aria-label="Выбор остановки">${stations.map(({ name }, i) => `<button type="button" data-rail="${i}" aria-label="Остановка ${i + 1}. ${name}">${i + 1}</button>`).join("")}</div>
        <div class="rail-detail" aria-live="polite" aria-atomic="true"></div>
        <div class="rail-links"><a>На Окрест <svg class="i" aria-hidden="true"><use href="#ext"/></svg></a><button type="button" data-request="">Заявка на звонок</button></div>
      </div>
    </div>`;
  const path = block.querySelector("#omsk-rail");
  const engine = block.querySelector(".rail-engine");
  const detail = block.querySelector(".rail-detail");
  const buttons = block.querySelectorAll("[data-rail]");
  const total = path.getTotalLength();
  const lengths = stations.map(({ x }) => {
    let lo = 0,
      hi = total;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (path.getPointAtLength(mid).x < x) lo = mid;
      else hi = mid;
    }
    return hi;
  });
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let position = lengths[0],
    frame,
    selected = -1;
  function draw(distance, direction) {
    position = distance;
    const here = path.getPointAtLength(distance);
    const next = path.getPointAtLength(distance + 1);
    const angle =
      (Math.atan2(next.y - here.y, next.x - here.x) * 180) / Math.PI;
    engine.setAttribute(
      "transform",
      `translate(${here.x} ${here.y}) rotate(${angle}) scale(${direction} 1)`,
    );
  }
  function visit(index) {
    cancelAnimationFrame(frame);
    const { event } = stations[index];
    const start = position;
    const goal = lengths[index];
    const direction = goal >= start ? 1 : -1;
    const duration = reduced.matches
      ? 0
      : Math.min(1900, Math.abs(goal - start) * 3.3);
    const time = performance.now();
    engine.classList.toggle("running", duration > 0);
    function travel(now) {
      const t = duration
        ? Math.min(1, Math.max(0, (now - time) / duration))
        : 1;
      draw(
        start + ((goal - start) * (1 - Math.cos(t * Math.PI))) / 2,
        direction,
      );
      if (t < 1) frame = requestAnimationFrame(travel);
      else engine.classList.remove("running");
    }
    travel(time);
    if (selected === index) return;
    selected = index;
    buttons.forEach((btn) =>
      btn.setAttribute("aria-pressed", String(+btn.dataset.rail === index)),
    );
    detail.innerHTML = `<time datetime="${event.date}">${event.when}</time><h3>${event.title}</h3><p>${event.place}</p>`;
    block.querySelector(".rail-links a").href = event.url;
    block.querySelector(".rail-links button").dataset.request = event.id;
  }
  buttons.forEach((btn) =>
    btn.addEventListener("click", () => visit(+btn.dataset.rail)),
  );
  visit(0);
  // Let the locomotive pull into the first station once the map comes into view.
  if (!reduced.matches && "IntersectionObserver" in window) {
    draw(107, 1);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (position === 107 && !frame) visit(0);
      },
      { threshold: 0.25 },
    );
    observer.observe(block.querySelector(".rail-map"));
  }
})();
