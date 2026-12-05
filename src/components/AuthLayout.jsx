import React from 'react';
import adobo from '../assets/home-adobo.png';
import '../pages/sign-in.css';

export default function AuthLayout({ children }) {
  return (
    <main className="sign-in-page">
      <div className="sign-in-photo" aria-hidden="true">
        <img src={adobo} alt="" />
      </div>
      {children}
    </main>
  );
}
