import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { HomePage } from './pages/Home.page';

const router = createBrowserRouter(
  [
    {
      path: '/',
      element: <HomePage />,
    },
  ],
  {
    // The slash at the end is kept in the links of the searches, which avoids a redirect
    basename: '/chinese-era-explorer/',
  }
);

export function Router() {
  return <RouterProvider router={router} />;
}
