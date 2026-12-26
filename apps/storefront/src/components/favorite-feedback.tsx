'use client';
import { createContext } from 'react';
export type RemovedItem = { id: string; title: string };
export const RemovedFavorite = createContext<((entry: RemovedItem) => void) | null>(null);
