/**
 * main.js — CEP 字体扫描器 v1.0.0
 */
(function () {
  "use strict";
  var statusDot = document.getElementById("statusDot"), statusText = document.getElementById("statusText"),
      scanHint = document.getElementById("scanHint"), output = document.getElementById("output"),
      timestamp = document.getElementById("timestamp"), btnCopy = document.getElementById("btnCopy"),
      btnClear = document.getElementById("btnClear"), panelTitle = document.getElementById("panelTitle"),
      lastFonts = [], lastDocName = "";

  function setStatus(o,t){statusDot.className=o?"status-dot":"status-dot off";statusText.textContent=t}
  function clearOutput(){output.innerHTML="";timestamp.textContent="";btnClear.style.display="none";btnCopy.style.display="none";document.getElementById("saveArea").style.display="none";document.getElementById("bottomRow").style.display="none";hideExportProgress();panelTitle.textContent="字体扫描器";lastFonts=[];if(scanHint)scanHint.style.display="block"}
  function log(m,t){var l=document.createElement("p");l.className="log-line"+(t?" "+t:"");l.textContent=m;output.appendChild(l);output.scrollTop=output.scrollHeight}
  function copyText(t){var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.left="-9999px";document.body.appendChild(a);a.select();document.execCommand("copy");document.body.removeChild(a)}
  function showTimestamp(){var n=new Date,p=function(n){return n<10?"0"+n:n};timestamp.textContent="扫描时间："+n.getFullYear()+"-"+p(n.getMonth()+1)+"-"+p(n.getDate())+" "+p(n.getHours())+":"+p(n.getMinutes())+":"+p(n.getSeconds())}
  function onScanDone(h){showTimestamp();btnClear.style.display="inline-block";if(h)btnCopy.style.display="inline-block";document.getElementById("bottomRow").style.display="flex";if(scanHint)scanHint.style.display="none"}

  function logFont(i,fn,st){
    var l=document.createElement("p");l.className="log-line clickable font-"+(st||"visible");
    var e=document.createElement("span");e.className="eye-icon "+(st||"visible");l.appendChild(e);
    l.appendChild(document.createTextNode((i+1)+". "+fn));
    if(st==="missing"){var s=document.createElement("span");s.className="inline-search-btn";s.textContent="搜索";
      s.addEventListener("click",function(ev){ev.stopPropagation();var u="https://www.baidu.com/s?wd="+encodeURIComponent(fn);try{new CSInterface().openURLInDefaultBrowser(u)}catch(ex){window.open(u,"_blank")}});l.appendChild(s)}
    l.title="点击复制";l.addEventListener("click",function(){copyText(fn);setStatus(true,"已复制: "+fn);setTimeout(function(){setStatus(true,"完成 — "+lastFonts.length+" 种字体")},1500)});output.appendChild(l)
  }

  function handleResult(r){
    if(!r||r==="EvalScript error."){log("扫描出错","error");setStatus(false,"出错");onScanDone(false);return}
    if(r==="ERROR:NO_DOCUMENT"){log("请先打开一个 PSD 文档","error");setStatus(false,"无文档");onScanDone(false);return}
    if(r==="EMPTY"){log("没有找到文本图层","");setStatus(true,"完成 — 0 种字体");onScanDone(false);return}
    if(r.indexOf("DEBUG:")===0){var p=r.split(":");log("未找到字体 — 总图层: "+p[1]+"，文本图层: "+p[2],"");setStatus(true,"完成 — 0 种字体");onScanDone();return}
    var parts=r.split("|||"),docPath=parts[0],docName=parts[1],fonts=parts.slice(2);
    lastDocName=docName;panelTitle.textContent=docName;log("文档: "+docName,"");log("找到 "+fonts.length+" 种字体（点击字体名可复制）:","success");
    var fns=[];fonts.forEach(function(f,i){var p=f.split(":"),st=p.pop(),fn=p.join(":");fns.push(fn);logFont(i,fn,st)});
    lastFonts=fns;setStatus(true,"完成 — "+fonts.length+" 种字体");showSaveArea(docPath);onScanDone(true)
  }

  document.getElementById("btnScan").addEventListener("click",function(){
    clearOutput();setStatus(true,"扫描中…");
    var s=["(function(){",
      '  var doc; try { if (!app.documents || app.documents.length === 0) return "ERROR:NO_DOCUMENT"; doc = app.activeDocument; } catch (e) { return "ERROR:NO_DOCUMENT"; }',
      '  var installedFonts = {}, hasFontList = false;',
      '  try { var af = app.fonts; if (af && af.length > 0) { hasFontList = true; for (var k = 0; k < af.length; k++) { try { var tf = af[k]; if (tf.postScriptName) installedFonts[tf.postScriptName] = true; if (tf.name) installedFonts[tf.name] = true; if (tf.family) installedFonts[tf.family] = true; } catch (e) {} } } } catch (e) { hasFontList = false; }',
      '  var list = [], visMap = {}, textCount = 0, totalLayers = 0;',
      '  function has(arr,val){ for(var k=0;k<arr.length;k++) if(arr[k]==val) return true; return false; }',
      '  function isLayerVisible(l,parentVisible){ var own=true; try{ own=l.visible; }catch(e){} return parentVisible && own; }',
      '  function mergeVis(fn,isVis){ if(hasFontList && !installedFonts[fn]){visMap[fn]="missing";return;} var cur=visMap[fn]; if(!cur){visMap[fn]=isVis?"visible":"hidden";return;} if(cur==="missing")return; if(cur!== (isVis?"visible":"hidden"))visMap[fn]="mixed"; }',
      '  function walk(lyrs,parentVisible){ for(var i=0;i<lyrs.length;i++){ var l=lyrs[i]; totalLayers++; var layerVisible=isLayerVisible(l,parentVisible); if(l.typename=="LayerSet"){walk(l.layers,layerVisible);continue;} try{ if(l.textItem&&l.textItem.font){ textCount++; var fn=l.textItem.font; if(fn&&!has(list,fn)) list.push(fn); mergeVis(fn,layerVisible); } }catch(e){} } }',
      '  walk(doc.layers,true); if(list.length===0) return "DEBUG:"+totalLayers+":"+textCount;',
      '  var docPath=""; try{docPath=doc.fullName.fsName||doc.fullName.toString();}catch(e){}',
      '  var out=[docPath,doc.name]; for(var j=0;j<list.length;j++){ var fn=list[j]; out.push(fn+":"+(visMap[fn]||"visible")); }',
      '  return out.join("|||");',
    "})();"].join("\n");
    try{var cs=new CSInterface();cs.evalScript(s,handleResult)}catch(e){log("调用失败: "+e.message,"error");setStatus(false,"出错");onScanDone(false)}
  });

  btnClear.addEventListener("click",function(){
    output.innerHTML='<p class="hint">扫描结果将显示在这里。</p>';timestamp.textContent="";btnClear.style.display="none";btnCopy.style.display="none";
    document.getElementById("saveArea").style.display="none";document.getElementById("bottomRow").style.display="none";hideExportProgress();
    panelTitle.textContent="字体扫描器";lastFonts=[];if(scanHint)scanHint.style.display="block";setStatus(true,"就绪")
  });

  var savePath="";
  function showSaveArea(dp){document.getElementById("saveArea").style.display="block";savePath=dp?dp.replace(/[^\\\/]+$/,""):"";document.getElementById("savePath").value=savePath||"（无法获取 PSD 路径，请手动选择）"}
  function trimText(v){return (v||"").replace(/^\s+|\s+$/g,"")}
  function joinPath(a,b){return trimText(a).replace(/[\\\/]+$/,"")+"\\"+b}
  function safeFileName(n){return trimText(n||"Fonts").replace(/\.[^.]+$/,"").replace(/[\\\/:*?"<>|]+/g,"_")||"Fonts"}
  function writeUtf8File(path,text){
    var r;
    if(window.cep&&cep.fs&&cep.encoding&&cep.encoding.UTF8){r=cep.fs.writeFile(path,text,cep.encoding.UTF8)}
    else{r=cep.fs.writeFile(path,text)}
    if(r&&r.err){throw new Error("写入文件失败: "+path+" ("+r.err+")")}
  }
  function readUtf8File(path){
    if(window.cep&&cep.fs&&cep.encoding&&cep.encoding.UTF8){return cep.fs.readFile(path,cep.encoding.UTF8)}
    return cep.fs.readFile(path)
  }
  var exportTimerStart=0;
  function formatDuration(ms){
    var s=Math.max(0,ms/1000);
    return s<60?s.toFixed(1)+" 秒":Math.floor(s/60)+" 分 "+Math.floor(s%60)+" 秒"
  }
  function getSlowTip(msg,elapsed){
    if(msg==="parse_fonts"&&elapsed>8000)return"较慢：正在读取字体内部名称";
    if(msg==="fallback"&&elapsed>6000)return"较慢：正在做近似匹配";
    if(msg==="copy"&&elapsed>5000)return"较慢：正在复制字体文件";
    if(msg==="scan_dirs"&&elapsed>5000)return"较慢：正在扫描字体目录";
    return""
  }
  function setExportProgress(p,msg){
    var wrap=document.getElementById("exportProgress"),fill=document.getElementById("exportProgressFill"),txt=document.getElementById("exportProgressText");
    if(!wrap||!fill||!txt)return;
    var labels={prepare:"准备导出",read_fonts:"读取字体列表",cache_hit:"读取字体缓存",scan_dirs:"扫描系统字体目录",match_name:"按文件名匹配",match_alias:"应用常见字体映射",parse_fonts:"解析字体文件",fallback:"处理近似匹配",copy:"复制字体",done:"导出完成",fail:"导出失败"};
    p=Math.max(0,Math.min(100,parseInt(p,10)||0));
    wrap.style.display="flex";fill.style.width=p+"%";txt.textContent=p+"%";
    if(msg){
      var elapsed=exportTimerStart?(new Date()).getTime()-exportTimerStart:0,slow=getSlowTip(msg,elapsed),hint=labels[msg]||msg;
      if(elapsed>0&&msg!=="done"&&msg!=="fail")hint+=" · 用时 "+formatDuration(elapsed);
      if(msg!=="done"&&msg!=="fail")hint+=" · 请勿收起选项卡";
      if(slow)hint+=" · "+slow;
      wrap.className=slow?"export-progress slow":"export-progress";
      document.getElementById("saveHint").textContent=hint
    }
  }
  function hideExportProgress(){
    var wrap=document.getElementById("exportProgress"),fill=document.getElementById("exportProgressFill"),txt=document.getElementById("exportProgressText");
    if(!wrap||!fill||!txt)return;
    wrap.style.display="none";wrap.className="export-progress";fill.style.width="0%";txt.textContent="0%";
  }
  function getWorkDir(){
    var base="";
    try{base=new CSInterface().getSystemPath(SystemPath.USER_DATA)}catch(e){}
    base=base||savePath;
    var dir=joinPath(base,"FontScanExport");
    try{cep.fs.makedir(dir)}catch(e){}
    return dir;
  }
  function exportScript(){
    return [
      "param([string]$FontsFile,[string]$Dest,[string]$ResultFile,[string]$ProgressFile,[string]$CacheFile)",
      "$ErrorActionPreference='Stop'",
      "function Finish($obj){$obj|ConvertTo-Json -Depth 5 -Compress|Set-Content -LiteralPath $ResultFile -Encoding UTF8}",
      "function Progress($percent,$message){[ordered]@{percent=[int]$percent;message=$message}|ConvertTo-Json -Compress|Set-Content -LiteralPath $ProgressFile -Encoding UTF8}",
      "try{",
      "Progress 2 'prepare'",
      "function U16($b,$i){([int]$b[$i] -shl 8) -bor [int]$b[$i+1]}",
      "function U32($b,$i){([int]$b[$i] -shl 24) -bor ([int]$b[$i+1] -shl 16) -bor ([int]$b[$i+2] -shl 8) -bor [int]$b[$i+3]}",
      "function Tag($b,$i){[Text.Encoding]::ASCII.GetString($b,$i,4)}",
      "function Norm($s){if($null -eq $s){return ''};[regex]::Replace($s.ToLowerInvariant(),'[^a-z0-9\\u4e00-\\u9fff]+','')}",
      "function IsWeakKey($k){if([string]::IsNullOrWhiteSpace($k)){return $true};$weak=@('regular','bold','italic','light','medium','thin','heavy','black','book','roman','oblique','semibold','demibold','condensed','normal');return ($k.Length -lt 6 -or $weak -contains $k)}",
      "function DecodeName($bytes,$platform){if($platform -eq 0 -or $platform -eq 3){[Text.Encoding]::BigEndianUnicode.GetString($bytes).Trim([char]0)}else{[Text.Encoding]::Default.GetString($bytes).Trim([char]0)}}",
      "function ReadFontNames($path){",
      "  $b=[IO.File]::ReadAllBytes($path);$offsets=@(0)",
      "  if($b.Length -ge 12 -and (Tag $b 0) -eq 'ttcf'){$n=U32 $b 8;$offsets=@();for($i=0;$i -lt $n;$i++){$offsets+=U32 $b (12+4*$i)}}",
      "  $out=New-Object System.Collections.Generic.List[string]",
      "  foreach($base in $offsets){",
      "    if($base+12 -gt $b.Length){continue};$num=U16 $b ($base+4);$nameOff=$null",
      "    for($t=0;$t -lt $num;$t++){$rec=$base+12+16*$t;if($rec+16 -gt $b.Length){break};if((Tag $b $rec) -eq 'name'){$nameOff=$base+(U32 $b ($rec+8));break}}",
      "    if($null -eq $nameOff -or $nameOff+6 -gt $b.Length){continue};$count=U16 $b ($nameOff+2);$storage=$nameOff+(U16 $b ($nameOff+4))",
      "    for($r=0;$r -lt $count;$r++){",
      "      $nr=$nameOff+6+12*$r;if($nr+12 -gt $b.Length){break};$nameId=U16 $b ($nr+6);if(1,2,4,6 -notcontains $nameId){continue}",
      "      $platform=U16 $b $nr;$len=U16 $b ($nr+8);$off=U16 $b ($nr+10);$start=$storage+$off;if($len -le 0 -or $start+$len -gt $b.Length){continue}",
      "      $chunk=New-Object byte[] $len;[Array]::Copy($b,$start,$chunk,0,$len);$v=DecodeName $chunk $platform;if(![string]::IsNullOrWhiteSpace($v)){[void]$out.Add($v)}",
      "    }",
      "  }",
      "  $out|Select-Object -Unique",
      "}",
      "$wanted=@(Get-Content -LiteralPath $FontsFile -Encoding UTF8|ForEach-Object{$_.Trim()}|Where-Object{$_});Progress 8 'read_fonts'",
      "New-Item -ItemType Directory -Path $Dest -Force|Out-Null",
      "$wantedInfo=@();foreach($font in $wanted){$wantedInfo+=[pscustomobject]@{Name=$font;K=(Norm $font)}}",
      "$matches=@{};foreach($w in $wantedInfo){$mk=[string]$w.K;$matches[$mk]=New-Object System.Collections.Generic.List[string]}",
      "$cache=@{}",
      "if(Test-Path -LiteralPath $CacheFile){try{$raw=Get-Content -LiteralPath $CacheFile -Raw -Encoding UTF8;if($raw.Trim()){$obj=$raw|ConvertFrom-Json;foreach($p in $obj.PSObject.Properties){$vals=@($p.Value);$valid=@();foreach($v in $vals){$s=[string]$v;if($s -and (Test-Path -LiteralPath $s)){$valid+=$s}};if($valid.Count -gt 0 -and $valid.Count -le 20){$cache[$p.Name]=$valid}}}}catch{}}",
      "foreach($w in $wantedInfo){$mk=[string]$w.K;if($cache.ContainsKey($mk)){if($null -eq $matches[$mk]){$matches[$mk]=New-Object System.Collections.Generic.List[string]};foreach($path in @($cache[$mk])){[void]$matches[$mk].Add($path)}}};Progress 12 'cache_hit'",
      "$needBeforeScan=@($wantedInfo|Where-Object{$matches[[string]$_.K].Count -eq 0})",
      "$files=@();$records=@()",
      "if($needBeforeScan.Count -gt 0){",
      "  $dirs=@((Join-Path $env:WINDIR 'Fonts'),(Join-Path $env:LOCALAPPDATA 'Microsoft\\Windows\\Fonts'))|Where-Object{Test-Path -LiteralPath $_}",
      "  foreach($d in $dirs){$files+=Get-ChildItem -LiteralPath $d -File -ErrorAction SilentlyContinue|Where-Object{$_.Extension -match '^\\.(ttf|otf|ttc)$'}};Progress 18 'scan_dirs'",
      "  foreach($f in $files){$baseKey=Norm $f.BaseName;foreach($w in $needBeforeScan){$mk=[string]$w.K;if($baseKey -eq $mk){if($null -eq $matches[$mk]){$matches[$mk]=New-Object System.Collections.Generic.List[string]};[void]$matches[$mk].Add($f.FullName)}}};Progress 28 'match_name'",
      "  $alias=@{simsun=@('simsun.ttc');nsimsun=@('simsun.ttc');simsunextb=@('simsunb.ttf');simhei=@('simhei.ttf');simkai=@('simkai.ttf');kaiti=@('simkai.ttf');fangsong=@('simfang.ttf');simfang=@('simfang.ttf');microsoftyahei=@('msyh.ttc');microsoftyaheiui=@('msyh.ttc');microsoftyaheibold=@('msyhbd.ttc');microsoftyaheiuibold=@('msyhbd.ttc');microsoftyaheilight=@('msyhl.ttc');microsoftyaheiuilight=@('msyhl.ttc');dengxian=@('deng.ttf');dengxianbold=@('dengb.ttf');dengxianlight=@('dengl.ttf');microsoftjhenghei=@('msjh.ttc');microsoftjhengheiui=@('msjh.ttc');microsoftjhengheibold=@('msjhbd.ttc');microsoftjhengheiuibold=@('msjhbd.ttc');microsoftjhengheilight=@('msjhl.ttc');microsoftjhengheiuilight=@('msjhl.ttc');mingliu=@('mingliu.ttc');pmingliu=@('mingliu.ttc');mingliuextb=@('mingliub.ttc');pmingliuextb=@('mingliub.ttc');kaiu=@('kaiu.ttf')}",
      "  foreach($w in $needBeforeScan){$mk=[string]$w.K;if($matches[$mk].Count -eq 0 -and $alias.ContainsKey($mk)){foreach($fn in $alias[$mk]){foreach($f in $files){if($f.Name.ToLowerInvariant() -eq $fn){if($null -eq $matches[$mk]){$matches[$mk]=New-Object System.Collections.Generic.List[string]};[void]$matches[$mk].Add($f.FullName)}}}}};Progress 36 'match_alias'",
      "  $total=[Math]::Max(1,$files.Count);$idx=0;foreach($f in $files){",
      "    $need=@($wantedInfo|Where-Object{$matches[[string]$_.K].Count -eq 0});if($need.Count -eq 0){break}",
      "    $idx++;if($idx -eq 1 -or $idx%20 -eq 0){Progress (36+[int](($idx/$total)*36)) 'parse_fonts'}",
      "    try{$names=@($f.BaseName)+@(ReadFontNames $f.FullName);$keys=@($names|ForEach-Object{Norm $_}|Where-Object{$_});$rec=[pscustomobject]@{Path=$f.FullName;Keys=$keys};$records+=$rec;foreach($w in $need){$mk=[string]$w.K;if($keys -contains $mk){if($null -eq $matches[$mk]){$matches[$mk]=New-Object System.Collections.Generic.List[string]};[void]$matches[$mk].Add($f.FullName)}}}catch{}",
      "  }",
      "  $need=@($wantedInfo|Where-Object{$matches[[string]$_.K].Count -eq 0})",
      "  Progress 78 'fallback'",
      "  foreach($w in $need){$mk=[string]$w.K;if(!(IsWeakKey $mk)){$fallback=@($records|Where-Object{$hit=$false;foreach($k in $_.Keys){if(!(IsWeakKey $k) -and $k.Contains($mk)){$hit=$true;break}};$hit}|Select-Object -First 20);foreach($m in $fallback){if($null -eq $matches[$mk]){$matches[$mk]=New-Object System.Collections.Generic.List[string]};[void]$matches[$mk].Add($m.Path)}}}",
      "}else{Progress 80 'cache_hit'}",
      "$copied=New-Object System.Collections.Generic.List[string];$missing=New-Object System.Collections.Generic.List[string];$seen=New-Object System.Collections.Generic.HashSet[string]",
      "$copyTotal=[Math]::Max(1,$wantedInfo.Count);$copyIdx=0;foreach($w in $wantedInfo){",
      "  $copyIdx++;Progress (82+[int](($copyIdx/$copyTotal)*16)) 'copy'",
      "  $mk=[string]$w.K;$paths=@($matches[$mk]|Select-Object -Unique);if($paths.Count -eq 0){[void]$missing.Add($w.Name);continue};if($paths.Count -gt 20){[void]$missing.Add($w.Name);continue}",
      "  $cache[$mk]=@($paths)",
      "  foreach($path in $paths){$leaf=[IO.Path]::GetFileName($path);if($seen.Add($leaf.ToLowerInvariant())){Copy-Item -LiteralPath $path -Destination (Join-Path $Dest $leaf) -Force;[void]$copied.Add($path)}}",
      "}",
      "try{$cacheDir=[IO.Path]::GetDirectoryName($CacheFile);if($cacheDir){New-Item -ItemType Directory -Path $cacheDir -Force|Out-Null};$cache|ConvertTo-Json -Depth 4 -Compress|Set-Content -LiteralPath $CacheFile -Encoding UTF8}catch{}",
      "Progress 100 'done'",
      "Finish ([ordered]@{ok=$true;copied=$copied.Count;missing=@($missing);files=@($copied);dest=$Dest})",
      "}catch{Progress 100 'fail';Finish ([ordered]@{ok=$false;error=$_.Exception.Message;line=$_.InvocationInfo.ScriptLineNumber;dest=$Dest})}",
      ""
    ].join("\r\n")
  }
  function quoteCmdPath(p){return '"'+String(p).replace(/"/g,'""')+'"'}
  function exportCmd(scriptFile,fontsFile,dest,resultFile,progressFile,cacheFile,logFile,startedFile){
    var ps="C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe";
    return [
      "@echo off",
      "chcp 65001 >nul",
      "echo started > "+quoteCmdPath(startedFile),
      quoteCmdPath(ps)+" -NoProfile -ExecutionPolicy Bypass -File "+quoteCmdPath(scriptFile)+" -FontsFile "+quoteCmdPath(fontsFile)+" -Dest "+quoteCmdPath(dest)+" -ResultFile "+quoteCmdPath(resultFile)+" -ProgressFile "+quoteCmdPath(progressFile)+" -CacheFile "+quoteCmdPath(cacheFile)+" > "+quoteCmdPath(logFile)+" 2>&1",
      "if errorlevel 1 echo powershell exit %errorlevel% >> "+quoteCmdPath(logFile),
      ""
    ].join("\r\n")
  }
  document.getElementById("btnPickFolder").addEventListener("click",function(){
    try{var r=cep.fs.showOpenDialog(false,true,"选择导出文件夹",savePath||undefined);if(r&&r.data&&r.data.length>0){savePath=r.data[0];document.getElementById("savePath").value=savePath}}
    catch(e){var p=prompt("请输入导出路径:",savePath);if(p){savePath=p;document.getElementById("savePath").value=savePath}}
  });

  document.getElementById("btnExport").addEventListener("click",function(){
    var h=document.getElementById("saveHint"), exportBtn=this;
    if(exportBtn.disabled)return;
    savePath=trimText(document.getElementById("savePath").value);
    if(!savePath||savePath.indexOf("（")===0){h.textContent="请先选择导出文件夹";h.className="save-hint error";return}
    if(lastFonts.length===0){h.textContent="没有可导出的字体";h.className="save-hint error";return}
    hideExportProgress();
    var name=safeFileName(lastDocName),dest=joinPath(savePath,name+"_Fonts");
    try{cep.fs.makedir(dest)}catch(e){}
    try{
      exportBtn.disabled=true;
      exportTimerStart=(new Date()).getTime();
      h.textContent="导出中… 请勿收起选项卡";h.className="save-hint";setStatus(true,"导出中…");setExportProgress(0,"prepare");
      var work=getWorkDir(),stamp=(new Date()).getTime(),fontsFile=joinPath(work,"fonts_"+stamp+".txt"),
          scriptFile=joinPath(work,"export_"+stamp+".ps1"),cmdFile=joinPath(work,"export_"+stamp+".cmd"),
          resultFile=joinPath(work,"result_"+stamp+".json"),progressFile=joinPath(work,"progress_"+stamp+".json"),
          cacheFile=joinPath(work,"font-index.json"),logFile=joinPath(work,"export_"+stamp+".log"),startedFile=joinPath(work,"started_"+stamp+".txt");
      writeUtf8File(fontsFile,lastFonts.join("\r\n"));
      writeUtf8File(scriptFile,exportScript());
      writeUtf8File(cmdFile,exportCmd(scriptFile,fontsFile,dest,resultFile,progressFile,cacheFile,logFile,startedFile));
      var cmdArgs="/d /s /c "+quoteCmdPath(cmdFile);
      var pr=cep.process.createProcess("C:\\Windows\\System32\\cmd.exe",cmdArgs);
      if(pr&&pr.err){throw new Error("启动 PowerShell 失败: "+pr.err)}
      var started=(new Date()).getTime();
      var sawStarted=false,retriedLaunch=false;
      var timer=setInterval(function(){
        try{
          if(!sawStarted){var sr=readUtf8File(startedFile);sawStarted=!!(sr&&!sr.err&&sr.data)}
          if(!sawStarted&&!retriedLaunch&&(new Date()).getTime()-started>3000){
            retriedLaunch=true;
            try{cep.process.createProcess("C:\\Windows\\System32\\cmd.exe","/d","/c",cmdFile)}catch(retryErr){}
            try{cep.process.createProcess("C:\\Windows\\System32\\cmd.exe",["/d","/c",cmdFile])}catch(retryErr2){}
          }
          var pd=readUtf8File(progressFile);
          if(pd&&!pd.err&&pd.data){
            try{var prog=JSON.parse(pd.data.replace(/^\uFEFF/,""));setExportProgress(prog.percent,prog.message)}catch(progressErr){}
          }
          var rd=readUtf8File(resultFile);
          if(rd&&!rd.err&&rd.data){
            clearInterval(timer);
            var data=JSON.parse(rd.data.replace(/^\uFEFF/,""));
            if(!data.ok){exportBtn.disabled=false;h.textContent="导出失败";h.className="save-hint error";log("导出失败: "+data.error,"error");setStatus(false,"导出失败");return}
            var miss=data.missing||[];
            var used=formatDuration((new Date()).getTime()-exportTimerStart);
            setExportProgress(100,"done");
            h.textContent="已导出 "+data.copied+" 个文件，用时 "+used;h.className=data.copied>0?"save-hint success":"save-hint error";
            log("字体文件已导出到: "+data.dest,"success");
            log("导出用时: "+used,"success");
            if(miss.length){log("未找到字体文件: "+miss.join(", "),"error")}
            setStatus(true,"导出完成 — "+data.copied+" 个文件");exportBtn.disabled=false;
          }else if((new Date()).getTime()-started>120000){
            clearInterval(timer);
            var lr=readUtf8File(logFile),detail=lr&&!lr.err&&lr.data?(" 日志: "+lr.data.replace(/\s+/g," ").slice(0,220)):"";
            h.textContent="导出超时";h.className="save-hint error";setStatus(false,"导出超时");
            log("导出超时，后台进程"+(sawStarted?"已启动但未返回结果。":"可能没有启动。")+detail,"error");exportBtn.disabled=false
          }
        }catch(pollErr){
          if((new Date()).getTime()-started>120000){
            clearInterval(timer);h.textContent="导出失败";h.className="save-hint error";setStatus(false,"导出失败");log("读取导出结果失败: "+pollErr.message,"error");exportBtn.disabled=false
          }
        }
      },800);
    }catch(e){exportBtn.disabled=false;h.textContent="导出失败";h.className="save-hint error";setStatus(false,"导出失败");log("导出失败: "+e.message,"error")}
  });

  btnCopy.addEventListener("click",function(){if(lastFonts.length===0)return;copyText(lastFonts.join("\n"));setStatus(true,"已复制 "+lastFonts.length+" 种字体到剪贴板");setTimeout(function(){setStatus(true,"完成 — "+lastFonts.length+" 种字体")},2000)});
  document.getElementById("btnCopyLog").addEventListener("click",function(){var ls=output.querySelectorAll(".log-line"),t=[];for(var i=0;i<ls.length;i++)t.push(ls[i].textContent);copyText(t.join("\n"));setStatus(true,"日志已复制");setTimeout(function(){setStatus(true,"完成 — "+lastFonts.length+" 种字体")},1500)});
  setStatus(true,"就绪");
  function openLink(u){try{new CSInterface().openURLInDefaultBrowser(u)}catch(e){window.open(u,"_blank")}}
  document.getElementById("linkXhs").addEventListener("click",function(){openLink("https://xhslink.com/m/3GMhPfTwF1o")});
  document.getElementById("linkZcool").addEventListener("click",function(){openLink("https://www.zcool.com.cn/u/19689455")});
})();



