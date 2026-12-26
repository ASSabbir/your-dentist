'use client';
import { Suspense } from 'react';
import { ForgotForm } from '@/features/auth/ForgotForm';

export default function P() {
  return (
    <Suspense>
      <ForgotForm />
    </Suspense>
  );
}
