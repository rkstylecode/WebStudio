window.addEventListener("DOMContentLoaded", startApp);

function startApp() {
  if (typeof ace === "undefined") {
    alert("Ace editor failed to load. Please check internet connection.");
    return;
  }

  // ================== Utilities ==================
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const out = $("#output");
  const preview = $("#preview");
  const STORAGE_KEY = "academy-codelab-web";

  const escapeHtml = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
    }[c]));

  function log(msg, type = "info") {
    const color =
      type === "error"
        ? "var(--err)"
        : type === "warn"
        ? "var(--warn)"
        : "var(--brand)";

    const line = document.createElement("div");
    const time = new Date().toLocaleTimeString();

    line.innerHTML = `<span style="color:${color}">[${time}]</span> ${escapeHtml(
      msg
    )}`;

    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
  }

  function clearOut() {
    out.innerHTML = "";
  }

  $("#clearOut")?.addEventListener("click", clearOut);

  // ================== ACE ==================
  function makeEditor(id, mode) {
    const ed = ace.edit(id, {
      theme: "ace/theme/dracula",
      mode,
      tabSize: 2,
      useSoftTabs: true,
      showPrintMargin: false,
      wrap: true,
    });

    ed.session.setUseWrapMode(true);

    ed.commands.addCommand({
      name: "run",
      bindKey: { win: "Ctrl-Enter", mac: "Command-Enter" },
      exec() {
        runWeb(false);
      },
    });

    ed.commands.addCommand({
      name: "save",
      bindKey: { win: "Ctrl-S", mac: "Command-S" },
      exec() {
        saveProject();
      },
    });

    return ed;
  }

  const ed_html = makeEditor("ed_html", "ace/mode/html");
  const ed_css = makeEditor("ed_css", "ace/mode/css");
  const ed_js = makeEditor("ed_js", "ace/mode/javascript");

  // ================== Tabs ==================
  const TAB_ORDER = ["html", "css", "js"];

  const wraps = {
    html: document.querySelector('.editor-wrap[data-pane="html"]'),
    css: document.querySelector('.editor-wrap[data-pane="css"]'),
    js: document.querySelector('.editor-wrap[data-pane="js"]'),
  };

  const editors = {
    html: ed_html,
    css: ed_css,
    js: ed_js,
  };

  function showPane(name) {
    TAB_ORDER.forEach((k) => {
      wraps[k].hidden = k !== name;
    });

    $$("#webTabs .tab").forEach((tab) => {
      const active = tab.dataset.pane === name;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active);
      tab.tabIndex = active ? 0 : -1;
    });

    setTimeout(() => {
      editors[name].resize();
      editors[name].focus();
    }, 50);
  }

  $("#webTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;
    showPane(btn.dataset.pane);
  });

  showPane("html");

  // ================== Preview ==================
  function buildSrcdoc(withTests = false) {
    const html = ed_html.getValue();
    const css = ed_css.getValue();
    const js = ed_js.getValue();
    const tests = $("#testArea")?.value || "";

    return `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>${css}</style>
</head>
<body>
${html}

<script>
try {
${js}

${withTests ? tests : ""}
} catch(e){
console.error(e);
}
<\/script>

</body>
</html>`;
  }

  function runWeb(withTests = false) {
    preview.srcdoc = buildSrcdoc(withTests);
    log(withTests ? "Run with tests." : "Preview updated.");
  }

  $("#runWeb")?.addEventListener("click", () => runWeb(false));
  $("#runTests")?.addEventListener("click", () => runWeb(true));

  $("#openPreview")?.addEventListener("click", () => {
    const w = window.open();
    w.document.write(buildSrcdoc(false));
    w.document.close();
  });

  // ================== Save / Load ==================
  function projectJSON() {
    return {
      version: 1,
      kind: "web-only",
      assignment: $("#assignment")?.value || "",
      test: $("#testArea")?.value || "",
      html: ed_html.getValue(),
      css: ed_css.getValue(),
      js: ed_js.getValue(),
    };
  }

  function saveProject() {
    try {
      const data = JSON.stringify(projectJSON(), null, 2);

      localStorage.setItem(STORAGE_KEY, data);

      const blob = new Blob([data], {
        type: "application/json",
      });

      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "academy-web.json";
      a.click();

      log("Project saved.");
    } catch (e) {
      log("Save failed.", "error");
    }
  }

  function loadProject(obj) {
    try {
      $("#assignment").value = obj.assignment || "";
      $("#testArea").value = obj.test || "";

      ed_html.setValue(obj.html || "", -1);
      ed_css.setValue(obj.css || "", -1);
      ed_js.setValue(obj.js || "", -1);

      log("Project loaded.");
    } catch (e) {
      log("Load failed.", "error");
    }
  }

  $("#saveBtn")?.addEventListener("click", saveProject);

  $("#loadBtn")?.addEventListener("click", () => {
    $("#openFile").click();
  });

  $("#openFile")?.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      loadProject(JSON.parse(text));
    } catch {
      log("Invalid file.", "error");
    }
  });

  // ================== Default Content ==================
  function setDefault() {
    ed_html.setValue(
      `<h1>Hello World</h1>
<button onclick="hello()">Click Me</button>`,
      -1
    );

    ed_css.setValue(
      `body{
font-family:sans-serif;
padding:30px;
background:#f5f5f5;
}

h1{
color:#2563eb;
}`,
      -1
    );

    ed_js.setValue(
      `function hello(){
alert("Working Perfectly 🚀");
}`,
      -1
    );
  }

  // ================== Restore ==================
  try {
    const cache = localStorage.getItem(STORAGE_KEY);

    if (cache) {
      loadProject(JSON.parse(cache));
    } else {
      setDefault();
    }
  } catch {
    setDefault();
  }

  runWeb(false);
  log("Ready ✨");
}
