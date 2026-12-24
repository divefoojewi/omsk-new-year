"use strict";
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const icon = (name) =>
  '<svg class="i" aria-hidden="true"><use href="#' + name + '"/></svg>';
const today = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Omsk",
}).format(new Date());
const byDate = (a, b) =>
  a.date.localeCompare(b.date) ||
  (a.when.match(/\d\d:\d\d/)?.[0] || "").localeCompare(
    b.when.match(/\d\d:\d\d/)?.[0] || "",
  );
const ordered = [...schedule].sort(byDate);
const omskTime = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Omsk",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
}).format(new Date());
function upcomingEvent(e) {
  const time = e.when.match(/\d{2}:\d{2}/)?.[0];
  return e.date > today || (e.date === today && (!time || time >= omskTime));
}
const future = ordered.filter(upcomingEvent);
const catalog = $("#catalog"),
  form = $("#request"),
  callback = $("#callback"),
  feedback = $("#feedback"),
  genre = $("#genre"),
  day = $("#day"),
  sort = $("#sort"),
  rows = $("#rows");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let favorites = new Set(),
  onlySaved = false,
  first = 0;
try {
  favorites = new Set(
    JSON.parse(localStorage.getItem("omsk-postcard-27") || "[]").filter((id) =>
      ordered.some((e) => e.id === id),
    ),
  );
} catch {}
const picks = ["HQ52", "69Z2", "DDCS", "H3HF", "G88Y", "6N6B"].map(
  (key, i) => ({
    ...ordered.find((item) => item.id === "OMS-" + key),
    poster: i,
  }),
);
// Keep events that have not yet started at the front of the carousel.
picks.sort((a, b) => Number(upcomingEvent(b)) - Number(upcomingEvent(a)));
function heart(item) {
  const b = document.createElement("button");
  b.className = "round";
  b.dataset.save = item.id;
  b.innerHTML = icon("heart");
  b.dataset.name = item.title;
  return b;
}
function sync() {
  const badge = $("#badge");
  badge.hidden = !favorites.size;
  badge.textContent = favorites.size;
  $$("[data-save]").forEach((b) => {
    const saved = favorites.has(b.dataset.save);
    b.setAttribute("aria-pressed", saved);
    b.title =
      (saved ? "Убрать из избранного" : "В избранное") + " · " + b.dataset.name;
    b.setAttribute("aria-label", b.title);
  });
}
function showCards() {
  $("#cards").replaceChildren();
  for (let n = 0; n < 3; n++) {
    const e = picks[(first + n) % picks.length];
    const card = document.createElement("article");
    card.className = "pick";
    card.innerHTML =
      '<a><span class="pic"><img alt=""><time></time></span><span class="meta"><b></b><span></span></span><h3></h3><span class="venue">' +
      icon("pin") +
      "<span></span></span></a>";
    const q = (s) => card.querySelector(s);
    q("a").href = e.url;
    q("img").src = "assets/poster" + e.poster + ".webp";
    q("time").dateTime = e.date;
    q("time").textContent = e.when.split(/,| –/)[0];
    q(".meta b").textContent = e.type;
    q(".meta span").textContent = e.when.includes(" – ")
      ? "до 1 января"
      : e.when.split(", ")[1];
    q("h3").textContent = e.title
      .replace('Праздник "Новогодняя ночь в парке"', "Новогодняя ночь в парке")
      .replace(
        "Спектакль «Красавица и Чудовище. Версия – Новый год»",
        "Красавица и Чудовище. Версия «Новый год»",
      );
    q(".venue span").textContent = e.place;
    card.append(heart(e));
    $("#cards").append(card);
  }
  sync();
}
function move(step) {
  first = (first + step + picks.length) % picks.length;
  showCards();
  if (!reduced.matches)
    $("#cards").animate(
      [
        { opacity: 0.55, transform: "translateX(" + step * 12 + "px)" },
        { opacity: 1, transform: "translateX(0)" },
      ],
      { duration: 270 },
    );
}
$("#prev").onclick = () => move(-1);
$("#next").onclick = () => move(1);
showCards();
let touch;
$("#cards").addEventListener("touchstart", (e) => (touch = e.touches[0]), {
  passive: true,
});
$("#cards").addEventListener("touchend", (e) => {
  if (!touch) return;
  const x = touch.clientX - e.changedTouches[0].clientX;
  if (
    Math.abs(x) > 55 &&
    Math.abs(x) > 1.4 * Math.abs(touch.clientY - e.changedTouches[0].clientY)
  )
    move(Math.sign(x));
  touch = null;
});
for (const type of [...new Set(ordered.map((e) => e.type))].sort((a, b) =>
  a.localeCompare(b, "ru"),
))
  genre.add(new Option(type, type));
