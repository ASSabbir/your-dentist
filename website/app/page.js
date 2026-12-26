'use client';
import { Footer } from '@/components/layout/Footer';
import { Nav } from '@/components/layout/Nav';
import Booking from '@/features/booking/Booking';
import { Branches } from '@/features/home/Branches';
import { Cta } from '@/features/home/Cta';
import { Doctors } from '@/features/home/Doctors';
import { Faq } from '@/features/home/Faq';
import { HeroSlider } from '@/features/home/HeroSlider';
import { Services } from '@/features/home/Services';
import { Steps } from '@/features/home/Steps';
import { Strip } from '@/features/home/Strip';
import { Why } from '@/features/home/Why';

// Order matters: the booking section sits right under the banner, so "Book an appointment" scrolls straight to it.
export default function Home() {
  return (
    <div>
      <Nav />
      <HeroSlider />
      <Booking />
      <Strip />
      <Why />
      <Services />
      <Doctors />
      <Steps />
      <Branches />
      <Faq />
      <Cta />
      <Footer />
    </div>
  );
}
