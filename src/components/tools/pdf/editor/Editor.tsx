"use client";

import { useEffect, useRef, useState } from "react";
import { Choice } from "@/components/tools/kit/fields";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n/config";
import type { EditItem } from "@/lib/pdf/edit";
import { HIGHLIGHT_COLOURS } from "@/lib/pdf/edit-style";
import { loadTextOps } from "@/lib/pdf/lazy";
import { readImageInfo } from "@/lib/pdf/image-info";
import { pageSize } from "@/lib/pdf/render";
import { ColorChoice, Slider } from "../kit/controls";
import { errorMessage, outputName, readFile, sniff, toEmbeddableImage } from "../kit/files";
import { useJob, type PdfFile } from "../kit/hooks";
import type { PdfLabels } from "../kit/labels";
import { ActionArea, ResultPanel } from "../kit/ui";
import { FONT_FACES, type Item, type Styles, type Tool } from "./model";
import { PageCanvas } from "./PageCanvas";
import { SignatureDialog, type Signature } from "./SignatureDialog";

const TEXT_COLOURS = ["#111111", "#1f3a93", "#b3261e", "#1d6f47"] as const;

const T = {
  tr: {
    tools: { select: "Seç ve taşı", text: "Metin", ink: "Çizim", rect: "Dikdörtgen", highlight: "Vurgula", whiteout: "Beyaz kutu" } as Record<Tool, string>,
    image: "Görsel ekle",
    signature: "İmza ekle",
    placeAgain: "İmzayı yeniden yerleştir",
    date: "Tarih ekle",
    undo: "Geri al",
    remove: "Seçileni sil",
    font: "Yazı tipi",
    sans: "Arial benzeri",
    serif: "Times benzeri",
    hand: "El yazısı",
    bold: "Kalın",
    size: "Boyut",
    colour: "Renk",
    colourNames: ["Siyah", "Mavi", "Kırmızı", "Yeşil"],
    highlightNames: ["Sarı", "Yeşil", "Pembe", "Mavi"],
    custom: "Diğer",
    width: "Kalınlık",
    hints: {
      select: "Bir öğeye tıklayıp sürükleyerek taşıyın; köşedeki tutamaçla boyutlandırın. Metni düzenlemek için çift tıklayın.",
      text: "Sayfada metin eklemek istediğiniz yere tıklayın ve yazın.",
      ink: "Sayfa üzerinde sürükleyerek çizin.",
      rect: "Çerçeve çizmek için sürükleyin.",
      highlight: "Vurgulamak istediğiniz alanın üzerinden sürükleyin.",
      whiteout: "Kapatmak istediğiniz alanın üzerinden sürükleyin; sonra üzerine metin yazabilirsiniz.",
    } as Record<Tool, string>,
    signHint: "'İmza ekle' ile imzanızı oluşturun, sonra sayfada sürükleyip köşesinden boyutlandırın.",
    save: "Kaydet ve indir",
    nothing: "Henüz bir şey eklenmedi.",
    count: (n: number) => `${n} öğe eklendi`,
    whiteoutNote: "Beyaz kutunun altındaki metin dosyada kalır; gizli bilgiyi kapatıyorsanız sonra güçlü sıkıştırmayla sayfaları görsele çevirin.",
    edited: "duzenlendi",
    signed: "imzali",
    imageError: "Görsel eklenemedi.",
  },
  en: {
    tools: { select: "Select and move", text: "Text", ink: "Draw", rect: "Rectangle", highlight: "Highlight", whiteout: "White box" } as Record<Tool, string>,
    image: "Add image",
    signature: "Add signature",
    placeAgain: "Place signature again",
    date: "Add date",
    undo: "Undo",
    remove: "Delete selected",
    font: "Font",
    sans: "Arial-like",
    serif: "Times-like",
    hand: "Handwriting",
    bold: "Bold",
    size: "Size",
    colour: "Colour",
    colourNames: ["Black", "Blue", "Red", "Green"],
    highlightNames: ["Yellow", "Green", "Pink", "Blue"],
    custom: "Other",
    width: "Width",
    hints: {
      select: "Click an item and drag to move it; resize it with the corner handle. Double-click text to edit it.",
      text: "Click where you want to add text on the page, then type.",
      ink: "Drag on the page to draw.",
      rect: "Drag to draw a frame.",
      highlight: "Drag over the area you want to highlight.",
      whiteout: "Drag over the area to cover; you can then type over it.",
    } as Record<Tool, string>,
    signHint: "Create your signature with 'Add signature', then drag it on the page and resize it from its corner.",
    save: "Save and download",
    nothing: "Nothing has been added yet.",
    count: (n: number) => `${n} ${n === 1 ? "item" : "items"} added`,
    whiteoutNote: "Text under a white box stays in the file; if you are hiding private information, turn the pages into images afterwards with strong compression.",
    edited: "edited",
    signed: "signed",
    imageError: "The image could not be added.",
  },
};