for (const date of new Set(ordered.map((e) => e.date)))
  day.add(
    new Option(
      new Date(date + "T12:00:00").toLocaleDateString("ru", {
        day: "numeric",
        month: "long",
      }),
      date,
    ),
  );
for (const e of ordered)
  form.elements.event.add(new Option(e.when + " · " + e.title, e.id));
const query = $("#query");
const clean = (str) => str.trim().toLowerCase().replaceAll("ё", "е");
query.oninput = () => {
  if (sort.value === "upcoming") sort.value = "date";
  render();
};
const dates = [...new Set(ordered.map((e) => e.date))];
const nearest = [...new Set(future.map((e) => e.date))];
const shortcuts = (nearest.length ? nearest : dates).slice(0, 4);
function quickDates() {
  const target = $(".fast-days");
  for (const date of shortcuts) {
    const button = document.createElement("button");
    button.dataset.date = date;
    button.textContent =
      date === today
        ? "Сегодня"
        : new Date(date + "T12:00:00").toLocaleDateString("ru", {
            day: "numeric",
            month: "short",
            weekday: "short",
          });
    button.onclick = () => {
      day.value = day.value === date ? "" : date;
      day.onchange();
    };
    target.append(button);
  }
}
quickDates();
function render() {
  $(".fast-days").hidden = onlySaved;
  $$(".fast-days button").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.date === day.value),
  );

  let list = ordered.filter(
    (e) =>
      clean(e.title + " " + e.place).includes(clean(query.value)) &&
      (!onlySaved || favorites.has(e.id)) &&
      (!genre.value || genre.value === e.type) &&
      (!day.value || day.value === e.date),
  );
  if (sort.value === "late") list.reverse();
  if (["type", "title"].includes(sort.value))
    list.sort(
      (a, b) =>
        a[sort.value].localeCompare(b[sort.value], "ru") || byDate(a, b),
    );
  if (sort.value === "upcoming") list = list.filter(upcomingEvent);
  $("#total").textContent = "Событий: " + list.length;
  rows.replaceChildren();
  if (!list.length) {
    const p = document.createElement("p");
    p.textContent =
      onlySaved && !favorites.size
        ? "В избранном пока пусто. Нажмите на сердечко у события, чтобы сохранить его здесь."
        : "Нет событий с такими параметрами. Попробуйте другую дату или сбросьте фильтры.";
    rows.append(p);
    if (onlySaved && !favorites.size) {
      const b = document.createElement("button");
      b.className = "plain";
      b.textContent = "К списку событий";
      b.onclick = () => browse(false);
      rows.append(b);
    }
  }
  const group = document.createDocumentFragment();
  for (const e of list) {
    const el = document.createElement("article");
    el.className = "row";
    el.innerHTML =
      '<time></time><div><small></small><a></a><span></span></div><button class="plain">Заявка</button>';
    const q = (s) => el.querySelector(s);
    q("time").innerHTML = "<strong></strong><em></em>";
    const d = new Date(e.date + "T12:00:00");
    q("time strong").textContent = d.toLocaleDateString("ru", {
      day: "numeric",
      month: "short",
    });
    q("time em").textContent =
      d.toLocaleDateString("ru", { weekday: "short" }) +
      (e.when.includes(", ")
        ? ", " + e.when.split(", ")[1]
        : e.when.includes("–")
          ? " - 1 янв."
          : "");
    q("time").dateTime = e.date;
    q("small").textContent = e.type;
    q("a").textContent = e.title.replace(/"(.+?)"/g, "«$1»");
    q("a").insertAdjacentHTML("beforeend", icon("ext"));
    q("a").href = e.url;
    q("span").innerHTML = icon("pin");
    q("span").append(e.place);
    q("button").dataset.request = e.id;
    q("button").setAttribute("aria-label", "Заявка · " + e.title);
    el.insertBefore(heart(e), q("button"));
    group.append(el);
  }
  rows.append(group);
  rows.scrollTop = 0;
  sync();
}
if (future.length && future.length < ordered.length)
  sort.add(new Option("Ближайшие", "upcoming"), 0);
