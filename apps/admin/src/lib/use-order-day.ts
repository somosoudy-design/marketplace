'use client';
import { useEffect, useState } from 'react';
import { orderDay } from './order-review';

export function useOrderDay() {
  const [day, setDay] = useState(() => orderDay());
  useEffect(() => {
    const check = () => setDay(orderDay());
    const interval = window.setInterval(check, 30000);
    window.addEventListener('focus', check);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', check);
    };
  }, []);
  return day;
}
