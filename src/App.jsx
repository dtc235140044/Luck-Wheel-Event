import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import WheelStagePage from './pages/WheelStagePage';
import RegisterPage from './pages/RegisterPage';

export default function App() {
  useEffect(() => {
    const isEditable = (target) =>
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

    const preventIfNotEditable = (e) => {
      if (!isEditable(e.target)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !isEditable(e.target)) {
        e.preventDefault();
      }
    };

    document.addEventListener('copy', preventIfNotEditable);
    document.addEventListener('cut', preventIfNotEditable);
    document.addEventListener('selectstart', preventIfNotEditable);
    document.addEventListener('contextmenu', preventIfNotEditable);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('copy', preventIfNotEditable);
      document.removeEventListener('cut', preventIfNotEditable);
      document.removeEventListener('selectstart', preventIfNotEditable);
      document.removeEventListener('contextmenu', preventIfNotEditable);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<WheelStagePage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Routes>
    </BrowserRouter>
  );
}
