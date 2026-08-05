import {Outlet, useLocation, useNavigate} from 'react-router-dom';
import {clearToken, isLoggedIn} from '$lib/stores/auth';

export default function Layout() {
    const location = useLocation();
    const navigate = useNavigate();

    const showLogout =
        isLoggedIn() && !['/login', '/register'].includes(location.pathname);

    function logout() {
        clearToken();
        navigate('/login');
    }

    return (
        <>
            <header>
                <div className="header-inner">
                    <h1>Mindmap App</h1>
                    {showLogout && (
                        <button type="button" className="logout" onClick={logout}>
                            Log out
                        </button>
                    )}
                </div>
            </header>
            <Outlet/>
        </>
    );
}
