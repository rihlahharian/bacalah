import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase.js";
import { createRoot } from "react-dom/client";
import {
  BookOpen, LayoutDashboard, Library, Target, NotebookPen, ChartNoAxesCombined,
  Settings, Plus, Search, Clock3, Flame, CheckCircle2, Bell, Camera, Trash2, Download,
  ArrowLeft, ChevronRight, BookMarked, X, Save, ImagePlus, Sparkles, Menu,
  Pencil, CalendarDays, Timer, Upload, Filter, Heart, BookPlus, LogOut, Cloud, UserRound
} from "lucide-react";
import { createWorker } from "tesseract.js";
import "./style.css";

const seedBooks = [
  { id: crypto.randomUUID(), title: "Atomic Habits", author: "James Clear", pages: 320, last: 87, type: "Fisik", color: "#c99f67", status: "Sedang Dibaca", lastRead: new Date().toISOString(), category: "Pengembangan Diri" },
  { id: crypto.randomUUID(), title: "Deep Work", author: "Cal Newport", pages: 296, last: 0, type: "Fisik", color: "#315a76", status: "Belum Dibaca", lastRead: null, category: "Produktivitas" },
  { id: crypto.randomUUID(), title: "The Psychology of Money", author: "Morgan Housel", pages: 256, last: 256, type: "Digital", color: "#a89b83", status: "Selesai", lastRead: new Date().toISOString(), category: "Keuangan" },
  { id: crypto.randomUUID(), title: "Dune", author: "Frank Herbert", pages: 412, last: 0, type: "Digital", color: "#b87842", status: "Belum Dibaca", lastRead: null, category: "Fiksi" }
];
const readStore = (key, fallback) => {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
};
const todayKey = () => new Date().toLocaleDateString("en-CA");
const fmtDate = (value) => value ? new Date(value).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Belum pernah";
const navItems = [
  ["home", "Beranda", LayoutDashboard], ["library", "Perpustakaan", Library],
  ["goals", "Target Membaca", Target], ["notes", "Catatan", NotebookPen],
  ["analytics", "Analitik", ChartNoAxesCombined], ["settings", "Pengaturan", Settings]
];

