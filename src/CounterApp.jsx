import React, { useEffect, useState } from 'react';
import { prepareDishPhoto } from './dish-photo.js';
import AppShell from './components/AppShell.jsx';
import UserRolesPage from './pages/UserRolesPage.jsx';
import AuditLogPage from './pages/AuditLogPage.jsx';
import CounterPage from './pages/CounterPage.jsx';
import MenuPage from './pages/MenuPage.jsx';
import OrderHistoryPage from './pages/OrderHistoryPage.jsx';
import { loadMenu, loadOrders, sendOrder, saveMenuItem, deleteMenuItem } from './supabase/hapag-data.js';

const emptyDish = { name: '', price: '', stock: '' };
const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const money = cents => peso.format(cents / 100);

export default function CounterApp({ role, token, signedInAt, onSignOut }) {
  const [data, setData] = useState({ menu: [], orders: [] });
  const pages = role === 'Admin'
    ? ['Audit log', 'Order history', 'User roles']
    : ['Customer orders', 'Manage menu'];
  const [view, setView] = useState(role === 'Admin' ? 'Audit log' : role === 'Staff' ? 'Customer orders' : 'Counter');
  const [cart, setCart] = useState({});
  const [draft, setDraft] = useState(emptyDish);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoadError('');
    if (view === 'Audit log' || view === 'User roles') return;

    let active = true;
    const showingOrders = view === 'Customer orders' || view === 'Order history';

    async function refresh() {
      try {
        const rows = showingOrders ? await loadOrders(token) : await loadMenu(token);
        if (active) {
          setData(current => showingOrders ? { ...current, orders: rows } : { ...current, menu: rows });
          setLoadError('');
        }
      } catch (error) {
        if (active) setLoadError(error.message);
      }
    }

    refresh();
    const timer = showingOrders ? setInterval(refresh, 5000) : null;
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token, view]);

  const cartItems = data.menu.filter(dish => cart[dish.id]);
  const total = cartItems.reduce((sum, dish) => sum + dish.price * cart[dish.id], 0);

  function changeQuantity(dish, change) {
    const next = { ...cart };
    const quantity = (next[dish.id] ?? 0) + change;
    if (quantity > dish.stock) return;
    if (quantity <= 0) delete next[dish.id];
    else next[dish.id] = quantity;
    setCart(next);
    setNotice('');
  }

  async function submitOrder() {
    if (busy) return;
    setBusy(true);
    try {
      const orderNumber = await sendOrder(token, cart);
      setCart({});
      setNotice('Order #' + orderNumber + ' placed.');
      setData(current => ({
        ...current,
        menu: current.menu.map(dish => ({ ...dish, stock: dish.stock - (cart[dish.id] ?? 0) })),
      }));
    } catch (error) {
      setNotice(error.message);
      try {
        const menu = await loadMenu(token);
        setData(current => ({ ...current, menu }));
      } catch {
        // Keep the original ordering error visible.
      }
    } finally {
      setBusy(false);
    }
  }

  function editDish(dish) {
    setEditing(dish.id);
    setDraft({ name: dish.name, price: String(dish.price / 100), stock: String(dish.stock) });
    setNotice('');
  }

  function resetForm() {
    setEditing(null);
    setDraft(emptyDish);
  }

  async function deleteDish(dish) {
    if (role !== 'Staff' || busy) return;
    if (!window.confirm('Delete ' + dish.name + ' from the menu?')) return;

    setBusy(true);
    setNotice('');
    try {
      await deleteMenuItem(token, dish.id);
      setData(current => ({
        ...current,
        menu: current.menu.filter(item => item.id !== dish.id),
      }));
      if (editing === dish.id) resetForm();
      setNotice(dish.name + ' deleted.');
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveDish(event) {
    if (role !== 'Staff' || busy) return;
    event.preventDefault();
    const form = event.currentTarget;
    const name = draft.name.trim();
    const price = Math.round(Number(draft.price) * 100);
    const stock = Number(draft.stock);
    if (!name || draft.price === '' || draft.stock === '' || price < 0 ||
        price > 10000000 || !Number.isInteger(stock) || stock < 0 || stock > 10000) {
      setNotice('Enter a dish name, a valid price, and a whole number of portions.');
      return;
    }
    if (data.menu.some(dish => dish.id !== editing && dish.name.toLowerCase() === name.toLowerCase())) {
      setNotice('That dish is already on the menu.');
      return;
    }
    setBusy(true);
    try {
      const file = new FormData(form).get('dishPhoto');
      const photo = file?.size ? await prepareDishPhoto(file) : undefined;
      await saveMenuItem(token, { name, price, stock, photo }, editing);
      form.reset();
      resetForm();
      setNotice(name + ' saved.');
      const menu = await loadMenu(token);
      setData(current => ({ ...current, menu }));
      setCart({});
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  function navigate(page) {
    setView(page);
    setNotice('');
  }

  return (
    <AppShell role={role} signedInAt={signedInAt} onSignOut={onSignOut}
      pages={pages} view={view} onNavigate={navigate}>
        {view !== 'Counter' && <h1>{view}</h1>}
        {loadError && <p className="notice" role="alert">{loadError}</p>}
        {notice && <p className="notice" role="status">{notice}</p>}
        {view === 'Audit log' && <AuditLogPage token={token} />}
        {role === 'Admin' && view === 'User roles' && <UserRolesPage token={token} />}
        {view === 'Counter' && <CounterPage busy={busy} orderLabel={role === 'Customer' ? 'Place order' : 'Record order'} data={data} cart={cart} cartItems={cartItems} total={total} money={money} changeQuantity={changeQuantity} submitOrder={submitOrder} />}
        {role === 'Staff' && view === 'Manage menu' && <MenuPage busy={busy} deleteDish={deleteDish} data={data} draft={draft} setDraft={setDraft} editing={editing} saveDish={saveDish} editDish={editDish} resetForm={resetForm} money={money} />}
        {(view === 'Order history' || view === 'Customer orders') && <OrderHistoryPage data={data} money={money} />}
    </AppShell>
  );
}