function reset() {
  query.value = genre.value = day.value = "";
  sort.value = "date";
  render();
}
function browse(saved, upcoming = false) {
  onlySaved = saved;
  $("#catalogTitle").textContent = saved ? "Избранное" : "Афиша Омска";
  query.value = genre.value = day.value = "";
  sort.value =
    upcoming && future.length && future.length < ordered.length
      ? "upcoming"
      : "date";
  render();
  if (!catalog.open) catalog.showModal();
}
$("#saved").onclick = () => browse(true);
$$("[data-browse]").forEach(
  (b) => (b.onclick = () => browse(false, !!b.closest(".hero"))),
);
$("#reset").onclick = reset;
genre.onchange = day.onchange = () => {
  if (sort.value === "upcoming") sort.value = "date";
  render();
};
sort.onchange = render;
const burger = $("#burger");
function menu(open) {
  $("#links").classList.toggle("visible", open);
  burger.setAttribute("aria-expanded", open);
  burger.innerHTML = icon(open ? "close" : "menu");
}
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("#links").classList.contains("visible")) {
    menu(false);
    burger.focus();
  }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b === burger) menu(burger.getAttribute("aria-expanded") !== "true");
  else if ($("#links").classList.contains("visible")) menu(false);
  if (e.target instanceof HTMLDialogElement) {
    const box = e.target.getBoundingClientRect();
    if (
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    )
      e.target.close();
  }
  if (!b) return;
  if (b.hasAttribute("data-save")) {
    const id = b.dataset.save;
    favorites.has(id) ? favorites.delete(id) : favorites.add(id);
    try {
      localStorage.setItem("omsk-postcard-27", JSON.stringify([...favorites]));
    } catch {}
    if (onlySaved && catalog.open) {
      const pos = rows.scrollTop;
      render();
      rows.scrollTop = pos;
      rows.focus();
    } else sync();
  }
  if (b.hasAttribute("data-request")) {
    if (!form.querySelector("[type=submit]").disabled) {
      form.elements.event.value = b.dataset.request;
      feedback.textContent = "";
    }
    callback.showModal();
  }
  if (b.hasAttribute("data-policy")) $("#policy").showModal();
});
const visitor = form.elements.visitor,
  phone = form.elements.phone;
function validate() {
  visitor.setCustomValidity(
    !visitor.value ||
      /^[а-яёa-z][а-яёa-z -]{0,38}[а-яёa-z]$/iu.test(visitor.value.trim())
      ? ""
      : "Укажите имя длиной от 2 до 40 символов. Допустимы буквы, дефис и пробел.",
  );
  phone.setCustomValidity(
    !phone.value || /^(?:\+7|8)\d{10}$/.test(phone.value.replace(/[ ()-]/g, ""))
      ? ""
      : "Начните с +7 или 8 и добавьте 10 цифр.",
  );
}
form.oninput = () => {
  feedback.textContent = "";
  validate();
};
form.onsubmit = async (e) => {
  e.preventDefault();
  validate();
  const send = form.querySelector("[type=submit]");
  if (send.disabled || !form.reportValidity()) return;
  form.reset();
  validate();
  feedback.textContent = "Форма заполнена верно. Это демонстрация, данные не отправлены.";
};
callback.addEventListener("close",()=>{form.reset();validate();feedback.textContent=""});
const snow = $("#snow"),
  canvas = $("#flakes"),
  ctx = canvas.getContext("2d");
