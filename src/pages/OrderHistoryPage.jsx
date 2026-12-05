import React from "react";

export default function OrderHistoryPage({ data, money }) {
  return (
    <section className="panel list history" aria-label="Recorded orders">
      {!data.orders.length && (
        <p className="muted">Recorded orders will appear here.</p>
      )}
      {data.orders.map((order) => (
        <article className="history-order" key={order.number}>
          <div className="history-heading">
            <h2>Order #{order.number}</h2>
            <strong>{money(order.total)}</strong>
          </div>
          <time dateTime={order.time} className="muted">
            {new Date(order.time).toLocaleString()}
          </time>
          <ul>
            {order.items.map((item) => (
              <li key={item.id}>
                {item.quantity} × {item.name}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}