const ICONS: Record<Tool, IconName> = { select: "pointer", text: "type", ink: "pen", rect: "square", highlight: "highlighter", whiteout: "eraser" };

export function Editor({ file, labels, locale, mode, onReset }: { file: PdfFile; labels: PdfLabels; locale: Locale; mode: "edit" | "sign"; onReset: () => void }) {
  const t = T[locale];
  const tools: Tool[] = mode === "edit" ? ["select", "text", "ink", "rect", "highlight", "whiteout"] : ["select", "text"];
  const [items, setItems] = useState<Item[]>([]);
  const [past, setPast] = useState<Item[][]>([]);
  const [tool, setTool] = useState<Tool>(mode === "edit" ? "text" : "select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [styles, setStyles] = useState<Styles>({
    text: { family: "sans", bold: false, size: 12, color: TEXT_COLOURS[0] },
    ink: { color: TEXT_COLOURS[1], width: 2 },
    rect: { stroke: TEXT_COLOURS[2], width: 2 },
    highlight: { color: HIGHLIGHT_COLOURS[0] },
  });
  const [current, setCurrent] = useState(0);
  const [signing, setSigning] = useState(false);
  const [signature, setSignature] = useState<Signature | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const job = useJob<Uint8Array>(mode === "edit" ? "edit-pdf" : "sign-pdf", labels);
  const ids = useRef(0);
  const urls = useRef(new Map<Uint8Array, string>());
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const held = urls.current;
    return () => held.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const newId = () => `e${(ids.current += 1)}`;
  const imageUrl = (bytes: Uint8Array) => {
    let url = urls.current.get(bytes);
    if (!url) {
      url = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>]));
      urls.current.set(bytes, url);
    }
    return url;
  };

  const resetJob = job.reset;
  /** Snapshots the items before a change, so it can be undone. */
  const begin = () => {
    resetJob();
    setPast((p) => [...p.slice(-49), items]);
  };
  const change = (item: Item) => setItems((list) => (list.some((i) => i.id === item.id) ? list.map((i) => (i.id === item.id ? item : i)) : [...list, item]));
  const remove = (id: string) => {
    setItems((list) => list.filter((i) => i.id !== id));
    setSelectedId((s) => (s === id ? null : s));
  };
  /** Starts or ends editing a text; a text left empty is dropped once editing moves on. */
  const edit = (next: string | null) => {
    if (editingId && editingId !== next) {
      const item = items.find((i) => i.id === editingId);
      if (item?.kind === "text" && !item.text.trim()) remove(editingId);
    }
    setEditingId(next);
  };
  /**
   * Ends editing of `id` when it loses focus, unless editing has already
   * moved on: clicking elsewhere with the text tool starts a new text first,
   * and the old one's blur must not cancel it.
   */
  const endEdit = (id: string) => {
    if (editingId === id) edit(null);
  };
  const undo = () => {
    if (past.length === 0) return;
    setItems(past[past.length - 1]);
    setPast(past.slice(0, -1));
    setSelectedId(null);
    setEditingId(null);
    resetJob();
  };
  const deleteSelected = () => {
    if (!selectedId) return;
    begin();
    remove(selectedId);
  };
  // The keyboard handler reads the latest state through a ref.
  const keys = useRef({ undo, deleteSelected, selectedId });
  useEffect(() => {
    keys.current = { undo, deleteSelected, selectedId };
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.isContentEditable || target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT") return;
      const { undo: undoLast, deleteSelected: deleteCurrent, selectedId: current } = keys.current;
      if ((event.key === "Delete" || event.key === "Backspace") && current) {
        event.preventDefault();
        deleteCurrent();
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undoLast();
      } else if (event.key === "Escape") {
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const selectedText = selected?.kind === "text" ? selected : null;

  const setTextStyle = (patch: Partial<Styles["text"]>) => {
    setStyles((s) => ({ ...s, text: { ...s.text, ...patch } }));
    if (selectedText) {
      begin();
      change({ ...selectedText, ...patch });
    }
  };

  /**
   * A box of the given aspect ratio on the page being viewed, centred on
   * (cx, cy) given as fractions of the page, and kept on the page.
   */
  const placeBox = async (aspect: number, share: number, cx = 0.5, cy = 0.5) => {
    const size = await pageSize(file.doc, current + 1);
    const width = size.width * share;
    const height = width * aspect;
    const x = Math.min(size.width - width, Math.max(0, size.width * cx - width / 2));
    const y = Math.min(size.height - height, Math.max(0, size.height * cy - height / 2));
    return { page: current, x, y, width, height };
  };
  /** Selects a new item and scrolls it into view once it is drawn. */
  const reveal = (id: string) => {
    setSelectedId(id);
    setTool("select");
    window.requestAnimationFrame(() =>
      document.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  };
  const addImage = async (bytes: Uint8Array, share = 0.35, cx = 0.5, cy = 0.5) => {
    const info = readImageInfo(bytes);
    if (!info) throw new Error("not an image");
    const shown = info.orientation >= 5 ? { width: info.height, height: info.width } : info;
    const box = await placeBox(shown.height / shown.width, share, cx, cy);
    const id = newId();
    begin();
    change({ id, kind: "image", bytes, ...box });
    reveal(id);
  };
  const chooseImage = async (fileList: FileList | null) => {
    setProblem(null);
    const chosen = fileList?.[0];
    if (!chosen) return;
    try {
      const raw = await readFile(chosen);
      const kind = sniff(raw);
      if (!kind || kind === "pdf") throw new Error(labels.notImage(chosen.name));
      await addImage(await toEmbeddableImage(raw, kind));
    } catch (error) {
      setProblem(error instanceof Error && error.message.includes(chosen.name) ? error.message : errorMessage(error, labels) || t.imageError);
    }
  };
  // Signatures go where they usually are: lower right, with the date under them.
  const placeSignature = async (sig: Signature) => {
    if (sig.kind === "image") {
      await addImage(sig.bytes, 0.26, 0.7, 0.8);
      return;
    }
    const size = await pageSize(file.doc, current + 1);
    const id = newId();
    begin();
    change({ id, kind: "text", page: current, x: size.width * 0.58, y: size.height * 0.76, text: sig.text, family: "hand", bold: false, size: 28, color: sig.color });
    reveal(id);
  };
  const addDate = async () => {
    const size = await pageSize(file.doc, current + 1);
    const id = newId();
    const text = new Date().toLocaleDateString(locale === "tr" ? "tr-TR" : "en-GB");
    begin();
    change({ id, kind: "text", page: current, x: size.width * 0.58, y: size.height * 0.87, text, family: styles.text.family, bold: false, size: 12, color: styles.text.color });
    reveal(id);
  };

  const toEditItem = (item: Item): EditItem => {
    const { id, ...rest } = item;
    void id;
    return rest as EditItem;
  };
  const save = () =>
    job.start(async () => {
      const { applyEdits, fetchFont } = await loadTextOps();
      return applyEdits({ bytes: file.bytes, password: file.password }, items.map(toEditItem), fetchFont);
    });
  const hasWhiteout = items.some((i) => i.kind === "whiteout");

  const toolButton = (value: Tool) => (
    <button
      key={value}
      type="button"
      aria-pressed={tool === value}
      title={t.tools[value]}
      className={`btn btn-sm max-sm:px-2 ${tool === value ? "btn-primary" : "btn-quiet"}`}
      onClick={() => {
        setTool(value);
        edit(null);
        if (value !== "select") setSelectedId(null);
      }}
    >
      <Icon name={ICONS[value]} size={16} />
      <span className="sr-only sm:not-sr-only">{t.tools[value]}</span>
    </button>
  );

  const showTextControls = tool === "text" || selectedText !== null;
  const textStyle = selectedText ?? styles.text;

  const options = (
    <>
      {showTextControls ? (
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <Choice
            legend={t.font}
            value={textStyle.family}
            onChange={(family) => setTextStyle({ family })}
            options={[
              { value: "sans", label: t.sans },
              { value: "serif", label: t.serif },
              { value: "hand", label: t.hand },
            ]}
          />
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--cobalt)]" checked={textStyle.bold} disabled={textStyle.family === "hand"} onChange={(e) => setTextStyle({ bold: e.target.checked })} />
            {t.bold}
          </label>
          <label className="text-sm">
            <span className="field-label">{t.size}</span>
            <select className="control w-24" value={textStyle.size} onChange={(e) => setTextStyle({ size: Number(e.target.value) })}>
              {[8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48].map((s) => (
                <option key={s} value={s}>
                  {s} pt
                </option>
              ))}
            </select>
          </label>
          <ColorChoice legend={t.colour} value={textStyle.color} onChange={(color) => setTextStyle({ color })} colors={TEXT_COLOURS} names={t.colourNames} customLabel={t.custom} />
        </div>
      ) : null}
      {tool === "ink" ? (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <ColorChoice legend={t.colour} value={styles.ink.color} onChange={(color) => setStyles((s) => ({ ...s, ink: { ...s.ink, color } }))} colors={TEXT_COLOURS} names={t.colourNames} customLabel={t.custom} />
          <div className="w-48">
            <Slider label={t.width} value={styles.ink.width} onChange={(width) => setStyles((s) => ({ ...s, ink: { ...s.ink, width } }))} min={1} max={12} step={0.5} format={(v) => `${v} pt`} />
          </div>
        </div>
      ) : null}
      {tool === "rect" ? (
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <ColorChoice legend={t.colour} value={styles.rect.stroke} onChange={(stroke) => setStyles((s) => ({ ...s, rect: { ...s.rect, stroke } }))} colors={TEXT_COLOURS} names={t.colourNames} customLabel={t.custom} />
          <div className="w-48">
            <Slider label={t.width} value={styles.rect.width} onChange={(width) => setStyles((s) => ({ ...s, rect: { ...s.rect, width } }))} min={0.5} max={8} step={0.5} format={(v) => `${v} pt`} />
          </div>
        </div>
      ) : null}
      {tool === "highlight" ? (
        <ColorChoice legend={t.colour} value={styles.highlight.color} onChange={(color) => setStyles((s) => ({ ...s, highlight: { color } }))} colors={HIGHLIGHT_COLOURS} names={t.highlightNames} customLabel={t.custom} />
      ) : null}
      <p className="text-sm text-ink-3">{mode === "sign" && tool === "select" && !signature ? t.signHint : t.hints[tool]}</p>
      {problem ? <p className="text-sm text-danger">{problem}</p> : null}
    </>
  );

  return (
    <>
      <style>{FONT_FACES}</style>
      <div className="rounded-lg border border-line bg-surface">
        <div className="sticky top-0 z-20 space-y-3 rounded-t-lg border-b border-line bg-surface/95 p-2 backdrop-blur sm:p-4">
          <div className="flex items-center gap-1 overflow-x-auto sm:flex-wrap sm:gap-1.5 sm:overflow-visible [&>*]:shrink-0">
            {tools.map(toolButton)}
            <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
            {mode === "edit" ? (
              <button type="button" className="btn btn-quiet btn-sm max-sm:px-2" title={t.image} onClick={() => picker.current?.click()}>
                <Icon name="image" size={16} />
                <span className="sr-only sm:not-sr-only">{t.image}</span>
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setSigning(true)}>
                  <Icon name="signature" size={16} />
                  {t.signature}
                </button>
                {signature ? (
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => void placeSignature(signature)}>
                    <Icon name="plus" size={16} />
                    {t.placeAgain}
                  </button>
                ) : null}
                <button type="button" className="btn btn-quiet btn-sm" onClick={() => void addDate()}>
                  <Icon name="plus" size={16} />
                  {t.date}
                </button>
              </>
            )}
            <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => {
              void chooseImage(e.target.files);
              e.target.value = "";
            }} />
            <span className="flex-1" />
            <button type="button" className="btn btn-ghost btn-sm max-sm:px-2" disabled={past.length === 0} onClick={undo} title={t.undo}>
              <Icon name="undo" size={16} />
              <span className="sr-only sm:not-sr-only">{t.undo}</span>
            </button>
            <button type="button" className="btn btn-ghost btn-sm max-sm:px-2" disabled={!selectedId} onClick={deleteSelected} title={t.remove}>
              <Icon name="trash" size={16} />
              <span className="sr-only sm:not-sr-only">{t.remove}</span>
            </button>
          </div>

          {/* Desktop: the options stay in view with the tools, at a steady height so pages do not shift. */}
          <div className="hidden min-h-[4.25rem] space-y-3 sm:block">{options}</div>
        </div>
        {/* Phones: only the row of tools stays pinned; a pinned options panel would cover half the screen. */}
        <div className="space-y-3 border-b border-line p-3 sm:hidden">{options}</div>

        <div className="space-y-6 bg-sunken p-3 sm:p-6">
          {Array.from({ length: file.pageCount }, (_, index) => (
            <PageCanvas
              key={index}
              index={index}
              file={file}
              items={items.filter((i) => i.page === index)}
              selectedId={selectedId}
              editingId={editingId}
              tool={tool}
              styles={styles}
              imageUrl={imageUrl}
              labels={labels}
              newId={newId}
              onSelect={setSelectedId}
              onEdit={edit}
              onEndEdit={endEdit}
              onBegin={begin}
              onChange={change}
              onRemove={remove}
              onVisible={setCurrent}
            />
          ))}
        </div>

        <div className="space-y-3 rounded-b-lg border-t border-line p-4">
          {hasWhiteout ? <p className="text-sm text-ink-2">{t.whiteoutNote}</p> : null}
          <ActionArea job={job.state} label={t.save} icon="download" disabled={items.length === 0} onRun={save} labels={labels} note={items.length === 0 ? t.nothing : t.count(items.length)} />
        </div>
      </div>
      {job.state.status === "done" ? (
        <ResultPanel
          files={[{ name: outputName(file.name, mode === "edit" ? t.edited : t.signed, "pdf"), bytes: job.state.result, type: "application/pdf" }]}
          toolId={mode === "edit" ? "edit-pdf" : "sign-pdf"}
          labels={labels}
          locale={locale}
          onStartOver={onReset}
        />
      ) : null}
      {mode === "sign" ? (
        <SignatureDialog
          open={signing}
          locale={locale}
          onClose={() => setSigning(false)}
          onDone={(sig) => {
            setSigning(false);
            setSignature(sig);
            void placeSignature(sig);
          }}
        />
      ) : null}
    </>
  );
}
