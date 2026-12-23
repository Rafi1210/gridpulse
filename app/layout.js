import './globals.css'

export const metadata = {
  title: 'GridPulse | Dhaka network',
  description: 'EV charging network operations dashboard',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
