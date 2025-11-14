// Utility functions
const cutHex = h => h.startsWith("#") ? h.slice(1) : h;
const hexToR = h => parseInt(cutHex(h).slice(0, 2), 16);
const hexToG = h => parseInt(cutHex(h).slice(2, 4), 16);
const hexToB = h => parseInt(cutHex(h).slice(4, 6), 16);
const toHex = n => {
    // 使用 Number 和 Math.round 以避免系统性向下取整导致颜色偏暗
    n = Math.round(Number(n) || 0);
    n = Math.max(0, Math.min(n, 255));
    const hex = n.toString(16).toUpperCase();
    return hex.length === 1 ? "0" + hex : hex;
};
const rgbToHex = (R, G, B) => toHex(R) + toHex(G) + toHex(B);

// Global state
let inputs = {
    effect: "", text: "", size: "", bold: 0, italic: 0, underline: 0, colorword: 0,
    color1: "", color2: "", color3: "", color4: "", color5: "", color6: "", color7: "", color8: ""
};
let random_char = [];
let random_length = 0;
let update = 0;

// Random colors
function randomize_colors() {
    const length = document.getElementById("input_text").value.length;
    // 生成整数 RGB 值，避免浮点数与截断导致的不一致
    random_char = Array.from({ length }, () => rgbToHex(Math.floor(Math.random() * 256), Math.floor(Math.random() * 256), Math.floor(Math.random() * 256)));
    random_length = length;
    update = 1;
}

// Get input values and detect updates
function getInput(id) {
    const el = document.getElementById(id);
    return el.type === "checkbox" ? el.checked : el.value;
}

