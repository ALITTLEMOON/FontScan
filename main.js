/**
 * main.js — CEP 字体扫描器面板
 */

(function () {
  "use strict";

  var statusDot = document.getElementById("statusDot");
  var statusText = document.getElementById("statusText");
  var scanHint = document.getElementById("scanHint");
  var output = document.getElementById("output");

  function setStatus(online, text) {
    statusDot.className = online ? "status-dot" : "status-dot off";
    statusText.textContent = text;
  }

  function clearOutput() {
    output.innerHTML = "";
    if (scanHint) scanHint.style.display = "none";
  }

  function log(msg, type) {
    var line = document.createElement("p");
    line.className = "log-line" + (type ? " " + type : "");
    line.textContent = "[" + new Date().toLocaleTimeString() + "] " + msg;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  }

  function handleResult(result) {
    if (!result || result === "EvalScript error." || result === "EvalScript error") {
      log("扫描出错", "error");
      setStatus(false, "出错");
      return;
    }
    if (result === "ERROR:NO_DOCUMENT") {
      log("请先打开一个 PSD 文档", "error");
      setStatus(false, "无文档");
      return;
    }
    if (result === "EMPTY") {
      log("没有找到文本图层", "");
      setStatus(true, "完成 — 0 种字体");
      return;
    }
    if (result.indexOf("DEBUG:") === 0) {
      var p = result.split(":");
      log("总图层: " + p[1] + "，识别到文本图层: " + p[2], "");
      setStatus(true, "完成 — 0 种字体");
      return;
    }
    var parts = result.split("|||");
    var docName = parts[0];
    var fonts = parts.slice(1);
    log("📄 文档: " + docName, "");
    log("✅ 找到 " + fonts.length + " 种字体:", "success");
    fonts.forEach(function (f, i) {
      log((i + 1) + ". " + f, "success");
    });
    setStatus(true, "完成 — " + fonts.length + " 种字体");
  }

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
      log("CSInterface 调用失败: " + e.message, "error");
      setStatus(false, "出错");
    }
  });

  setStatus(true, "就绪");
})();
