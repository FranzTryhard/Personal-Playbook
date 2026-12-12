/**
 * PDF and ZIP generation for the Submission Center.
 *
 * jsPDF, jsPDF-AutoTable and JSZip are loaded from cdnjs the first time they
 * are needed, so the app still opens instantly and works over file://.
 * An internet connection is required for the first export only.
 */
(function (global) {
  'use strict';

  var NS = (global.PlaybookSubmission = global.PlaybookSubmission || {});

  var LIBS = {
    jspdf: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
    autotable: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js',
    jszip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
  };

  var loading = {};

  function loadScript(url) {
    if (loading[url]) return loading[url];
    loading[url] = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var timer = setTimeout(function () {
        reject(new Error('Loading the PDF tools timed out. Check your internet connection and try again.'));
      }, 20000);
      s.src = url;
      s.async = true;
      s.onload = function () { clearTimeout(timer); resolve(); };
      s.onerror = function () {
        clearTimeout(timer);
        delete loading[url];
        reject(new Error('Could not load the PDF tools. Check your internet connection and try again.'));
      };
      document.head.appendChild(s);
    });
    return loading[url];
  }

  function ensurePdfLibs() {
    return loadScript(LIBS.jspdf).then(function () { return loadScript(LIBS.autotable); });
  }

  function ensureZipLib() {
    return loadScript(LIBS.jszip);
  }

  // Standard PDF fonts only cover Latin-1 plus a few punctuation marks.
  var CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  function clean(text) {
    var s = String(text == null ? '' : text)
      .replace(/\r\n?/g, '\n')
      .replace(/→/g, '->').replace(/←/g, '<-')
      .replace(/ /g, ' ');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var code = ch.charCodeAt(0);
      if (ch === '\n' || ch === '\t' || (code >= 32 && code <= 255) || CP1252_EXTRA.indexOf(ch) !== -1) out += ch;
      else if (code >= 0xD800 && code <= 0xDFFF) { /* surrogate half of an emoji: drop */ }
      else out += '?';
    }
    return out;
  }

  var C = {
    navy: [9, 21, 64],
    royal: [27, 44, 193],
    soft: [171, 210, 250],
    tint: [235, 244, 254],
    text: [30, 41, 59],
    muted: [100, 116, 139],
    line: [226, 232, 240],
    okBg: [220, 252, 231], okText: [20, 83, 45],
    warnBg: [254, 243, 199], warnText: [120, 53, 15]
  };

  var PAGE = { w: 595.28, h: 841.89, m: 48 };

  function render(blocks, opts) {
    opts = opts || {};
    var JsPDF = global.jspdf.jsPDF;
    var doc = new JsPDF({ unit: 'pt', format: 'a4' });
    var contentW = PAGE.w - PAGE.m * 2;
    var y = PAGE.m;
    var footerH = 30;
    var limit = PAGE.h - PAGE.m - footerH;

    doc.setProperties({
      title: opts.title || 'Personal Playbook',
      subject: 'Personal Playbook 7-day challenge',
      author: opts.author || ''
    });

    function need(h) {
      if (y + h > limit) { doc.addPage(); y = PAGE.m; }
    }

    function setColor(c) { doc.setTextColor(c[0], c[1], c[2]); }

    function writeLines(lines, size, lineH, color, bold) {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      setColor(color);
      lines.forEach(function (ln) {
        need(lineH);
        doc.text(ln, PAGE.m, y + size);
        y += lineH;
      });
    }

    function afterTable(gap) {
      y = doc.lastAutoTable.finalY + (gap == null ? 12 : gap);
    }

    blocks.forEach(function (b) {
      switch (b.t) {
        case 'title': {
          need(200);
          doc.setFillColor(C.navy[0], C.navy[1], C.navy[2]);
          doc.rect(0, 0, PAGE.w, 190, 'F');
          doc.setFillColor(C.royal[0], C.royal[1], C.royal[2]);
          doc.rect(0, 190, PAGE.w, 5, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(32);
          doc.setTextColor(255, 255, 255);
          doc.text(clean(b.text), PAGE.m, 105);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(14);
          doc.setTextColor(C.soft[0], C.soft[1], C.soft[2]);
          doc.text(clean(b.sub), PAGE.m, 132);
          y = 225;
          break;
        }
        case 'h1': {
          need(60);
          if (y > PAGE.m + 1) y += 6;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(21);
          setColor(C.navy);
          doc.text(clean(b.text), PAGE.m, y + 21);
          y += 30;
          doc.setDrawColor(C.royal[0], C.royal[1], C.royal[2]);
          doc.setLineWidth(1.5);
          doc.line(PAGE.m, y, PAGE.m + contentW, y);
          y += 14;
          break;
        }
        case 'h2': {
          need(40);
          y += 8;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(13);
          setColor(C.royal);
          doc.text(clean(b.text), PAGE.m, y + 13);
          y += 22;
          break;
        }
        case 'h3': {
          need(30);
          y += 4;
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(11);
          setColor(C.navy);
          doc.text(clean(b.text), PAGE.m, y + 11);
          y += 18;
          break;
        }
        case 'p': {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          var lines = doc.splitTextToSize(clean(b.text), contentW);
          writeLines(lines, 10, 14, b.muted ? C.muted : C.text, false);
          y += 6;
          break;
        }
        case 'ul': {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          b.items.forEach(function (item) {
            var ls = doc.splitTextToSize(clean(item), contentW - 16);
            ls.forEach(function (ln, i) {
              need(14);
              setColor(C.text);
              if (i === 0) {
                doc.setFillColor(C.royal[0], C.royal[1], C.royal[2]);
                doc.circle(PAGE.m + 4, y + 7, 1.8, 'F');
              }
              doc.text(ln, PAGE.m + 16, y + 10);
              y += 14;
            });
            y += 2;
          });
          y += 4;
          break;
        }
        case 'kv': {
          doc.autoTable({
            startY: y,
            body: b.rows.map(function (r) { return [clean(r[0]), clean(r[1])]; }),
            theme: 'plain',
            margin: { left: PAGE.m, right: PAGE.m, bottom: PAGE.m + footerH },
            styles: { font: 'helvetica', fontSize: 10, cellPadding: { top: 4, bottom: 4, left: 0, right: 8 }, textColor: C.text, overflow: 'linebreak' },
            columnStyles: { 0: { fontStyle: 'bold', textColor: C.navy, cellWidth: 150 }, 1: {} },
            didParseCell: function (d) {
              if (d.column.index === 1 && d.cell.raw === 'Not recorded') {
                d.cell.styles.textColor = C.muted;
                d.cell.styles.fontStyle = 'italic';
              }
            }
          });
          afterTable(8);
          break;
        }
        case 'table': {
          var widths = b.widths || [];
          var colStyles = {};
          widths.forEach(function (w, i) { colStyles[i] = { cellWidth: contentW * w }; });
          doc.autoTable({
            startY: y,
            head: [b.head.map(clean)],
            body: b.rows.map(function (r) { return r.map(clean); }),
            margin: { left: PAGE.m, right: PAGE.m, bottom: PAGE.m + footerH },
            styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 5, textColor: C.text, lineColor: C.line, lineWidth: 0.5, overflow: 'linebreak', valign: 'top' },
            headStyles: { fillColor: C.navy, textColor: [255, 255, 255], fontStyle: 'bold' },
            alternateRowStyles: { fillColor: C.tint },
            columnStyles: colStyles,
            didParseCell: function (d) {
              if (d.section === 'body' && (d.cell.raw === 'Not recorded' || d.cell.raw === 'No entries recorded')) {
                d.cell.styles.textColor = C.muted;
                d.cell.styles.fontStyle = 'italic';
              }
            }
          });
          afterTable(10);
          break;
        }
        case 'note': {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.5);
          var nl = doc.splitTextToSize(clean(b.text), contentW - 24);
          var h = nl.length * 13 + 16;
          need(h + 6);
          var warn = b.tone === 'warn';
          var ok = b.tone === 'ok';
          var bg = warn ? C.warnBg : ok ? C.okBg : C.tint;
          var fg = warn ? C.warnText : ok ? C.okText : C.navy;
          doc.setFillColor(bg[0], bg[1], bg[2]);
          doc.roundedRect(PAGE.m, y, contentW, h, 4, 4, 'F');
          setColor(fg);
          nl.forEach(function (ln, i) { doc.text(ln, PAGE.m + 12, y + 17 + i * 13); });
          y += h + 10;
          break;
        }
        case 'img': {
          var photo = NS.photos && NS.photos.get(b.kind);
          if (!photo) break;
          var maxW = contentW * 0.82;
          var maxH = 300;
          var ratio = photo.width / photo.height;
          var w = maxW;
          var hh = w / ratio;
          if (hh > maxH) { hh = maxH; w = hh * ratio; }
          need(hh + 34);
          doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
          doc.setLineWidth(0.75);
          doc.rect(PAGE.m - 0.5, y - 0.5, w + 1, hh + 1);
          doc.addImage(photo.dataUrl, 'JPEG', PAGE.m, y, w, hh);
          y += hh + 14;
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(9);
          setColor(C.muted);
          doc.text(clean(b.caption), PAGE.m, y);
          y += 18;
          break;
        }
        case 'break': {
          doc.addPage();
          y = PAGE.m;
          break;
        }
        default: break;
      }
    });

    // Footer on every page
    var total = doc.getNumberOfPages();
    for (var p = 1; p <= total; p++) {
      doc.setPage(p);
      if (p > 1 || !blocks.length || blocks[0].t !== 'title') {
        doc.setDrawColor(C.line[0], C.line[1], C.line[2]);
        doc.setLineWidth(0.5);
        doc.line(PAGE.m, PAGE.h - 40, PAGE.w - PAGE.m, PAGE.h - 40);
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      setColor(C.muted);
      doc.text('Personal Playbook' + (opts.author ? '  |  ' + clean(opts.author) : ''), PAGE.m, PAGE.h - 26);
      var label = 'Page ' + p + ' of ' + total;
      doc.text(label, PAGE.w - PAGE.m - doc.getTextWidth(label), PAGE.h - 26);
    }
    return doc;
  }

  function safeStem(name) {
    return String(name || '').trim().replace(/[^A-Za-z0-9 _-]+/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
  }

  function fileName(sectionFile, author) {
    var stem = safeStem(author);
    return (stem ? stem + '_' : '') + 'Personal-Playbook_' + sectionFile + '.pdf';
  }

  /** Build one PDF as a Blob. key: 'full' or one of SECTION_KEYS keys. */
  function buildPdf(state, key) {
    var Rpt = NS.report;
    var photos = NS.photos.getMeta();
    var result = NS.evaluate(state, photos);
    var model = Rpt.buildModel(state, photos);
    var blocks = Rpt.sectionBlocks(model, key, result);
    var info = key === 'full' ? { title: 'Full Report', file: 'Full-Report' } : Rpt.SECTION_KEYS.filter(function (s) { return s.key === key; })[0];
    return ensurePdfLibs().then(function () {
      var doc = render(blocks, { title: 'Personal Playbook: ' + info.title, author: model.studentName });
      return { blob: doc.output('blob'), filename: fileName(info.file, model.studentName), doc: doc, result: result, model: model };
    });
  }

  function savePdf(state, key) {
    return buildPdf(state, key).then(function (r) {
      NS.photos.saveBlob(r.blob, r.filename);
      return r;
    });
  }

  /** ZIP with the full report, the four section PDFs and any attached photos. */
  function buildPackage(state) {
    var keys = ['full'].concat(NS.report.SECTION_KEYS.map(function (s) { return s.key; }));
    return Promise.all([ensureZipLib(), ensurePdfLibs()]).then(function () {
      var zip = new global.JSZip();
      return keys.reduce(function (chain, key) {
        return chain.then(function () {
          return buildPdf(state, key).then(function (r) {
            zip.file((key === 'full' ? '01-Report/' : '02-Sections/') + r.filename, r.blob);
            return r;
          });
        });
      }, Promise.resolve()).then(function (last) {
        var folder = zip.folder('03-Workspace-Photos');
        NS.photos.KINDS.forEach(function (k) {
          var blob = NS.photos.blobFor(k);
          if (blob) folder.file(NS.photos.filenameFor(k), blob);
        });
        var author = last.model.studentName;
        var stem = safeStem(author);
        return zip.generateAsync({ type: 'blob' }).then(function (blob) {
          return { blob: blob, filename: (stem ? stem + '_' : '') + 'Personal-Playbook_Submission-Package.zip' };
        });
      });
    });
  }

  function savePackage(state) {
    return buildPackage(state).then(function (r) {
      NS.photos.saveBlob(r.blob, r.filename);
      return r;
    });
  }

  NS.pdf = {
    ensurePdfLibs: ensurePdfLibs,
    buildPdf: buildPdf,
    savePdf: savePdf,
    buildPackage: buildPackage,
    savePackage: savePackage,
    fileName: fileName,
    safeStem: safeStem,
    clean: clean
  };
})(window);