let enabled = !reduced.matches,
  frame,
  particles = [],
  last = 0,
  visible = true;
function resize() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = Math.min(devicePixelRatio, 2);
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.scale(scale, scale);
  particles = Array.from({ length: Math.floor(w / 11) }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: Math.random() * 1.8 + 0.55,
    phase: Math.random() * 7,
  }));
}
function draw(t) {
  const dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  for (const a of particles) {
    a.y += dt * (10 + a.r * 10);
    a.x += dt * (Math.sin(a.phase + t * 0.0008) * 9 + 3);
    if (a.y > h) {
      a.y = -4;
      a.x = Math.random() * w;
    }
    ctx.fillStyle =
      "rgba(255,255,255," +
      (0.22 + 0.39 * Math.abs(Math.sin(t * 0.00065 + a.phase))) +
      ")";
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fill();
  }
  frame = requestAnimationFrame(draw);
}
function snowfall() {
  cancelAnimationFrame(frame);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  snow.setAttribute("aria-pressed", enabled);
  snow.title = enabled ? "Выключить снег" : "Включить снег";
  if (enabled && visible) frame = requestAnimationFrame(draw);
}
snow.onclick = () => {
  enabled = !enabled;
  snowfall();
};
new ResizeObserver(resize).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  snowfall();
}).observe(canvas);
resize();
snowfall();

