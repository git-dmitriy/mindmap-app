import {BrowserRouter, Route, Routes} from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import EditorPage from './pages/EditorPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<LoginPage/>}/>
                <Route path="/register" element={<RegisterPage/>}/>
                <Route element={<Layout/>}>
                    <Route element={<ProtectedRoute/>}>
                        <Route path="/" element={<HomePage/>}/>
                        <Route path="/maps/:id" element={<EditorPage/>}/>
                    </Route>
                </Route>
            </Routes>
        </BrowserRouter>
    );
}
