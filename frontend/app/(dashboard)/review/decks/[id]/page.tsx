'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import DeckScreen from '@/components/study/DeckScreen';

/** Trang một bộ thẻ của khu Học tập (QD-66). */
export default function DeckPage() {
  const params = useParams<{ id: string }>();
  return <DeckScreen deckId={decodeURIComponent(params.id)} />;
}
