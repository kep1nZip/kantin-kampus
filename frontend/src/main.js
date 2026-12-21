import './style.css';
import { api, auth } from './api.js';
import { team, kelas, kelompok } from './team.js';

const app = document.getElementById('app');
const rupiah = (n) => 'Rp' + Number(n).toLocaleString('id-ID');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const emoji = { makanan: '🍛', minuman: '🥤', snack: '🍟' };
const fmtDate = (iso) => new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

let cart = JSON.parse(localStorage.getItem('kantin_cart') || '{}'); // { menu_id: qty }
const saveCart = () => localStorage.setItem('kantin_cart', JSON.stringify(cart));
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);

function toast(msg, error = false) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'toast' + (error ? ' error' : ''); t.hidden = false;
  clearTimeout(toast.timer); toast.timer = setTimeout(() => (t.hidden = true), 3000);
}
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };
const $ = (sel, root = app) => root.querySelector(sel);
const $$ = (sel, root = app) => [...root.querySelectorAll(sel)];

// ---------- layout ----------
function shell(content, active) {
  const u = auth.user;
  const link = (href, text) => `<a href="#${href}" class="${active === href ? 'active' : ''}">${text}</a>`;
  const links = u?.role === 'admin'
    ? link('/admin', 'Dashboard') + link('/admin/menu', 'Menu') + link('/admin/orders', 'Pesanan') + link('/admin/users', 'Pengguna') + link('/tim', 'Tim')
    : link('/menu', 'Menu') + link('/cart', `Keranjang (${cartCount()})`) + link('/orders', 'Riwayat') + link('/tim', 'Tim');
  app.innerHTML = `
    <nav class="navbar"><span class="brand">Kantin Kampus</span>${links}<span class="spacer"></span>
      <span>${esc(u?.nama)} (${esc(u?.role)})</span><a href="#/login" id="logout">Logout</a></nav>
    <main class="container">${content}</main>`;
  $('#logout').onclick = () => { auth.clear(); cart = {}; saveCart(); };
}
const badge = (s) => `<span class="badge b-${s}">${s}</span>`;

// ---------- halaman publik ----------
function loginPage() {
  app.innerHTML = `<div class="auth card"><h1>Kantin Kampus</h1>
    <form id="f"><label>Email</label><input name="email" type="email" required placeholder="nama@student.ac.id">
    <label>Password</label><input name="password" type="password" required placeholder="••••••••">
    <p><button class="btn block">Login</button></p></form>
    <p class="hint">Belum punya akun? <a href="#/register">Register</a></p>
    <p class="hint"><a href="#/tim">Tentang Tim</a></p>
    <p class="hint">Demo: admin@kantin.ac.id / admin123 &nbsp;|&nbsp; budi@student.ac.id / budi123</p></div>`;
  $('#f').onsubmit = guard(async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const r = await api.login(f.get('email'), f.get('password'));
    auth.save(r.token, r.user);
    location.hash = r.user.role === 'admin' ? '#/admin' : '#/menu';
  });
}

function registerPage() {
  app.innerHTML = `<div class="auth card"><h1>Daftar Akun</h1>
    <form id="f"><label>Nama</label><input name="nama" required>
    <label>Email</label><input name="email" type="email" required>
    <label>Password</label><input name="password" type="password" minlength="6" required>
    <label>Konfirmasi password</label><input name="konfirmasi" type="password" required>
    <p><button class="btn block">Daftar</button></p></form>
    <p class="hint">Sudah punya akun? <a href="#/login">Login</a> &nbsp;|&nbsp; <a href="#/tim">Tentang Tim</a></p></div>`;
  $('#f').onsubmit = guard(async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (f.password !== f.konfirmasi) throw new Error('Konfirmasi password tidak sama');
    await api.register({ nama: f.nama, email: f.email, password: f.password });
    toast('Registrasi berhasil, silakan login');
    location.hash = '#/login';
  });
}

