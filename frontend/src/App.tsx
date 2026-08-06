import {createBrowserRouter, RouterProvider} from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import EditorPage from './pages/EditorPage';
import MapsPage from './pages/MapsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const router = createBrowserRouter([
    {path: '/login', element: <LoginPage/>},
    {path: '/register', element: <RegisterPage/>},
    {
        element: <Layout/>,
        children: [
            {
                element: <ProtectedRoute/>,
                children: [
                    {path: '/', element: <MapsPage/>},
                    {path: '/maps/:id', element: <EditorPage/>},
                ],
            },
        ],
    },
]);

export default function App() {
    return <RouterProvider router={router}/>;
}
