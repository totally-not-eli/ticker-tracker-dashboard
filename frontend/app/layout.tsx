import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Ticker Tracker Dashboard',
  description: 'Bloomberg Terminal-style real-time crypto ticker analysis with range detection and Z-score analysis',
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90" fill="%231e88e5">₿</text></svg>',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <meta name="theme-color" content="#0a0e27" />
      </head>
      <body className="bg-[#0a0e27] text-white">
        {children}
      </body>
    </html>
  )
}
