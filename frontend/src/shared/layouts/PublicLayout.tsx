import { Outlet } from 'react-router-dom';
import { Footer, Navbar } from '../components';

// Layout of the public pages: top Navbar, page content and Footer.
// <Outlet /> is where React Router draws the page that matches the URL
export function PublicLayout() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}