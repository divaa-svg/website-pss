import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Pacitan Speleology Society (PSS)',
  description:
    'Organisasi penelusuran gua, pendataan, pemetaan, riset ilmiah, Vertical Rescue, dan konservasi kawasan karst di Kabupaten Pacitan, Jawa Timur.',
  icons: {
    icon: '/assets/logo-pss.png',
    shortcut: '/assets/logo-pss.png',
    apple: '/assets/logo-pss.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Open+Sans:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-slate-100 text-slate-800 flex flex-col min-h-screen overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
