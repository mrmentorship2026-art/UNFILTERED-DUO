(function () {
  var cfg = window.TUD_CONFIG;
  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  var NEED = { Schedule: ["day", "title"], Slots: ["day", "mentor"], Updates: ["title", "message"] };
  // Placeholder rows, shown only until a sheet is connected.
  var SAMPLE = { Schedule: [], Slots: [], Updates: [
    { date: "Sample", title: "Welcome", message: "Your announcements will appear here." }] };
  DAYS.forEach(function (d) {
    SAMPLE.Schedule.push({ day: d, start: "7:00 PM", end: "8:00 PM", title: "Sample study block", mentor: "Mateen", note: "Placeholder, not a real class." });
    SAMPLE.Slots.push({ day: d, start: "9:00 PM", end: "9:30 PM", mentor: "Rehan", status: "Open" });
  });

  var data = { Schedule: [], Slots: [], Updates: [] };
  var tab = "Schedule";
  var day = DAYS[(new Date().getDay() + 6) % 7];
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function render() {
    var days = $("days"), list = $("list");
    days.textContent = "";
    list.textContent = "";
    days.hidden = tab === "Updates";
    days.style.display = days.hidden ? "none" : "";
    DAYS.forEach(function (d) {
      var b = el("button", d === day ? "on" : "", d);
      b.type = "button";
      b.onclick = function () { day = d; render(); };
      days.appendChild(b);
    });
    var rows = data[tab].filter(function (r) {
      return tab === "Updates" || String(r.day || "").slice(0, 3).toLowerCase() === day.toLowerCase();
    });
    if (tab === "Updates") rows = rows.slice().reverse();
    if (!rows.length) list.appendChild(el("p", "empty", tab === "Updates" ? "No updates yet." : "Nothing listed for " + day + "."));
    rows.forEach(function (r) {
      var card = el("article", "card glass");
      var when = tab === "Updates" ? r.date : [r.start, r.end].filter(Boolean).join(" to ");
      if (when) card.appendChild(el("p", "time", when));
      card.appendChild(el("h2", "", tab === "Slots" ? "Slot with " + (r.mentor || "a mentor") : r.title));
      var body = tab === "Schedule" ? [r.mentor, r.note].filter(Boolean).join("\n") : tab === "Slots" ? r.status : r.message;
      if (body) card.appendChild(el("p", "", body));
      var link = null, label = "Open link";
      if (tab === "Slots" && String(r.status || "").toLowerCase() === "open") {
        link = "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent("Hi, I want the slot on " + day + " at " + (r.start || "") + " with " + (r.mentor || "a mentor") + ".");
        label = "Ask for this slot";
      } else if (/^https?:\/\//i.test(r.link || "")) link = r.link;
      if (link) {
        var a = el("a", "", label);
        a.href = link;
        card.appendChild(a);
      }
      list.appendChild(card);
    });
  }

  // Loads one sheet tab through a script tag, which works from both the website and the app.
  function readTab(name) {
    return new Promise(function (resolve, reject) {
      var fn = "tud_" + name + "_" + Date.now(), s = document.createElement("script");
      var timer = setTimeout(function () { done(); reject(); }, 12000);
      function done() { clearTimeout(timer); s.remove(); window[fn] = function () {}; }
      window[fn] = function (res) {
        done();
        if (!res || res.status === "error") return reject();
        var heads = res.table.cols.map(function (c) { return String(c.label || "").trim().toLowerCase(); });
        if (!NEED[name].every(function (h) { return heads.indexOf(h) > -1; })) return reject();
        resolve(res.table.rows.map(function (row) {
          var o = {};
          row.c.forEach(function (c, i) { if (c && c.v !== null) o[heads[i]] = String(c.f || c.v).trim(); });
          return o;
        }).filter(function (o) { return Object.keys(o).length; }));
      };
      s.onerror = function () { done(); reject(); };
      s.src = "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(cfg.sheetId) +
        "/gviz/tq?headers=1&sheet=" + name + "&tqx=out:json;responseHandler:" + fn;
      document.body.appendChild(s);
    });
  }

  function load() {
    if (!cfg.sheetId) {
      data = SAMPLE;
      $("status").textContent = "Sample data. The real schedule is not connected yet.";
      return render();
    }
    var key = "tud-" + cfg.sheetId;
    try { data = JSON.parse(localStorage.getItem(key)) || data; } catch (e) {}
    render();
    $("status").textContent = "Updating…";
    Promise.all(["Schedule", "Slots", "Updates"].map(readTab)).then(function (r) {
      data = { Schedule: r[0], Slots: r[1], Updates: r[2] };
      try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
      $("status").textContent = "Up to date. Times are IST.";
      render();
    }, function () {
      $("status").textContent = "Could not update. Check your internet, then tap Refresh.";
    });
  }

  $("refresh").onclick = load;
  $("tg").href = cfg.telegram;
  Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) {
    b.onclick = function () {
      tab = b.getAttribute("data-tab");
      document.querySelector("#tabs .on").classList.remove("on");
      b.classList.add("on");
      render();
      window.scrollTo(0, 0);
    };
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });
  load();
})();