// Сюрприз открывается при стирании инея или с клавиатуры.
(() => {
  const dialog = $("#surprise"),
    surface = $("#frost"),
    result = $("#invitation"),
    uncover = $("#uncover"),
    link = $("#invite-link"),
    retry = $("#retry"),
    tip = $("#gift-tip");
  const g = surface.getContext("2d");
  // A small coverage grid avoids reading the entire display canvas on every move.
  const cells = new Uint8Array(32 * 32);
  let uncovered = 0;
  const hint = tip.textContent;
  let event,
    chosen = [],
    done = false,
    lastPoint = null,
    width,
    height;
  function drawCover() {
    if (done || !dialog.open) return;
    cells.fill(0);
    uncovered = 0;
    width = surface.clientWidth;
    height = surface.clientHeight;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    surface.width = width * scale;
    surface.height = height * scale;
    g.setTransform(scale, 0, 0, scale, 0, 0);
    const frost = g.createLinearGradient(0, 0, width, height);
    for (const [a, c] of [
      [0, "#316eb6"],
      [0.32, "#73afe6"],
      [0.55, "#397fc9"],
      [0.75, "#175299"],
      [1, "#699edd"],
    ])
      frost.addColorStop(a, c);
    g.fillStyle = frost;
    g.fillRect(0, 0, width, height);
    const x = width / 2,
      y = height / 2;
    for (let n = 0; n < 2900; n++) {
      g.fillStyle = "rgba(255,255,255," + Math.random() * 0.32 + ")";
      g.fillRect(
        Math.random() * width,
        Math.random() * height,
        Math.random() * 2,
        Math.random() * 2,
      );
    }
    for (let i = 0; i < 36; i++) {
      const cx = Math.random() * width,
        cy = Math.random() * height;
      if (Math.hypot(x - cx, y - cy) < 85) continue;
      g.save();
      g.translate(cx, cy);
      g.rotate(i);
      g.strokeStyle = "rgba(255,255,255," + (0.3 + Math.random() * 0.57) + ")";
      g.lineWidth = 1.3;
      const r = 6 + Math.random() * 23;
      g.beginPath();
      for (let j = 0; j < 6; j++) {
        g.moveTo(0, 0);
        g.lineTo(r, 0);
        g.moveTo(0.74 * r, r * 0.18);
        g.lineTo(0.55 * r, 0);
        g.lineTo(0.74 * r, -r * 0.18);
        g.rotate(Math.PI / 3);
      }
      g.stroke();
      g.restore();
    }
    g.save();
    g.translate(x, y);
    g.lineWidth = 2;
    g.strokeStyle = "#ffffffaa";
    g.setLineDash([4, 5]);
    g.beginPath();
    g.arc(0, 0, 76, 0, Math.PI * 2);
    g.stroke();
    g.shadowColor = "#093b7766";
    g.shadowBlur = 18;
    g.fillStyle = "#fffbec";
    g.beginPath();
    g.arc(0, 0, 68, 0, Math.PI * 2);
    g.fill();
    g.shadowBlur = 0;
    g.rotate(-0.16);
    g.strokeStyle = "#dd2d36";
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 5;
    g.setLineDash([]);
    g.beginPath();
    g.moveTo(0, -12);
    g.bezierCurveTo(-55, -13, -26, -68, 0, -12);
    g.bezierCurveTo(55, -13, 26, -68, 0, -12);
    g.stroke();
    g.fillStyle = "#d72f34";
    g.fillRect(-28, 3, 56, 31);
    g.fillStyle = "#fa4944";
    g.fillRect(-33, -12, 66, 14);
    g.fillStyle = "#ffdb81";
    g.fillRect(-5, -12, 10, 46);
    g.restore();
  }
  function reveal() {
    if (done) return;
    done = true;
    lastPoint = null;
    surface.classList.add("melt");
    result.removeAttribute("aria-hidden");
    link.hidden = retry.hidden = $("#download").hidden = false;
    uncover.hidden = true;
    link.focus({ preventScroll: true });
    tip.textContent =
      "Лис выбрал событие для вас. Скачайте открытку и пригласите друга!";
    if (reduced.matches) return;
    for (let i = 0; i < 40; i++) {
      const a = document.createElement("i");
      a.className = "fleck";
      a.style.background = ["#f8bc3d", "#ea424b", "#2d8bc5", "#fff"][i % 4];
      const dist = (Math.random() - 0.5) * width * 1.25,
        alt = -height * (0.35 + Math.random() * 0.55);
      dialog.querySelector(".panel").append(a);
      a.animate(
        [
          { transform: "scale(0)" },
          {
            transform:
              "translate(" + dist * 0.75 + "px," + alt + "px) rotate(170deg)",
            opacity: 1,
            offset: 0.46,
          },
          {
            transform:
              "translate(" + dist + "px," + height * 0.9 + "px) rotate(560deg)",
            opacity: 0,
          },
        ],
        { duration: 900 + Math.random() * 650, easing: "ease-out" },
      ).onfinish = () => a.remove();
    }
  }
  function deal() {
    const pool = picks.filter(upcomingEvent);
    const options = pool.length ? pool : picks;
    if (!chosen.length) {
      chosen = [...options];
      for (let i = chosen.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [chosen[j], chosen[i]] = [chosen[i], chosen[j]];
      }
      if (chosen.length > 1 && chosen.at(-1) === event) chosen.reverse();
    }
    const e = (event = chosen.pop());
    done = false;
    lastPoint = null;
    result.setAttribute("aria-hidden", "true");
    tip.textContent = hint;
    $("#invitation img").src = "assets/poster" + e.poster + ".webp";
    $("#invitation h3").textContent = e.title;
    $("#invitation span").textContent = e.place;
    $("#invitation time").textContent = e.when;
    link.href = e.url;
    surface.classList.remove("melt");
    link.hidden = retry.hidden = $("#download").hidden = true;
    uncover.hidden = false;
    if (!dialog.open) dialog.showModal();
    drawCover();
    uncover.focus({ preventScroll: true });
  }
  $("#download").onclick = async () => {
    const pick = event;
    const button = $("#download");
    button.disabled = true;
    try {
      const art = $("#invite-art");
      await Promise.all([art.decode(), document.fonts.ready]);
      const image = document.createElement("canvas");
      image.width = 1080;
      image.height = 1920;
      const pen = image.getContext("2d");
      pen.drawImage(art, 0, 0, 1080, 1920);
      pen.fillStyle = "#ffffffeb";
      pen.beginPath();
      pen.roundRect(68, 95, 944, 790, 42);
      pen.fill();
      pen.lineWidth = 3;
      pen.strokeStyle = "#79aeda";
      pen.setLineDash([12, 10]);
      pen.beginPath();
      pen.roundRect(85, 112, 910, 756, 34);
      pen.stroke();
      pen.textAlign = "center";
      pen.fillStyle = "#153963";
      pen.font = "650 32px Onest";
      pen.fillText("ОМСК    ✦    ЗИМА 2026 / 2027", 540, 200);
      pen.fillStyle = "#d82935";
      pen.font = "116px Lobster";
      pen.fillText("Пойдём вместе?", 540, 350);
      function lines(str, font, y, step) {
        pen.font = font;
        const text = [];
        for (const word of str.split(" ")) {
          let next = (text.at(-1) || "") + " " + word;
          if (!text.length || pen.measureText(next).width > 800)
            text.push(word);
          else text[text.length - 1] = next.trim();
        }
        text.forEach((s, i) =>
          pen.fillText(s, 540, y + (i - (text.length - 1) / 2) * step, 800),
        );
      }
      pen.fillStyle = "#103766";
      lines(pick.title.replace(/"(.+?)"/g, "«$1»"), "750 44px Onest", 490, 54);
      pen.fillStyle = "#c52536";
      pen.font = "700 40px Onest";
      pen.fillText(pick.when, 540, 633, 820);
      pen.fillStyle = "#153963";
      lines(pick.place, "500 33px Onest", 721, 40);
      pen.font = "500 25px Onest";
      pen.fillText("Афиша · okrestmap.ru/home/omsk", 540, 820);
      const blob = await new Promise((ok) => image.toBlob(ok, "image/png"));
      const download = document.createElement("a");
      download.href = URL.createObjectURL(blob);
      download.download = "Омск-" + pick.id + ".png";
      download.click();
      setTimeout(() => URL.revokeObjectURL(download.href), 30000);
    } catch {
      tip.textContent =
        "Для скачивания откройте файл Omsk-V3.html или запустите сайт через сервер.";
    } finally {
      button.disabled = false;
    }
  };
  function rub(e) {
    const rect = surface.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    g.globalCompositeOperation = "destination-out";
    g.lineWidth = Math.max(58, width * 0.18);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(...(lastPoint || [x + 0.1, y]));
    g.lineTo(x, y);
    g.stroke();
    const [sx, sy] = lastPoint || [x, y];
    const dx = x - sx,
      dy = y - sy,
      len = dx * dx + dy * dy;
    const radius2 = (g.lineWidth / 2) ** 2;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i]) continue;
      const ux = (((i % 32) + 0.5) * width) / 32 - sx,
        uy = (((i >> 5) + 0.5) * height) / 32 - sy;
      const t = len ? Math.min(1, Math.max(0, (ux * dx + uy * dy) / len)) : 0;
      if ((ux - dx * t) ** 2 + (uy - dy * t) ** 2 < radius2) {
        cells[i] = 1;
        uncovered++;
      }
    }
    lastPoint = [x, y];
    if (uncovered / cells.length > 0.24) reveal();
  }
  surface.onpointerdown = (e) => {
    if (!done) {
      surface.setPointerCapture(e.pointerId);
      rub(e);
    }
  };
  surface.onpointermove = (e) => {
    if (!done && surface.hasPointerCapture(e.pointerId)) rub(e);
  };
  surface.onlostpointercapture = () => (lastPoint = null);
  new ResizeObserver(drawCover).observe(surface);
  $("#lucky").onclick = retry.onclick = deal;
  uncover.onclick = reveal;
})();