function textcolorizer_handle() {
    // Handle effect visibility
    const newEffect = getInput("input_effect");
    if (inputs.effect !== newEffect) {
        for (let i = 1; i <= 6; i++) document.getElementById("color_select" + i).style.visibility = "hidden";
        document.getElementById("color_select" + newEffect)?.style.setProperty("visibility", "visible");
        update = 1;
    }
    inputs.effect = newEffect;

    // Check and update all inputs
    ["color1","color2","color3","color4","color5","color6","color7","color8","text","size"].forEach(key => {
        const val = getInput("input_" + key);
        if (inputs[key] !== val) update = 1;
        inputs[key] = val;
    });
    ["bold","italic","underline","colorword"].forEach(key => {
        const val = getInput("input_" + key) ? 1 : 0;
        if (inputs[key] !== val) update = 1;
        inputs[key] = val;
    });

    if (update) {
        update = 0;
        let str_html = "", str_richtext = "", str_bbcode = "";
        let str_richtextend = "", str_bbcodeend = "", str_style = "";

        // 已移除字体配置相关逻辑
        if (inputs.size && inputs.size !== "0") {
            const sizes = ["10px","12px","15px","17px","22px","27px","35px"];
            const sizePx = sizes[inputs.size-1] || "12px";
            str_style += `font-size:${sizePx};`;
            // Make <size> outermost for richtext and bbcode: add opening now and closing to the end
            str_richtext += `<size=${inputs.size*6}>`; str_richtextend = "</size>" + str_richtextend;
            str_bbcode += `[size=${inputs.size}]`; str_bbcodeend = "[/size]" + str_bbcodeend;
        }
        if (inputs.bold) { str_style += "font-weight:bold;"; str_richtext += "<b>"; str_richtextend = "</b>" + str_richtextend; str_bbcode += "[b]"; str_bbcodeend = "[/b]" + str_bbcodeend; }
        if (inputs.italic) { str_style += "font-style:italic;"; str_richtext += "<i>"; str_richtextend = "</i>" + str_richtextend; str_bbcode += "[i]"; str_bbcodeend = "[/i]" + str_bbcodeend; }
        if (inputs.underline) { str_richtext += "<u>"; str_richtextend = "</u>" + str_richtextend; str_bbcode += "[u]"; str_bbcodeend = "[/u]" + str_bbcodeend; }

        if (str_style) str_html += `<span style='${str_style}'>`;

        const appendChar = (c, color) => {
            if (c === " ") { str_html+=" "; str_richtext+=" "; str_bbcode+=" "; return; }
            const underlineStyle = inputs.underline ? 'text-decoration:underline;' : '';
            // HTML: apply color and optional underline per character so underline matches the character color
            str_html += `<span style='color:#${color};${underlineStyle}'>${c}</span>`;
            // Richtext: always add color per character; underline is applied once around whole text when requested
            str_richtext += `<color=#${color}>${c}</color>`;
            str_bbcode += `[color=#${color}]${c}[/color]`;
        };

        const len = inputs.text.length;
        if (inputs.effect === "1" || inputs.effect === "2" || inputs.effect === "3") {
            let colors = [];
            if (inputs.effect === "1") colors = [inputs.color1, inputs.color2];
            if (inputs.effect === "2") colors = [inputs.color3, inputs.color4];
            if (inputs.effect === "3") colors = [inputs.color5, inputs.color6, inputs.color7];

            let r = hexToR(colors[0]), g = hexToG(colors[0]), b = hexToB(colors[0]);
            let rinc, ginc, binc;
            let r2, g2, b2, rinc2, ginc2, binc2;
            // 安全分母，避免除以 0，并在线性渐变（effect 1）使用 len-1 以确保终点能达到目标色
            if (inputs.effect === "3") {
                // 三色渐变：第一段从 colors[0] -> colors[1]，第二段从 colors[1] -> colors[2]
                r2 = hexToR(colors[1]); g2 = hexToG(colors[1]); b2 = hexToB(colors[1]);
                const steps = Math.max(1, Math.floor(len / 2));
                // 第一段目标是中间颜色 colors[1]
                rinc = (hexToR(colors[1]) - r) / steps;
                ginc = (hexToG(colors[1]) - g) / steps;
                binc = (hexToB(colors[1]) - b) / steps;
                // 第二段从中间颜色 r2/g2/b2 -> 终点 colors[2]
                rinc2 = (hexToR(colors[2]) - r2) / steps;
                ginc2 = (hexToG(colors[2]) - g2) / steps;
                binc2 = (hexToB(colors[2]) - b2) / steps;
            } else {
                if (inputs.effect === "1") {
                    const steps = Math.max(1, len - 1);
                    rinc = (hexToR(colors[1]) - r) / steps;
                    ginc = (hexToG(colors[1]) - g) / steps;
                    binc = (hexToB(colors[1]) - b) / steps;
                } else {
                    const steps = Math.max(1, Math.floor(len / 2));
                    rinc = (hexToR(colors[1]) - r) / steps;
                    ginc = (hexToG(colors[1]) - g) / steps;
                    binc = (hexToB(colors[1]) - b) / steps;
                }
            }

            if (inputs.effect === "3") {
                const half = Math.floor(len / 2);
                // 第一段：colors[0] -> colors[1]
                for (let i = 0; i < half; i++) {
                    appendChar(inputs.text[i], rgbToHex(r, g, b));
                    r += rinc; g += ginc; b += binc;
                }
                // 从中间色开始第二段，确保起点精确
                r = r2; g = g2; b = b2;
                for (let i = half; i < len; i++) {
                    appendChar(inputs.text[i], rgbToHex(r, g, b));
                    r += rinc2; g += ginc2; b += binc2;
                }
            } else {
                for (let i = 0; i < len; i++) {
                    appendChar(inputs.text[i], rgbToHex(r, g, b));
                    if (inputs.effect === "1") { r += rinc; g += ginc; b += binc; }
                    else if (inputs.effect === "2") { if (i < Math.floor(len/2)) { r += rinc; g += ginc; b += binc; } else { r -= rinc; g -= ginc; b -= binc; } }
                }
            }
        } else if (inputs.effect === "4") {
            const underlineStyle = inputs.underline ? 'text-decoration:underline;' : '';
            str_html += `<span style='color:${inputs.color8};${underlineStyle}'>${inputs.text}</span>`;
            str_richtext += `<color=${inputs.color8}>${inputs.text}</color>`;
            str_bbcode += `[color=${inputs.color8}]${inputs.text}[/color]`;
        } else if (inputs.effect === "5") {
            let i = 0;
            for (let a = 0; a < len; a++) {
                const ccol = random_char[i];
                if (!inputs.colorword || (inputs.colorword && inputs.text[a] === " ")) i++;
                if (a >= random_length) appendChar(inputs.text[a], "");
                else if (!inputs.colorword) appendChar(inputs.text[a], ccol);
                else {
                    if(a===0 || inputs.text[a-1]==" ") str_html+=`<span style='color:#${ccol}'>${inputs.text[a]}`, str_richtext+=`<color=#${ccol}>${inputs.text[a]}`, str_bbcode+=`[color=#${ccol}]${inputs.text[a]}`;
                    else if(a===len-1 || inputs.text[a]==" ") str_html+=inputs.text[a]+"</span>", str_richtext+=inputs.text[a]+"</color>", str_bbcode+=inputs.text[a]+"[/color]";
                    else str_html+=inputs.text[a], str_richtext+=inputs.text[a], str_bbcode+=inputs.text[a];
                }
            }
        } else if (inputs.effect === "6") {
            const s = 1/6;
            for (let a = 0; a < len; a++) {
                const i = a/len;
                const p = (i % s)/s;
                let ccol;
                if (i >= s*5) ccol = rgbToHex(255,0,255*(1-p));
                else if (i >= s*4) ccol = rgbToHex(255*p,0,255);
                else if (i >= s*3) ccol = rgbToHex(0,255*(1-p),255);
                else if (i >= s*2) ccol = rgbToHex(0,255,255*p);
                else if (i >= s*1) ccol = rgbToHex(255*(1-p),255,0);
                else ccol = rgbToHex(255,255*p,0);
                appendChar(inputs.text[a], ccol);
            }
        }

        if (str_style) str_html += "</span>";
        document.getElementById("div_preview").innerHTML = "<span style='font-size:16px'>" + str_html + "</span>";
        if(document.getElementById("output_richtext")) {
            document.getElementById("output_richtext").value = str_richtext + str_richtextend;
        }
    }

    setTimeout(textcolorizer_handle, 50);
}
