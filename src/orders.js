export const sample = {
  menu: [
    { id: "adobo", name: "Chicken Adobo", price: 7500, stock: 12 },
    { id: "sinigang", name: "Pork Sinigang", price: 9500, stock: 7 },
    { id: "pancit", name: "Pancit Bihon", price: 5500, stock: 4 },
    { id: "rice", name: "Steamed Rice", price: 1500, stock: 24 },
  ],
  orders: [],
};

export function placeOrder(data, cart, now = new Date()) {
  const items = Object.entries(cart).map(([id, quantity]) => {
    const dish = data.menu.find((item) => item.id === id);
    if (
      !dish ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > dish.stock
    ) {
      throw new Error(
        "A dish has insufficient portions. Update the order and try again.",
      );
    }
    return { id, name: dish.name, price: dish.price, quantity };
  });
  if (!items.length) throw new Error("Add a dish to the order first.");
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const order = {
    number: data.orders.length + 1,
    time: now.toISOString(),
    items,
    total,
  };

  return {
    menu: data.menu.map((dish) => ({
      ...dish,
      stock: dish.stock - (cart[dish.id] ?? 0),
    })),
    orders: [order, ...data.orders],
  };
}
