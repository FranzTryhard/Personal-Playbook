/**
 * Workspace photo storage for the Submission Center.
 *
 * Photos are kept in their own localStorage key so the main playbook state
 * (personal_playbook_v1) and its backups stay small and unchanged.
 * Each photo is downscaled and re-encoded as JPEG before saving to stay well
 * inside the browser's storage limit. The original file is never modified.
 */
(function (global) {
  'use strict';

  var NS = (global.PlaybookSubmission = global.PlaybookSubmission || {});
  var KEY = 'personal_playbook_photos_v1';
  var KINDS = ['before', 'after'];
  var LABELS = { before: 'Before', after: 'After' };
  var MAX_EDGE = 1600;
  var QUALITY = 0.85;

  var memory = { before: null, after: null };
  var storageWorks = true;

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        KINDS.forEach(function (k) {
          memory[k] = parsed && parsed[k] && parsed[k].dataUrl ? parsed[k] : null;
        });
      }
    } catch (e) {
      storageWorks = false;
    }
    return memory;
  }

  function persist() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(memory));
      storageWorks = true;
      return true;
    } catch (e) {
      storageWorks = false;
      return false;
    }
  }

  /** Photo records without the heavy image data (safe for rubric checks). */
  function getMeta() {
    var out = {};
    KINDS.forEach(function (k) {
      var p = memory[k];
      out[k] = p ? { name: p.name, width: p.width, height: p.height, bytes: p.bytes, addedAt: p.addedAt } : null;
    });
    return out;
  }

  function get(kind) {
    return memory[kind] || null;
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result)); };
      reader.onerror = function () { reject(new Error('The file could not be read.')); };
      reader.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('That file is not an image the browser can open. Use a JPG, PNG or WebP photo.')); };
      img.src = src;
    });
  }

  function approxBytes(dataUrl) {
    var comma = dataUrl.indexOf(',');
    return Math.round((dataUrl.length - comma - 1) * 0.75);
  }

  function baseName(name) {
    return String(name || 'photo').replace(/\.[^.]+$/, '');
  }

  /** Save a File as the Before or After photo. Resolves with the stored record. */
  function set(kind, file) {
    if (KINDS.indexOf(kind) === -1) return Promise.reject(new Error('Unknown photo type.'));
    if (!file || !/^image\//.test(file.type)) {
      return Promise.reject(new Error('Please choose an image file (JPG, PNG or WebP).'));
    }
    return readFile(file).then(loadImage).then(function (img) {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      var scale = Math.min(1, MAX_EDGE / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * scale));
      var ch = Math.max(1, Math.round(h * scale));
      var canvas = document.createElement('canvas');
      canvas.width = cw;
      canvas.height = ch;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, 0, 0, cw, ch);
      var dataUrl = canvas.toDataURL('image/jpeg', QUALITY);
      var previous = memory[kind];
      memory[kind] = {
        name: file.name,
        width: cw,
        height: ch,
        bytes: approxBytes(dataUrl),
        addedAt: new Date().toISOString(),
        dataUrl: dataUrl
      };
      if (!persist()) {
        // Keep the photo for this session so the PDF still works, but say so.
        var err = new Error('The photo is attached for this session only because browser storage is full or blocked. Download the photo and export your PDF before closing the tab.');
        err.sessionOnly = true;
        err.record = memory[kind];
        if (previous === null) { /* keep new */ }
        throw err;
      }
      return memory[kind];
    });
  }

  function remove(kind) {
    memory[kind] = null;
    persist();
  }

  function filenameFor(kind) {
    var p = memory[kind];
    var stem = LABELS[kind] + '-Workspace';
    return stem + '.jpg';
  }

  function dataUrlToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mime = /data:([^;]+)/.exec(parts[0])[1];
    var bin = global.atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function blobFor(kind) {
    var p = memory[kind];
    return p ? dataUrlToBlob(p.dataUrl) : null;
  }

  function saveBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function download(kind) {
    var blob = blobFor(kind);
    if (!blob) return false;
    saveBlob(blob, filenameFor(kind));
    return true;
  }

  load();

  NS.photos = {
    KINDS: KINDS,
    LABELS: LABELS,
    get: get,
    getMeta: getMeta,
    set: set,
    remove: remove,
    download: download,
    blobFor: blobFor,
    filenameFor: filenameFor,
    saveBlob: saveBlob,
    isStorageWorking: function () { return storageWorks; },
    reload: load,
    baseName: baseName
  };
})(window);