// Native page scroll remains the source of truth, including wheel and anchor jumps.
(() => {
  const desktop = matchMedia(
    "(min-width: 901px) and (min-height: 390px) and (pointer: fine) and (forced-colors: none)",
  );
  const cord = document.createElement("div");
  cord.id = "cord";
  cord.tabIndex = 0;
  Object.entries({
    role: "scrollbar",
    "aria-label": "Прокрутка страницы",
    "aria-controls": "omsk-page",
    "aria-orientation": "vertical",
    "aria-valuemin": "0",
    "aria-valuemax": "100",
  }).forEach(([name, val]) => cord.setAttribute(name, val));
  cord.innerHTML =
    '<div class="warm-wire"></div><div class="pearls"></div><div class="bauble">' +
    icon("flake") +
    '<span class="percent"></span></div>';
  cord.hidden = true;
  document.body.append(cord);
  const ball = cord.querySelector(".bauble"),
    pearls = cord.querySelector(".pearls"),
    wire = cord.querySelector(".warm-wire"),
    percent = cord.querySelector(".percent");
  let drag = null,
    span = 0,
    frame = 0,
    lastLit = -1;
  const start = 36;
  const limit = () =>
    Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function paint() {
    frame = 0;
    if (cord.hidden) return;
    const pos = clamp(scrollY / (limit() || 1));
    const offset = start + pos * span;
    ball.style.top = wire.style.height = offset + "px";
    const value = Math.round(pos * 100);
    cord.setAttribute("aria-valuenow", value);
    percent.textContent = value + "%";
    if (!reduced.matches)
      ball.style.setProperty("--twist", Math.round(pos * 360) + "deg");
    const count = Math.floor(pos * pearls.childElementCount + 0.5);
    if (count !== lastLit) {
      [...pearls.children].forEach((el, i) =>
        el.classList.toggle("on", i < count),
      );
      lastLit = count;
    }
  }
  function queue() {
    if (!frame && !cord.hidden) frame = requestAnimationFrame(paint);
  }
  function measure() {
    const active = desktop.matches && limit() > 0;
    cord.hidden = !active;
    document.documentElement.classList.toggle("with-cord", active);
    if (!active) return;
    span = cord.clientHeight - start - 26;
    const count = Math.max(6, Math.round((span - 35) / 46) + 1);
    if (pearls.childElementCount !== count) {
      pearls.innerHTML = '<i class="bead"></i>'.repeat(count);
      lastLit = -1;
    }
    queue();
  }
  function seek(e) {
    if (drag?.id !== e.pointerId) return;
    const ratio = clamp((e.clientY - start - drag.offset) / span);
    window.scrollTo({ top: Math.round(limit() * ratio), behavior: "instant" });
  }
  cord.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    e.preventDefault();
    cord.focus({ preventScroll: true });
    const box = ball.getBoundingClientRect();
    drag = {
      id: e.pointerId,
      offset: ball.contains(e.target)
        ? e.clientY - box.top - box.height / 2
        : 0,
    };
    cord.setPointerCapture(e.pointerId);
    cord.classList.add("moving");
    seek(e);
  };
  cord.onpointermove = seek;
  cord.onlostpointercapture = () => {
    drag = null;
    cord.classList.remove("moving");
    queue();
  };
  cord.onkeydown = (e) => {
    const jump = innerHeight * 0.88;
    const actions = {
      Home: 0,
      End: limit(),
      PageUp: scrollY - jump,
      PageDown: scrollY + jump,
      ArrowUp: scrollY - 54,
      ArrowDown: scrollY + 54,
    };
    if (Object.hasOwn(actions, e.key)) {
      e.preventDefault();
      window.scrollTo({ top: actions[e.key], behavior: "instant" });
    }
  };
  desktop.addEventListener("change", measure);
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", measure);
  new ResizeObserver(measure).observe(document.body);
  measure();
})();
