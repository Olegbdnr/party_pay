import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>My App</h1>
      <Link href="/qr-scanner">
        Open QR Scanner
      </Link>
    </main>
  );
}