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
  var btnCopy = document.getElementById("btnCopy");
  var btnClear = document.getElementById("btnClear");
  var panelTitle = document.getElementById("panelTitle");
  var lastFonts = [];

  function setStatus(online, text) {
    statusDot.className = online ? "status-dot" : "status-dot off";
    statusText.textContent = text;
  }

  function clearOutput() {
    output.innerHTML = "";
    timestamp.textContent = "";
    btnClear.style.display = "none";
    btnCopy.style.display = "none";
    panelTitle.textContent = "字体扫描器";
    lastFonts = [];
    if (scanHint) scanHint.style.display = "block";
  }

  function log(msg, type) {
    var line = document.createElement("p");
    line.className = "log-line" + (type ? " " + type : "");
    line.textContent = msg;
    output.appendChild(line);
    output.scrollTop = output.scrollHeight;
  }

  function logFont(index, fontName, status) {
    var line = document.createElement("p");
    line.className = "log-line clickable font-" + (status || "visible");

    var eye = document.createElement("span");
    eye.className = "eye-icon " + (status || "visible");

    line.appendChild(eye);
    line.appendChild(document.createTextNode((index + 1) + ". " + fontName));

    // 缺失字体：后面加百度搜索按钮
    if (status === "missing") {
      var searchBtn = document.createElement("span");
      searchBtn.className = "inline-search-btn";
      searchBtn.textContent = "搜索";
      searchBtn.title = "百度搜索: " + fontName;
      searchBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var url = "https://www.baidu.com/s?wd=" + encodeURIComponent(fontName);
        try {
          var cs = new CSInterface();
          cs.openURLInDefaultBrowser(url);
        } catch (ex) {
          window.open(url, "_blank");
        }
      });
      line.appendChild(searchBtn);
    }

    line.title = "点击复制";
    line.addEventListener("click", function () {
      copyText(fontName);
      setStatus(true, "已复制: " + fontName);
      setTimeout(function () { setStatus(true, "完成 — " + lastFonts.length + " 种字体"); }, 1500);
    });
    output.appendChild(line);
  }

  function copyText(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  function showTimestamp() {
    var now = new Date();
    var pad = function (n) { return n < 10 ? "0" + n : n; };
    timestamp.textContent =
      "扫描时间：" +
      now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()) +
      " " + pad(now.getHours()) + ":" + pad(now.getMinutes()) + ":" + pad(now.getSeconds());
  }

  function onScanDone(hasFonts) {
    showTimestamp();
    btnClear.style.display = "inline-block";
    if (hasFonts) btnCopy.style.display = "inline-block";
    if (scanHint) scanHint.style.display = "none";
  }

  function handleResult(result) {
    if (!result || result === "EvalScript error." || result === "EvalScript error") {
      log("❌ 扫描出错", "error");
      setStatus(false, "出错");
      onScanDone(false);
      return;
    }
    if (result === "ERROR:NO_DOCUMENT") {
      log("⚠ 请先打开一个 PSD 文档", "error");
      setStatus(false, "无文档");
      onScanDone(false);
      return;
    }
    if (result === "EMPTY") {
      log("没有找到文本图层", "");
      setStatus(true, "完成 — 0 种字体");
      onScanDone(false);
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
    log("✅ 找到 " + fonts.length + " 种字体（点击字体名可复制）:", "success");
    var fontNames = [];
    fonts.forEach(function (f, i) {
      var p = f.split(":");
      var status = p.pop();
      var fontName = p.join(":");
      fontNames.push(fontName);
      logFont(i, fontName, status);
    });
    lastFonts = fontNames;
    setStatus(true, "完成 — " + fonts.length + " 种字体");
    onScanDone(true);
  }

  // ---- 扫描按钮 ----
  document.getElementById("btnScan").addEventListener("click", function () {
    clearOutput();
    setStatus(true, "扫描中…");

    var script = [
      "(function(){",
      '  var doc = app.activeDocument;',
      '  if (!doc) return "ERROR:NO_DOCUMENT";',
      '  // 一次性收集所有已安装字体（同时存 name 和 postScriptName）',
      '  var installedFonts = {};',
      '  try {',
      '    var allFonts = app.fonts;',
      '    for (var k = 0; k < allFonts.length; k++) {',
      '      try {',
      '        var tf = allFonts[k];',
      '        if (tf.postScriptName) installedFonts[tf.postScriptName] = true;',
      '        if (tf.name) installedFonts[tf.name] = true;',
      '      } catch (e) {}',
      '    }',
      '  } catch (e) {}',
      '  var list = [];',
      '  var visMap = {};',
      '  var textCount = 0;',
      '  var totalLayers = 0;',
      '  function has(list, val) {',
      '    for (var k = 0; k < list.length; k++) {',
      '      if (list[k] == val) return true;',
      '    }',
      '    return false;',
      '  }',
      '  function isInstalled(fn) { return installedFonts[fn] === true; }',
      '  function mergeVis(fn, isVis) {',
      '    if (!isInstalled(fn)) { visMap[fn] = "missing"; return; }',
      '    var cur = visMap[fn];',
      '    if (!cur) { visMap[fn] = isVis ? "visible" : "hidden"; return; }',
      '    if (cur === "visible" && !isVis) visMap[fn] = "mixed";',
      '    if (cur === "hidden" && isVis) visMap[fn] = "mixed";',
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
      '          mergeVis(fn, l.visible);',
      '        }',
      '      } catch (e) {}',
      '    }',
      '  }',
      '  walk(doc.layers);',
      '  if (list.length === 0) return "DEBUG:" + totalLayers + ":" + textCount;',
      '  var out = [doc.name];',
      '  for (var j = 0; j < list.length; j++) {',
      '    var fn = list[j];',
      '    out.push(fn + ":" + (visMap[fn] || "visible"));',
      '  }',
      '  return out.join("|||");',
      "})();",
    ].join("\n");

    try {
      var cs = new CSInterface();
      cs.evalScript(script, handleResult);
    } catch (e) {
      log("❌ CSInterface 调用失败: " + e.message, "error");
      setStatus(false, "出错");
      onScanDone(false);
    }
  });

  // ---- 清除按钮 ----
  btnClear.addEventListener("click", function () {
    output.innerHTML = '<p class="hint">扫描结果将显示在这里。</p>';
    timestamp.textContent = "";
    btnClear.style.display = "none";
    btnCopy.style.display = "none";
    panelTitle.textContent = "字体扫描器";
    lastFonts = [];
    if (scanHint) scanHint.style.display = "block";
    setStatus(true, "就绪");
  });

  // ---- 复制按钮 ----
  btnCopy.addEventListener("click", function () {
    if (lastFonts.length === 0) return;
    copyText(lastFonts.join("\n"));
    setStatus(true, "已复制 " + lastFonts.length + " 种字体到剪贴板");
    setTimeout(function () { setStatus(true, "完成 — " + lastFonts.length + " 种字体"); }, 2000);
  });

  setStatus(true, "就绪");

  // ---- 底部社交链接 ----
  function openLink(url) {
    try { new CSInterface().openURLInDefaultBrowser(url); } catch (e) { window.open(url, "_blank"); }
  }
  document.getElementById("linkXhs").addEventListener("click", function () {
    openLink("https://xhslink.com/m/3GMhPfTwF1o");
  });
  document.getElementById("linkZcool").addEventListener("click", function () {
    openLink("https://www.zcool.com.cn/u/19689455");
  });
})();
