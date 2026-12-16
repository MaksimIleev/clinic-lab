// Root layout: every page in app/ renders inside <body>. A Server Component (no 'use client').
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
