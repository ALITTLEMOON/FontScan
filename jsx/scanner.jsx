// scanner.jsx — 字体扫描 ExtendScript

function scanFonts() {
    var doc = app.activeDocument;
    if (!doc) return "ERROR:NO_DOCUMENT";

    var list = [];
    var textCount = 0;
    var totalLayers = 0;

    function walk(lyrs) {
        for (var i = 0; i < lyrs.length; i++) {
            var l = lyrs[i];
            totalLayers++;

            if (l.typename == "LayerSet") {
                walk(l.layers);
                continue;
            }

            // 判断是否为文本图层：检查 textItem 属性是否存在
            if (l.textItem && l.textItem.font) {
                textCount++;
                try {
                    var fn = l.textItem.font;
                    if (fn && list.indexOf(fn) === -1) list.push(fn);
                } catch (e) {}
            }
        }
    }

    walk(doc.layers);

    if (list.length === 0) {
        // 返回调试信息：图层总数和文本图层数
        return "DEBUG:" + totalLayers + ":" + textCount;
    }
    return doc.name + "|||" + list.join("|||");
}
