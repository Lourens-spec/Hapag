import { supabaseUrl, publishableKey } from './supabase-config.js';

async function database(token, path, options = {}) {
  const response = await fetch(supabaseUrl.replace(/\/$/, '') + '/rest/v1/' + path, {
    ...options,
    headers: {
      apikey: publishableKey,
      Authorization: 'Bearer ' + token,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (response.status === 401) throw new Error('Your session expired. Sign out and sign in again.');
  const body = await response.text();
  const result = body ? JSON.parse(body) : null;
  if (!response.ok) {
    if (['rpc/hapag_list_users', 'rpc/hapag_set_role'].includes(path) && result?.code === 'PGRST202') {
      throw new Error('Run Hapag-User-Roles.sql in Supabase to enable role management.');
    }
    if (path === 'rpc/hapag_admin_audit' && result?.code === 'PGRST202') {
      throw new Error('Run Hapag-Audit-Log.sql in Supabase to enable the audit log.');
    }
    if (result?.code === 'PGRST205' || result?.code === 'PGRST202') {
      throw new Error('Run Hapag-Shared-Orders.sql in Supabase to enable shared orders.');
    }
    throw new Error(result?.message || 'Could not load or save data in Supabase.');
  }
  return result;
}

export async function loadMenu(token) {
  const rows = await database(token, 'hapag_menu?select=id,name,price_cents,portions,photo_data&order=id');
  return rows.map(row => ({ id: row.id, name: row.name, price: row.price_cents, stock: row.portions, photo: row.photo_data }));
}

export async function loadOrders(token) {
  const rows = await database(token, 'hapag_orders?select=id,created_at,items,total_cents&order=id.desc&limit=100');
  return rows.map(row => ({ number: row.id, time: row.created_at, items: row.items, total: row.total_cents }));
}

export function sendOrder(token, cart) {
  return database(token, 'rpc/hapag_place_order', { method: 'POST', body: JSON.stringify({ cart }) });
}

export function saveMenuItem(token, dish, id) {
  return database(token, id ? 'hapag_menu?id=eq.' + id : 'hapag_menu', {
    method: id ? 'PATCH' : 'POST',
    body: JSON.stringify({ name: dish.name, price_cents: dish.price, portions: dish.stock, photo_data: dish.photo }),
  });
}

export function loadAudit(token) {
  return database(token, 'rpc/hapag_admin_audit');
}

export async function deleteMenuItem(token, id) {
  const deleted = await database(token, 'hapag_menu?id=eq.' + id, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' },
  });
  if (!deleted?.length) {
    throw new Error('Could not delete this dish. Check that the dish still exists and Staff has menu permissions.');
  }
}

export function loadUsers(token) {
  return database(token, 'rpc/hapag_list_users');
}

export function saveUserRole(token, userId, role) {
  return database(token, 'rpc/hapag_set_role', {
    method: 'POST',
    body: JSON.stringify({ target_user: userId, new_role: role }),
  });
}
