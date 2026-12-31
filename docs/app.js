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
  var FORM = "https://docs.google.com/forms/d/1xpfeidSS8mC2l9Ac7jXLqAyS6g3JDaoWgmKeASjzW44/viewform";
  var MENTORS = [{ name: "Mateen", rank: "2183", img: "mateen.webp" }, { name: "Rehan", rank: "3701", img: "rehan.webp" }];
  var tab = "Home";
  var day = DAYS[(new Date().getDay() + 6) % 7];
  var $ = function (id) { return document.getElementById(id); };
  var view = $("view"), sheet = $("sheet"), order = ["Home", "Schedule", "Slots", "Updates", "Mentors"];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function link(cls, text, href) { var a = el("a", cls, text); a.href = href; return a; }
  function onDay(rows, d) {
    return rows.filter(function (r) { return String(r.day || "").slice(0, 3).toLowerCase() === d.toLowerCase(); });
  }
  function times(r) { return [r.start, r.end].filter(Boolean).join(" to "); }
  function minutes(t) {
    var m = /(\d{1,2})[:.](\d{2})\s*([ap]m)?/i.exec(t || "");
    if (!m) return null;
    var h = +m[1];
    if (m[3]) h = h % 12 + (/pm/i.test(m[3]) ? 12 : 0);
    return h * 60 + +m[2];
  }

  function card(when, title, body, detail, cls) {
    var c = el(detail ? "button" : "article", "card glass" + (cls ? " " + cls : ""));
    if (detail) { c.type = "button"; c.onclick = function () { open(detail, c); }; }
    return add(c, when && el("p", "time", when), el("h2", "", title), body && el("p", "", body));
  }
  function classCard(r, label, cls) {
    var when = label || times(r), body = [r.mentor, r.note].filter(Boolean).join("\n");
    return card(when, r.title || "Class", body, { when: day + ", " + times(r), title: r.title || "Class", body: body }, cls);
  }
  function slotCard(r) {
    var free = String(r.status || "").toLowerCase() === "open", who = r.mentor || "a mentor";
    return card(times(r), "Slot with " + who, r.status, {
      when: day + ", " + times(r), title: "Slot with " + who, body: free ? "This slot is open. Send a message to ask for it." : r.status,
      label: "Ask for this slot",
      href: free && "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent("Hi, I want the slot on " + day + " at " + (r.start || "") + " with " + who + ".")
    });
  }
  function updateCard(r, cls) {
    return card(r.date, r.title, r.message, { when: r.date, title: r.title, body: r.message, label: "Open link",
      href: /^https?:\/\//i.test(r.link || "") && r.link }, cls);
  }
  function mentorCard(m) {
    var b = el("button", "card glass who"), img = el("img");
    b.type = "button"; img.src = m.img; img.alt = m.name;
    b.onclick = function () {
      open({ title: m.name, when: "NEET AIR " + m.rank + ", AIIMS Jammu", body: "Mentor at The Unfiltered Duo.", label: "Message on WhatsApp",
        href: "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent("Hi, I want to talk to " + m.name + ".") }, b);
    };
    return add(b, img, el("h2", "", m.name), el("p", "", "NEET AIR " + m.rank));
  }

  var pages = {
    Home: function () {
      var now = new Date(), today = DAYS[(now.getDay() + 6) % 7], mins = now.getHours() * 60 + now.getMinutes();
      day = today;
      var next = onDay(data.Schedule, today).filter(function (r) {
        var t = minutes(r.end) || minutes(r.start); return t === null || t > mins;
      }).sort(function (a, b) { return minutes(a.start) - minutes(b.start); })[0];
      var out = [next ? classCard(next, "Next today, " + times(next), "big") : card("Today", "No more classes today", "See the Schedule tab for the week.", null, "big")];
      var last = data.Updates[data.Updates.length - 1];
      if (last) out.push(el("h3", "", "Latest update"), updateCard(last));
      out.push(el("h3", "", "Your mentors"), add.apply(null, [el("div", "duo")].concat(MENTORS.map(mentorCard))));
      return out;
    },
    Schedule: function () { return week(onDay(data.Schedule, day).map(function (r) { return classCard(r); })); },
    Slots: function () { return week(onDay(data.Slots, day).map(slotCard)); },
    Updates: function () {
      var rows = data.Updates.slice().reverse().map(function (r) { return updateCard(r); });
      return rows.length ? rows : [el("p", "empty", "No updates yet.")];
    },
    Mentors: function () {
      return [add.apply(null, [el("div", "duo")].concat(MENTORS.map(mentorCard))), el("h3", "", "What you get"),
        card("", "Your study plan", "A personalised plan and revision schedule."),
        card("", "Subject mentorship", "High-yield strategies and exam tips."),
        card("", "Mindset", "Guidance from two students who cleared NEET."),
        link("go", "Join the mentorship", FORM), link("go", "Telegram", cfg.telegram),
        link("go", "Instagram", "https://www.instagram.com/the._.unfilteredduo")];
    }
  };
  function week(rows) {
    var bar = el("div", "glass"); bar.id = "days";
    DAYS.forEach(function (d) {
      var b = el("button", d === day ? "on" : "", d);
      b.type = "button";
      b.onclick = function () { day = d; show(true); };
      bar.appendChild(b);
    });
    return [bar].concat(rows.length ? rows : [el("p", "empty", "Nothing listed for " + day + ".")]);
  }

  function render(animate) {
    view.textContent = "";
    view.className = animate ? "in" : "";
    pages[tab]().forEach(function (n, i) { n.style.setProperty("--i", Math.min(i, 8)); view.appendChild(n); });
    liquid(view);
  }
  var swap;
  function show(animate) {
    clearTimeout(swap);
    if (!animate) return render(false);
    view.className = "out";
    swap = setTimeout(function () { render(true); scrollTo(0, 0); }, 170);
  }
  function go(name) {
    if (name === tab) return;
    tab = name;
    var i = order.indexOf(name), drop = $("drop");
    drop.classList.add("moving");
    drop.style.translate = i * 100 + "% 0";
    setTimeout(function () { drop.classList.remove("moving"); }, 260);
    Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) { b.classList.toggle("on", b.dataset.tab === name); });
    show(true);
  }

  var closing;
  function open(d, from) {
    clearTimeout(closing);
    sheet.textContent = "";
    var done = el("button", "pill glass", "Close");
    done.type = "button"; done.onclick = close; done.style.marginTop = "18px";
    add(sheet, d.when && el("p", "time", d.when), el("h2", "", d.title), d.body && el("p", "", d.body), d.href && link("go", d.label, d.href), done);
    var r = from.getBoundingClientRect();
    sheet.style.setProperty("--ox", (r.left + r.width / 2) / innerWidth * 100 + "%");
    sheet.hidden = $("scrim").hidden = false;
    void sheet.offsetWidth;
    document.body.classList.add("open");
    liquid(sheet);
  }
  function close() {
    document.body.classList.remove("open");
    closing = setTimeout(function () { sheet.hidden = $("scrim").hidden = true; }, 420);
  }
  $("scrim").onclick = close;

  // The Android back button calls this: close the panel, go home, or play the closing animation.
  window.tudBack = function () {
    if (document.body.classList.contains("open")) { close(); return "stay"; }
    if (tab !== "Home") { go("Home"); return "stay"; }
    document.body.classList.add("leaving");
    var v = $("veil"); v.innerHTML = '<p class="v1">See you soon</p>'; v.classList.remove("gone");
    fogBurst(1);
    return "exit";
  };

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
      return render(true);
    }
    var key = "tud-" + cfg.sheetId;
    try { data = JSON.parse(localStorage.getItem(key)) || data; } catch (e) {}
    render(true);
    $("status").textContent = "Updating…";
    Promise.all(["Schedule", "Slots", "Updates"].map(readTab)).then(function (r) {
      data = { Schedule: r[0], Slots: r[1], Updates: r[2] };
      try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
      $("status").textContent = "Up to date. Times are IST.";
      render(false);
    }, function () {
      $("status").textContent = "Could not update. Check your internet, then tap Refresh.";
    });
  }

  $("refresh").onclick = load;
  Array.prototype.forEach.call(document.querySelectorAll("#tabs button"), function (b) { b.onclick = function () { go(b.dataset.tab); }; });
  document.querySelector("#tabs button").classList.add("on");
  document.addEventListener("visibilitychange", function () { if (!document.hidden) load(); });

  // Opening: the fog covers the screen, the name appears, then the fog parts.
  document.body.classList.add("intro");
  fogBurst(1);
  load();
  liquid(document.getElementById("tabs")); liquid($("refresh")); liquid($("sound"));
  setTimeout(function () {
    fogBurst(0); $("veil").classList.add("gone"); document.body.classList.remove("intro");
    setTimeout(function () { render(false); liquid($("tabs")); liquid($("refresh")); liquid($("sound")); }, 1200);
  }, 2400);
})();
