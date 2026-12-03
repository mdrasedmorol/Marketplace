import type { Metadata } from 'next';
import { Hind_Siliguri, Inter } from 'next/font/google';
import './globals.css';
import { getServerLang, getServerLocation } from '@/lib/server-i18n';
import { MarketplaceProvider } from '@/components/MarketplaceProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';

const hind = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'হাটবাজার (HaatBazar) — নতুন ও পুরাতন পণ্যের বিশ্বস্ত মার্কেটপ্লেস',
  description:
    'বাংলাদেশের বিশ্বস্ত অনলাইন মার্কেটপ্লেস। ভেরিফাইড সেলার, ইন-অ্যাপ চ্যাট, ডাইরেক্ট ডিল ও এসক্রো সুরক্ষিত চেকআউট।',
  openGraph: {
    title: 'হাটবাজার (HaatBazar) — Bangladesh Marketplace',
    description: 'Buy and sell new & used goods safely in Bangladesh.',
    type: 'website',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLang = await getServerLang();
  const initialLocation = await getServerLocation();

  return (
    <html lang={initialLang} className={`${hind.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <MarketplaceProvider initialLang={initialLang} initialLocation={initialLocation}>
          <Navbar />
          <main className="flex-1 pb-20 md:pb-8">{children}</main>
          <Footer />
        </MarketplaceProvider>
      </body>
    </html>
  );
}
