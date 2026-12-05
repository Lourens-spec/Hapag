import React from "react";

export default function MenuPage({
  busy,
  deleteDish,
  data,
  draft,
  setDraft,
  editing,
  saveDish,
  editDish,
  resetForm,
  money,
}) {
  return (
    <div className="columns">
      <section className="panel list" aria-label="Menu items">
        {data.menu.map((dish) => (
          <div className="row" key={dish.id}>
            <div>
              <strong>{dish.name}</strong>
              <div className="muted">
                {money(dish.price)} · {dish.stock} portions
              </div>
            </div>
            <label>
          Dish picture
          <input name="dishPhoto" type="file" accept="image/jpeg,image/png,image/webp"
            disabled={busy} />
          <small className="muted">Optional. JPG, PNG, or WebP, up to 10 MB.</small>
        </label>
        <div className="form-buttons">
              <button type="button" disabled={busy} aria-label={"Edit " + dish.name}
                onClick={() => editDish(dish)}>Edit</button>
              <button type="button" disabled={busy} aria-label={"Delete " + dish.name}
                onClick={() => deleteDish(dish)}>Delete</button>
            </div>
          </div>
        ))}
      </section>
      <form key={editing ?? "new"} className="panel order" onSubmit={saveDish}>
        <h2>{editing ? "Edit dish" : "Add a dish"}</h2>
        <label>
          Dish name
          <input
            required
            maxLength="80"
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
          />
        </label>
        <label>
          Price (PHP)
          <input
            required
            type="number"
            min="0"
            max="100000"
            step="0.01"
            value={draft.price}
            onChange={(event) =>
              setDraft({ ...draft, price: event.target.value })
            }
          />
        </label>
        <label>
          Portions
          <input
            required
            type="number"
            min="0"
            max="10000"
            step="1"
            value={draft.stock}
            onChange={(event) =>
              setDraft({ ...draft, stock: event.target.value })
            }
          />
        </label>
        <label>
          Dish picture
          <input name="dishPhoto" type="file" accept="image/jpeg,image/png,image/webp"
            disabled={busy} />
          <small className="muted">Optional. JPG, PNG, or WebP, up to 10 MB.</small>
        </label>
        <div className="form-buttons">
          <button className="primary" type="submit" disabled={busy}>
            Save dish
          </button>
          {editing && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
