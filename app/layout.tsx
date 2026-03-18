import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Studio OS',
  description: 'Internal operations system for your design studio',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  )
}
