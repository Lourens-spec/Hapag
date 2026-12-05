import React from 'react';
import adobo from '../assets/home-adobo.png';
import './home-page.css';

export default function HomePage({ onOpenMenu, onSignIn }) {
  return (
    <div className="hapag-home">
      <header className="home-header">
        <div className="home-brand">
          <strong>Hapag</strong>
          <span>Filipino carinderia</span>
        </div>
        <nav aria-label="Homepage">
          <button type="button" onClick={onOpenMenu}>Menu</button>
          <button type="button" onClick={onSignIn}>Sign in</button>
        </nav>
      </header>
      <main className="home-hero">
        <div className="home-copy">
          <h1>Lutong<br />Bahay</h1>
          <p>Filipino favorites, cooked fresh.</p>
          <button className="home-menu-button" type="button" onClick={onOpenMenu}>
            View menu
          </button>
        </div>
        <img className="home-food" src={adobo} alt="Chicken adobo and steamed rice on a green plate" />
      </main>
      <div className="home-trim" aria-hidden="true" />
    </div>
  );
}