function LibraryApp({ session, onSignOut, onInstall }) {
  const [books, setBooks] = useState(() => readStore("ml-books", seedBooks));
  const [sessions, setSessions] = useState(() => readStore("ml-sessions", []));
  const [notes, setNotes] = useState(() => readStore("ml-notes", []));
  const [goals, setGoals] = useState(() => readStore("ml-goals", { daily: 20, monthly: 4, yearly: 48 }));
  const [settings, setSettings] = useState(() => readStore("ml-settings", { reminder: false, time: "20:00", days: "Setiap hari" }));
  const [page, setPage] = useState("home");
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [showForm, setShowForm] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [form, setForm] = useState({ title: "", author: "", pages: "200", type: "Fisik", color: "#4b83b7", category: "" });
  const [pageInput, setPageInput] = useState("");
  const [noteText, setNoteText] = useState("");
  const [noteBook, setNoteBook] = useState("");
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [mobileNav, setMobileNav] = useState(false);
  const [minutes, setMinutes] = useState("20");
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudError, setCloudError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadCloudLibrary() {
      setCloudReady(false);
      setCloudError("");
      const { data, error } = await supabase.from("user_library").select("data").eq("user_id", session.user.id).maybeSingle();
      if (!active) return;
      if (error) {
        setCloudError("Data cloud belum dapat dimuat. Periksa tabel Supabase.");
        console.error("Supabase load error:", error);
        return;
      }
      if (data?.data) {
        const cloud = data.data;
        setBooks(Array.isArray(cloud.books) ? cloud.books : []);
        setSessions(Array.isArray(cloud.sessions) ? cloud.sessions : []);
        setNotes(Array.isArray(cloud.notes) ? cloud.notes : []);
        setGoals(cloud.goals || { daily: 20, monthly: 4, yearly: 48 });
        setSettings(cloud.settings || { reminder: false, time: "20:00", days: "Setiap hari" });
      } else {
        const initial = {
          books: readStore("ml-books", seedBooks),
          sessions: readStore("ml-sessions", []),
          notes: readStore("ml-notes", []),
          goals: readStore("ml-goals", { daily: 20, monthly: 4, yearly: 48 }),
          settings: readStore("ml-settings", { reminder: false, time: "20:00", days: "Setiap hari" })
        };
        setBooks(initial.books); setSessions(initial.sessions); setNotes(initial.notes);
        setGoals(initial.goals); setSettings(initial.settings);
        const { error: insertError } = await supabase.from("user_library").upsert({
          user_id: session.user.id, data: initial, updated_at: new Date().toISOString()
        });
        if (insertError) {
          setCloudError("Data awal belum tersimpan ke cloud.");
          console.error("Supabase initial save error:", insertError);
          return;
        }
      }
      if (active) setCloudReady(true);
    }
    loadCloudLibrary();
    return () => { active = false; };
  }, [session.user.id]);

  useEffect(() => {
    if (!cloudReady) return;
    const timer = setTimeout(async () => {
      const payload = { books, sessions, notes, goals, settings };
      const { error } = await supabase.from("user_library").upsert({
        user_id: session.user.id, data: payload, updated_at: new Date().toISOString()
      });
      if (error) {
        setCloudError("Sinkronisasi tertunda. Periksa koneksi internet.");
        console.error("Supabase sync error:", error);
      } else setCloudError("");
    }, 700);
    return () => clearTimeout(timer);
  }, [books, sessions, notes, goals, settings, cloudReady, session.user.id]);

  useEffect(() => localStorage.setItem("ml-books", JSON.stringify(books)), [books]);
  useEffect(() => localStorage.setItem("ml-sessions", JSON.stringify(sessions)), [sessions]);
  useEffect(() => localStorage.setItem("ml-notes", JSON.stringify(notes)), [notes]);
  useEffect(() => localStorage.setItem("ml-goals", JSON.stringify(goals)), [goals]);
  useEffect(() => localStorage.setItem("ml-settings", JSON.stringify(settings)), [settings]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Browser reminder: runs while this app tab is open.
  useEffect(() => {
    if (!settings.reminder || !("Notification" in window) || Notification.permission !== "granted") return;
    const check = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const key = `ml-reminded-${todayKey()}-${hhmm}`;
      if (hhmm === settings.time && !sessionStorage.getItem(key)) {
        new Notification("Waktunya membaca 🌿", { body: "Yuk, luangkan sedikit waktu untuk membaca hari ini. Satu halaman pun berarti." });
        sessionStorage.setItem(key, "1");
      }
    };
    const timer = setInterval(check, 15000);
    check();
    return () => clearInterval(timer);
  }, [settings]);

  const selected = books.find(b => b.id === selectedId);
  const todaySessions = sessions.filter(s => s.date === todayKey());
  const todayMinutes = todaySessions.reduce((sum, s) => sum + s.minutes, 0);
  const monthSessions = sessions.filter(s => s.date?.slice(0, 7) === todayKey().slice(0, 7));
  const monthBooksFinished = books.filter(b => b.status === "Selesai" && b.lastRead?.slice(0, 7) === todayKey().slice(0, 7)).length;
  const finished = books.filter(b => b.status === "Selesai").length;
  const current = books.filter(b => b.status === "Sedang Dibaca");
  const lastRead = [...books].filter(b => b.lastRead).sort((a, b) => new Date(b.lastRead) - new Date(a.lastRead))[0];
  const filteredBooks = useMemo(() => books.filter(b =>
    (filter === "Semua" || b.type === filter) &&
    (statusFilter === "Semua" || b.status === statusFilter) &&
    `${b.title} ${b.author} ${b.category}`.toLowerCase().includes(query.toLowerCase())
  ), [books, filter, statusFilter, query]);

  function openBook(book) {
    setSelectedId(book.id); setPageInput(String(book.last)); setPage("detail"); setShowForm(false);
  }
  function saveBook(e) {
    e.preventDefault();
    if (!form.title.trim() || !form.author.trim() || Number(form.pages) < 1) return;
    if (editingBook) {
      setBooks(old => old.map(b => b.id === editingBook.id ? { ...b, ...form, pages: Number(form.pages) } : b));
      setToast("Informasi buku diperbarui.");
    } else {
      const book = { ...form, id: crypto.randomUUID(), pages: Number(form.pages), last: 0, status: "Belum Dibaca", lastRead: null };
      setBooks(old => [book, ...old]); setToast("Buku berhasil ditambahkan ke rak.");
    }
    setShowForm(false); setEditingBook(null);
    setForm({ title: "", author: "", pages: "200", type: "Fisik", color: "#4b83b7", category: "" });
  }
  function startEdit(book) {
    setEditingBook(book); setForm({ title: book.title, author: book.author, pages: String(book.pages), type: book.type, color: book.color, category: book.category || "" }); setShowForm(true);
  }
  function saveProgress(e) {
    e.preventDefault();
    const value = Number(pageInput);
    if (!selected || !Number.isInteger(value) || value < selected.last || value > selected.pages) return;
    const now = new Date().toISOString();
    setBooks(old => old.map(b => b.id === selected.id ? { ...b, last: value, lastRead: now, status: value === b.pages ? "Selesai" : value > 0 ? "Sedang Dibaca" : "Belum Dibaca" } : b));
    const delta = Math.max(0, value - selected.last);
    setSessions(old => [{ id: crypto.randomUUID(), bookId: selected.id, title: selected.title, pages: delta, minutes: Number(minutes) || 0, date: todayKey(), createdAt: now }, ...old]);
    setToast(value === selected.pages ? "Selamat! Buku berhasil ditamatkan 🎉" : "Progres membaca tersimpan.");
  }
  function deleteBook(book) {
    if (!confirm(`Hapus "${book.title}" dari perpustakaan?`)) return;
    setBooks(old => old.filter(b => b.id !== book.id));
    setNotes(old => old.filter(n => n.bookId !== book.id));
    if (selectedId === book.id) setPage("library");
    setToast("Buku dihapus.");
  }
  function addNote(e) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setNotes(old => [{ id: crypto.randomUUID(), bookId: noteBook || selectedId || books[0]?.id, text: noteText.trim(), date: new Date().toISOString() }, ...old]);
    setNoteText(""); setToast("Catatan berhasil disimpan.");
  }
  async function runOcr(file) {
    if (!file) return;
    setOcrBusy(true); setOcrProgress(0);
    try {
      const worker = await createWorker("ind+eng", 1, { logger: m => { if (m.status === "recognizing text") setOcrProgress(Math.round(m.progress * 100)); } });
      const result = await worker.recognize(file);
      setNoteText(t => t ? `${t}\n\n${result.data.text.trim()}` : result.data.text.trim());
      await worker.terminate();
      setToast("Teks berhasil dikenali. Periksa kembali sebelum menyimpan.");
    } catch (err) {
      console.error(err); setToast("OCR gagal. Coba foto yang lebih jelas.");
    } finally { setOcrBusy(false); }
  }
  async function enableReminder() {
    if (!("Notification" in window)) { setToast("Browser ini belum mendukung notifikasi."); return; }
    const permission = await Notification.requestPermission();
    if (permission === "granted") { setSettings(s => ({ ...s, reminder: true })); setToast("Izin notifikasi aktif. Reminder berjalan saat aplikasi terbuka."); }
    else setToast("Izin notifikasi belum diberikan.");
  }
  function saveGoals(e) { e.preventDefault(); setToast("Target membaca berhasil disimpan."); }

  const Button = ({ children, variant = "primary", ...props }) => <button className={`btn ${variant}`} {...props}>{children}</button>;
  const BookCover = ({ book, compact = false }) => (
    <div className={`book-cover ${compact ? "compact" : ""}`} style={{ background: book.color }}>
      <div className="cover-mark"><BookOpen size={compact ? 20 : 27} /></div>
      <strong>{book.title}</strong><span>{book.author}</span>
    </div>
  );
  const Progress = ({ value, color = "#299c91" }) => <div className="progress"><span style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} /></div>;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="brand"><div className="brand-icon"><BookOpen size={23}/></div><div><b>BACALAH!</b><small>Baca. Lacak. Tumbuh.</small></div></div>
        <div className="nav-label">MENU UTAMA</div>
        <nav>{navItems.map(([id, label, Icon]) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => { setPage(id); setMobileNav(false); setShowForm(false); }}><Icon size={18}/>{label}</button>)}</nav>
        <div className="sidebar-bottom"><div className="gentle-card"><Heart size={18}/><b>Pelan-pelan saja.</b><p>Konsistensi kecil lebih berarti daripada perubahan besar yang sesaat.</p></div><small>BACALAH! · PERPUSTAKAAN PRIBADI</small></div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMobileNav(!mobileNav)}><Menu/></button>
          <div className="breadcrumb">Bacalah! <ChevronRight size={14}/><b>{navItems.find(n => n[0] === page)?.[1] || (page === "detail" ? "Detail Buku" : "Tambah Buku")}</b></div>
          <div className="top-actions"><button className="install-btn" onClick={onInstall}><Download size={14}/> Instal Aplikasi</button><span className="cloud-status" title={cloudError || "Data tersimpan di Supabase"}><Cloud size={14}/>{cloudError ? "Periksa sinkronisasi" : cloudReady ? "Tersinkron" : "Menghubungkan..."}</span><span className="today-label"><CalendarDays size={15}/>{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}</span><button className="icon-btn" title="Pengaturan reminder" onClick={() => setPage("settings")}><Bell size={18}/></button><button className="signout-btn" onClick={onSignOut} title="Keluar dari akun"><LogOut size={15}/> Keluar</button><div className="avatar"><UserRound size={16}/></div></div>
        </header>

        <div className="content">
          {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}<button onClick={() => setToast("")}><X size={15}/></button></div>}

          {page === "home" && <>
            <div className="page-heading"><div><div className="eyebrow">RUANG MEMBACAMU</div><h1>Selamat datang kembali 👋</h1><p>Setiap halaman yang kamu baca adalah sebuah kemajuan.</p></div><Button onClick={() => { setEditingBook(null); setShowForm(true); setPage("library"); }}><Plus size={17}/> Tambah Buku</Button></div>
            <div className="stat-grid">
              <Stat icon={<Clock3/>} label="Waktu membaca hari ini" value={`${todayMinutes} menit`} hint={`Target ${goals.daily} menit`} />
              <Stat icon={<Flame/>} label="Sesi membaca hari ini" value={`${todaySessions.length} sesi`} hint="Terus bangun kebiasaan" />
              <Stat icon={<Library/>} label="Total koleksi buku" value={books.length} hint={`${books.filter(b => b.type === "Fisik").length} fisik · ${books.filter(b => b.type === "Digital").length} digital`} />
              <Stat icon={<CheckCircle2/>} label="Buku selesai dibaca" value={finished} hint="Setiap buku punya cerita" />
            </div>
            <div className="dashboard-grid">
              <section className="panel continue-panel">
                <div className="panel-head"><div><h2>Lanjutkan Membaca</h2><p>Buku yang terakhir kamu baca</p></div><span className="soft-pill"><span className="live-dot"/> Sedang dibaca</span></div>
                {lastRead ? <div className="continue-book"><BookCover book={lastRead}/><div className="continue-info"><h3>{lastRead.title}</h3><p>{lastRead.author}</p><div className="progress-label"><span>Halaman {lastRead.last} dari {lastRead.pages}</span><b>{Math.round(lastRead.last / lastRead.pages * 100)}%</b></div><Progress value={lastRead.last / lastRead.pages * 100}/><small>Terakhir dibaca: {fmtDate(lastRead.lastRead)}</small><Button onClick={() => openBook(lastRead)}>Lanjutkan Membaca <ChevronRight size={16}/></Button></div></div> : <Empty text="Belum ada aktivitas membaca." action={() => setPage("library")}/>}
              </section>
              <section className="panel daily-panel"><div className="panel-head"><div><h2>Target Hari Ini</h2><p>Langkah kecil untuk konsisten</p></div><Target size={20}/></div><div className="daily-ring" style={{"--pct": `${Math.min(100, todayMinutes / Math.max(1, goals.daily) * 100)}%`}}><div><b>{Math.round(todayMinutes / Math.max(1, goals.daily) * 100)}%</b><span>tercapai</span></div></div><div className="daily-caption"><b>{todayMinutes} / {goals.daily} menit</b><span>{todayMinutes >= goals.daily ? "Target harian tercapai. Hebat!" : "Kamu masih punya waktu untuk membaca."}</span></div><Button variant="secondary" onClick={() => setPage("goals")}>Atur Target</Button></section>
            </div>
            <section className="panel"><div className="panel-head"><div><h2>Rak Pilihanmu</h2><p>Beberapa buku dari perpustakaanmu</p></div><button className="text-link" onClick={() => setPage("library")}>Lihat semua <ChevronRight size={15}/></button></div><div className="mini-books">{books.slice(0, 4).map(b => <button className="mini-book" key={b.id} onClick={() => openBook(b)}><BookCover book={b}/><b>{b.title}</b><small>{b.author}</small></button>)}</div></section>
            <div className="quote-banner"><Sparkles size={22}/><div><b>“Membaca adalah perjalanan. Tidak perlu terburu-buru untuk sampai.”</b><span>Ambil waktu sejenak untuk dirimu hari ini.</span></div></div>
          </>}

          {page === "library" && <>
            <div className="page-heading"><div><div className="eyebrow">KOLEKSI PRIBADI</div><h1>Perpustakaan Saya</h1><p>Semua buku yang kamu miliki, tertata dalam satu tempat.</p></div><Button onClick={() => { setEditingBook(null); setForm({ title: "", author: "", pages: "200", type: "Fisik", color: "#4b83b7", category: "" }); setShowForm(true); }}><Plus size={17}/> Tambah Buku</Button></div>
            {showForm && <section className="panel form-panel"><div className="panel-head"><div><h2>{editingBook ? "Edit Informasi Buku" : "Tambahkan Buku Baru"}</h2><p>Isi informasi dasar buku milikmu.</p></div><button className="icon-btn" onClick={() => setShowForm(false)}><X/></button></div><form onSubmit={saveBook} className="book-form"><label>Judul buku<input required value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Contoh: Filosofi Teras"/></label><label>Penulis<input required value={form.author} onChange={e => setForm({...form, author: e.target.value})} placeholder="Nama penulis"/></label><label>Jumlah halaman<input required min="1" type="number" value={form.pages} onChange={e => setForm({...form, pages: e.target.value})}/></label><label>Kategori<input value={form.category} onChange={e => setForm({...form, category: e.target.value})} placeholder="Misalnya: Pengembangan Diri"/></label><label>Jenis buku<select value={form.type} onChange={e => setForm({...form, type: e.target.value})}><option>Fisik</option><option>Digital</option></select></label><label>Warna sampul<div className="color-picker">{["#4b83b7","#299c91","#c99f67","#d47e55","#9b8ab8","#4c5664"].map(c => <button type="button" key={c} className={form.color === c ? "chosen" : ""} style={{background:c}} onClick={() => setForm({...form,color:c})}/>)}</div></label><div className="form-actions"><Button type="submit"><Save size={16}/> Simpan Buku</Button><Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Batal</Button></div></form></section>}
            <div className="library-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Cari judul, penulis, kategori..."/></div><select value={filter} onChange={e => setFilter(e.target.value)}><option>Semua</option><option>Fisik</option><option>Digital</option></select><select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option>Semua</option><option>Belum Dibaca</option><option>Sedang Dibaca</option><option>Selesai</option></select></div>
            <div className="shelf-title"><div><h2>Buku Fisik</h2><span>{filteredBooks.filter(b => b.type === "Fisik").length} buku</span></div><BookMarked size={19}/></div><div className="book-grid">{filteredBooks.filter(b => b.type === "Fisik").map(b => <BookCard key={b.id} book={b} onOpen={() => openBook(b)} onEdit={() => startEdit(b)} onDelete={() => deleteBook(b)}/>)}</div>
            <div className="shelf-title digital-title"><div><h2>Buku Digital</h2><span>{filteredBooks.filter(b => b.type === "Digital").length} buku</span></div><BookOpen size={19}/></div><div className="book-grid">{filteredBooks.filter(b => b.type === "Digital").map(b => <BookCard key={b.id} book={b} onOpen={() => openBook(b)} onEdit={() => startEdit(b)} onDelete={() => deleteBook(b)}/>)}</div>
            {filteredBooks.length === 0 && <Empty text="Buku tidak ditemukan. Coba kata kunci lain atau tambahkan buku baru." action={() => setShowForm(true)}/>}
          </>}

          {page === "detail" && selected && <>
            <button className="back-link" onClick={() => setPage("library")}><ArrowLeft size={16}/> Kembali ke perpustakaan</button>
            <div className="detail-layout"><section className="panel detail-main"><div className="detail-hero"><BookCover book={selected}/><div><span className="soft-pill">{selected.type} · {selected.status}</span><h1>{selected.title}</h1><p>{selected.author}</p><small>{selected.category || "Tanpa kategori"}</small><div className="detail-facts"><span><BookOpen size={15}/>{selected.pages} halaman</span><span><Clock3 size={15}/>{fmtDate(selected.lastRead)}</span></div></div></div><div className="detail-progress"><div className="panel-head"><div><h2>Progres Membaca</h2><p>Catat halaman terakhir yang kamu baca.</p></div><b className="big-percent">{Math.round(selected.last / selected.pages * 100)}%</b></div><Progress value={selected.last / selected.pages * 100}/><div className="progress-label"><span>Halaman {selected.last}</span><span>{selected.pages - selected.last} halaman tersisa</span></div></div><form className="update-form" onSubmit={saveProgress}><h3>Perbarui aktivitas membaca</h3><label>Halaman terakhir<input type="number" min={selected.last} max={selected.pages} required value={pageInput} onChange={e => setPageInput(e.target.value)}/><small>Masukkan angka antara {selected.last} dan {selected.pages}.</small></label><label>Durasi membaca (menit)<input type="number" min="0" value={minutes} onChange={e => setMinutes(e.target.value)}/></label><Button type="submit"><Save size={16}/> Simpan Progres</Button></form></section><aside className="panel detail-side"><h2>Informasi Buku</h2><div className="info-row"><span>Status</span><b>{selected.status}</b></div><div className="info-row"><span>Terakhir dibaca</span><b>{fmtDate(selected.lastRead)}</b></div><div className="info-row"><span>Halaman</span><b>{selected.last} / {selected.pages}</b></div><div className="info-row"><span>Jenis</span><b>{selected.type}</b></div><div className="side-actions"><Button variant="secondary" onClick={() => startEdit(selected)}><Pencil size={16}/> Edit Buku</Button><Button variant="danger" onClick={() => deleteBook(selected)}><Trash2 size={16}/> Hapus Buku</Button></div><div className="gentle-card"><Heart size={18}/><b>Ingat, tidak perlu terburu-buru.</b><p>Setiap halaman yang kamu baca tetap sebuah kemajuan.</p></div></aside></div>
          </>}

          {page === "goals" && <><div className="page-heading"><div><div className="eyebrow">RITME MEMBACAMU</div><h1>Target Membaca</h1><p>Tetapkan target yang realistis dan rayakan setiap kemajuan.</p></div></div><div className="goal-grid"><section className="panel"><div className="goal-icon"><Clock3/></div><h2>Target Harian</h2><p>Bangun kebiasaan membaca sedikit demi sedikit.</p><form onSubmit={saveGoals}><label>Durasi membaca per hari (menit)<input type="number" min="1" value={goals.daily} onChange={e => setGoals({...goals,daily:Number(e.target.value)})}/></label><div className="goal-progress"><Progress value={todayMinutes / Math.max(1,goals.daily) * 100}/><small>{todayMinutes} dari {goals.daily} menit hari ini</small></div><Button type="submit">Simpan Target</Button></form></section><section className="panel"><div className="goal-icon"><CalendarDays/></div><h2>Target Bulanan</h2><p>Berapa buku yang ingin kamu selesaikan setiap bulan?</p><form onSubmit={saveGoals}><label>Jumlah buku per bulan<input type="number" min="1" value={goals.monthly} onChange={e => setGoals({...goals,monthly:Number(e.target.value)})}/></label><div className="goal-progress"><Progress value={monthBooksFinished / Math.max(1,goals.monthly) * 100}/><small>{monthBooksFinished} dari {goals.monthly} buku selesai bulan ini</small></div><Button type="submit">Simpan Target</Button></form></section><section className="panel"><div className="goal-icon"><Target/></div><h2>Target Tahunan</h2><p>Bangun tujuan membaca jangka panjang.</p><form onSubmit={saveGoals}><label>Jumlah buku per tahun<input type="number" min="1" value={goals.yearly} onChange={e => setGoals({...goals,yearly:Number(e.target.value)})}/></label><div className="goal-progress"><Progress value={finished / Math.max(1,goals.yearly) * 100}/><small>{finished} dari {goals.yearly} buku selesai sepanjang tahun</small></div><Button type="submit">Simpan Target</Button></form></section></div><div className="quote-banner"><Heart/><div><b>Mulai dari target yang bisa kamu jaga.</b><span>Lebih baik membaca 10 menit secara konsisten daripada menunggu waktu luang yang sempurna.</span></div></div></>}

          {page === "notes" && <><div className="page-heading"><div><div className="eyebrow">IDE & PEMBELAJARAN</div><h1>Catatan Membaca</h1><p>Abadikan ide penting agar mudah ditemukan kembali.</p></div></div><div className="notes-layout"><section className="panel"><div className="panel-head"><div><h2>Catatan Baru</h2><p>Tulis atau pindai catatan dari buku.</p></div><NotebookPen/></div><form onSubmit={addNote}><label>Pilih buku<select value={noteBook} onChange={e => setNoteBook(e.target.value)}><option value="">Pilih buku (opsional)</option>{books.map(b => <option value={b.id} key={b.id}>{b.title}</option>)}</select></label><label>Isi catatan<textarea rows="7" value={noteText} onChange={e => setNoteText(e.target.value)} placeholder="Apa hal penting yang kamu pelajari dari buku ini?"/></label><div className="ocr-box"><Camera size={20}/><div><b>Foto menjadi teks</b><p>Unggah foto halaman atau catatan tulisan tangan/cetak. Hasil OCR bisa diedit sebelum disimpan.</p><label className="upload-btn"><Upload size={15}/> Pilih Foto<input type="file" accept="image/*" capture="environment" hidden onChange={e => runOcr(e.target.files?.[0])}/></label>{ocrBusy && <small>Membaca teks... {ocrProgress}%</small>}</div></div><Button type="submit" disabled={!noteText.trim()}><Save size={16}/> Simpan Catatan</Button></form></section><section className="panel"><div className="panel-head"><div><h2>Catatan Tersimpan</h2><p>{notes.length} catatan</p></div></div>{notes.length ? notes.map(n => <article className="note-card" key={n.id}><p>{n.text}</p><div><small>{books.find(b => b.id === n.bookId)?.title || "Catatan umum"} · {fmtDate(n.date)}</small><button className="icon-btn danger-icon" onClick={() => setNotes(old => old.filter(x => x.id !== n.id))}><Trash2 size={15}/></button></div></article>) : <Empty text="Belum ada catatan. Simpan ide pertamamu di sini."/>}</section></div></>}

          {page === "analytics" && <><div className="page-heading"><div><div className="eyebrow">REFLEKSI PERJALANAN</div><h1>Analitik Membaca</h1><p>Lihat perkembanganmu dan temukan ritme yang paling nyaman.</p></div></div><div className="stat-grid"><Stat icon={<Timer/>} label="Total waktu membaca" value={`${sessions.reduce((a,s)=>a+s.minutes,0)} menit`} hint="Berdasarkan sesi yang dicatat"/><Stat icon={<BookOpen/>} label="Halaman tercatat" value={sessions.reduce((a,s)=>a+s.pages,0)} hint="Total halaman dalam sesi"/><Stat icon={<CheckCircle2/>} label="Buku selesai" value={finished} hint="Koleksi yang ditamatkan"/><Stat icon={<Flame/>} label="Sesi membaca" value={sessions.length} hint="Aktivitas yang tercatat"/></div><section className="panel"><div className="panel-head"><div><h2>Aktivitas 7 hari terakhir</h2><p>Durasi membaca per hari berdasarkan catatan sesi.</p></div><ChartNoAxesCombined/></div><div className="week-chart">{Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const key=d.toLocaleDateString("en-CA");const mins=sessions.filter(s=>s.date===key).reduce((a,s)=>a+s.minutes,0);return <div className="chart-col" key={key}><div className="chart-track"><span style={{height:`${Math.min(100,mins/Math.max(1,goals.daily)*100)}%`}}/></div><b>{mins}</b><small>{d.toLocaleDateString("id-ID",{weekday:"short"})}</small></div>})}</div></section><section className="panel"><h2>Evaluasi ringan</h2><p className="muted">Kamu sudah mencatat {sessions.length} sesi membaca. {todayMinutes >= goals.daily ? "Target harianmu tercapai hari ini. Pertahankan ritme yang nyaman!" : "Coba sisihkan beberapa menit lagi jika memungkinkan. Tidak apa-apa jika perlu memulai kembali besok."}</p></section></>}

          {page === "settings" && <><div className="page-heading"><div><div className="eyebrow">PREFERENSI PRIBADI</div><h1>Pengaturan</h1><p>Atur pengingat yang terasa seperti teman, bukan tekanan.</p></div></div><section className="panel settings-panel"><div className="settings-intro"><div className="goal-icon"><Bell/></div><div><h2>Pengingat Membaca</h2><p>Pengingat lembut untuk membantumu menjaga rutinitas.</p></div></div><label className="switch-row"><span><b>Aktifkan reminder browser</b><small>Notifikasi muncul saat aplikasi terbuka pada jam yang dipilih.</small></span><input type="checkbox" checked={settings.reminder} onChange={e => setSettings({...settings,reminder:e.target.checked})}/></label><label>Jam pengingat<input type="time" value={settings.time} onChange={e => setSettings({...settings,time:e.target.value})}/></label><label>Jadwal<select value={settings.days} onChange={e => setSettings({...settings,days:e.target.value})}><option>Setiap hari</option><option>Hari kerja</option><option>Akhir pekan</option></select></label><Button onClick={enableReminder}><Bell size={16}/> Izinkan Notifikasi Browser</Button><div className="gentle-card"><Heart size={18}/><b>“Yuk, luangkan sedikit waktu untuk membaca hari ini.”</b><p>Satu halaman pun berarti. Tidak perlu sempurna setiap hari.</p></div><small className="muted">Catatan: browser meminta izin notifikasi. Reminder ini tidak berjalan jika browser/aplikasi ditutup. Untuk notifikasi terjadwal di luar aplikasi diperlukan backend atau layanan push.</small></section><section className="panel data-panel"><h2>Penyimpanan Data</h2><p>Data saat ini disimpan secara lokal di browser/perangkat ini.</p><Button variant="secondary" onClick={() => { const blob = new Blob([JSON.stringify({books,sessions,notes,goals,settings},null,2)],{type:"application/json"}); const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="my-library-backup.json";a.click();URL.revokeObjectURL(url); }}> <Upload size={16}/> Ekspor Backup Data</Button><Button variant="secondary" onClick={() => document.getElementById("import-data").click()}><ImagePlus size={16}/> Impor Backup Data</Button><input id="import-data" type="file" accept="application/json" hidden onChange={async e => {try{const data=JSON.parse(await e.target.files[0].text());if(data.books)setBooks(data.books);if(data.sessions)setSessions(data.sessions);if(data.notes)setNotes(data.notes);if(data.goals)setGoals(data.goals);if(data.settings)setSettings(data.settings);setToast("Backup berhasil dipulihkan.");}catch{setToast("File backup tidak valid.");}}}/></section></>}
        </div>
      </main>
    </div>
  );
}

