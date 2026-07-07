/**
 * main.js — CEP 字体扫描器面板
 */

(function () {
  "use strict";

  var statusDot = document.getElementById("statusDot");
  var statusText = document.getElementById("statusText");
  var scanHint = document.getElementById("scanHint");
  var output = document.getElementById("output");
  var timestamp = document.getElementById("timestamp");
  var btnClear = document.getElementById("btnClear");
  var panelTitle = document.getElementById("panelTitle");

  function setStatus(online, text) {
    statusDot.className = online ? "status-dot" : "status-dot off";
    statusText.textContent = text;
  }

  function clearOutput() {
    output.innerHTML = "";
    timestamp.textContent = "";
    btnClear.style.display = "none";
    panelTitle.textContent = "字体扫描器";
    if (scanHint) scanHint.style.display = "block";
  }

  function log(msg, type) {
    var line = document.createElement("p");
    line.className = "log-line" + (type ? " " + type : "");
    line.textContent = msg;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  }

  function showTimestamp() {
    var now = new Date();
    var pad = function (n) { return n < 10 ? "0" + n : n; };
    timestamp.textContent =
      "扫描时间：" +
      now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) +
      " " + pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  }

  function onScanDone() {
    showTimestamp();
    btnClear.style.display = "inline-block";
    if (scanHint) scanHint.style.display = "none";
  }

  function handleResult(result) {
    if (!result || result === "EvalScript error." || result === "EvalScript error") {
      log("❌ 扫描出错", "error");
      setStatus(false, "出错");
      onScanDone();
      return;
    }
    if (result === "ERROR:NO_DOCUMENT") {
      log("⚠ 请先打开一个 PSD 文档", "error");
      setStatus(false, "无文档");
      onScanDone();
      return;
    }
    if (result === "EMPTY") {
      log("没有找到文本图层", "");
      setStatus(true, "完成 — 0 种字体");
      onScanDone();
      return;
    }
    if (result.indexOf("DEBUG:") === 0) {
      var p = result.split(":");
      log("未找到字体 — 总图层: " + p[1] + "，文本图层: " + p[2], "");
      setStatus(true, "完成 — 0 种字体");
      onScanDone();
      return;
    }
    var parts = result.split("|||");
    var docName = parts[0];
    var fonts = parts.slice(1);
    panelTitle.textContent = docName;
    log("📄 文档: " + docName, "");
    log("✅ 找到 " + fonts.length + " 种字体:", "success");
    fonts.forEach(function (f, i) {
      log((i + 1) + ". " + f, "success");
    });
    setStatus(true, "完成 — " + fonts.length + " 种字体");
    onScanDone();
  }

  // ---- 扫描按钮 ----
  document.getElementById("btnScan").addEventListener("click", function () {
    clearOutput();
    setStatus(true, "扫描中…");

    var script = [
      "(function(){",
      '  var doc = app.activeDocument;',
      '  if (!doc) return "ERROR:NO_DOCUMENT";',
      '  var list = [];',
      '  var textCount = 0;',
      '  var totalLayers = 0;',
      '  function has(list, val) {',
      '    for (var k = 0; k < list.length; k++) {',
      '      if (list[k] == val) return true;',
      '    }',
      '    return false;',
      '  }',
      '  function walk(lyrs) {',
      '    for (var i = 0; i < lyrs.length; i++) {',
      '      var l = lyrs[i];',
      '      totalLayers++;',
      '      if (l.typename == "LayerSet") { walk(l.layers); continue; }',
      '      try {',
      '        if (l.textItem && l.textItem.font) {',
      '          textCount++;',
      '          var fn = l.textItem.font;',
      '          if (fn && !has(list, fn)) list.push(fn);',
      '        }',
      '      } catch (e) {}',
      '    }',
      '  }',
      '  walk(doc.layers);',
      '  if (list.length === 0) return "DEBUG:" + totalLayers + ":" + textCount;',
      '  return doc.name + "|||" + list.join("|||");',
      "})();",
    ].join("\n");

    try {
      var cs = new CSInterface();
      cs.evalScript(script, handleResult);
    } catch (e) {
      log("❌ CSInterface 调用失败: " + e.message, "error");
      setStatus(false, "出错");
      onScanDone();
    }
  });

  // ---- 清除按钮 ----
  btnClear.addEventListener("click", function () {
    output.innerHTML = '<p class="hint">扫描结果将显示在这里。</p>';
    timestamp.textContent = "";
    btnClear.style.display = "none";
    panelTitle.textContent = "字体扫描器";
    if (scanHint) scanHint.style.display = "block";
    setStatus(true, "就绪");
  });

  setStatus(true, "就绪");
})();
