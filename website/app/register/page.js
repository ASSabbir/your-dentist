'use client';
import { Suspense } from 'react';
import { AuthForm } from '@/features/auth/AuthForm';

export default function P() {
  return (
    <Suspense>
      <AuthForm mode="register" />
    </Suspense>
  );
}
