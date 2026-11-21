'use client';

import React from 'react';
import PageHead from '@/components/layout/PageHead';
import StudyScreen from '@/components/screens/StudyScreen';

export default function ReviewPage() {
  return (
    <div>
      <PageHead title="Học tập" sub="Ôn đúng lúc sắp quên; thẻ của ghi chú liên quan việc sắp tới được xếp trước." />
      <StudyScreen embedded />
    </div>
  );
}
