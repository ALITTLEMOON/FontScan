// scanner.jsx — 字体扫描 ExtendScript

function scanFonts() {
    var doc;
    try {
        if (!app.documents || app.documents.length === 0) return "ERROR:NO_DOCUMENT";
        doc = app.activeDocument;
    } catch (e) {
        return "ERROR:NO_DOCUMENT";
    }

    var list = [];
    var textCount = 0;
    var totalLayers = 0;

    function has(arr, val) {
        for (var i = 0; i < arr.length; i++) {
            if (arr[i] === val) return true;
        }
        return false;
    }

    function isLayerVisible(layer, parentVisible) {
        var ownVisible = true;
        try { ownVisible = layer.visible; } catch (e) {}
        return parentVisible && ownVisible;
    }

    function walk(lyrs, parentVisible) {
        for (var i = 0; i < lyrs.length; i++) {
            var l = lyrs[i];
            totalLayers++;
            var layerVisible = isLayerVisible(l, parentVisible);

            if (l.typename == "LayerSet") {
                walk(l.layers, layerVisible);
                continue;
            }

            try {
                if (l.textItem && l.textItem.font) {
                    textCount++;
                    var fn = l.textItem.font;
                    if (fn && !has(list, fn)) list.push(fn);
                }
            } catch (e) {}
        }
    }

    walk(doc.layers, true);

    if (list.length === 0) {
        return "DEBUG:" + totalLayers + ":" + textCount;
    }
    return doc.name + "|||" + list.join("|||");
}