function Stat({icon,label,value,hint}) { return <div className="stat-card"><div className="stat-icon">{icon}</div><div><span>{label}</span><strong>{value}</strong><small>{hint}</small></div></div>; }
function Empty({text,action}) { return <div className="empty-state"><BookOpen size={30}/><p>{text}</p>{action && <button className="text-link" onClick={action}>Buka perpustakaan <ChevronRight size={15}/></button>}</div>; }
function BookCard({book,onOpen,onEdit,onDelete}) { const pct=Math.round(book.last/book.pages*100);return <article className="book-card"><button className="cover-button" onClick={onOpen}><div className="book-cover" style={{background:book.color}}><div className="cover-mark"><BookOpen size={26}/></div><strong>{book.title}</strong><span>{book.author}</span></div></button><div className="book-card-info"><div className="book-card-title"><button onClick={onOpen}>{book.title}</button><div className="card-actions"><button title="Edit" onClick={onEdit}><Pencil size={14}/></button><button title="Hapus" onClick={onDelete}><Trash2 size={14}/></button></div></div><small>{book.author}</small><span className={`status ${book.status === "Selesai" ? "done" : book.status === "Sedang Dibaca" ? "reading" : ""}`}>{book.status}</span><div className="progress-label"><small>{book.last}/{book.pages} halaman</small><b>{pct}%</b></div><div className="progress"><span style={{width:`${pct}%`}}/></div></div></article>; }


