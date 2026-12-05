import React, { useState } from 'react';
import OrderCart from '../components/OrderCart.jsx';
import './customer-menu.css';

const categories = ['All dishes', 'Mains', 'Noodles', 'Sides', 'Desserts'];
const featuredDishes = {
  'chicken adobo': { photo: 'adobo', category: 'Mains' },
  'pork sinigang': { photo: 'sinigang', category: 'Mains' },
  'pancit bihon': { photo: 'pancit', category: 'Noodles' },
  'steamed rice': { photo: 'rice', category: 'Sides' },
};

function dishDetails(name) {
  const dishName = name.trim().toLowerCase();
  if (['halohalo', 'halo2', 'halo-halo', 'halo halo'].includes(dishName)) {
    return { photo: 'halo-halo', category: 'Desserts' };
  }
  return featuredDishes[dishName] ?? { category: 'Mains' };
}

export default function CounterPage({
  orderLabel, busy, data, cart, cartItems, total, money, changeQuantity, submitOrder,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All dishes');
  const searchText = search.trim().toLowerCase();
  const dishes = data.menu.filter(dish =>
    dish.name.toLowerCase().includes(searchText) &&
    (category === 'All dishes' || dishDetails(dish.name).category === category)
  );

  return (
    <div className="customer-menu">
      <section className="customer-dishes" aria-labelledby="customer-menu-title">
        <div className="menu-toolbar">
          <h1 id="customer-menu-title">Today’s menu</h1>
          <input type="search" aria-label="Search dishes" placeholder="Search dishes"
            value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        <div className="menu-filters" role="group" aria-label="Dish categories">
          {categories.map(label => (
            <button type="button" key={label} aria-pressed={category === label}
              onClick={() => setCategory(label)}>{label}</button>
          ))}
        </div>
        {!dishes.length && <p className="muted" role="status">No dishes to show.</p>}
        <div className="grid">
          {dishes.map(dish => {
            const { photo } = dishDetails(dish.name);
            return (
              <article className="panel menu-dish" key={dish.id}>
                {dish.photo ? <img className="uploaded-dish-photo" src={dish.photo} alt="" loading="lazy" /> :
                  photo && <div className={'menu-photo ' + photo} aria-hidden="true" />}
                <div className="menu-dish-body">
                  <div>
                    <h2>{dish.name}</h2>
                    <span className="muted">{dish.stock ? dish.stock + ' portions available' : 'Sold out'}</span>
                  </div>
                  <div className="menu-dish-action">
                    <strong>{money(dish.price)}</strong>
                    <button type="button" disabled={busy || (cart[dish.id] ?? 0) >= dish.stock}
                      aria-label={'Add ' + dish.name} onClick={() => changeQuantity(dish, 1)}>
                      Add
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <OrderCart busy={busy} orderLabel={orderLabel} cart={cart} items={cartItems}
        total={total} money={money} changeQuantity={changeQuantity} submitOrder={submitOrder} />
    </div>
  );
}