// ---------- halaman pembeli ----------
async function menuPage() {
  const menus = await api.menus();
  let kategori = 'semua', q = '';
  shell(`<h1>Daftar Menu</h1><input id="q" placeholder="Cari menu...">
    <div class="chips" id="chips"></div><div class="grid" id="list"></div>
    <div class="cartbar" id="bar"></div>`, '/menu');
  const draw = () => {
    $('#chips').innerHTML = ['semua', 'makanan', 'minuman', 'snack']
      .map((k) => `<button class="chip ${k === kategori ? 'active' : ''}" data-k="${k}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('');
    const items = menus.filter((m) => (kategori === 'semua' || m.kategori === kategori) && m.nama.toLowerCase().includes(q));
    $('#list').innerHTML = items.length ? items.map((m) => `
      <div class="card menu-card"><div class="photo">${emoji[m.kategori] || '🍽'}</div>
        <h3>${esc(m.nama)}</h3><div class="price">${rupiah(m.harga)}</div>
        <small>Stok: ${m.stok} · ${esc(m.kategori)}</small>
        <button class="btn block" data-add="${m.id}" ${m.stok - (cart[m.id] || 0) <= 0 ? 'disabled' : ''}>+ Tambah</button></div>`).join('')
      : '<p class="empty">Menu tidak ditemukan</p>';
    $('#bar').innerHTML = `<span>${cartCount()} item di keranjang</span><a class="btn ghost" href="#/cart">Lihat Keranjang</a>`;
    $$('[data-k]').forEach((b) => (b.onclick = () => { kategori = b.dataset.k; draw(); }));
    $$('[data-add]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.add; cart[id] = (cart[id] || 0) + 1; saveCart(); draw(); toast('Ditambahkan ke keranjang');
    }));
  };
  $('#q').oninput = (e) => { q = e.target.value.toLowerCase(); draw(); };
  draw();
}

async function cartPage() {
  const menus = Object.fromEntries((await api.menus()).map((m) => [m.id, m]));
  Object.keys(cart).forEach((id) => { if (!menus[id]) delete cart[id]; });
  saveCart();
  const ids = Object.keys(cart);
  const total = ids.reduce((s, id) => s + menus[id].harga * cart[id], 0);
  shell(`<h1>Keranjang Pesanan</h1>${ids.length ? `<div class="card">
    ${ids.map((id) => `<div class="row"><div><b>${esc(menus[id].nama)}</b><br><small>${rupiah(menus[id].harga)}</small></div>
      <div class="qty"><button class="btn ghost sm" data-dec="${id}">−</button><b>${cart[id]}</b><button class="btn ghost sm" data-inc="${id}">+</button></div>
      <b>${rupiah(menus[id].harga * cart[id])}</b></div>`).join('')}
    <div class="row"><b>Total</b><b style="font-size:18px">${rupiah(total)}</b></div>
    <label>Catatan (opsional)</label><input id="catatan" maxlength="200" placeholder="Contoh: tanpa sambal">
    <p><button class="btn block" id="co">Checkout</button> </p>
    <a class="btn ghost block" style="text-align:center;text-decoration:none;display:block" href="#/menu">Kembali ke Menu</a></div>`
    : '<div class="card empty">Keranjang masih kosong. <a href="#/menu">Lihat menu</a></div>'}`, '/cart');
  $$('[data-inc]').forEach((b) => (b.onclick = () => { const id = b.dataset.inc; if (cart[id] < menus[id].stok) cart[id]++; else toast('Stok tidak cukup', true); saveCart(); cartPage(); }));
  $$('[data-dec]').forEach((b) => (b.onclick = () => { const id = b.dataset.dec; if (--cart[id] <= 0) delete cart[id]; saveCart(); cartPage(); }));
  $('#co')?.addEventListener('click', guard(async () => {
    await api.checkout(ids.map((id) => ({ menu_id: Number(id), qty: cart[id] })), $('#catatan').value);
    cart = {}; saveCart(); toast('Pesanan berhasil dibuat'); location.hash = '#/orders';
  }));
}

async function ordersPage() {
  const orders = await api.orders();
  shell(`<h1>Riwayat Pesanan Saya</h1>${orders.length ? orders.map((o) => `
    <div class="card" style="margin-bottom:12px"><div class="row"><b>#${String(o.id).padStart(3, '0')} · ${fmtDate(o.created_at)}</b>${badge(o.status)}</div>
      ${o.items.map((i) => `<div class="row"><span>${esc(i.nama)} x${i.qty}</span><span>${rupiah(i.harga * i.qty)}</span></div>`).join('')}
      <div class="row"><b>Total ${rupiah(o.total)}</b>${o.status === 'pending' ? `<button class="btn danger sm" data-cancel="${o.id}">Batalkan</button>` : ''}</div></div>`).join('')
    : '<div class="card empty">Belum ada pesanan</div>'}`, '/orders');
  $$('[data-cancel]').forEach((b) => (b.onclick = guard(async () => {
    if (!confirm('Batalkan pesanan ini?')) return;
    await api.cancel(b.dataset.cancel); toast('Pesanan dibatalkan, stok dikembalikan'); ordersPage();
  })));
}

// ---------- halaman admin ----------
async function adminDashboard() {
  const d = await api.dashboard();
  shell(`<h1>Dashboard Admin</h1><div class="stats">
    <div class="card stat"><b>${d.total_pesanan}</b><span>Pesanan</span></div>
    <div class="card stat"><b>${d.total_menu}</b><span>Menu</span></div>
    <div class="card stat"><b>${d.total_pengguna}</b><span>Pengguna</span></div>
    <div class="card stat"><b>${rupiah(d.pendapatan)}</b><span>Pendapatan (selesai)</span></div></div>
    <div class="cols"><div class="card"><h2>Menu Terlaris</h2>${d.menu_terlaris.map((m, i) => `<div class="row"><span>${i + 1}. ${esc(m.nama)}</span><b>${m.terjual} terjual</b></div>`).join('') || '<p class="empty">Belum ada data</p>'}</div>
    <div class="card"><h2>Stok Menipis</h2>${d.stok_menipis.map((m) => `<div class="row"><span>${esc(m.nama)}</span><b style="color:var(--danger)">sisa ${m.stok}</b></div>`).join('') || '<p class="empty">Semua stok aman</p>'}</div>
    <div class="card"><h2>Status Pesanan</h2>${Object.entries(d.status_pesanan).map(([s, n]) => `<div class="row">${badge(s)}<b>${n}</b></div>`).join('')}</div></div>`, '/admin');
}

async function adminMenu() {
  const menus = await api.menus();
  shell(`<h1>Kelola Menu</h1><div class="card" style="margin-bottom:16px"><form id="f" class="form-grid">
    <input type="hidden" name="id"><div><label>Nama</label><input name="nama" required></div>
    <div><label>Kategori</label><select name="kategori"><option>makanan</option><option>minuman</option><option>snack</option></select></div>
    <div><label>Harga</label><input name="harga" type="number" min="0" required></div>
    <div><label>Stok</label><input name="stok" type="number" min="0" required></div>
    <div class="actions"><button class="btn" id="save">Tambah Menu</button><button type="button" class="btn ghost" id="reset">Reset</button></div></form></div>
    <div class="table-wrap"><table><tr><th>Nama</th><th>Kategori</th><th>Harga</th><th>Stok</th><th></th></tr>
    ${menus.map((m) => `<tr><td>${esc(m.nama)}</td><td>${esc(m.kategori)}</td><td>${rupiah(m.harga)}</td><td>${m.stok}</td>
      <td class="actions"><button class="btn ok sm" data-edit="${m.id}">Edit</button><button class="btn danger sm" data-del="${m.id}">Hapus</button></td></tr>`).join('')}</table></div>`, '/admin/menu');
  const f = $('#f');
  const reset = () => { f.reset(); f.id.value = ''; $('#save').textContent = 'Tambah Menu'; };
  $('#reset').onclick = reset;
  $$('[data-edit]').forEach((b) => (b.onclick = () => {
    const m = menus.find((x) => x.id == b.dataset.edit);
    ['id', 'nama', 'kategori', 'harga', 'stok'].forEach((k) => (f[k].value = m[k]));
    $('#save').textContent = 'Simpan Perubahan'; f.scrollIntoView({ behavior: 'smooth' });
  }));
  $$('[data-del]').forEach((b) => (b.onclick = guard(async () => {
    if (!confirm('Hapus menu ini?')) return;
    await api.deleteMenu(b.dataset.del); toast('Menu dihapus'); adminMenu();
  })));
  f.onsubmit = guard(async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)); const id = v.id; delete v.id;
    if (id) await api.updateMenu(id, v); else await api.createMenu(v);
    toast(id ? 'Menu diperbarui' : 'Menu ditambahkan'); adminMenu();
  });
}

async function adminOrders() {
  const orders = await api.orders();
  const opts = (cur) => ['pending', 'diproses', 'siap', 'selesai'].map((s) => `<option ${s === cur ? 'selected' : ''}>${s}</option>`).join('');
  shell(`<h1>Kelola Pesanan</h1><div class="table-wrap"><table><tr><th>#</th><th>Pemesan</th><th>Item</th><th>Total</th><th>Status</th><th>Aksi</th></tr>
    ${orders.map((o) => `<tr><td>${o.id}</td><td>${esc(o.pemesan)}</td>
      <td>${o.items.map((i) => `${esc(i.nama)} x${i.qty}`).join(', ')}${o.catatan ? `<br><small>Catatan: ${esc(o.catatan)}</small>` : ''}</td>
      <td>${rupiah(o.total)}</td><td>${badge(o.status)}</td>
      <td>${o.status === 'dibatalkan' ? '-' : `<div class="actions"><select data-sel="${o.id}" style="width:auto">${opts(o.status)}</select>
        <button class="btn ok sm" data-upd="${o.id}">Update</button>
        ${['selesai'].includes(o.status) ? '' : `<button class="btn danger sm" data-cancel="${o.id}">Batalkan</button>`}</div>`}</td></tr>`).join('')}</table></div>`, '/admin/orders');
  $$('[data-upd]').forEach((b) => (b.onclick = guard(async () => {
    await api.setStatus(b.dataset.upd, $(`[data-sel="${b.dataset.upd}"]`).value); toast('Status diperbarui'); adminOrders();
  })));
  $$('[data-cancel]').forEach((b) => (b.onclick = guard(async () => {
    if (!confirm('Batalkan pesanan ini?')) return;
    await api.cancel(b.dataset.cancel); toast('Pesanan dibatalkan'); adminOrders();
  })));
}

async function adminUsers() {
  const users = await api.users();
  shell(`<h1>Kelola Pengguna</h1><div class="card" style="margin-bottom:16px"><form id="f" class="form-grid">
    <input type="hidden" name="id"><div><label>Nama</label><input name="nama" required></div>
    <div><label>Email</label><input name="email" type="email" required></div>
    <div><label>Password <small id="pwhint">(wajib)</small></label><input name="password" type="password" minlength="6"></div>
    <div><label>Role</label><select name="role"><option>customer</option><option>admin</option></select></div>
    <div class="actions"><button class="btn" id="save">Tambah Pengguna</button><button type="button" class="btn ghost" id="reset">Reset</button></div></form></div>
    <div class="table-wrap"><table><tr><th>Nama</th><th>Email</th><th>Role</th><th></th></tr>
    ${users.map((u) => `<tr><td>${esc(u.nama)}</td><td>${esc(u.email)}</td><td>${esc(u.role)}</td>
      <td class="actions"><button class="btn ok sm" data-edit="${u.id}">Edit</button><button class="btn danger sm" data-del="${u.id}">Hapus</button></td></tr>`).join('')}</table></div>`, '/admin/users');
  const f = $('#f');
  const reset = () => { f.reset(); f.id.value = ''; $('#save').textContent = 'Tambah Pengguna'; $('#pwhint').textContent = '(wajib)'; };
  $('#reset').onclick = reset;
  $$('[data-edit]').forEach((b) => (b.onclick = () => {
    const u = users.find((x) => x.id == b.dataset.edit);
    ['id', 'nama', 'email', 'role'].forEach((k) => (f[k].value = u[k]));
    f.password.value = ''; $('#pwhint').textContent = '(kosongkan jika tidak diubah)'; $('#save').textContent = 'Simpan Perubahan';
  }));
  $$('[data-del]').forEach((b) => (b.onclick = guard(async () => {
    if (!confirm('Hapus pengguna ini?')) return;
    await api.deleteUser(b.dataset.del); toast('Pengguna dihapus'); adminUsers();
  })));
  f.onsubmit = guard(async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)); const id = v.id; delete v.id;
    if (!v.password) delete v.password;
    if (id) await api.updateUser(id, v); else await api.createUser(v);
    toast(id ? 'Pengguna diperbarui' : 'Pengguna ditambahkan'); adminUsers();
  });
}

// ---------- halaman profil tim (khusus Tugas 12) ----------
function teamPage() {
  const initials = (n) => n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const links = (k) => [k.github && `<a href="${esc(k.github)}" target="_blank" rel="noopener">GitHub</a>`, k.email && `<a href="mailto:${esc(k.email)}">${esc(k.email)}</a>`].filter(Boolean).join(' · ');
  const body = `<h1>Tentang Tim</h1>
    <p class="muted">Kelompok <b>${esc(kelompok)}</b> · Kelas ${esc(kelas)} · Komputasi Awan dan Terdistribusi, Telkom University.<br>
    Halaman ini dibuat untuk Tugas 12 (deploy front-end ke Vercel).</p>
    <div class="grid team">${team.map((m) => `
      <article class="card member">
        <div class="avatar" aria-hidden="true">${esc(initials(m.nama))}</div>
        <h2>${esc(m.nama)}</h2>
        <div class="nick">"${esc(m.panggilan)}" · ${esc(m.nim)}</div>
        <span class="chip active role">${esc(m.peran)}</span>
        <p class="bio">${esc(m.bio)}</p>
        <ul>${m.kontribusi.map((k) => `<li>${esc(k)}</li>`).join('')}</ul>
        ${links(m.kontak) ? `<div class="contact">${links(m.kontak)}</div>` : ''}
      </article>`).join('')}</div>`;
  if (auth.user) shell(body, '/tim');
  else app.innerHTML = `<main class="container">${body}<p style="margin-top:20px"><a class="btn ghost" style="text-decoration:none" href="#/login">← Kembali ke Login</a></p></main>`;
}

// ---------- router ----------
const routes = {
  '/tim': { page: teamPage, public: true, always: true },
  '/login': { page: loginPage, public: true },
  '/register': { page: registerPage, public: true },
  '/menu': { page: menuPage }, '/cart': { page: cartPage }, '/orders': { page: ordersPage },
  '/admin': { page: adminDashboard, admin: true }, '/admin/menu': { page: adminMenu, admin: true },
  '/admin/orders': { page: adminOrders, admin: true }, '/admin/users': { page: adminUsers, admin: true },
};

async function router() {
  const path = location.hash.slice(1) || '/login';
  const route = routes[path] || routes['/login'];
  const u = auth.user;
  if (!route.public && !auth.token) { location.hash = '#/login'; return; }
  if (route.public && !route.always && auth.token && u) { location.hash = u.role === 'admin' ? '#/admin' : '#/menu'; return; }
  if (route.admin && u?.role !== 'admin') { location.hash = '#/menu'; return; }
  if (!route.admin && !route.public && u?.role === 'admin') { location.hash = '#/admin'; return; }
  try { await route.page(); } catch (e) { toast(e.message, true); }
}
window.addEventListener('hashchange', router);
router();