function AuthScreen({ onInstall }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setMessage(data.session ? "Akun berhasil dibuat. Silakan mulai menggunakan Bacalah!." : "Pendaftaran berhasil. Periksa email Anda untuk konfirmasi, lalu masuk kembali.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) { setMessage(error.message || "Terjadi kesalahan. Coba kembali."); }
    finally { setBusy(false); }
  }
  return <div className="auth-page"><section className="auth-card">
    <div className="auth-brand"><div className="brand-icon"><BookOpen size={24}/></div><div><b>BACALAH!</b><small>Perpustakaan digital pribadi</small></div></div><button className="install-btn auth-install" onClick={onInstall}><Download size={14}/> Instal Aplikasi</button>
    <div className="eyebrow">RUANG MEMBACAMU</div>
    <h1>{mode === "login" ? "Selamat datang kembali" : "Buat akun Bacalah!"}</h1>
    <p className="auth-desc">{mode === "login" ? "Masuk untuk membuka koleksi dan melanjutkan perjalanan membaca." : "Daftar dengan email agar koleksi bukumu tersimpan secara pribadi."}</p>
    <form onSubmit={submit} className="auth-form">
      <label>Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@email.com"/></label>
      <label>Password<input type="password" required minLength="6" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimal 6 karakter"/></label>
      <button className="btn primary" disabled={busy}>{busy ? "Mohon tunggu..." : mode === "login" ? "Masuk" : "Buat Akun"}</button>
    </form>
    {message && <div className="auth-message">{message}</div>}
    <p className="auth-switch">{mode === "login" ? "Belum punya akun?" : "Sudah punya akun?"} <button onClick={() => {setMode(mode === "login" ? "register" : "login");setMessage("");}}>{mode === "login" ? "Daftar sekarang" : "Masuk"}</button></p>
    <small className="auth-foot">Data perpustakaan Anda hanya dapat diakses oleh akun Anda.</small>
  </section></div>;
}
function App() {
  const [installPrompt, setInstallPrompt] = useState(null);
  useEffect(() => {
    const onBeforeInstall = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(import.meta.env.BASE_URL + "sw.js").catch(error => console.error("PWA service worker:", error));
    }
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);
  async function installApp() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    alert(isIOS
      ? 'Untuk memasang Bacalah!: buka menu Bagikan di Safari, lalu pilih "Tambahkan ke Layar Utama".'
      : 'Jika tombol instal belum muncul, buka menu browser (⋮), lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".');
  }
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) { setSession(data.session); setChecking(false); }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession); setChecking(false);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  async function signOut() { await supabase.auth.signOut(); }
  if (checking) return <div className="auth-loading">Membuka perpustakaan Bacalah!...</div>;
  return session ? <LibraryApp session={session} onSignOut={signOut} onInstall={installApp}/> : <AuthScreen onInstall={installApp}/>;
}
createRoot(document.getElementById("root")).render(<App />);
