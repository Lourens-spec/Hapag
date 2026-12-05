import React from 'react';

export default function OrderCart({ busy, orderLabel, cart, items, total, money, changeQuantity, submitOrder }) {
  return (
    <section className="panel order customer-cart" aria-labelledby="cart-title">
      <h2 id="cart-title">Your order</h2>
      {!items.length && <p className="muted">Add a dish to start your order.</p>}
      {items.map(dish => (
        <div className="row" key={dish.id}>
          <div>
            <strong>{dish.name}</strong>
            <div className="muted">{money(dish.price * cart[dish.id])}</div>
          </div>
          <div className="stepper">
            <button type="button" disabled={busy} aria-label={'Remove one ' + dish.name}
              onClick={() => changeQuantity(dish, -1)}>−</button>
            <span>{cart[dish.id]}</span>
            <button type="button" disabled={busy || cart[dish.id] >= dish.stock}
              aria-label={'Add one ' + dish.name} onClick={() => changeQuantity(dish, 1)}>+</button>
          </div>
        </div>
      ))}
      <div className="total"><span>Total</span><strong>{money(total)}</strong></div>
      <button type="button" className="primary wide" disabled={busy || !items.length}
        onClick={submitOrder}>{orderLabel}</button>
    </section>
  );
}
