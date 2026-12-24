import type { Metadata } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'ServiceDesk',
  description:
    'Customer and Service Request Management System',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}