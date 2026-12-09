// Tải dữ liệu danh mục node và trang tài liệu (trích từ tài liệu Houdini 22.0.459) một lần, dùng chung.
import { useEffect, useState } from "react";
import { nodeSlug } from "./content.js";

const cache = {};
function loadJSON(url, onProgress) {
  if (cache[url]) return cache[url];
  cache[url] = (async () => {
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    if (!res.body || !res.body.getReader) return res.json();
    const reader = res.body.getReader(); const dec = new TextDecoder(); let text = "", got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; got += value.length; text += dec.decode(value, { stream: true }); onProgress && onProgress(got); }
    return JSON.parse(text + dec.decode());
  })();
  return cache[url];
}

const listeners = new Set(); let state = { nodes: null, pages: null, loaded: 0, error: null };
const emit = patch => { state = { ...state, ...patch }; listeners.forEach(f => f(state)); };
let started = false;
function start() {
  if (started) return; started = true;
  loadJSON("data/nodes.json", n => emit({ loaded: n })).then(nodes => {
    const bySlug = {}, byKey = {};
    nodes.forEach(r => { const k = r[0] + "/" + r[1]; byKey[k] = r; bySlug[nodeSlug(k)] = k; });
    emit({ nodes, bySlug, byKey });
  }).catch(e => emit({ error: String(e) }));
  loadJSON("data/pages.json").then(pages => { const pageTitle = {}; pages.forEach(p => { pageTitle[p[0]] = p[1]; }); emit({ pages, pageTitle }); }).catch(e => emit({ error: String(e) }));
}
export function useCatalog() {
  const [s, setS] = useState(state);
  useEffect(() => { listeners.add(setS); start(); return () => listeners.delete(setS); }, []);
  return s;
}
